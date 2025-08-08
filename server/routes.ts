import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { insertMatchSchema, insertMessageSchema, insertGroupSchema } from "@shared/schema";
// Import calculateCompatibility function inline to avoid import issues
function calculateCompatibility(group1: any, group2: any): number {
  let score = 0;
  let totalFactors = 0;

  // Interest overlap (40% weight)
  if (group1.interests && group2.interests) {
    const sharedInterests = group1.interests.filter((interest: string) => 
      group2.interests?.includes(interest)
    );
    const interestScore = (sharedInterests.length / Math.max(group1.interests.length, group2.interests.length)) * 100;
    score += interestScore * 0.4;
    totalFactors += 0.4;
  }

  // Vibe compatibility (30% weight)
  if (group1.vibe && group2.vibe) {
    const vibeCompatibility = getVibeCompatibility(group1.vibe, group2.vibe);
    score += vibeCompatibility * 0.3;
    totalFactors += 0.3;
  }

  // Looking for overlap (20% weight)
  if (group1.lookingFor && group2.lookingFor) {
    const lookingForOverlap = group1.lookingFor.some((item: string) =>
      group2.lookingFor?.some((otherItem: string) => 
        item.toLowerCase().includes(otherItem.toLowerCase()) || 
        otherItem.toLowerCase().includes(item.toLowerCase())
      )
    );
    score += (lookingForOverlap ? 100 : 0) * 0.2;
    totalFactors += 0.2;
  }

  // Size compatibility (10% weight)
  if (group1.memberCount && group2.memberCount) {
    const sizeDiff = Math.abs(group1.memberCount - group2.memberCount);
    const sizeScore = Math.max(0, 100 - (sizeDiff * 20));
    score += sizeScore * 0.1;
    totalFactors += 0.1;
  }

  return totalFactors > 0 ? Math.round(score / totalFactors) : 0;
}

