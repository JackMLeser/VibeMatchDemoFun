import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, jsonb, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const groups = pgTable("groups", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description").notNull(),
  memberCount: integer("member_count").notNull().default(1),
  interests: text("interests").array().notNull(),
  vibe: text("vibe").notNull(),
  lookingFor: text("looking_for").array().notNull(),
  imageUrl: text("image_url"),
  rating: integer("rating").default(50), // 0-100 scale
  isOnline: boolean("is_online").default(false),
  location: text("location"),
  distanceAway: integer("distance_away"), // in miles
  members: jsonb("members").$type<Array<{
    id: string;
    name: string;
    avatar: string;
    role: string;
    bio?: string;
  }>>().default([]),
  createdAt: timestamp("created_at").defaultNow(),
});

export const matches = pgTable("matches", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  group1Id: varchar("group1_id").notNull().references(() => groups.id),
  group2Id: varchar("group2_id").notNull().references(() => groups.id),
  compatibilityScore: integer("compatibility_score").notNull(),
  status: text("status").notNull().default("pending"), // pending, confirmed, rejected
  group1Confirmed: boolean("group1_confirmed").default(false),
  group2Confirmed: boolean("group2_confirmed").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const chatRooms = pgTable("chat_rooms", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  matchId: varchar("match_id").notNull().references(() => matches.id),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const messages = pgTable("messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  chatRoomId: varchar("chat_room_id").notNull().references(() => chatRooms.id),
  groupId: varchar("group_id").notNull().references(() => groups.id),
  senderName: text("sender_name").notNull(),
  senderAvatar: text("sender_avatar"),
  content: text("content").notNull(),
  type: text("type").default("text"), // text, venue_suggestion, system
  metadata: jsonb("metadata").$type<{
    venueId?: string;
    venueName?: string;
    venueImage?: string;
    venueRating?: number;
    venueDistance?: number;
    venueType?: string;
    group1Confirmed?: boolean;
    group2Confirmed?: boolean;
    confirmedBy?: string[];
  }>(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const venues = pgTable("venues", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description").notNull(),
  imageUrl: text("image_url"),
  rating: integer("rating").default(45), // 0-50 scale for 5 stars
  distance: integer("distance"), // in miles
  vibes: text("vibes").array().notNull(),
  categories: text("categories").array().notNull(),
  address: text("address"),
});

export const insertGroupSchema = createInsertSchema(groups).omit({
  id: true,
  createdAt: true,
});

export const insertMatchSchema = createInsertSchema(matches).omit({
  id: true,
  createdAt: true,
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
});

export const insertVenueSchema = createInsertSchema(venues).omit({
  id: true,
});

export type Group = typeof groups.$inferSelect;
export type InsertGroup = z.infer<typeof insertGroupSchema>;
export type Match = typeof matches.$inferSelect;
export type InsertMatch = z.infer<typeof insertMatchSchema>;
export type ChatRoom = typeof chatRooms.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Venue = typeof venues.$inferSelect;
export type InsertVenue = z.infer<typeof insertVenueSchema>;
