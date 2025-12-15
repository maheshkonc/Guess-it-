import {
  users,
  shows,
  questions,
  userProgress,
  badges,
  userBadges,
  quizSessions,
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
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserTotalStars(userId: string, stars: number): Promise<void>;
  getLeaderboard(limit?: number): Promise<User[]>;

  getAllShows(): Promise<Show[]>;
  getShow(id: number): Promise<Show | undefined>;
  createShow(show: InsertShow): Promise<Show>;

  getQuestionsByShowAndLevel(showId: number, level: number): Promise<Question[]>;
  createQuestion(question: InsertQuestion): Promise<Question>;
  getQuestionCountByShow(showId: number): Promise<number>;

  getUserProgress(userId: string): Promise<UserProgress[]>;
  getUserProgressForShow(userId: string, showId: number): Promise<UserProgress | undefined>;
  getUserProgressDetailed(userId: string): Promise<(UserProgress & { show: Show })[]>;
  createUserProgress(progress: InsertUserProgress): Promise<UserProgress>;
  updateUserProgress(userId: string, showId: number, data: Partial<UserProgress>): Promise<UserProgress | undefined>;

  getAllBadges(): Promise<Badge[]>;
  createBadge(badge: InsertBadge): Promise<Badge>;

  getUserBadges(userId: string): Promise<(UserBadge & { badge: Badge })[]>;
  awardBadge(userId: string, badgeId: number): Promise<UserBadge>;
  hasUserBadge(userId: string, badgeId: number): Promise<boolean>;

  createQuizSession(session: InsertQuizSession): Promise<QuizSession>;
  getActiveQuizSession(userId: string, showId: number, level: number): Promise<QuizSession | undefined>;
  updateQuizSession(sessionId: number, data: Partial<QuizSession>): Promise<QuizSession | undefined>;
  completeQuizSession(sessionId: number): Promise<QuizSession | undefined>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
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

  async createBadge(badge: InsertBadge): Promise<Badge> {
    const [newBadge] = await db.insert(badges).values(badge).returning();
    return newBadge;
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
}

export const storage = new DatabaseStorage();
