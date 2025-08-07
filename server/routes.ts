import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { insertMatchSchema, insertMessageSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // Groups endpoints
  app.get("/api/groups", async (req, res) => {
    try {
      const groups = await storage.getAllGroups();
      res.json(groups);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch groups" });
    }
  });

  app.get("/api/groups/:id", async (req, res) => {
    try {
      const group = await storage.getGroup(req.params.id);
      if (!group) {
        return res.status(404).json({ message: "Group not found" });
      }
      res.json(group);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch group" });
    }
  });

  // Matches endpoints
  app.get("/api/matches/:groupId", async (req, res) => {
    try {
      const matches = await storage.getMatchesForGroup(req.params.groupId);
      
      // Get detailed match information with group data
      const detailedMatches = await Promise.all(
        matches.map(async (match) => {
          const otherGroupId = match.group1Id === req.params.groupId ? match.group2Id : match.group1Id;
          const otherGroup = await storage.getGroup(otherGroupId);
          return {
            ...match,
            otherGroup
          };
        })
      );

      res.json(detailedMatches);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch matches" });
    }
  });

  app.post("/api/matches", async (req, res) => {
    try {
      const matchData = insertMatchSchema.parse(req.body);
      const match = await storage.createMatch(matchData);
      res.status(201).json(match);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid match data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create match" });
    }
  });

  app.patch("/api/matches/:id/confirm", async (req, res) => {
    try {
      const { groupId } = req.body;
      const match = await storage.getMatch(req.params.id);
      
      if (!match) {
        return res.status(404).json({ message: "Match not found" });
      }

      const updates: Partial<typeof match> = {};
      
      if (match.group1Id === groupId) {
        updates.group1Confirmed = true;
      } else if (match.group2Id === groupId) {
        updates.group2Confirmed = true;
      } else {
        return res.status(400).json({ message: "Invalid group ID for this match" });
      }

      // Check if both groups have confirmed
      const isFullyConfirmed = (updates.group1Confirmed || match.group1Confirmed) && 
                              (updates.group2Confirmed || match.group2Confirmed);
      
      if (isFullyConfirmed) {
        updates.status = "confirmed";
        
        // Create chat room when both confirm
        const chatRoom = await storage.createChatRoom(match.id);
        
        const updatedMatch = await storage.updateMatch(req.params.id, updates);
        res.json({ match: updatedMatch, chatRoom });
      } else {
        const updatedMatch = await storage.updateMatch(req.params.id, updates);
        res.json({ match: updatedMatch });
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to confirm match" });
    }
  });

  // Chat endpoints
  app.get("/api/chats/:groupId", async (req, res) => {
    try {
      const matches = await storage.getMatchesForGroup(req.params.groupId);
      const confirmedMatches = matches.filter(m => m.status === "confirmed");
      
      const chats = await Promise.all(
        confirmedMatches.map(async (match) => {
          const chatRoom = await storage.getChatRoomByMatchId(match.id);
          if (!chatRoom) return null;
          
          const messages = await storage.getMessagesForChatRoom(chatRoom.id);
          const otherGroupId = match.group1Id === req.params.groupId ? match.group2Id : match.group1Id;
          const otherGroup = await storage.getGroup(otherGroupId);
          
          return {
            id: chatRoom.id,
            match,
            otherGroup,
            lastMessage: messages[messages.length - 1],
            unreadCount: 0 // TODO: Implement unread counting
          };
        })
      );

      res.json(chats.filter(Boolean));
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch chats" });
    }
  });

  app.get("/api/chats/:chatRoomId/messages", async (req, res) => {
    try {
      const messages = await storage.getMessagesForChatRoom(req.params.chatRoomId);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  // Venues endpoints
  app.get("/api/venues", async (req, res) => {
    try {
      const { vibes } = req.query;
      let venues;
      
      if (vibes && typeof vibes === 'string') {
        const vibesArray = vibes.split(',');
        venues = await storage.getVenuesByVibes(vibesArray);
      } else {
        venues = await storage.getAllVenues();
      }
      
      res.json(venues);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch venues" });
    }
  });

  // WebSocket server for real-time chat
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  const chatConnections = new Map<string, Set<WebSocket>>();

  wss.on('connection', (ws, req) => {
    let currentChatRoom: string | null = null;

    ws.on('message', async (data) => {
      try {
        const message = JSON.parse(data.toString());
        
        switch (message.type) {
          case 'join_chat':
            // Join a chat room
            currentChatRoom = message.chatRoomId;
            if (currentChatRoom && !chatConnections.has(currentChatRoom)) {
              chatConnections.set(currentChatRoom, new Set());
            }
            if (currentChatRoom) {
              chatConnections.get(currentChatRoom)!.add(ws);
            }
            break;

          case 'send_message':
            // Send a message to the chat room
            if (!currentChatRoom) {
              ws.send(JSON.stringify({ type: 'error', message: 'Not in a chat room' }));
              return;
            }

            const messageData = insertMessageSchema.parse({
              chatRoomId: currentChatRoom,
              groupId: message.groupId,
              senderName: message.senderName,
              senderAvatar: message.senderAvatar,
              content: message.content,
              type: message.messageType || 'text',
              metadata: message.metadata
            });

            const newMessage = await storage.createMessage(messageData);

            // Broadcast to all clients in the chat room
            const connections = chatConnections.get(currentChatRoom);
            if (connections) {
              const broadcastData = JSON.stringify({
                type: 'new_message',
                message: newMessage
              });
              
              connections.forEach(client => {
                if (client.readyState === WebSocket.OPEN) {
                  client.send(broadcastData);
                }
              });
            }
            break;

          case 'leave_chat':
            if (currentChatRoom && chatConnections.has(currentChatRoom)) {
              chatConnections.get(currentChatRoom)!.delete(ws);
            }
            currentChatRoom = null;
            break;
        }
      } catch (error) {
        ws.send(JSON.stringify({ type: 'error', message: 'Invalid message format' }));
      }
    });

    ws.on('close', () => {
      if (currentChatRoom && chatConnections.has(currentChatRoom)) {
        chatConnections.get(currentChatRoom)!.delete(ws);
      }
    });
  });

  return httpServer;
}
