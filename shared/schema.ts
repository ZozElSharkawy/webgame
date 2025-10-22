import { z } from "zod";

// Team Schema
export const teamSchema = z.object({
  id: z.number(),
  name: z.string().min(1, "Team name is required"),
  score: z.number().default(0),
  isActive: z.boolean().default(false),
});

export type Team = z.infer<typeof teamSchema>;

export const insertTeamSchema = teamSchema.omit({ id: true });
export type InsertTeam = z.infer<typeof insertTeamSchema>;

// Category Schema
export const categorySchema = z.object({
  id: z.string(),
  name: z.string(),
  groupName: z.string(),
  isLocked: z.boolean().default(false),
  unlockCost: z.number().default(0),
});

export type Category = z.infer<typeof categorySchema>;

// Question Schema
export const questionSchema = z.object({
  id: z.string(),
  categoryId: z.string(),
  points: z.number(),
  questionText: z.string(),
  answer: z.string(),
  mediaPlaceholder: z.string().optional(),
});

export type Question = z.infer<typeof questionSchema>;

// Game State Schema
export const gameStateSchema = z.object({
  id: z.string(),
  teams: z.array(teamSchema),
  selectedCategories: z.array(z.string()),
  answeredQuestions: z.array(z.string()),
  currentTurnTeamId: z.number().nullable(),
  isGameStarted: z.boolean().default(false),
  isGameEnded: z.boolean().default(false),
});

export type GameState = z.infer<typeof gameStateSchema>;

export const createGameSchema = z.object({
  teams: z.array(insertTeamSchema).length(2, "Must have exactly 2 teams"),
});

export type CreateGame = z.infer<typeof createGameSchema>;

export const updateScoreSchema = z.object({
  teamId: z.number(),
  points: z.number(),
});

export type UpdateScore = z.infer<typeof updateScoreSchema>;

export const selectCategorySchema = z.object({
  categoryId: z.string(),
});

export type SelectCategory = z.infer<typeof selectCategorySchema>;

export const unlockCategorySchema = z.object({
  categoryId: z.string(),
  teamId: z.number(),
});

export type UnlockCategory = z.infer<typeof unlockCategorySchema>;

export const answerQuestionSchema = z.object({
  questionId: z.string(),
  teamId: z.number().nullable(),
  points: z.number(),
});

export type AnswerQuestion = z.infer<typeof answerQuestionSchema>;
