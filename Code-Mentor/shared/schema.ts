import { z } from "zod";
import { sql } from 'drizzle-orm';
import { createInsertSchema } from "drizzle-zod";
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  integer,
  text,
  boolean,
  serial,
} from "drizzle-orm/pg-core";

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

// User storage table with progress fields
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  xp: integer("xp").default(0).notNull(),
  level: integer("level").default(1).notNull(),
  questionsCompleted: integer("questions_completed").default(0).notNull(),
  streak: integer("streak").default(0).notNull(),
  lastActiveDate: varchar("last_active_date"),
  completedQuestionIds: text("completed_question_ids").array().default(sql`'{}'::text[]`),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

// Submissions table for code submission history
export const submissions = pgTable("submissions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  questionId: varchar("question_id").notNull(),
  questionTitle: varchar("question_title").notNull(),
  language: varchar("language").notNull(),
  difficulty: varchar("difficulty").notNull(),
  code: text("code").notNull(),
  allPassed: boolean("all_passed").notNull(),
  passedTests: integer("passed_tests").notNull(),
  totalTests: integer("total_tests").notNull(),
  xpEarned: integer("xp_earned").default(0).notNull(),
  executionTime: integer("execution_time"),
  testResults: jsonb("test_results"),
  feedback: jsonb("feedback"),
  createdAt: timestamp("created_at").defaultNow(),
});

export type InsertSubmission = typeof submissions.$inferInsert;
export type Submission = typeof submissions.$inferSelect;

// Supported programming languages
export const languages = ["python", "javascript", "java"] as const;
export type Language = typeof languages[number];

// Difficulty levels
export const difficulties = ["easy", "medium", "hard"] as const;
export type Difficulty = typeof difficulties[number];

// Coding question schema
export const codingQuestionSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  difficulty: z.enum(difficulties),
  language: z.enum(languages),
  examples: z.array(z.object({
    input: z.string(),
    output: z.string(),
    explanation: z.string().optional(),
  })),
  constraints: z.array(z.string()),
  starterCode: z.string(),
  testCases: z.array(z.object({
    input: z.string(),
    expectedOutput: z.string(),
    isHidden: z.boolean().optional(),
  })),
});

export type CodingQuestion = z.infer<typeof codingQuestionSchema>;

// Code execution request
export const executeCodeSchema = z.object({
  language: z.enum(languages),
  code: z.string(),
  input: z.string().optional(),
});

export type ExecuteCodeRequest = z.infer<typeof executeCodeSchema>;

// Code execution result
export const executionResultSchema = z.object({
  output: z.string(),
  error: z.string().optional(),
  executionTime: z.number().optional(),
  memoryUsage: z.number().optional(),
});

export type ExecutionResult = z.infer<typeof executionResultSchema>;

// Test case result
export const testCaseResultSchema = z.object({
  input: z.string(),
  expectedOutput: z.string(),
  actualOutput: z.string(),
  passed: z.boolean(),
  executionTime: z.number().optional(),
});

export type TestCaseResult = z.infer<typeof testCaseResultSchema>;

// Submission result
export const submissionResultSchema = z.object({
  allPassed: z.boolean(),
  testResults: z.array(testCaseResultSchema),
  totalTests: z.number(),
  passedTests: z.number(),
  executionTime: z.number().optional(),
});

export type SubmissionResult = z.infer<typeof submissionResultSchema>;

// AI feedback
export const aiFeedbackSchema = z.object({
  isCorrect: z.boolean(),
  correctness: z.string(),
  optimization: z.string().optional(),
  suggestions: z.array(z.string()),
  xpEarned: z.number(),
  complexity: z.object({
    time: z.string().optional(),
    space: z.string().optional(),
  }).optional(),
});

export type AIFeedback = z.infer<typeof aiFeedbackSchema>;

// Generate question request
export const generateQuestionSchema = z.object({
  language: z.enum(languages),
  difficulty: z.enum(difficulties),
});

export type GenerateQuestionRequest = z.infer<typeof generateQuestionSchema>;

// Evaluate solution request
export const evaluateSolutionSchema = z.object({
  question: codingQuestionSchema,
  code: z.string(),
  testResults: submissionResultSchema,
});

