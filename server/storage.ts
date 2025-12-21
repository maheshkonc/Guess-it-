import {
  users,
  shows,
  questions,
  userProgress,
  badges,
  userBadges,
  quizSessions,
  friendships,
  activities,
  quotes,
  quoteGameSessions,
  mindReadingSessions,
  mindReadingFeedback,
  type User,
  type UpsertUser,
  type Show,
  type InsertShow,
  type Question,
  type InsertQuestion,
  type UserProgress,
  type InsertUserProgress,
  type Badge,
  type InsertBadge,
  type UserBadge,
  type InsertUserBadge,
  type QuizSession,
  type InsertQuizSession,
  type Friendship,
  type InsertFriendship,
  type Activity,
  type InsertActivity,
  type Quote,
  type InsertQuote,
  type QuoteGameSession,
  type InsertQuoteGameSession,
  type MindReadingSession,
  type InsertMindReadingSession,
  type MindReadingFeedback,
  type InsertMindReadingFeedback,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql, or, ilike } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserTotalStars(userId: string, stars: number): Promise<void>;
  getLeaderboard(limit?: number): Promise<User[]>;
  getAllUsers(): Promise<User[]>;
  updateUserAdmin(userId: string, isAdmin: boolean): Promise<User | undefined>;
  getUserByGoogleId(googleId: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  updateUserGoogleId(userId: string, googleId: string): Promise<User | undefined>;

  getAllShows(): Promise<Show[]>;
  getShow(id: number): Promise<Show | undefined>;
  createShow(show: InsertShow): Promise<Show>;
  updateShow(id: number, data: Partial<Show>): Promise<Show | undefined>;
  deleteShow(id: number): Promise<boolean>;

  getQuestionsByShowAndLevel(showId: number, level: number): Promise<Question[]>;
  getAllQuestionsByShow(showId: number): Promise<Question[]>;
  getQuestion(id: number): Promise<Question | undefined>;
  createQuestion(question: InsertQuestion): Promise<Question>;
  updateQuestion(id: number, data: Partial<Question>): Promise<Question | undefined>;
  deleteQuestion(id: number): Promise<boolean>;
  deleteQuestionsByShow(showId: number): Promise<number>;
  getQuestionCountByShow(showId: number): Promise<number>;

  getUserProgress(userId: string): Promise<UserProgress[]>;
  getUserProgressForShow(userId: string, showId: number): Promise<UserProgress | undefined>;
  getUserProgressDetailed(userId: string): Promise<(UserProgress & { show: Show })[]>;
  createUserProgress(progress: InsertUserProgress): Promise<UserProgress>;
  updateUserProgress(userId: string, showId: number, data: Partial<UserProgress>): Promise<UserProgress | undefined>;

  getAllBadges(): Promise<Badge[]>;
  getBadge(id: number): Promise<Badge | undefined>;
  createBadge(badge: InsertBadge): Promise<Badge>;
  updateBadge(id: number, data: Partial<Badge>): Promise<Badge | undefined>;
  deleteBadge(id: number): Promise<boolean>;

  getUserBadges(userId: string): Promise<(UserBadge & { badge: Badge })[]>;
  awardBadge(userId: string, badgeId: number): Promise<UserBadge>;
  hasUserBadge(userId: string, badgeId: number): Promise<boolean>;

  createQuizSession(session: InsertQuizSession): Promise<QuizSession>;
  getActiveQuizSession(userId: string, showId: number, level: number): Promise<QuizSession | undefined>;
  updateQuizSession(sessionId: number, data: Partial<QuizSession>): Promise<QuizSession | undefined>;
  completeQuizSession(sessionId: number): Promise<QuizSession | undefined>;

  // Friendship methods
  sendFriendRequest(senderId: string, receiverId: string): Promise<Friendship>;
  getFriendRequests(userId: string): Promise<(Friendship & { sender: User })[]>;
  getFriends(userId: string): Promise<User[]>;
  getFriendship(userId1: string, userId2: string): Promise<Friendship | undefined>;
  updateFriendshipStatus(id: number, status: string): Promise<Friendship | undefined>;
  deleteFriendship(id: number): Promise<boolean>;
  searchUsers(query: string, excludeUserId: string): Promise<User[]>;
  getFriendsLeaderboard(userId: string): Promise<User[]>;

  // Activity methods
  createActivity(activity: InsertActivity): Promise<Activity>;
  getUserActivities(userId: string, limit?: number): Promise<(Activity & { user: User; badge?: Badge; show?: Show })[]>;
  getFriendsActivities(userId: string, limit?: number): Promise<(Activity & { user: User; badge?: Badge; show?: Show })[]>;

  // Quote game methods
  createQuote(quote: InsertQuote): Promise<Quote>;
  getQuotesByShow(showId: number): Promise<Quote[]>;
  getQuotesByShowAndDifficulty(showId: number, difficulty: number): Promise<Quote[]>;
  getRandomQuotesForGame(showId: number, difficulty: number, count: number): Promise<Quote[]>;
  getRandomQuotesFromAnyShow(count: number, category?: "anime" | "tv-movies"): Promise<Quote[]>;
  getQuoteCountByShow(showId: number): Promise<number>;
  getAllQuoteCounts(): Promise<{ showId: number; count: number }[]>;
  deleteQuotesByShow(showId: number): Promise<number>;
  createQuoteGameSession(session: InsertQuoteGameSession): Promise<QuoteGameSession>;
  getActiveQuoteGameSession(userId: string, showId: number, difficulty: number): Promise<QuoteGameSession | undefined>;
  updateQuoteGameSession(sessionId: number, data: Partial<QuoteGameSession>): Promise<QuoteGameSession | undefined>;
  completeQuoteGameSession(sessionId: number): Promise<QuoteGameSession | undefined>;

  // Mind reading methods
  createMindReadingSession(session: InsertMindReadingSession): Promise<MindReadingSession>;
  updateMindReadingSession(sessionId: number, data: Partial<MindReadingSession>): Promise<MindReadingSession | undefined>;
  createMindReadingFeedback(feedback: InsertMindReadingFeedback): Promise<MindReadingFeedback>;
  getSimilarFeedback(category: string, signature: string, limit?: number): Promise<MindReadingFeedback[]>;
  getFeedbackByCategory(category: string, limit?: number): Promise<MindReadingFeedback[]>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const existingUsers = await db.select({ count: sql<number>`count(*)` }).from(users);
    const isFirstUser = Number(existingUsers[0].count) === 0;

    const [user] = await db
      .insert(users)
      .values({
        ...userData,
        isAdmin: isFirstUser ? true : undefined,
      })
      .onConflictDoUpdate({
        target: users.id,
        set: {
          email: userData.email,
          firstName: userData.firstName,
          lastName: userData.lastName,
          profileImageUrl: userData.profileImageUrl,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUserTotalStars(userId: string, stars: number): Promise<void> {
    await db
      .update(users)
      .set({ totalStars: stars, updatedAt: new Date() })
      .where(eq(users.id, userId));
  }

  async getLeaderboard(limit: number = 50): Promise<User[]> {
    return await db
      .select()
      .from(users)
      .orderBy(desc(users.totalStars))
      .limit(limit);
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.createdAt));
  }

  async updateUserAdmin(userId: string, isAdmin: boolean): Promise<User | undefined> {
    const [updated] = await db
      .update(users)
      .set({ isAdmin, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return updated;
  }

  async getUserByGoogleId(googleId: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.googleId, googleId));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async updateUserGoogleId(userId: string, googleId: string): Promise<User | undefined> {
    const [updated] = await db
      .update(users)
      .set({ googleId, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return updated;
  }

  async getAllShows(): Promise<Show[]> {
    return await db.select().from(shows);
  }

  async getShow(id: number): Promise<Show | undefined> {
    const [show] = await db.select().from(shows).where(eq(shows.id, id));
    return show;
  }

  async createShow(show: InsertShow): Promise<Show> {
    const [newShow] = await db.insert(shows).values(show).returning();
    return newShow;
  }

  async updateShow(id: number, data: Partial<Show>): Promise<Show | undefined> {
    const [updated] = await db
      .update(shows)
      .set(data)
      .where(eq(shows.id, id))
      .returning();
    return updated;
  }

  async deleteShow(id: number): Promise<boolean> {
    await db.delete(questions).where(eq(questions.showId, id));
    await db.delete(userProgress).where(eq(userProgress.showId, id));
    await db.delete(quizSessions).where(eq(quizSessions.showId, id));
    const result = await db.delete(shows).where(eq(shows.id, id)).returning();
    return result.length > 0;
  }

  async getQuestionsByShowAndLevel(showId: number, level: number): Promise<Question[]> {
    return await db
      .select()
      .from(questions)
      .where(and(eq(questions.showId, showId), eq(questions.starLevel, level)));
  }

  async createQuestion(question: InsertQuestion): Promise<Question> {
    const [newQuestion] = await db.insert(questions).values(question).returning();
    return newQuestion;
  }

  async getAllQuestionsByShow(showId: number): Promise<Question[]> {
    return await db
      .select()
      .from(questions)
      .where(eq(questions.showId, showId))
      .orderBy(questions.starLevel);
  }

  async getQuestion(id: number): Promise<Question | undefined> {
    const [question] = await db.select().from(questions).where(eq(questions.id, id));
    return question;
  }

  async updateQuestion(id: number, data: Partial<Question>): Promise<Question | undefined> {
    const [updated] = await db
      .update(questions)
      .set(data)
      .where(eq(questions.id, id))
      .returning();
    return updated;
  }

  async deleteQuestion(id: number): Promise<boolean> {
    const result = await db.delete(questions).where(eq(questions.id, id)).returning();
    return result.length > 0;
  }

  async deleteQuestionsByShow(showId: number): Promise<number> {
    const result = await db.delete(questions).where(eq(questions.showId, showId)).returning();
    return result.length;
  }

  async getQuestionCountByShow(showId: number): Promise<number> {
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(questions)
      .where(eq(questions.showId, showId));
    return Number(result[0]?.count || 0);
  }

  async getUserProgress(userId: string): Promise<UserProgress[]> {
    return await db
      .select()
      .from(userProgress)
      .where(eq(userProgress.userId, userId));
  }

  async getUserProgressForShow(userId: string, showId: number): Promise<UserProgress | undefined> {
    const [progress] = await db
      .select()
      .from(userProgress)
      .where(and(eq(userProgress.userId, userId), eq(userProgress.showId, showId)));
    return progress;
  }

  async getUserProgressDetailed(userId: string): Promise<(UserProgress & { show: Show })[]> {
    const result = await db
      .select({
        progress: userProgress,
        show: shows,
      })
      .from(userProgress)
      .innerJoin(shows, eq(userProgress.showId, shows.id))
      .where(eq(userProgress.userId, userId));

    return result.map((r) => ({
      ...r.progress,
      show: r.show,
    }));
  }

  async createUserProgress(progress: InsertUserProgress): Promise<UserProgress> {
    const [newProgress] = await db.insert(userProgress).values(progress).returning();
    return newProgress;
  }

  async updateUserProgress(
    userId: string,
    showId: number,
    data: Partial<UserProgress>
  ): Promise<UserProgress | undefined> {
    const [updated] = await db
      .update(userProgress)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(userProgress.userId, userId), eq(userProgress.showId, showId)))
      .returning();
    return updated;
  }

  async getAllBadges(): Promise<Badge[]> {
    return await db.select().from(badges);
  }

  async getBadge(id: number): Promise<Badge | undefined> {
    const [badge] = await db.select().from(badges).where(eq(badges.id, id));
    return badge;
  }

  async createBadge(badge: InsertBadge): Promise<Badge> {
    const [newBadge] = await db.insert(badges).values(badge).returning();
    return newBadge;
  }

  async updateBadge(id: number, data: Partial<Badge>): Promise<Badge | undefined> {
    const [updated] = await db
      .update(badges)
      .set(data)
      .where(eq(badges.id, id))
      .returning();
    return updated;
  }

  async deleteBadge(id: number): Promise<boolean> {
    await db.delete(userBadges).where(eq(userBadges.badgeId, id));
    const result = await db.delete(badges).where(eq(badges.id, id)).returning();
    return result.length > 0;
  }

  async getUserBadges(userId: string): Promise<(UserBadge & { badge: Badge })[]> {
    const result = await db
      .select({
        userBadge: userBadges,
        badge: badges,
      })
      .from(userBadges)
      .innerJoin(badges, eq(userBadges.badgeId, badges.id))
      .where(eq(userBadges.userId, userId));

    return result.map((r) => ({
      ...r.userBadge,
      badge: r.badge,
    }));
  }

  async awardBadge(userId: string, badgeId: number): Promise<UserBadge> {
    const [newBadge] = await db
      .insert(userBadges)
      .values({ userId, badgeId })
      .returning();
    return newBadge;
  }

  async hasUserBadge(userId: string, badgeId: number): Promise<boolean> {
    const [existing] = await db
      .select()
      .from(userBadges)
      .where(and(eq(userBadges.userId, userId), eq(userBadges.badgeId, badgeId)));
    return !!existing;
  }

  async createQuizSession(session: InsertQuizSession): Promise<QuizSession> {
    const [newSession] = await db.insert(quizSessions).values(session).returning();
    return newSession;
  }

  async getActiveQuizSession(
    userId: string,
    showId: number,
    level: number
  ): Promise<QuizSession | undefined> {
    const [session] = await db
      .select()
      .from(quizSessions)
      .where(
        and(
          eq(quizSessions.userId, userId),
          eq(quizSessions.showId, showId),
          eq(quizSessions.starLevel, level),
          eq(quizSessions.isComplete, false)
        )
      );
    return session;
  }

  async updateQuizSession(
    sessionId: number,
    data: Partial<QuizSession>
  ): Promise<QuizSession | undefined> {
    const [updated] = await db
      .update(quizSessions)
      .set(data)
      .where(eq(quizSessions.id, sessionId))
      .returning();
    return updated;
  }

  async completeQuizSession(sessionId: number): Promise<QuizSession | undefined> {
    const [updated] = await db
      .update(quizSessions)
      .set({ isComplete: true, completedAt: new Date() })
      .where(eq(quizSessions.id, sessionId))
      .returning();
    return updated;
  }

  // Friendship methods
  async sendFriendRequest(senderId: string, receiverId: string): Promise<Friendship> {
    const [friendship] = await db
      .insert(friendships)
      .values({ senderId, receiverId, status: "pending" })
      .returning();
    return friendship;
  }

  async getFriendRequests(userId: string): Promise<(Friendship & { sender: User })[]> {
    const result = await db
      .select({
        friendship: friendships,
        sender: users,
      })
      .from(friendships)
      .innerJoin(users, eq(friendships.senderId, users.id))
      .where(and(eq(friendships.receiverId, userId), eq(friendships.status, "pending")));

    return result.map((r) => ({
      ...r.friendship,
      sender: r.sender,
    }));
  }

  async getFriends(userId: string): Promise<User[]> {
    const sentFriendships = await db
      .select({ user: users })
      .from(friendships)
      .innerJoin(users, eq(friendships.receiverId, users.id))
      .where(and(eq(friendships.senderId, userId), eq(friendships.status, "accepted")));

    const receivedFriendships = await db
      .select({ user: users })
      .from(friendships)
      .innerJoin(users, eq(friendships.senderId, users.id))
      .where(and(eq(friendships.receiverId, userId), eq(friendships.status, "accepted")));

    return [...sentFriendships.map((r) => r.user), ...receivedFriendships.map((r) => r.user)];
  }

  async getFriendship(userId1: string, userId2: string): Promise<Friendship | undefined> {
    const [friendship] = await db
      .select()
      .from(friendships)
      .where(
        or(
          and(eq(friendships.senderId, userId1), eq(friendships.receiverId, userId2)),
          and(eq(friendships.senderId, userId2), eq(friendships.receiverId, userId1))
        )
      );
    return friendship;
  }

  async updateFriendshipStatus(id: number, status: string): Promise<Friendship | undefined> {
    const [updated] = await db
      .update(friendships)
      .set({ status, updatedAt: new Date() })
      .where(eq(friendships.id, id))
      .returning();
    return updated;
  }

  async deleteFriendship(id: number): Promise<boolean> {
    const result = await db.delete(friendships).where(eq(friendships.id, id)).returning();
    return result.length > 0;
  }

  async searchUsers(query: string, excludeUserId: string): Promise<User[]> {
    const searchPattern = `%${query}%`;
    return db
      .select()
      .from(users)
      .where(
        and(
          or(
            ilike(users.email, searchPattern),
            ilike(users.firstName, searchPattern),
            ilike(users.lastName, searchPattern)
          ),
          sql`${users.id} != ${excludeUserId}`
        )
      )
      .limit(20);
  }

  async getFriendsLeaderboard(userId: string): Promise<User[]> {
    const friends = await this.getFriends(userId);
    const currentUser = await this.getUser(userId);
    const allUsers = currentUser ? [currentUser, ...friends] : friends;
    return allUsers.sort((a, b) => (b.totalStars || 0) - (a.totalStars || 0));
  }

  async createActivity(activity: InsertActivity): Promise<Activity> {
    const [created] = await db.insert(activities).values(activity).returning();
    return created;
  }

  async getUserActivities(userId: string, limit: number = 20): Promise<(Activity & { user: User; badge?: Badge; show?: Show })[]> {
    const results = await db
      .select()
      .from(activities)
      .leftJoin(users, eq(activities.userId, users.id))
      .leftJoin(badges, eq(activities.badgeId, badges.id))
      .leftJoin(shows, eq(activities.showId, shows.id))
      .where(eq(activities.userId, userId))
      .orderBy(desc(activities.createdAt))
      .limit(limit);

    return results.map((r) => ({
      ...r.activities,
      user: r.users!,
      badge: r.badges || undefined,
      show: r.shows || undefined,
    }));
  }

  async getFriendsActivities(userId: string, limit: number = 50): Promise<(Activity & { user: User; badge?: Badge; show?: Show })[]> {
    const friends = await this.getFriends(userId);
    const friendIds = friends.map((f) => f.id);

    if (friendIds.length === 0) return [];

    const results = await db
      .select()
      .from(activities)
      .leftJoin(users, eq(activities.userId, users.id))
      .leftJoin(badges, eq(activities.badgeId, badges.id))
      .leftJoin(shows, eq(activities.showId, shows.id))
      .where(sql`${activities.userId} IN (${sql.join(friendIds.map(id => sql`${id}`), sql`, `)})`)
      .orderBy(desc(activities.createdAt))
      .limit(limit);

    return results.map((r) => ({
      ...r.activities,
      user: r.users!,
      badge: r.badges || undefined,
      show: r.shows || undefined,
    }));
  }

  // Quote game methods
  async createQuote(quote: InsertQuote): Promise<Quote> {
    const [newQuote] = await db.insert(quotes).values(quote).returning();
    return newQuote;
  }

  async getQuotesByShow(showId: number): Promise<Quote[]> {
    return await db.select().from(quotes).where(eq(quotes.showId, showId));
  }

  async getQuotesByShowAndDifficulty(showId: number, difficulty: number): Promise<Quote[]> {
    return await db
      .select()
      .from(quotes)
      .where(and(eq(quotes.showId, showId), eq(quotes.difficulty, difficulty)));
  }

  async getRandomQuotesForGame(showId: number, difficulty: number, count: number): Promise<Quote[]> {
    return await db
      .select()
      .from(quotes)
      .where(and(eq(quotes.showId, showId), eq(quotes.difficulty, difficulty)))
      .orderBy(sql`RANDOM()`)
      .limit(count);
  }

  async getRandomQuotesFromAnyShow(count: number, category?: "anime" | "tv-movies"): Promise<Quote[]> {
    if (!category) {
      return await db
        .select()
        .from(quotes)
        .orderBy(sql`RANDOM()`)
        .limit(count);
    }

    // Filter by category through shows table
    const categoryFilter = category === "anime"
      ? eq(shows.category, "anime")
      : or(eq(shows.category, "movie"), eq(shows.category, "tv_series"));

    const result = await db
      .select({
        id: quotes.id,
        showId: quotes.showId,
        quoteText: quotes.quoteText,
        characterName: quotes.characterName,
        wrongOptions: quotes.wrongOptions,
        difficulty: quotes.difficulty,
        episodeReference: quotes.episodeReference,
        createdAt: quotes.createdAt,
      })
      .from(quotes)
      .innerJoin(shows, eq(quotes.showId, shows.id))
      .where(categoryFilter!)
      .orderBy(sql`RANDOM()`)
      .limit(count);

    return result;
  }

  async getQuoteCountByShow(showId: number): Promise<number> {
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(quotes)
      .where(eq(quotes.showId, showId));
    return Number(result[0]?.count || 0);
  }

  async getAllQuoteCounts(): Promise<{ showId: number; count: number }[]> {
    const result = await db
      .select({
        showId: quotes.showId,
        count: sql<number>`count(*)`,
      })
      .from(quotes)
      .groupBy(quotes.showId);
    return result.map((r) => ({ showId: r.showId, count: Number(r.count) }));
  }

  async deleteQuotesByShow(showId: number): Promise<number> {
    const result = await db.delete(quotes).where(eq(quotes.showId, showId)).returning();
    return result.length;
  }

  async createQuoteGameSession(session: InsertQuoteGameSession): Promise<QuoteGameSession> {
    const [newSession] = await db.insert(quoteGameSessions).values(session).returning();
    return newSession;
  }

  async getActiveQuoteGameSession(userId: string, showId: number, difficulty: number): Promise<QuoteGameSession | undefined> {
    const [session] = await db
      .select()
      .from(quoteGameSessions)
      .where(
        and(
          eq(quoteGameSessions.userId, userId),
          eq(quoteGameSessions.showId, showId),
          eq(quoteGameSessions.difficulty, difficulty),
          eq(quoteGameSessions.isComplete, false)
        )
      );
    return session;
  }

  async updateQuoteGameSession(sessionId: number, data: Partial<QuoteGameSession>): Promise<QuoteGameSession | undefined> {
    const [updated] = await db
      .update(quoteGameSessions)
      .set(data)
      .where(eq(quoteGameSessions.id, sessionId))
      .returning();
    return updated;
  }

  async completeQuoteGameSession(sessionId: number): Promise<QuoteGameSession | undefined> {
    const [updated] = await db
      .update(quoteGameSessions)
      .set({ isComplete: true, completedAt: new Date() })
      .where(eq(quoteGameSessions.id, sessionId))
      .returning();
    return updated;
  }

  // Mind reading methods
  async createMindReadingSession(session: InsertMindReadingSession): Promise<MindReadingSession> {
    const [newSession] = await db.insert(mindReadingSessions).values(session).returning();
    return newSession;
  }

  async updateMindReadingSession(sessionId: number, data: Partial<MindReadingSession>): Promise<MindReadingSession | undefined> {
    const [updated] = await db
      .update(mindReadingSessions)
      .set({ ...data, completedAt: new Date() })
      .where(eq(mindReadingSessions.id, sessionId))
      .returning();
    return updated;
  }

  async createMindReadingFeedback(feedback: InsertMindReadingFeedback): Promise<MindReadingFeedback> {
    const [newFeedback] = await db.insert(mindReadingFeedback).values(feedback).returning();
    return newFeedback;
  }

  async getSimilarFeedback(category: string, signature: string, limit: number = 5): Promise<MindReadingFeedback[]> {
    return await db
      .select()
      .from(mindReadingFeedback)
      .where(and(eq(mindReadingFeedback.category, category), eq(mindReadingFeedback.signature, signature)))
      .orderBy(desc(mindReadingFeedback.createdAt))
      .limit(limit);
  }

  async getFeedbackByCategory(category: string, limit: number = 20): Promise<MindReadingFeedback[]> {
    return await db
      .select()
      .from(mindReadingFeedback)
      .where(eq(mindReadingFeedback.category, category))
      .orderBy(desc(mindReadingFeedback.createdAt))
      .limit(limit);
  }
}

export const storage = new DatabaseStorage();
