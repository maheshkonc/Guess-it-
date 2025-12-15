import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";

export async function registerRoutes(app: Express): Promise<Server> {
  await setupAuth(app);

  app.get("/api/auth/user", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  app.get("/api/shows", async (req, res) => {
    try {
      const allShows = await storage.getAllShows();
      res.json(allShows);
    } catch (error) {
      console.error("Error fetching shows:", error);
      res.status(500).json({ message: "Failed to fetch shows" });
    }
  });

  app.get("/api/shows/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const show = await storage.getShow(id);
      if (!show) {
        return res.status(404).json({ message: "Show not found" });
      }
      res.json(show);
    } catch (error) {
      console.error("Error fetching show:", error);
      res.status(500).json({ message: "Failed to fetch show" });
    }
  });

  app.get("/api/progress", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const progress = await storage.getUserProgress(userId);
      res.json(progress);
    } catch (error) {
      console.error("Error fetching progress:", error);
      res.status(500).json({ message: "Failed to fetch progress" });
    }
  });

  app.get("/api/progress/detailed", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const progress = await storage.getUserProgressDetailed(userId);
      res.json(progress);
    } catch (error) {
      console.error("Error fetching detailed progress:", error);
      res.status(500).json({ message: "Failed to fetch detailed progress" });
    }
  });

  app.get("/api/progress/:showId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const showId = parseInt(req.params.showId);
      let progress = await storage.getUserProgressForShow(userId, showId);

      if (!progress) {
        progress = await storage.createUserProgress({
          userId,
          showId,
          currentStarLevel: 1,
          questionsAnsweredCorrectly: 0,
          bossDefeated: false,
        });
      }

      res.json(progress);
    } catch (error) {
      console.error("Error fetching show progress:", error);
      res.status(500).json({ message: "Failed to fetch show progress" });
    }
  });

  app.get("/api/questions/:showId/:level", async (req, res) => {
    try {
      const showId = parseInt(req.params.showId);
      const level = parseInt(req.params.level);
      const questionList = await storage.getQuestionsByShowAndLevel(showId, level);

      const shuffled = questionList.sort(() => Math.random() - 0.5).slice(0, 5);
      res.json(shuffled);
    } catch (error) {
      console.error("Error fetching questions:", error);
      res.status(500).json({ message: "Failed to fetch questions" });
    }
  });

  app.post("/api/quiz/start", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { showId, level } = req.body;

      let existingSession = await storage.getActiveQuizSession(userId, showId, level);
      if (existingSession) {
        return res.json(existingSession);
      }

      const session = await storage.createQuizSession({
        userId,
        showId,
        starLevel: level,
        currentQuestionIndex: 0,
        correctAnswers: 0,
        totalQuestions: 5,
        isComplete: false,
        isBossRound: level === 10,
      });

      res.json(session);
    } catch (error) {
      console.error("Error starting quiz:", error);
      res.status(500).json({ message: "Failed to start quiz" });
    }
  });

  app.post("/api/quiz/answer", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { sessionId, questionIndex, isCorrect } = req.body;

      const session = await storage.updateQuizSession(sessionId, {
        currentQuestionIndex: questionIndex + 1,
        correctAnswers: isCorrect
          ? (await storage.getActiveQuizSession(userId, req.body.showId, req.body.level))?.correctAnswers ?? 0 + 1
          : undefined,
      });

      res.json(session);
    } catch (error) {
      console.error("Error recording answer:", error);
      res.status(500).json({ message: "Failed to record answer" });
    }
  });

  app.post("/api/quiz/complete", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { showId, level, correctAnswers, totalQuestions, passed } = req.body;

      if (passed) {
        const currentProgress = await storage.getUserProgressForShow(userId, showId);
        const newLevel = Math.min(level + 1, 10);

        if (currentProgress) {
          await storage.updateUserProgress(userId, showId, {
            currentStarLevel: newLevel,
            questionsAnsweredCorrectly:
              (currentProgress.questionsAnsweredCorrectly || 0) + correctAnswers,
            bossDefeated: level === 10 ? true : currentProgress.bossDefeated,
          });
        } else {
          await storage.createUserProgress({
            userId,
            showId,
            currentStarLevel: newLevel,
            questionsAnsweredCorrectly: correctAnswers,
            bossDefeated: level === 10,
          });
        }

        const allProgress = await storage.getUserProgress(userId);
        const totalStars = allProgress.reduce(
          (sum, p) => sum + (p.currentStarLevel || 1) - 1,
          0
        );
        await storage.updateUserTotalStars(userId, totalStars);

        await checkAndAwardBadges(userId, showId, newLevel, totalStars);
      }

      res.json({ success: true, passed });
    } catch (error) {
      console.error("Error completing quiz:", error);
      res.status(500).json({ message: "Failed to complete quiz" });
    }
  });

  app.get("/api/badges", async (req, res) => {
    try {
      const allBadges = await storage.getAllBadges();
      res.json(allBadges);
    } catch (error) {
      console.error("Error fetching badges:", error);
      res.status(500).json({ message: "Failed to fetch badges" });
    }
  });

  app.get("/api/user/badges", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const userBadgeList = await storage.getUserBadges(userId);
      res.json(userBadgeList);
    } catch (error) {
      console.error("Error fetching user badges:", error);
      res.status(500).json({ message: "Failed to fetch user badges" });
    }
  });

  app.get("/api/leaderboard", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 50;
      const leaderboard = await storage.getLeaderboard(limit);
      res.json(leaderboard);
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
      res.status(500).json({ message: "Failed to fetch leaderboard" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

async function checkAndAwardBadges(
  userId: string,
  showId: number,
  level: number,
  totalStars: number
) {
  const allBadges = await storage.getAllBadges();

  for (const badge of allBadges) {
    const hasBadge = await storage.hasUserBadge(userId, badge.id);
    if (hasBadge) continue;

    const requirement = badge.requirement as any;
    if (!requirement) continue;

    let shouldAward = false;

    switch (requirement.type) {
      case "star_level":
        if (requirement.showId === showId && level >= requirement.level) {
          shouldAward = true;
        }
        break;
      case "total_stars":
        if (totalStars >= requirement.count) {
          shouldAward = true;
        }
        break;
      case "first_quiz":
        shouldAward = true;
        break;
      case "boss_defeated":
        if (level === 10 && requirement.showId === showId) {
          shouldAward = true;
        }
        break;
      case "shows_completed":
        const allProgress = await storage.getUserProgress(userId);
        const completedCount = allProgress.filter(
          (p) => p.currentStarLevel && p.currentStarLevel >= 5
        ).length;
        if (completedCount >= requirement.count) {
          shouldAward = true;
        }
        break;
    }

    if (shouldAward) {
      await storage.awardBadge(userId, badge.id);
    }
  }
}
