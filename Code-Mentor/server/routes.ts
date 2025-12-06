import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { generateCodingQuestion, evaluateSolution, generateHint } from "./anthropic";
import { executeCode, runTestCases } from "./piston";
import { generateQuestionSchema, executeCodeSchema, hintRequestSchema, languages, XP_PER_LEVEL, HINT_COSTS, type Language, type Difficulty } from "@shared/schema";
import { z } from "zod";
import { setupAuth, isAuthenticated } from "./replitAuth";

const submitCodeSchema = z.object({
  language: z.enum(languages),
  code: z.string().min(1, "Code cannot be empty"),
  questionId: z.string().min(1, "Question ID is required"),
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup authentication
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Update user progress (protected)
  app.post('/api/user/progress', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { xp, level, questionsCompleted, streak, completedQuestionIds } = req.body;
      
      const user = await storage.updateUserProgress(
        userId,
        xp,
        level,
        questionsCompleted,
        streak,
        completedQuestionIds
      );
      
      res.json(user);
    } catch (error) {
      console.error("Error updating progress:", error);
      res.status(500).json({ message: "Failed to update progress" });
    }
  });

  // Get user submissions (protected)
  app.get('/api/submissions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const submissions = await storage.getSubmissionsByUser(userId);
      res.json(submissions);
    } catch (error) {
      console.error("Error fetching submissions:", error);
      res.status(500).json({ message: "Failed to fetch submissions" });
    }
  });

  // Get single submission (protected)
  app.get('/api/submissions/:id', isAuthenticated, async (req: any, res) => {
    try {
      const submission = await storage.getSubmissionById(req.params.id);
      if (!submission) {
        res.status(404).json({ message: "Submission not found" });
        return;
      }
      res.json(submission);
    } catch (error) {
      console.error("Error fetching submission:", error);
      res.status(500).json({ message: "Failed to fetch submission" });
    }
  });

  // Leaderboard (public)
  app.get('/api/leaderboard', async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 50;
      const filter = (req.query.filter as string) || "all";
      const leaderboard = await storage.getLeaderboard(limit, filter);
      res.json(leaderboard);
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
      res.status(500).json({ message: "Failed to fetch leaderboard" });
    }
  });

  // Question generation (public - can be used without auth)
  app.post("/api/questions/generate", async (req, res) => {
    try {
      const parsed = generateQuestionSchema.parse(req.body);
      const question = await generateCodingQuestion(parsed.language, parsed.difficulty);
      
      await storage.saveQuestion(question);
      
      res.json(question);
    } catch (error) {
      console.error("Error generating question:", error);
      
      if (error instanceof z.ZodError) {
        res.status(400).json({ 
          message: "Invalid request",
          errors: error.errors 
        });
        return;
      }
      
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to generate question" 
      });
    }
  });

  // Code execution (public)
  app.post("/api/code/execute", async (req, res) => {
    try {
      const parsed = executeCodeSchema.parse(req.body);
      const result = await executeCode(parsed.language, parsed.code, parsed.input);
      
      res.json(result);
    } catch (error) {
      console.error("Error executing code:", error);
      
      if (error instanceof z.ZodError) {
        res.status(400).json({ 
          message: "Invalid request",
          errors: error.errors 
        });
        return;
      }
      
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to execute code" 
      });
    }
  });

  // Code submission - saves to DB if authenticated
  app.post("/api/code/submit", async (req: any, res) => {
    try {
      const parsed = submitCodeSchema.parse(req.body);
      const { language, code, questionId } = parsed;
      
      const question = await storage.getQuestion(questionId);
      
      if (!question) {
        res.status(404).json({ message: "Question not found" });
        return;
      }
      
      const submission = await runTestCases(language, code, question);
      const feedback = await evaluateSolution(question, code, submission);
      
      // Save submission to database if user is authenticated
      if (req.isAuthenticated() && req.user?.claims?.sub) {
        const userId = req.user.claims.sub;
        await storage.createSubmission({
          userId,
          questionId,
          questionTitle: question.title,
          language,
          difficulty: question.difficulty,
          code,
          allPassed: submission.allPassed,
          passedTests: submission.passedTests,
          totalTests: submission.totalTests,
          xpEarned: feedback.xpEarned,
          executionTime: submission.executionTime,
          testResults: submission.testResults,
          feedback: feedback,
        });

        // Update user progress in database
        if (feedback.xpEarned > 0) {
          const user = await storage.getUser(userId);
          if (user) {
            const newXp = user.xp + feedback.xpEarned;
            const newLevel = Math.floor(newXp / XP_PER_LEVEL) + 1;
            const completedIds = user.completedQuestionIds || [];
            if (!completedIds.includes(questionId)) {
              completedIds.push(questionId);
            }
            await storage.updateUserProgress(
              userId,
              newXp,
              newLevel,
              completedIds.length,
              user.streak,
              completedIds
            );
          }
        }
      }
      
      res.json({ submission, feedback });
    } catch (error) {
      console.error("Error submitting code:", error);
      
      if (error instanceof z.ZodError) {
        res.status(400).json({ 
          message: "Invalid request",
          errors: error.errors 
        });
        return;
      }
      
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to submit code" 
      });
    }
  });

  app.get("/api/questions", async (req, res) => {
    try {
      const questions = await storage.getAllQuestions();
      res.json(questions);
    } catch (error) {
      console.error("Error fetching questions:", error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to fetch questions" 
      });
    }
  });

  app.get("/api/questions/:id", async (req, res) => {
    try {
      const question = await storage.getQuestion(req.params.id);
      
      if (!question) {
        res.status(404).json({ message: "Question not found" });
        return;
      }
      
      res.json(question);
    } catch (error) {
      console.error("Error fetching question:", error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to fetch question" 
      });
    }
  });

  // Collaboration Session endpoints
  const createSessionSchema = z.object({
    language: z.enum(languages).default("python"),
    difficulty: z.enum(["easy", "medium", "hard"] as const).default("easy"),
  });

  app.post("/api/collab/sessions", isAuthenticated, async (req, res) => {
    try {
      const { language, difficulty } = createSessionSchema.parse(req.body);
      const userId = req.user!.claims.sub;
      const userName = `${req.user!.claims.first_name || ""} ${req.user!.claims.last_name || ""}`.trim() || "Anonymous";
      
      const sessionId = `${Date.now().toString(36)}-${Math.random().toString(36).substr(2, 6)}`.toUpperCase();
      
      const session = await storage.createCollabSession({
        id: sessionId,
        hostId: userId,
        hostName: userName,
        language: language as Language,
        difficulty: difficulty as Difficulty,
        code: "",
        isActive: true,
      });

      res.json(session);
    } catch (error) {
      console.error("Error creating session:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid request", errors: error.errors });
        return;
      }
      res.status(500).json({ message: "Failed to create session" });
    }
  });

  app.get("/api/collab/sessions/:id", async (req, res) => {
    try {
      const session = await storage.getCollabSession(req.params.id);
      if (!session) {
        res.status(404).json({ message: "Session not found" });
        return;
      }
      if (!session.isActive) {
        res.status(410).json({ message: "Session is no longer active" });
        return;
      }
      res.json(session);
    } catch (error) {
      console.error("Error fetching session:", error);
      res.status(500).json({ message: "Failed to fetch session" });
    }
  });

  // AI Hints endpoint (requires authentication)
  app.post("/api/hints", isAuthenticated, async (req, res) => {
    try {
      const { questionId, level } = hintRequestSchema.parse(req.body);
      
      const question = await storage.getQuestion(questionId);
      if (!question) {
        res.status(404).json({ message: "Question not found" });
        return;
      }

      const userId = req.user!.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        res.status(404).json({ message: "User not found" });
        return;
      }

      const hintLevel = level as 1 | 2 | 3;
      const cost = HINT_COSTS[hintLevel];
      
      if (user.xp < cost) {
        res.status(400).json({ 
          message: `Not enough XP. You need ${cost} XP but only have ${user.xp} XP.`,
          required: cost,
          available: user.xp
        });
        return;
      }

      // Generate the hint
      const hint = await generateHint(question, hintLevel);
      
      // Deduct XP from user
      const newXp = user.xp - cost;
      const newLevel = Math.floor(newXp / XP_PER_LEVEL) + 1;
      await storage.updateUserProgress(
        userId,
        newXp,
        newLevel,
        user.questionsCompleted,
        user.streak,
        user.completedQuestionIds || []
      );

      res.json(hint);
    } catch (error) {
      console.error("Error generating hint:", error);
      
      if (error instanceof z.ZodError) {
        res.status(400).json({ 
          message: "Invalid request",
          errors: error.errors 
        });
        return;
      }
      
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to generate hint" 
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
