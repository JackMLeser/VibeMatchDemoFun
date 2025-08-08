import { type Group, type InsertGroup, type Match, type InsertMatch, type ChatRoom, type Message, type InsertMessage, type Venue, type InsertVenue } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Groups
  getGroup(id: string): Promise<Group | undefined>;
  getAllGroups(): Promise<Group[]>;
  createGroup(group: InsertGroup): Promise<Group>;
  updateGroup(id: string, updates: Partial<Group>): Promise<Group | undefined>;
  
  // Matches
  getMatch(id: string): Promise<Match | undefined>;
  getMatchesForGroup(groupId: string): Promise<Match[]>;
  createMatch(match: InsertMatch): Promise<Match>;
  updateMatch(id: string, updates: Partial<Match>): Promise<Match | undefined>;
  
  // Chat Rooms
  getChatRoom(id: string): Promise<ChatRoom | undefined>;
  getChatRoomByMatchId(matchId: string): Promise<ChatRoom | undefined>;
  createChatRoom(matchId: string): Promise<ChatRoom>;
  deactivateChatRoom(chatRoomId: string): Promise<ChatRoom | undefined>;
  
  // Messages
  getMessagesForChatRoom(chatRoomId: string): Promise<Message[]>;
  getMessage(id: string): Promise<Message | undefined>;
  createMessage(message: InsertMessage): Promise<Message>;
  updateMessage(id: string, updates: Partial<Message>): Promise<Message | undefined>;
  deleteMessagesForChatRoom(chatRoomId: string): Promise<void>;
  
  // Venues
  getAllVenues(): Promise<Venue[]>;
  getVenuesByVibes(vibes: string[]): Promise<Venue[]>;
  createVenue(venue: InsertVenue): Promise<Venue>;
}

export class MemStorage implements IStorage {
  private groups: Map<string, Group>;
  private matches: Map<string, Match>;
  private chatRooms: Map<string, ChatRoom>;
  private messages: Map<string, Message>;
  private venues: Map<string, Venue>;

  constructor() {
    this.groups = new Map();
    this.matches = new Map();
    this.chatRooms = new Map();
    this.messages = new Map();
    this.venues = new Map();
    this.seedData();
  }

