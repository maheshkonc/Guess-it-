import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { z } from "zod";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertShowSchema, insertQuestionSchema, insertBadgeSchema } from "@shared/schema";
import { searchAnime, getAnimeById, getAnimeCharacters, getAnimeStaff, getAnimeEpisodes } from "./jikan";
import { searchMovies, searchTVShows, getFullMovieData, getFullTVData, getTMDBImageUrl } from "./tmdb";
import { generateAIQuizQuestions, generateMovieTVQuizQuestions, askMindReadingQuestion, makeMindReadingGuess, getFeedbackChatResponse } from "./openai";

const isAdmin = async (req: any, res: Response, next: NextFunction) => {
  if (!req.user?.claims?.sub) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  const user = await storage.getUser(req.user.claims.sub);
  if (!user?.isAdmin) {
    return res.status(403).json({ message: "Admin access required" });
  }
  next();
};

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
      const { showId, starLevel, level, correctAnswers = 5, totalQuestions = 5, passed } = req.body;
      
      // Support both field names: starLevel (frontend) and level (legacy)
      const currentLevel = parseInt(starLevel || level, 10);
      const parsedShowId = parseInt(showId, 10);
      
      if (isNaN(currentLevel) || isNaN(parsedShowId)) {
        return res.status(400).json({ message: "Invalid showId or level" });
      }

      if (passed) {
        const currentProgress = await storage.getUserProgressForShow(userId, parsedShowId);
        const newLevel = Math.min(currentLevel + 1, 10);

        if (currentProgress) {
          await storage.updateUserProgress(userId, parsedShowId, {
            currentStarLevel: newLevel,
            questionsAnsweredCorrectly:
              (currentProgress.questionsAnsweredCorrectly || 0) + correctAnswers,
            bossDefeated: currentLevel === 10 ? true : currentProgress.bossDefeated,
          });
        } else {
          await storage.createUserProgress({
            userId,
            showId: parsedShowId,
            currentStarLevel: newLevel,
            questionsAnsweredCorrectly: correctAnswers,
            bossDefeated: currentLevel === 10,
          });
        }

        const allProgress = await storage.getUserProgress(userId);
        const totalStars = allProgress.reduce(
          (sum, p) => sum + (p.currentStarLevel || 1) - 1,
          0
        );
        await storage.updateUserTotalStars(userId, totalStars);

        const show = await storage.getShow(parsedShowId);
        await storage.createActivity({
          userId,
          type: "level_up",
          showId: parsedShowId,
          starLevel: newLevel,
          message: `Reached level ${newLevel} in ${show?.title || "a show"}!`,
        });

        await checkAndAwardBadges(userId, parsedShowId, newLevel, totalStars);
        
        return res.json({ success: true, passed, newLevel });
      }

      res.json({ success: true, passed, newLevel: currentLevel });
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

  // Friend Routes
  app.get("/api/friends", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const friends = await storage.getFriends(userId);
      res.json(friends);
    } catch (error) {
      console.error("Error fetching friends:", error);
      res.status(500).json({ message: "Failed to fetch friends" });
    }
  });

  app.get("/api/friends/requests", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const requests = await storage.getFriendRequests(userId);
      res.json(requests);
    } catch (error) {
      console.error("Error fetching friend requests:", error);
      res.status(500).json({ message: "Failed to fetch friend requests" });
    }
  });

  app.get("/api/friends/leaderboard", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const leaderboard = await storage.getFriendsLeaderboard(userId);
      res.json(leaderboard);
    } catch (error) {
      console.error("Error fetching friends leaderboard:", error);
      res.status(500).json({ message: "Failed to fetch friends leaderboard" });
    }
  });

  app.get("/api/users/search", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const query = (req.query.q as string) || "";
      if (query.length < 2) {
        return res.json([]);
      }
      const users = await storage.searchUsers(query, userId);
      res.json(users);
    } catch (error) {
      console.error("Error searching users:", error);
      res.status(500).json({ message: "Failed to search users" });
    }
  });

  app.post("/api/friends/request", isAuthenticated, async (req: any, res) => {
    try {
      const senderId = req.user.claims.sub;
      const bodySchema = z.object({ receiverId: z.string() });
      const parsed = bodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid request body", errors: parsed.error.errors });
      }
      const { receiverId } = parsed.data;
      
      if (senderId === receiverId) {
        return res.status(400).json({ message: "Cannot send friend request to yourself" });
      }

      const existing = await storage.getFriendship(senderId, receiverId);
      if (existing) {
        return res.status(400).json({ message: "Friend request already exists or you are already friends" });
      }

      const friendship = await storage.sendFriendRequest(senderId, receiverId);
      res.json(friendship);
    } catch (error) {
      console.error("Error sending friend request:", error);
      res.status(500).json({ message: "Failed to send friend request" });
    }
  });

  app.post("/api/friends/accept/:id", isAuthenticated, async (req: any, res) => {
    try {
      const friendshipId = parseInt(req.params.id);
      if (isNaN(friendshipId)) {
        return res.status(400).json({ message: "Invalid friendship ID" });
      }
      const updated = await storage.updateFriendshipStatus(friendshipId, "accepted");
      if (!updated) {
        return res.status(404).json({ message: "Friend request not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error accepting friend request:", error);
      res.status(500).json({ message: "Failed to accept friend request" });
    }
  });

  app.post("/api/friends/reject/:id", isAuthenticated, async (req: any, res) => {
    try {
      const friendshipId = parseInt(req.params.id);
      if (isNaN(friendshipId)) {
        return res.status(400).json({ message: "Invalid friendship ID" });
      }
      const updated = await storage.updateFriendshipStatus(friendshipId, "rejected");
      if (!updated) {
        return res.status(404).json({ message: "Friend request not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error rejecting friend request:", error);
      res.status(500).json({ message: "Failed to reject friend request" });
    }
  });

  app.delete("/api/friends/:id", isAuthenticated, async (req: any, res) => {
    try {
      const friendshipId = parseInt(req.params.id);
      if (isNaN(friendshipId)) {
        return res.status(400).json({ message: "Invalid friendship ID" });
      }
      const deleted = await storage.deleteFriendship(friendshipId);
      if (!deleted) {
        return res.status(404).json({ message: "Friendship not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing friend:", error);
      res.status(500).json({ message: "Failed to remove friend" });
    }
  });

  // Activity Routes
  app.get("/api/activities", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const limit = parseInt(req.query.limit as string) || 20;
      const userActivities = await storage.getUserActivities(userId, limit);
      res.json(userActivities);
    } catch (error) {
      console.error("Error fetching activities:", error);
      res.status(500).json({ message: "Failed to fetch activities" });
    }
  });

  app.get("/api/activities/friends", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const limit = parseInt(req.query.limit as string) || 50;
      const friendsActivities = await storage.getFriendsActivities(userId, limit);
      res.json(friendsActivities);
    } catch (error) {
      console.error("Error fetching friends activities:", error);
      res.status(500).json({ message: "Failed to fetch friends activities" });
    }
  });

  // Admin Routes
  app.get("/api/admin/users", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const allUsers = await storage.getAllUsers();
      res.json(allUsers);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.patch("/api/admin/users/:id/admin", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const bodySchema = z.object({ isAdmin: z.boolean() });
      const parsed = bodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid request body", errors: parsed.error.errors });
      }
      const updated = await storage.updateUserAdmin(req.params.id, parsed.data.isAdmin);
      if (!updated) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ message: "Failed to update user" });
    }
  });

  app.post("/api/admin/shows", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const parsed = insertShowSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid request body", errors: parsed.error.errors });
      }
      const show = await storage.createShow(parsed.data);
      res.json(show);
    } catch (error) {
      console.error("Error creating show:", error);
      res.status(500).json({ message: "Failed to create show" });
    }
  });

  app.patch("/api/admin/shows/:id", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid show ID" });
      }
      const parsed = insertShowSchema.partial().safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid request body", errors: parsed.error.errors });
      }
      const updated = await storage.updateShow(id, parsed.data);
      if (!updated) {
        return res.status(404).json({ message: "Show not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating show:", error);
      res.status(500).json({ message: "Failed to update show" });
    }
  });

  app.delete("/api/admin/shows/:id", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid show ID" });
      }
      const deleted = await storage.deleteShow(id);
      if (!deleted) {
        return res.status(404).json({ message: "Show not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting show:", error);
      res.status(500).json({ message: "Failed to delete show" });
    }
  });

  app.get("/api/admin/shows/:showId/questions", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const showId = parseInt(req.params.showId);
      if (isNaN(showId)) {
        return res.status(400).json({ message: "Invalid show ID" });
      }
      const questionList = await storage.getAllQuestionsByShow(showId);
      res.json(questionList);
    } catch (error) {
      console.error("Error fetching questions:", error);
      res.status(500).json({ message: "Failed to fetch questions" });
    }
  });

  app.post("/api/admin/questions", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const parsed = insertQuestionSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid request body", errors: parsed.error.errors });
      }
      const question = await storage.createQuestion(parsed.data);
      res.json(question);
    } catch (error) {
      console.error("Error creating question:", error);
      res.status(500).json({ message: "Failed to create question" });
    }
  });

  app.patch("/api/admin/questions/:id", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid question ID" });
      }
      const parsed = insertQuestionSchema.partial().safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid request body", errors: parsed.error.errors });
      }
      const updated = await storage.updateQuestion(id, parsed.data);
      if (!updated) {
        return res.status(404).json({ message: "Question not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating question:", error);
      res.status(500).json({ message: "Failed to update question" });
    }
  });

  app.delete("/api/admin/questions/:id", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid question ID" });
      }
      const deleted = await storage.deleteQuestion(id);
      if (!deleted) {
        return res.status(404).json({ message: "Question not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting question:", error);
      res.status(500).json({ message: "Failed to delete question" });
    }
  });

  app.post("/api/admin/badges", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const parsed = insertBadgeSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid request body", errors: parsed.error.errors });
      }
      const badge = await storage.createBadge(parsed.data);
      res.json(badge);
    } catch (error) {
      console.error("Error creating badge:", error);
      res.status(500).json({ message: "Failed to create badge" });
    }
  });

  app.patch("/api/admin/badges/:id", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid badge ID" });
      }
      const parsed = insertBadgeSchema.partial().safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid request body", errors: parsed.error.errors });
      }
      const updated = await storage.updateBadge(id, parsed.data);
      if (!updated) {
        return res.status(404).json({ message: "Badge not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating badge:", error);
      res.status(500).json({ message: "Failed to update badge" });
    }
  });

  app.delete("/api/admin/badges/:id", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid badge ID" });
      }
      const deleted = await storage.deleteBadge(id);
      if (!deleted) {
        return res.status(404).json({ message: "Badge not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting badge:", error);
      res.status(500).json({ message: "Failed to delete badge" });
    }
  });

  // Jikan API endpoints for anime data
  app.get("/api/jikan/search", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const query = req.query.q as string;
      if (!query) {
        return res.status(400).json({ message: "Search query required" });
      }
      const results = await searchAnime(query, 10);
      res.json(results);
    } catch (error) {
      console.error("Error searching anime:", error);
      res.status(500).json({ message: "Failed to search anime" });
    }
  });

  // TMDB API endpoints for movies and TV series
  app.get("/api/tmdb/search/movies", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const query = req.query.q as string;
      if (!query) {
        return res.status(400).json({ message: "Search query required" });
      }
      const results = await searchMovies(query, 10);
      res.json(results.map(r => ({
        id: r.id,
        title: r.title,
        overview: r.overview,
        posterUrl: getTMDBImageUrl(r.poster_path),
        releaseDate: r.release_date,
        voteAverage: r.vote_average,
      })));
    } catch (error) {
      console.error("Error searching movies:", error);
      res.status(500).json({ message: "Failed to search movies" });
    }
  });

  app.get("/api/tmdb/search/tv", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const query = req.query.q as string;
      if (!query) {
        return res.status(400).json({ message: "Search query required" });
      }
      const results = await searchTVShows(query, 10);
      res.json(results.map(r => ({
        id: r.id,
        title: r.name,
        overview: r.overview,
        posterUrl: getTMDBImageUrl(r.poster_path),
        firstAirDate: r.first_air_date,
        voteAverage: r.vote_average,
      })));
    } catch (error) {
      console.error("Error searching TV shows:", error);
      res.status(500).json({ message: "Failed to search TV shows" });
    }
  });

  app.post("/api/admin/shows/:id/generate-questions", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const showId = parseInt(req.params.id);
      if (isNaN(showId)) {
        return res.status(400).json({ message: "Invalid show ID" });
      }

      const show = await storage.getShow(showId);
      if (!show) {
        return res.status(404).json({ message: "Show not found" });
      }

      let generatedQuestions;

      if (show.category === "anime") {
        // Anime: Use Jikan API + MAL ID
        if (!show.malId) {
          return res.status(400).json({ message: "Show has no MyAnimeList ID. Please set the MAL ID first." });
        }

        console.log(`Fetching anime data for MAL ID ${show.malId}...`);
        const anime = await getAnimeById(show.malId);
        if (!anime) {
          return res.status(500).json({ message: "Failed to fetch anime data from MyAnimeList" });
        }
        
        const characters = await getAnimeCharacters(show.malId);
        const staff = await getAnimeStaff(show.malId);
        const episodes = await getAnimeEpisodes(show.malId);
        
        console.log(`Generating AI questions for "${anime.title}"...`);
        generatedQuestions = await generateAIQuizQuestions({
          anime,
          characters,
          staff,
          episodes
        });
      } else if (show.category === "movie" || show.category === "tv_series") {
        // Movies/TV: Use TMDB API + TMDB ID
        if (!show.tmdbId) {
          return res.status(400).json({ message: "Show has no TMDB ID. Please link it to TMDB first." });
        }

        const isMovie = show.category === "movie";
        console.log(`Fetching ${isMovie ? "movie" : "TV"} data for TMDB ID ${show.tmdbId}...`);
        
        const tmdbData = isMovie 
          ? await getFullMovieData(show.tmdbId)
          : await getFullTVData(show.tmdbId);

        if (!tmdbData) {
          return res.status(500).json({ message: "Failed to fetch data from TMDB" });
        }

        console.log(`Generating AI questions for "${show.title}"...`);
        generatedQuestions = await generateMovieTVQuizQuestions(tmdbData, show.title);
      } else {
        return res.status(400).json({ message: "Unknown show category" });
      }
      
      if (!generatedQuestions || generatedQuestions.length === 0) {
        return res.status(500).json({ message: "Failed to generate questions. Please try again." });
      }

      // Delete existing questions for this show
      const deletedCount = await storage.deleteQuestionsByShow(showId);
      console.log(`Deleted ${deletedCount} existing questions for show ${showId}`);

      // Insert new questions
      for (const q of generatedQuestions) {
        await storage.createQuestion({
          showId,
          starLevel: q.starLevel,
          questionText: q.questionText,
          options: q.options,
          correctAnswer: q.correctAnswer,
          isBossQuestion: q.isBossQuestion,
          imageUrl: q.imageUrl,
        });
      }

      // Update show's total questions
      await storage.updateShow(showId, { totalQuestions: generatedQuestions.length });

      res.json({ 
        success: true, 
        deletedCount,
        generatedCount: generatedQuestions.length,
        questions: generatedQuestions 
      });
    } catch (error) {
      console.error("Error generating questions:", error);
      res.status(500).json({ message: "Failed to generate questions" });
    }
  });

  app.post("/api/admin/shows/:id/link-mal", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const showId = parseInt(req.params.id);
      const { malId } = req.body;

      if (isNaN(showId)) {
        return res.status(400).json({ message: "Invalid show ID" });
      }

      if (!malId || typeof malId !== "number") {
        return res.status(400).json({ message: "Valid MAL ID required" });
      }

      const show = await storage.getShow(showId);
      if (!show) {
        return res.status(404).json({ message: "Show not found" });
      }

      // Fetch anime data from Jikan to get image and description
      const animeData = await getAnimeById(malId);
      
      const updateData: any = { malId };
      
      if (animeData) {
        if (animeData.images?.jpg?.large_image_url) {
          updateData.imageUrl = animeData.images.jpg.large_image_url;
        }
        if (animeData.synopsis) {
          updateData.description = animeData.synopsis;
        }
      }

      const updated = await storage.updateShow(showId, updateData);
      res.json(updated);
    } catch (error) {
      console.error("Error linking MAL:", error);
      res.status(500).json({ message: "Failed to link MAL" });
    }
  });

  // Link show to TMDB (for movies and TV series)
  app.post("/api/admin/shows/:id/link-tmdb", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const showId = parseInt(req.params.id);
      const { tmdbId, type } = req.body; // type: "movie" or "tv"

      if (isNaN(showId)) {
        return res.status(400).json({ message: "Invalid show ID" });
      }

      if (!tmdbId || typeof tmdbId !== "number") {
        return res.status(400).json({ message: "Valid TMDB ID required" });
      }

      const show = await storage.getShow(showId);
      if (!show) {
        return res.status(404).json({ message: "Show not found" });
      }

      // Fetch data from TMDB to get image and description
      const tmdbData = type === "movie" 
        ? await getFullMovieData(tmdbId)
        : await getFullTVData(tmdbId);
      
      const updateData: any = { tmdbId };
      
      if (tmdbData) {
        const posterPath = (tmdbData.details as any).poster_path;
        if (posterPath) {
          updateData.imageUrl = getTMDBImageUrl(posterPath, "w500");
        }
        if (tmdbData.details.overview) {
          updateData.description = tmdbData.details.overview;
        }
      }

      const updated = await storage.updateShow(showId, updateData);
      res.json(updated);
    } catch (error) {
      console.error("Error linking TMDB:", error);
      res.status(500).json({ message: "Failed to link TMDB" });
    }
  });

  // Refresh images for all anime shows from MAL
  app.post("/api/admin/shows/refresh-images", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const allShows = await storage.getAllShows();
      const animeShows = allShows.filter(s => s.category === "anime" && s.malId);
      
      const results: { showId: number; title: string; success: boolean; imageUrl?: string }[] = [];
      
      for (const show of animeShows) {
        try {
          const animeData = await getAnimeById(show.malId!);
          if (animeData?.images?.jpg?.large_image_url) {
            await storage.updateShow(show.id, {
              imageUrl: animeData.images.jpg.large_image_url,
              description: animeData.synopsis || show.description
            });
            results.push({ 
              showId: show.id, 
              title: show.title, 
              success: true, 
              imageUrl: animeData.images.jpg.large_image_url 
            });
          } else {
            results.push({ showId: show.id, title: show.title, success: false });
          }
        } catch (err) {
          results.push({ showId: show.id, title: show.title, success: false });
        }
      }
      
      res.json({ 
        message: `Refreshed images for ${results.filter(r => r.success).length}/${animeShows.length} anime shows`,
        results 
      });
    } catch (error) {
      console.error("Error refreshing images:", error);
      res.status(500).json({ message: "Failed to refresh images" });
    }
  });

  // Who Said What game endpoints
  app.get("/api/quotes/all-counts", async (req, res) => {
    try {
      const counts = await storage.getAllQuoteCounts();
      res.json(counts);
    } catch (error) {
      console.error("Error fetching all quote counts:", error);
      res.status(500).json({ message: "Failed to fetch quote counts" });
    }
  });

  app.get("/api/quotes/:showId", async (req, res) => {
    try {
      const showId = parseInt(req.params.showId);
      const quotesList = await storage.getQuotesByShow(showId);
      res.json(quotesList);
    } catch (error) {
      console.error("Error fetching quotes:", error);
      res.status(500).json({ message: "Failed to fetch quotes" });
    }
  });

  app.get("/api/quotes/:showId/:difficulty", async (req, res) => {
    try {
      const showId = parseInt(req.params.showId);
      const difficulty = parseInt(req.params.difficulty);
      const quotesList = await storage.getQuotesByShowAndDifficulty(showId, difficulty);
      res.json(quotesList);
    } catch (error) {
      console.error("Error fetching quotes by difficulty:", error);
      res.status(500).json({ message: "Failed to fetch quotes" });
    }
  });

  app.post("/api/quote-game/start", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { showId, difficulty } = req.body;

      let existingSession = await storage.getActiveQuoteGameSession(userId, showId, difficulty);
      if (existingSession) {
        const quotesList = await storage.getRandomQuotesForGame(showId, difficulty, 10);
        return res.json({ session: existingSession, quotes: quotesList });
      }

      const session = await storage.createQuoteGameSession({
        userId,
        showId,
        difficulty,
        currentQuoteIndex: 0,
        correctAnswers: 0,
        totalQuotes: 10,
        isComplete: false,
      });

      const quotesList = await storage.getRandomQuotesForGame(showId, difficulty, 10);
      res.json({ session, quotes: quotesList });
    } catch (error) {
      console.error("Error starting quote game:", error);
      res.status(500).json({ message: "Failed to start quote game" });
    }
  });

  app.post("/api/quote-game/start-random", isAuthenticated, async (req: any, res) => {
    try {
      const { category } = req.body;
      const validCategory = category === "anime" || category === "tv-movies" ? category : undefined;
      
      const quotesList = await storage.getRandomQuotesFromAnyShow(10, validCategory);
      
      if (quotesList.length === 0) {
        return res.status(400).json({ message: "No quotes available" });
      }

      res.json({ quotes: quotesList });
    } catch (error) {
      console.error("Error starting random quote game:", error);
      res.status(500).json({ message: "Failed to start quote game" });
    }
  });

  app.post("/api/quote-game/answer", isAuthenticated, async (req: any, res) => {
    try {
      const { sessionId, quoteId, selectedAnswer, correctAnswer } = req.body;
      
      const isCorrect = selectedAnswer === correctAnswer;
      
      const session = await storage.updateQuoteGameSession(sessionId, {
        currentQuoteIndex: (req.body.currentIndex || 0) + 1,
        correctAnswers: isCorrect ? (req.body.correctSoFar || 0) + 1 : (req.body.correctSoFar || 0),
      });

      res.json({ 
        isCorrect, 
        session,
        correctAnswer 
      });
    } catch (error) {
      console.error("Error submitting answer:", error);
      res.status(500).json({ message: "Failed to submit answer" });
    }
  });

  app.post("/api/quote-game/complete", isAuthenticated, async (req: any, res) => {
    try {
      const { sessionId, correctAnswers } = req.body;
      const session = await storage.completeQuoteGameSession(sessionId);
      res.json({ session, correctAnswers });
    } catch (error) {
      console.error("Error completing quote game:", error);
      res.status(500).json({ message: "Failed to complete game" });
    }
  });

  app.get("/api/quote-count/:showId", async (req, res) => {
    try {
      const showId = parseInt(req.params.showId);
      const count = await storage.getQuoteCountByShow(showId);
      res.json({ count });
    } catch (error) {
      console.error("Error fetching quote count:", error);
      res.status(500).json({ message: "Failed to fetch quote count" });
    }
  });

  // Mind Reading game endpoints
  app.post("/api/mind-reading/ask", async (req, res) => {
    try {
      const { category, history, questionCount } = req.body;
      
      if (!category) {
        return res.status(400).json({ message: "Category is required" });
      }

      // Get feedback data to improve question selection
      const feedbackData = await storage.getFeedbackByCategory(category, 30);
      const result = await askMindReadingQuestion(category, history || [], questionCount || 0, feedbackData);
      res.json(result);
    } catch (error) {
      console.error("Error in mind reading ask:", error);
      res.status(500).json({ message: "Failed to generate question" });
    }
  });

  app.post("/api/mind-reading/guess", async (req, res) => {
    try {
      const { category, history } = req.body;
      
      if (!category || !history) {
        return res.status(400).json({ message: "Category and history are required" });
      }

      // Get feedback data to improve guessing
      const feedbackData = await storage.getFeedbackByCategory(category, 50);
      const result = await makeMindReadingGuess(category, history, feedbackData);
      res.json(result);
    } catch (error) {
      console.error("Error in mind reading guess:", error);
      res.status(500).json({ message: "Failed to make guess" });
    }
  });

  // Submit feedback when guess is wrong
  app.post("/api/mind-reading/feedback", async (req, res) => {
    try {
      const { category, history, aiGuess, actualAnswer, userId } = req.body;
      
      if (!category || !actualAnswer) {
        return res.status(400).json({ message: "Category and actual answer are required" });
      }

      // Create a signature from first 3 Q&A pairs for similarity matching
      const signature = (history || []).slice(0, 3)
        .map((h: any) => `${h.question.substring(0, 20)}:${h.answer}`)
        .join("|");

      // Create session record
      const session = await storage.createMindReadingSession({
        userId: userId || null,
        category,
        questionHistory: history || [],
        aiGuess: aiGuess || null,
        wasCorrect: false,
        questionCount: history?.length || 0,
      });

      // Create feedback record
      const feedback = await storage.createMindReadingFeedback({
        sessionId: session.id,
        actualAnswer,
        category,
        questionHistory: history || [],
        aiGuess: aiGuess || null,
        signature,
      });

      res.json({ 
        success: true, 
        message: "Thank you for your feedback! I'll learn from this.",
        feedbackId: feedback.id 
      });
    } catch (error) {
      console.error("Error saving mind reading feedback:", error);
      res.status(500).json({ message: "Failed to save feedback" });
    }
  });

  // Feedback chatbot endpoint
  const feedbackMessageSchema = z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().max(1000),
  });
  const feedbackChatSchema = z.object({
    messages: z.array(feedbackMessageSchema).max(50),
  });

  app.post("/api/feedback/chat", async (req, res) => {
    try {
      const parsed = feedbackChatSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid request format" });
      }

      const response = await getFeedbackChatResponse(parsed.data.messages);
      res.json({ response });
    } catch (error) {
      console.error("Error in feedback chat:", error);
      res.status(500).json({ message: "Failed to get chat response" });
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
      await storage.createActivity({
        userId,
        type: "badge_earned",
        badgeId: badge.id,
        message: `Earned the "${badge.name}" badge!`,
      });
    }
  }
}
