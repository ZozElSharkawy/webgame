import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  createGameSchema, 
  updateScoreSchema, 
  unlockCategorySchema,
  answerQuestionSchema 
} from "@shared/schema";
import { z } from "zod";

// Schema for updating game state
const updateGameSchema = z.object({
  selectedCategories: z.array(z.string()).optional(),
  isGameStarted: z.boolean().optional(),
  isGameEnded: z.boolean().optional(),
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Create new game
  app.post("/api/game", async (req, res) => {
    try {
      const validatedData = createGameSchema.parse(req.body);
      const gameState = await storage.createGame(validatedData.teams);
      res.json(gameState);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Get current game state
  app.get("/api/game", async (req, res) => {
    try {
      const gameState = await storage.getCurrentGame();
      if (!gameState) {
        return res.status(404).json({ error: "No active game" });
      }
      res.json(gameState);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Update game state (e.g., select categories, start game)
  app.patch("/api/game", async (req, res) => {
    try {
      // Validate with Zod schema
      const validatedUpdates = updateGameSchema.parse(req.body);
      
      // Remove undefined fields
      const updates = Object.fromEntries(
        Object.entries(validatedUpdates).filter(([_, value]) => value !== undefined)
      );
      
      const gameState = await storage.updateGameState(updates);
      res.json(gameState);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Reset game
  app.post("/api/game/reset", async (req, res) => {
    try {
      await storage.resetGame();
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get all categories
  app.get("/api/categories", async (req, res) => {
    try {
      const categories = await storage.getAllCategories();
      res.json(categories);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Unlock category
  app.post("/api/categories/unlock", async (req, res) => {
    try {
      const validatedData = unlockCategorySchema.parse(req.body);
      
      // Get current game to check team score
      const gameState = await storage.getCurrentGame();
      if (!gameState) {
        return res.status(404).json({ error: "No active game" });
      }

      // Get category to check unlock cost
      const categories = await storage.getAllCategories();
      const category = categories.find(c => c.id === validatedData.categoryId);
      if (!category) {
        return res.status(404).json({ error: "Category not found" });
      }

      // Check if team has enough points
      const team = gameState.teams.find(t => t.id === validatedData.teamId);
      if (!team || team.score < category.unlockCost) {
        return res.status(400).json({ error: "Insufficient points" });
      }

      // Deduct points from team
      await storage.updateTeamScore(validatedData.teamId, -category.unlockCost);

      // Unlock category
      const unlockedCategory = await storage.unlockCategory(validatedData.categoryId);
      
      // Return updated game state
      const updatedGameState = await storage.getCurrentGame();
      res.json({ category: unlockedCategory, gameState: updatedGameState });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Get questions for a category
  app.get("/api/questions/:categoryId", async (req, res) => {
    try {
      const questions = await storage.getQuestionsByCategoryId(req.params.categoryId);
      res.json(questions);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Answer a question
  app.post("/api/questions/answer", async (req, res) => {
    try {
      const validatedData = answerQuestionSchema.parse(req.body);
      
      // Mark question as answered
      await storage.markQuestionAnswered(validatedData.questionId);
      
      // Update team score if a team answered correctly
      if (validatedData.teamId !== null) {
        await storage.updateTeamScore(validatedData.teamId, validatedData.points);
      }
      
      // Switch turn to other team
      const gameState = await storage.getCurrentGame();
      if (gameState) {
        const currentTeam = gameState.teams.find(t => t.isActive);
        const nextTeam = gameState.teams.find(t => t.id !== currentTeam?.id);
        if (nextTeam) {
          await storage.setActiveTurn(nextTeam.id);
        }
      }
      
      // Return updated game state
      const updatedGameState = await storage.getCurrentGame();
      res.json(updatedGameState);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Update team score manually
  app.post("/api/game/score", async (req, res) => {
    try {
      const validatedData = updateScoreSchema.parse(req.body);
      const team = await storage.updateTeamScore(validatedData.teamId, validatedData.points);
      const gameState = await storage.getCurrentGame();
      res.json({ team, gameState });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Set active turn
  app.post("/api/game/turn", async (req, res) => {
    try {
      const { teamId } = req.body;
      const gameState = await storage.setActiveTurn(teamId);
      res.json(gameState);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