  private seedData() {
    // Seed sample groups
    const sampleGroups: Group[] = [
      {
        id: randomUUID(),
        name: "Coffee Enthusiasts",
        description: "We love exploring local coffee shops and trying new brewing methods. Looking for fellow caffeine addicts to join our weekend coffee tours!",
        memberCount: 4,
        interests: ["Coffee", "Food", "Exploration", "Local Spots", "Weekends"],
        vibe: "Chill",
        lookingFor: ["Other coffee enthusiasts", "Weekend activity groups", "Food exploration partners"],
        imageUrl: "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=400",
        rating: 48,
        isOnline: true,
        location: "Downtown",
        distanceAway: 2,
        members: [
          { id: "1", name: "Alex Johnson", avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&h=100", role: "Admin", bio: "Coffee connoisseur & group founder" },
          { id: "2", name: "Sarah Chen", avatar: "https://images.unsplash.com/photo-1494790108755-2616b612b643?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&h=100", role: "Member", bio: "Barista & latte art enthusiast" },
          { id: "3", name: "Mike Rodriguez", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&h=100", role: "Member", bio: "Home brewing expert" },
          { id: "4", name: "Emma Thompson", avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&h=100", role: "Member", bio: "Coffee shop explorer" }
        ],
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        name: "Adventure Seekers",
        description: "Weekend warriors who love hiking, rock climbing, and outdoor adventures. Always planning the next epic trip!",
        memberCount: 6,
        interests: ["Hiking", "Outdoors", "Adventure", "Fitness", "Travel"],
        vibe: "Energetic",
        lookingFor: ["Outdoor enthusiasts", "Adventure groups", "Fitness partners"],
        imageUrl: "https://images.unsplash.com/photo-1551632811-561732d1e306?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=400",
        rating: 49,
        isOnline: true,
        location: "Northside",
        distanceAway: 6,
        members: [],
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        name: "Creative Collective",
        description: "Artists, designers, and makers who love creating together. From painting nights to DIY workshops, we're always making something beautiful!",
        memberCount: 5,
        interests: ["Art", "Design", "DIY", "Creative", "Workshops"],
        vibe: "Creative",
        lookingFor: ["Creative minds", "Art lovers", "DIY enthusiasts"],
        imageUrl: "https://images.unsplash.com/photo-1542744173-8e7e53415bb0?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=400",
        rating: 47,
        isOnline: false,
        location: "Arts District",
        distanceAway: 3,
        members: [],
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        name: "Board Game Masters",
        description: "Strategic thinkers and casual gamers unite! We meet weekly to play everything from classic board games to modern strategy games.",
        memberCount: 6,
        interests: ["Board Games", "Strategy", "Social", "Games", "Fun"],
        vibe: "Social",
        lookingFor: ["Game enthusiasts", "Strategic thinkers", "Social groups"],
        imageUrl: "https://images.unsplash.com/photo-1606092195730-5d7b9af1efc5?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=400",
        rating: 46,
        isOnline: true,
        location: "Midtown",
        distanceAway: 4,
        members: [],
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        name: "Cooking Squad",
        description: "Food lovers who enjoy cooking together and trying new recipes. From Italian to Asian fusion, we explore all cuisines!",
        memberCount: 5,
        interests: ["Cooking", "Food", "Social", "Recipes", "Culture"],
        vibe: "Social",
        lookingFor: ["Food enthusiasts", "Cooking partners", "Recipe explorers"],
        imageUrl: "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=400",
        rating: 44,
        isOnline: true,
        location: "Food District",
        distanceAway: 3,
        members: [],
        createdAt: new Date(),
      }
    ];

    sampleGroups.forEach(group => this.groups.set(group.id, group));

    // Seed sample venues with real NYC data
    const sampleVenues: Venue[] = [
      {
        id: randomUUID(),
        name: "Le Bain",
        address: "Meatpacking District",
        categories: ["Rooftop Bar", "Club", "Cocktails"],
        rating: 45,
        imageUrl: "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=400",
        description: "Penthouse club with hot tub, rooftop terrace and Hudson River views",
        vibes: ["Social"],
        distance: 0.8,
      },
      {
        id: randomUUID(),
        name: "Bar Snack",
        address: "East Village",
        categories: ["Bar", "Hot Dogs", "Cocktails"],
        rating: 48,
        imageUrl: "https://images.unsplash.com/photo-1566417713940-fe7c737a3579?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=400",
        description: "Trendy new spot with creative frozen cocktails and gourmet hot dogs",
        vibes: ["Chill"],
        distance: 0.4,
      },
      {
        id: randomUUID(),
        name: "Superbueno",
        address: "Lower East Side",
        categories: ["Bar", "Mexican", "Award-winning"],
        rating: 49,
        imageUrl: "https://images.unsplash.com/photo-1551024601-bec78aea704b?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=400",
        description: "World's 50 Best Bar #2 in North America - Mexican-American cocktails",
        vibes: ["Energetic"],
        distance: 0.6,
      },
      {
        id: randomUUID(),
        name: "House of Yes",
        address: "Williamsburg, Brooklyn",
        categories: ["Performance", "Dance", "Themed Parties"],
        rating: 47,
        imageUrl: "https://images.unsplash.com/photo-1518834107812-67b0b7c58434?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=400",
        description: "Eclectic performances and themed dance parties in unique setting",
        vibes: ["Creative"],
        distance: 1.9,
      }
    ];

    sampleVenues.forEach(venue => this.venues.set(venue.id, venue));
  }

  // Groups
  async getGroup(id: string): Promise<Group | undefined> {
    return this.groups.get(id);
  }

  async getAllGroups(): Promise<Group[]> {
    return Array.from(this.groups.values());
  }

  async createGroup(insertGroup: InsertGroup): Promise<Group> {
    const id = randomUUID();
    const group: Group = { 
      ...insertGroup, 
      id, 
      createdAt: new Date(),
      memberCount: insertGroup.memberCount || 1,
      imageUrl: insertGroup.imageUrl || null,
      rating: insertGroup.rating || null,
      isOnline: insertGroup.isOnline || null,
      location: insertGroup.location || null,
      distanceAway: insertGroup.distanceAway || null,
      members: (insertGroup.members as any) || null
    };
    this.groups.set(id, group);
    return group;
  }

  async updateGroup(id: string, updates: Partial<Group>): Promise<Group | undefined> {
    const group = this.groups.get(id);
    if (!group) return undefined;
    const updatedGroup = { ...group, ...updates };
    this.groups.set(id, updatedGroup);
    return updatedGroup;
  }

  // Matches
  async getMatch(id: string): Promise<Match | undefined> {
    return this.matches.get(id);
  }

  async getMatchesForGroup(groupId: string): Promise<Match[]> {
    return Array.from(this.matches.values()).filter(
      match => match.group1Id === groupId || match.group2Id === groupId
    );
  }

  async createMatch(insertMatch: InsertMatch): Promise<Match> {
    const id = randomUUID();
    const match: Match = { 
      ...insertMatch, 
      id, 
      createdAt: new Date(),
      status: insertMatch.status || "pending",
      group1Confirmed: insertMatch.group1Confirmed || null,
      group2Confirmed: insertMatch.group2Confirmed || null
    };
    this.matches.set(id, match);
    return match;
  }

  async updateMatch(id: string, updates: Partial<Match>): Promise<Match | undefined> {
    const match = this.matches.get(id);
    if (!match) return undefined;
    const updatedMatch = { ...match, ...updates };
    this.matches.set(id, updatedMatch);
    return updatedMatch;
  }

  // Chat Rooms
  async getChatRoom(id: string): Promise<ChatRoom | undefined> {
    return this.chatRooms.get(id);
  }

  async getChatRoomByMatchId(matchId: string): Promise<ChatRoom | undefined> {
    // Prefer returning an active chat room; if none active, return undefined
    const rooms = Array.from(this.chatRooms.values()).filter((room) => room.matchId === matchId);
    const active = rooms.find((room) => room.isActive);
    return active ?? undefined;
  }

  async createChatRoom(matchId: string): Promise<ChatRoom> {
    // Idempotent: return existing room for this match if present
    const existing = Array.from(this.chatRooms.values()).find(
      (room) => room.matchId === matchId,
    );
    if (existing) return existing;
    const id = randomUUID();
    const chatRoom: ChatRoom = {
      id,
      matchId,
      isActive: true,
      createdAt: new Date(),
    };
    this.chatRooms.set(id, chatRoom);
    return chatRoom;
  }

  async deactivateChatRoom(chatRoomId: string): Promise<ChatRoom | undefined> {
    const room = this.chatRooms.get(chatRoomId);
    if (!room) return undefined;
    // Deactivate this room and any siblings that share the same matchId (safety for legacy duplicates)
    const targetMatchId = room.matchId;
    for (const [id, r] of Array.from(this.chatRooms.entries())) {
      if (r.matchId === targetMatchId && r.isActive) {
        this.chatRooms.set(id, { ...r, isActive: false } as ChatRoom);
      }
    }
    return this.chatRooms.get(chatRoomId);
  }

  // Messages
  async getMessagesForChatRoom(chatRoomId: string): Promise<Message[]> {
    return Array.from(this.messages.values())
      .filter(message => message.chatRoomId === chatRoomId)
      .sort((a, b) => a.createdAt!.getTime() - b.createdAt!.getTime());
  }

  async getMessage(id: string): Promise<Message | undefined> {
    return this.messages.get(id);
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const id = randomUUID();
    const message: Message = { 
      ...insertMessage, 
      id, 
      createdAt: new Date(),
      senderAvatar: insertMessage.senderAvatar || null,
      type: insertMessage.type || "text",
      metadata: insertMessage.metadata ? {
        venueId: insertMessage.metadata.venueId as string,
        venueName: insertMessage.metadata.venueName as string,
        venueImage: insertMessage.metadata.venueImage as string,
        venueRating: insertMessage.metadata.venueRating as number,
        venueDistance: insertMessage.metadata.venueDistance as number,
        venueType: insertMessage.metadata.venueType as string,
        group1Confirmed: insertMessage.metadata.group1Confirmed as boolean,
        group2Confirmed: insertMessage.metadata.group2Confirmed as boolean,
        confirmedBy: insertMessage.metadata.confirmedBy as string[]
      } : null
    };
    this.messages.set(id, message);
    return message;
  }

  async updateMessage(id: string, updates: Partial<Message>): Promise<Message | undefined> {
    const message = this.messages.get(id);
    if (!message) return undefined;
    const updatedMessage = { ...message, ...updates };
    this.messages.set(id, updatedMessage);
    return updatedMessage;
  }

  async deleteMessagesForChatRoom(chatRoomId: string): Promise<void> {
    for (const [id, message] of Array.from(this.messages.entries())) {
      if (message.chatRoomId === chatRoomId) {
        this.messages.delete(id);
      }
    }
  }

  // Venues
  async getAllVenues(): Promise<Venue[]> {
    return Array.from(this.venues.values());
  }

  async getVenuesByVibes(vibes: string[]): Promise<Venue[]> {
    const pool: Venue[] = Array.from(this.venues.values()).filter((venue) =>
      venue.vibes.some((vibe) => vibes.includes(vibe)),
    );
    // Cycle the list to vary results over time
    const offset = Math.floor(Date.now() / 10000) % Math.max(pool.length, 1);
    return pool.length <= 1 ? pool : [...pool.slice(offset), ...pool.slice(0, offset)];
  }

  async createVenue(insertVenue: InsertVenue): Promise<Venue> {
    const id = randomUUID();
    const venue: Venue = { 
      ...insertVenue, 
      id,
      imageUrl: insertVenue.imageUrl || null,
      rating: insertVenue.rating || null,
      distance: insertVenue.distance || null,
      address: insertVenue.address || null
    };
    this.venues.set(id, venue);
    return venue;
  }
}

export const storage = new MemStorage();