export type EvaluateSolutionRequest = z.infer<typeof evaluateSolutionSchema>;

// User progress (for localStorage fallback and API responses)
export const userProgressSchema = z.object({
  xp: z.number(),
  level: z.number(),
  questionsCompleted: z.number(),
  streak: z.number(),
  lastActiveDate: z.string().optional(),
  completedQuestionIds: z.array(z.string()),
});

export type UserProgress = z.infer<typeof userProgressSchema>;

// XP thresholds for levels
export const XP_PER_LEVEL = 100;
export const XP_REWARDS = {
  easy: 10,
  medium: 25,
  hard: 50,
  perfect: 15,
  optimization: 10,
} as const;

// Hint costs
export const HINT_COSTS = {
  1: 5,  // Level 1: General approach
  2: 10, // Level 2: More specific guidance
  3: 15, // Level 3: Near-complete solution hint
} as const;

// Hint request schema
export const hintRequestSchema = z.object({
  questionId: z.string(),
  level: z.number().min(1).max(3),
});

export type HintRequest = z.infer<typeof hintRequestSchema>;

// Hint response
export const hintResponseSchema = z.object({
  level: z.number(),
  hint: z.string(),
  cost: z.number(),
});

export type HintResponse = z.infer<typeof hintResponseSchema>;

// Collaboration session schema
export const collabSessions = pgTable("collab_sessions", {
  id: text("id").primaryKey(),
  hostId: text("host_id").notNull(),
  hostName: text("host_name").notNull(),
  language: text("language", { enum: languages }).notNull().default("python"),
  difficulty: text("difficulty", { enum: difficulties }).notNull().default("easy"),
  code: text("code").notNull().default(""),
  questionId: text("question_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  isActive: boolean("is_active").notNull().default(true),
});

export const insertCollabSessionSchema = createInsertSchema(collabSessions).omit({
  createdAt: true,
});

export type InsertCollabSession = z.infer<typeof insertCollabSessionSchema>;
export type CollabSession = typeof collabSessions.$inferSelect;

// Session participant for tracking who's in a session
export const collabSessionParticipants = pgTable("collab_session_participants", {
  id: serial("id").primaryKey(),
  sessionId: text("session_id").notNull(),
  userId: text("user_id").notNull(),
  userName: text("user_name").notNull(),
  cursorPosition: jsonb("cursor_position"),
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
});

export type CollabSessionParticipant = typeof collabSessionParticipants.$inferSelect;

// WebSocket message types
export const wsMessageSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("join"),
    sessionId: z.string(),
    userId: z.string(),
    userName: z.string(),
  }),
  z.object({
    type: z.literal("leave"),
    sessionId: z.string(),
    userId: z.string(),
  }),
  z.object({
    type: z.literal("code_change"),
    sessionId: z.string(),
    userId: z.string(),
    code: z.string(),
  }),
  z.object({
    type: z.literal("cursor_move"),
    sessionId: z.string(),
    userId: z.string(),
    userName: z.string(),
    position: z.object({
      lineNumber: z.number(),
      column: z.number(),
    }),
  }),
  z.object({
    type: z.literal("language_change"),
    sessionId: z.string(),
    userId: z.string(),
    language: z.enum(languages),
  }),
  z.object({
    type: z.literal("question_change"),
    sessionId: z.string(),
    userId: z.string(),
    questionId: z.string(),
  }),
]);

export type WSMessage = z.infer<typeof wsMessageSchema>;

// Language configurations for Piston API
export const languageConfigs: Record<Language, { version: string; runtime?: string }> = {
  python: { version: "3.10.0" },
  javascript: { version: "18.15.0", runtime: "node" },
  java: { version: "15.0.2" },
};

// Starter code templates
export const starterCodeTemplates: Record<Language, string> = {
  python: `def solution():
    # Write your code here
    pass

# Test your solution
if __name__ == "__main__":
    result = solution()
    print(result)
`,
  javascript: `function solution() {
    // Write your code here
    
}

// Test your solution
console.log(solution());
`,
  java: `public class Main {
    public static void main(String[] args) {
        // Write your code here
        
    }
}
`,
};