function getVibeCompatibility(vibe1: string, vibe2: string): number {
  const vibeMatrix: Record<string, Record<string, number>> = {
    "Chill": { "Chill": 100, "Social": 80, "Creative": 70, "Energetic": 50, "Adventure": 40 },
    "Social": { "Social": 100, "Chill": 80, "Energetic": 90, "Creative": 75, "Adventure": 70 },
    "Creative": { "Creative": 100, "Chill": 70, "Social": 75, "Energetic": 60, "Adventure": 55 },
    "Energetic": { "Energetic": 100, "Social": 90, "Adventure": 85, "Chill": 50, "Creative": 60 },
    "Adventure": { "Adventure": 100, "Energetic": 85, "Social": 70, "Creative": 55, "Chill": 40 }
  };

  return vibeMatrix[vibe1]?.[vibe2] || 50;
}
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // Disable caching for API responses to avoid stale 304 data in the client
  app.use((req, res, next) => {
    if (req.path.startsWith("/api/")) {
      res.set("Cache-Control", "no-store");
      res.set("Pragma", "no-cache");
      res.set("Expires", "0");
    }
    next();
  });

  // Very simple venue suggestion engine combining stored venues with interest->venue mappings
  async function suggestVenues(group1: any, group2: any) {
    // Try DB venues by vibe first
    const vibeVenues = await storage.getVenuesByVibes([group1.vibe, group2.vibe]);
    const combinedInterests: string[] = Array.from(new Set([...(group1.interests || []), ...(group2.interests || [])]));

    // Fallback / augment suggestions by interests
    const interestToVenues: Record<string, Array<{ name: string; categories: string[] }>> = {
      "Rooftop Venues": [
        { name: "Skyline Terrace", categories: ["Rooftop Bar", "Cocktails"] },
        { name: "Sunset Loft", categories: ["Rooftop", "Wine Bar"] },
      ],
      "Cocktails": [
        { name: "Shaker & Spoon", categories: ["Cocktail Bar"] },
        { name: "Mixology House", categories: ["Bar", "Craft Cocktails"] },
      ],
      "Dancing": [
        { name: "Neon Nights Club", categories: ["Club", "Dance"] },
      ],
      "Live Music": [
        { name: "The Sound Room", categories: ["Live Music", "Bar"] },
      ],
      "Brunch": [
        { name: "Midtown Brunch Club", categories: ["Brunch", "Restaurant"] },
      ],
      "Hiking": [
        { name: "Ridge Trail Meetup", categories: ["Outdoors"] },
      ],
      "Board Games": [
        { name: "Meeple & Mug", categories: ["Cafe", "Board Games"] },
      ],
    };

    const interestVenues = combinedInterests.flatMap((i) => interestToVenues[i] || []);

    // Deduplicate and cap to 3
    const uniqueByName = new Map<string, any>();
    for (const v of vibeVenues) uniqueByName.set(v.name, v);
    for (const iv of interestVenues) {
      if (!uniqueByName.has(iv.name)) {
        uniqueByName.set(iv.name, {
          id: `manual-${iv.name}`,
          name: iv.name,
          description: "Suggested based on shared interests",
          imageUrl: null,
          rating: 45,
          distance: 1,
          vibes: [group1.vibe],
          categories: iv.categories,
          address: null,
        });
      }
    }

    return Array.from(uniqueByName.values()).slice(0, 3);
  }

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

  app.post("/api/groups", async (req, res) => {
    try {
      const groupData = insertGroupSchema.parse(req.body);
      const group = await storage.createGroup(groupData);
      
      // Auto-find compatible groups and create matches
      const allGroups = await storage.getAllGroups();
      const compatibleGroups = allGroups
        .filter(g => g.id !== group.id) // Exclude the newly created group
        .map(g => ({
          group: g,
          compatibility: calculateCompatibility(group, g)
        }))
        .filter(({ compatibility }) => compatibility > 60) // Only high compatibility matches
        .sort((a, b) => b.compatibility - a.compatibility)
        .slice(0, 3); // Top 3 matches
      
      // Create matches for compatible groups with auto-confirmation for demo
      for (const { group: compatibleGroup, compatibility } of compatibleGroups) {
        const match = await storage.createMatch({
          group1Id: group.id,
          group2Id: compatibleGroup.id,
          compatibilityScore: compatibility,
          status: "confirmed", // Auto-confirm for demo
          group1Confirmed: true, // Auto-confirm for demo
          group2Confirmed: true // Auto-confirm for demo
        });
        
        // Immediately create chat room since both are confirmed
        await storage.createChatRoom(match.id);
      }
      
      res.status(201).json({ 
        group, 
        matchesFound: compatibleGroups.length,
        matches: compatibleGroups.map(({ group: g, compatibility }) => ({
          groupName: g.name,
          compatibility
        }))
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid group data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create group" });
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

      // Prevent duplicate matches between the same two groups (any order)
      const existing = (await storage.getMatchesForGroup(matchData.group1Id))
        .find(m => (m.group1Id === matchData.group1Id && m.group2Id === matchData.group2Id)
                 || (m.group1Id === matchData.group2Id && m.group2Id === matchData.group1Id));

      if (existing) {
        return res.status(200).json(existing);
      }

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
        
        // Get both groups to determine shared vibe for venue suggestion
        const group1 = await storage.getGroup(match.group1Id);
        const group2 = await storage.getGroup(match.group2Id);
        
        if (group1 && group2) {
          // Suggest venues based on shared vibe and keywords
          const topVenues = await suggestVenues(group1, group2);

          for (const venue of topVenues) {
            await storage.createMessage({
              chatRoomId: chatRoom.id,
              groupId: "system",
              senderName: "GroupSync",
              senderAvatar: null,
              content: `🎉 Here's a venue suggestion based on your shared vibe: ${venue.name}. Both groups need to confirm this venue to proceed.`,
              type: "venue_suggestion",
              metadata: {
                venueId: venue.id,
                venueName: venue.name,
                venueImage: venue.imageUrl,
                venueRating: venue.rating,
                venueDistance: venue.distance,
                venueType: venue.categories[0],
                group1Confirmed: false,
                group2Confirmed: false,
                confirmedBy: [],
              }
            });
          }

          // Always create a welcome message
          await storage.createMessage({
            chatRoomId: chatRoom.id,
            groupId: "system",
            senderName: "GroupSync",
            senderAvatar: null,
            content: `Welcome to your group chat! Both ${group1.name} and ${group2.name} have confirmed the match. Your compatibility score is ${match.compatibilityScore}%! 🎉`,
            type: "system",
            metadata: {}
          });
        }
        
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
      // de-duplicate matches by pair to avoid duplicates in UI
      const seenPairs = new Set<string>();
      const confirmedMatches = matches
        .filter((m) => m.status === "confirmed")
        .filter((m) => {
          const key = [m.group1Id, m.group2Id].sort().join("-");
          if (seenPairs.has(key)) return false;
          seenPairs.add(key);
          return true;
        });
      
      const chats = await Promise.all(
        confirmedMatches.map(async (match) => {
          const chatRoom = await storage.getChatRoomByMatchId(match.id);
          if (!chatRoom) return null;
          if (!chatRoom.isActive) return null;
          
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

      // De-duplicate chats by match id safeguard
      const uniqueByMatch = new Map<string, any>();
      for (const c of chats.filter(Boolean)) {
        if (!uniqueByMatch.has(c!.match.id)) uniqueByMatch.set(c!.match.id, c);
      }
      res.json(Array.from(uniqueByMatch.values()));
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch chats" });
    }
  });

  // Delete (deactivate) a chat and remove its messages
  app.delete("/api/chats/:chatRoomId", async (req, res) => {
    try {
      const updated = await storage.deactivateChatRoom(req.params.chatRoomId);
      if (!updated) return res.status(404).json({ message: "Chat not found" });
      await storage.deleteMessagesForChatRoom(req.params.chatRoomId);
      res.json({ ok: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete chat" });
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

  // Send venue suggestion to chat
  app.post("/api/chats/:chatRoomId/send-venue-suggestion", async (req, res) => {
    try {
      const { venueId, venueName, venueImage, venueRating, venueDistance, venueType } = req.body;
      const chatRoom = await storage.getChatRoom(req.params.chatRoomId);
      if (!chatRoom) return res.status(404).json({ message: "Chat not found" });

      const message = await storage.createMessage({
        chatRoomId: chatRoom.id,
        groupId: "system",
        senderName: "GroupSync",
        senderAvatar: null,
        content: `🎉 Here's a venue suggestion: ${venueName}. Both groups need to confirm this venue to proceed.`,
        type: "venue_suggestion",
        metadata: {
          venueId,
          venueName,
          venueImage,
          venueRating,
          venueDistance,
          venueType,
          group1Confirmed: false,
          group2Confirmed: false,
          confirmedBy: [],
        },
      });

      res.json({ message });
    } catch (error) {
      res.status(500).json({ message: "Failed to send venue suggestion" });
    }
  });

  // Confirm venue suggestion
  app.post("/api/messages/:messageId/confirm-venue", async (req, res) => {
    try {
      const { groupId } = req.body;
      const message = await storage.getMessage(req.params.messageId);
      if (!message || message.type !== "venue_suggestion") {
        return res.status(404).json({ message: "Venue suggestion not found" });
      }

      const chatRoom = await storage.getChatRoom(message.chatRoomId);
      if (!chatRoom) return res.status(404).json({ message: "Chat not found" });
      
      const match = await storage.getMatch(chatRoom.matchId);
      if (!match) return res.status(404).json({ message: "Match not found" });

      // Determine which group is confirming
      const isGroup1 = match.group1Id === groupId;
      const isGroup2 = match.group2Id === groupId;
      
      if (!isGroup1 && !isGroup2) {
        return res.status(400).json({ message: "Invalid group ID for this match" });
      }

      // Update confirmation status
      const metadata = message.metadata || {};
      const confirmedBy = metadata.confirmedBy || [];
      
      if (!confirmedBy.includes(groupId)) {
        confirmedBy.push(groupId);
      }

      const updatedMetadata = {
        ...metadata,
        group1Confirmed: isGroup1 ? true : metadata.group1Confirmed,
        group2Confirmed: isGroup2 ? true : metadata.group2Confirmed,
        confirmedBy,
      };

      const updatedMessage = await storage.updateMessage(req.params.messageId, {
        metadata: updatedMetadata,
      });

      // Check if both groups have confirmed
      const isFullyConfirmed = updatedMetadata.group1Confirmed && updatedMetadata.group2Confirmed;
      
      if (isFullyConfirmed) {
        // Create a confirmation message
        await storage.createMessage({
          chatRoomId: message.chatRoomId,
          groupId: "system",
          senderName: "GroupSync",
          senderAvatar: null,
          content: `🎉 Both groups have confirmed ${metadata.venueName}! You can now plan your meetup.`,
          type: "system",
          metadata: {},
        });
      }

      res.json({ 
        message: updatedMessage, 
        isFullyConfirmed,
        group1Confirmed: updatedMetadata.group1Confirmed,
        group2Confirmed: updatedMetadata.group2Confirmed,
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to confirm venue" });
    }
  });

  // Ensure venue suggestions exist for a chat (idempotent)
  app.post("/api/chats/:chatRoomId/ensure-venue-suggestions", async (req, res) => {
    try {
      const chatRoom = await storage.getChatRoom(req.params.chatRoomId);
      if (!chatRoom) return res.status(404).json({ message: "Chat not found" });
      const match = await storage.getMatch(chatRoom.matchId);
      if (!match) return res.status(404).json({ message: "Match not found" });

      const existing = await storage.getMessagesForChatRoom(chatRoom.id);
      const already = existing.some((m) => m.type === "venue_suggestion");
      if (already) return res.json({ created: 0 });

      const group1 = await storage.getGroup(match.group1Id);
      const group2 = await storage.getGroup(match.group2Id);
      if (!group1 || !group2) return res.json({ created: 0 });

      const topVenues = await suggestVenues(group1, group2);
      let created = 0;
      for (const venue of topVenues) {
        await storage.createMessage({
          chatRoomId: chatRoom.id,
          groupId: "system",
          senderName: "GroupSync",
          senderAvatar: null,
          content: `🎉 Here's a venue suggestion based on your shared vibe: ${venue.name}. Both groups need to confirm this venue to proceed.`,
          type: "venue_suggestion",
          metadata: {
            venueId: venue.id,
            venueName: venue.name,
            venueImage: venue.imageUrl,
            venueRating: venue.rating,
            venueDistance: venue.distance,
            venueType: venue.categories[0],
            group1Confirmed: false,
            group2Confirmed: false,
            confirmedBy: [],
          },
        });
        created++;
      }
      return res.json({ created });
    } catch (error) {
      res.status(500).json({ message: "Failed to ensure venue suggestions" });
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
              senderName: message.senderName || 'User',
              // coerce nullable fields to undefined for schema compatibility
              senderAvatar: message.senderAvatar ?? undefined,
              content: message.content,
              type: message.messageType || 'text',
              metadata: message.metadata ?? undefined,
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
