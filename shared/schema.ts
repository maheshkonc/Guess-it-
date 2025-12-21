import { sql, relations } from "drizzle-orm";
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  boolean,
  serial,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Users table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  googleId: varchar("google_id").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  totalStars: integer("total_stars").default(0),
  isAdmin: boolean("is_admin").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Shows table (anime, movies, TV series)
export const shows = pgTable("shows", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  category: varchar("category", { length: 50 }).notNull(), // anime, movie, tv_series
  description: text("description"),
  imageUrl: varchar("image_url", { length: 500 }),
  totalQuestions: integer("total_questions").default(0),
  malId: integer("mal_id"), // MyAnimeList ID for fetching accurate data (anime)
  tmdbId: integer("tmdb_id"), // TMDB ID for movies and TV series
  createdAt: timestamp("created_at").defaultNow(),
});

// Questions table
export const questions = pgTable("questions", {
  id: serial("id").primaryKey(),
  showId: integer("show_id").notNull().references(() => shows.id),
  starLevel: integer("star_level").notNull(), // 1-10
  questionText: text("question_text").notNull(),
  options: jsonb("options").notNull(), // array of 4 options
  correctAnswer: integer("correct_answer").notNull(), // index 0-3
  isBossQuestion: boolean("is_boss_question").default(false),
  imageUrl: varchar("image_url", { length: 500 }),
  createdAt: timestamp("created_at").defaultNow(),
});

// User progress for each show
export const userProgress = pgTable("user_progress", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  showId: integer("show_id").notNull().references(() => shows.id),
  currentStarLevel: integer("current_star_level").default(1),
  questionsAnsweredCorrectly: integer("questions_answered_correctly").default(0),
  bossDefeated: boolean("boss_defeated").default(false),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Badges table
export const badges = pgTable("badges", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  iconName: varchar("icon_name", { length: 50 }).notNull(),
  rarity: varchar("rarity", { length: 20 }).default("bronze"), // bronze, silver, gold
  title: varchar("title", { length: 100 }), // Special title granted by this badge
  requirement: jsonb("requirement"), // e.g., { type: "star_level", showId: 1, level: 5 }
  createdAt: timestamp("created_at").defaultNow(),
});

// User badges (earned)
export const userBadges = pgTable("user_badges", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  badgeId: integer("badge_id").notNull().references(() => badges.id),
  earnedAt: timestamp("earned_at").defaultNow(),
});

