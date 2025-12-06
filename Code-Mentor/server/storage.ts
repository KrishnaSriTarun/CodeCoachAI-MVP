import {
  users,
  submissions,
  collabSessions,
  type User,
  type UpsertUser,
  type CodingQuestion,
  type InsertSubmission,
  type Submission,
  type InsertCollabSession,
  type CollabSession,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, sql } from "drizzle-orm";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserProgress(id: string, xp: number, level: number, questionsCompleted: number, streak: number, completedQuestionIds: string[]): Promise<User | undefined>;
  
  // Question operations (in-memory for now)
  getQuestion(id: string): Promise<CodingQuestion | undefined>;
  saveQuestion(question: CodingQuestion): Promise<void>;
  getAllQuestions(): Promise<CodingQuestion[]>;
  
  // Submission operations
  createSubmission(submission: InsertSubmission): Promise<Submission>;
  getSubmissionsByUser(userId: string, limit?: number): Promise<Submission[]>;
  getSubmissionById(id: string): Promise<Submission | undefined>;
  
  // Leaderboard
  getLeaderboard(limit?: number, filter?: string): Promise<User[]>;
  
  // Collaboration sessions
  createCollabSession(session: InsertCollabSession): Promise<CollabSession>;
  getCollabSession(id: string): Promise<CollabSession | undefined>;
  updateCollabSessionCode(id: string, code: string): Promise<void>;
  updateCollabSessionLanguage(id: string, language: string): Promise<void>;
  deactivateCollabSession(id: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  private questions: Map<string, CodingQuestion>;

  constructor() {
    this.questions = new Map();
  }

  // User operations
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

  async updateUserProgress(
    id: string,
    xp: number,
    level: number,
    questionsCompleted: number,
    streak: number,
    completedQuestionIds: string[]
  ): Promise<User | undefined> {
    const today = new Date().toISOString().split('T')[0];
    const [user] = await db
      .update(users)
      .set({
        xp,
        level,
        questionsCompleted,
        streak,
        completedQuestionIds,
        lastActiveDate: today,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  // Question operations (in-memory)
  async getQuestion(id: string): Promise<CodingQuestion | undefined> {
    return this.questions.get(id);
  }

  async saveQuestion(question: CodingQuestion): Promise<void> {
    this.questions.set(question.id, question);
  }

  async getAllQuestions(): Promise<CodingQuestion[]> {
    return Array.from(this.questions.values());
  }

  // Submission operations
  async createSubmission(submission: InsertSubmission): Promise<Submission> {
    const [created] = await db
      .insert(submissions)
      .values(submission)
      .returning();
    return created;
  }

  async getSubmissionsByUser(userId: string, limit: number = 50): Promise<Submission[]> {
    return await db
      .select()
      .from(submissions)
      .where(eq(submissions.userId, userId))
      .orderBy(desc(submissions.createdAt))
      .limit(limit);
  }

  async getSubmissionById(id: string): Promise<Submission | undefined> {
    const [submission] = await db
      .select()
      .from(submissions)
      .where(eq(submissions.id, id));
    return submission;
  }

  // Leaderboard
  async getLeaderboard(limit: number = 50, filter: string = "all"): Promise<User[]> {
    if (filter === "weekly") {
      // For weekly filter, only include users active in the last 7 days
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      const weekAgoStr = weekAgo.toISOString().split('T')[0];
      
      return await db
        .select()
        .from(users)
        .where(sql`${users.lastActiveDate} >= ${weekAgoStr}`)
        .orderBy(desc(users.xp))
        .limit(limit);
    }
    
    return await db
      .select()
      .from(users)
      .orderBy(desc(users.xp))
      .limit(limit);
  }

  // Collaboration sessions
  async createCollabSession(session: InsertCollabSession): Promise<CollabSession> {
    const [created] = await db
      .insert(collabSessions)
      .values(session)
      .returning();
    return created;
  }

  async getCollabSession(id: string): Promise<CollabSession | undefined> {
    const [session] = await db
      .select()
      .from(collabSessions)
      .where(eq(collabSessions.id, id));
    return session;
  }

  async updateCollabSessionCode(id: string, code: string): Promise<void> {
    await db
      .update(collabSessions)
      .set({ code })
      .where(eq(collabSessions.id, id));
  }

  async updateCollabSessionLanguage(id: string, language: string): Promise<void> {
    await db
      .update(collabSessions)
      .set({ language })
      .where(eq(collabSessions.id, id));
  }

  async deactivateCollabSession(id: string): Promise<void> {
    await db
      .update(collabSessions)
      .set({ isActive: false })
      .where(eq(collabSessions.id, id));
  }
}

export const storage = new DatabaseStorage();