// Friendships table
export const friendships = pgTable("friendships", {
  id: serial("id").primaryKey(),
  senderId: varchar("sender_id").notNull().references(() => users.id),
  receiverId: varchar("receiver_id").notNull().references(() => users.id),
  status: varchar("status", { length: 20 }).notNull().default("pending"), // pending, accepted, rejected
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Quiz sessions (for tracking current quiz attempts)
export const quizSessions = pgTable("quiz_sessions", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  showId: integer("show_id").notNull().references(() => shows.id),
  starLevel: integer("star_level").notNull(),
  currentQuestionIndex: integer("current_question_index").default(0),
  correctAnswers: integer("correct_answers").default(0),
  totalQuestions: integer("total_questions").default(5),
  isComplete: boolean("is_complete").default(false),
  isBossRound: boolean("is_boss_round").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

// Quotes table for "Who Said What" game
export const quotes = pgTable("quotes", {
  id: serial("id").primaryKey(),
  showId: integer("show_id").notNull().references(() => shows.id),
  quoteText: text("quote_text").notNull(),
  characterName: varchar("character_name", { length: 255 }).notNull(),
  wrongOptions: jsonb("wrong_options").notNull(), // array of 3 wrong character names
  difficulty: integer("difficulty").notNull().default(1), // 1-10 matching star levels
  episodeReference: varchar("episode_reference", { length: 255 }), // optional context
  createdAt: timestamp("created_at").defaultNow(),
});

// Quote game sessions for tracking progress
export const quoteGameSessions = pgTable("quote_game_sessions", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  showId: integer("show_id").notNull().references(() => shows.id),
  difficulty: integer("difficulty").notNull().default(1),
  currentQuoteIndex: integer("current_quote_index").default(0),
  correctAnswers: integer("correct_answers").default(0),
  totalQuotes: integer("total_quotes").default(10),
  isComplete: boolean("is_complete").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

// Activities table for achievement sharing
export const activities = pgTable("activities", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  type: varchar("type", { length: 50 }).notNull(), // badge_earned, level_up, quiz_complete
  badgeId: integer("badge_id").references(() => badges.id),
  showId: integer("show_id").references(() => shows.id),
  starLevel: integer("star_level"),
  message: text("message"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  progress: many(userProgress),
  badges: many(userBadges),
  quizSessions: many(quizSessions),
}));

export const showsRelations = relations(shows, ({ many }) => ({
  questions: many(questions),
  userProgress: many(userProgress),
}));

export const questionsRelations = relations(questions, ({ one }) => ({
  show: one(shows, {
    fields: [questions.showId],
    references: [shows.id],
  }),
}));

export const userProgressRelations = relations(userProgress, ({ one }) => ({
  user: one(users, {
    fields: [userProgress.userId],
    references: [users.id],
  }),
  show: one(shows, {
    fields: [userProgress.showId],
    references: [shows.id],
  }),
}));

export const badgesRelations = relations(badges, ({ many }) => ({
  userBadges: many(userBadges),
}));

export const userBadgesRelations = relations(userBadges, ({ one }) => ({
  user: one(users, {
    fields: [userBadges.userId],
    references: [users.id],
  }),
  badge: one(badges, {
    fields: [userBadges.badgeId],
    references: [badges.id],
  }),
}));

export const friendshipsRelations = relations(friendships, ({ one }) => ({
  sender: one(users, {
    fields: [friendships.senderId],
    references: [users.id],
  }),
  receiver: one(users, {
    fields: [friendships.receiverId],
    references: [users.id],
  }),
}));

export const quizSessionsRelations = relations(quizSessions, ({ one }) => ({
  user: one(users, {
    fields: [quizSessions.userId],
    references: [users.id],
  }),
  show: one(shows, {
    fields: [quizSessions.showId],
    references: [shows.id],
  }),
}));

export const activitiesRelations = relations(activities, ({ one }) => ({
  user: one(users, {
    fields: [activities.userId],
    references: [users.id],
  }),
  badge: one(badges, {
    fields: [activities.badgeId],
    references: [badges.id],
  }),
  show: one(shows, {
    fields: [activities.showId],
    references: [shows.id],
  }),
}));

export const quotesRelations = relations(quotes, ({ one }) => ({
  show: one(shows, {
    fields: [quotes.showId],
    references: [shows.id],
  }),
}));

export const quoteGameSessionsRelations = relations(quoteGameSessions, ({ one }) => ({
  user: one(users, {
    fields: [quoteGameSessions.userId],
    references: [users.id],
  }),
  show: one(shows, {
    fields: [quoteGameSessions.showId],
    references: [shows.id],
  }),
}));

// Mind reading sessions table for tracking game sessions
export const mindReadingSessions = pgTable("mind_reading_sessions", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id),
  category: varchar("category", { length: 50 }).notNull(), // character, animal, object
  questionHistory: jsonb("question_history").notNull(), // array of {question, answer}
  aiGuess: varchar("ai_guess", { length: 500 }),
  wasCorrect: boolean("was_correct"),
  questionCount: integer("question_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

// Mind reading feedback for learning
export const mindReadingFeedback = pgTable("mind_reading_feedback", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").references(() => mindReadingSessions.id),
  actualAnswer: varchar("actual_answer", { length: 500 }).notNull(),
  category: varchar("category", { length: 50 }).notNull(),
  questionHistory: jsonb("question_history").notNull(),
  aiGuess: varchar("ai_guess", { length: 500 }),
  signature: varchar("signature", { length: 255 }), // hash of early Q&A for similarity matching
  createdAt: timestamp("created_at").defaultNow(),
});

export const mindReadingSessionsRelations = relations(mindReadingSessions, ({ one, many }) => ({
  user: one(users, {
    fields: [mindReadingSessions.userId],
    references: [users.id],
  }),
  feedback: many(mindReadingFeedback),
}));

export const mindReadingFeedbackRelations = relations(mindReadingFeedback, ({ one }) => ({
  session: one(mindReadingSessions, {
    fields: [mindReadingFeedback.sessionId],
    references: [mindReadingSessions.id],
  }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  createdAt: true,
  updatedAt: true,
});

export const insertShowSchema = createInsertSchema(shows).omit({
  id: true,
  createdAt: true,
});

export const insertQuestionSchema = createInsertSchema(questions).omit({
  id: true,
  createdAt: true,
});

export const insertUserProgressSchema = createInsertSchema(userProgress).omit({
  id: true,
  updatedAt: true,
});

export const insertBadgeSchema = createInsertSchema(badges).omit({
  id: true,
  createdAt: true,
});

export const insertUserBadgeSchema = createInsertSchema(userBadges).omit({
  id: true,
  earnedAt: true,
});

export const insertQuizSessionSchema = createInsertSchema(quizSessions).omit({
  id: true,
  createdAt: true,
  completedAt: true,
});

export const insertFriendshipSchema = createInsertSchema(friendships).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertActivitySchema = createInsertSchema(activities).omit({
  id: true,
  createdAt: true,
});

export const insertQuoteSchema = createInsertSchema(quotes).omit({
  id: true,
  createdAt: true,
});

export const insertQuoteGameSessionSchema = createInsertSchema(quoteGameSessions).omit({
  id: true,
  createdAt: true,
  completedAt: true,
});

export const insertMindReadingSessionSchema = createInsertSchema(mindReadingSessions).omit({
  id: true,
  createdAt: true,
  completedAt: true,
});

export const insertMindReadingFeedbackSchema = createInsertSchema(mindReadingFeedback).omit({
  id: true,
  createdAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type Show = typeof shows.$inferSelect;
export type InsertShow = z.infer<typeof insertShowSchema>;
export type Question = typeof questions.$inferSelect;
export type InsertQuestion = z.infer<typeof insertQuestionSchema>;
export type UserProgress = typeof userProgress.$inferSelect;
export type InsertUserProgress = z.infer<typeof insertUserProgressSchema>;
export type Badge = typeof badges.$inferSelect;
export type InsertBadge = z.infer<typeof insertBadgeSchema>;
export type UserBadge = typeof userBadges.$inferSelect;
export type InsertUserBadge = z.infer<typeof insertUserBadgeSchema>;
export type QuizSession = typeof quizSessions.$inferSelect;
export type InsertQuizSession = z.infer<typeof insertQuizSessionSchema>;
export type Friendship = typeof friendships.$inferSelect;
export type InsertFriendship = z.infer<typeof insertFriendshipSchema>;
export type Activity = typeof activities.$inferSelect;
export type InsertActivity = z.infer<typeof insertActivitySchema>;
export type Quote = typeof quotes.$inferSelect;
export type InsertQuote = z.infer<typeof insertQuoteSchema>;
export type QuoteGameSession = typeof quoteGameSessions.$inferSelect;
export type InsertQuoteGameSession = z.infer<typeof insertQuoteGameSessionSchema>;
export type MindReadingSession = typeof mindReadingSessions.$inferSelect;
export type InsertMindReadingSession = z.infer<typeof insertMindReadingSessionSchema>;
export type MindReadingFeedback = typeof mindReadingFeedback.$inferSelect;
export type InsertMindReadingFeedback = z.infer<typeof insertMindReadingFeedbackSchema>;
