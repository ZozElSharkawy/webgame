import type { Team, Category, Question, GameState } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Game State
  createGame(teams: Team[]): Promise<GameState>;
  getCurrentGame(): Promise<GameState | null>;
  updateGameState(updates: Partial<GameState>): Promise<GameState>;
  resetGame(): Promise<void>;
  
  // Categories
  getAllCategories(): Promise<Category[]>;
  unlockCategory(categoryId: string): Promise<Category>;
  
  // Questions
  getQuestionsByCategoryId(categoryId: string): Promise<Question[]>;
  markQuestionAnswered(questionId: string): Promise<void>;
  
  // Scores
  updateTeamScore(teamId: number, points: number): Promise<Team>;
  setActiveTurn(teamId: number): Promise<GameState>;
}

export class MemStorage implements IStorage {
  private gameState: GameState | null = null;
  private categories: Map<string, Category>;
  private questions: Map<string, Question>;
  private unlockedCategories: Set<string>;

  constructor() {
    this.categories = new Map();
    this.questions = new Map();
    this.unlockedCategories = new Set();
    this.initializeCategories();
    this.initializeQuestions();
  }

  private initializeCategories() {
    const categories: Category[] = [
      // Science & Technology
      { id: "sci1", name: "Physics", groupName: "Science & Technology", isLocked: false, unlockCost: 0 },
      { id: "sci2", name: "Chemistry", groupName: "Science & Technology", isLocked: false, unlockCost: 0 },
      { id: "sci3", name: "Biology", groupName: "Science & Technology", isLocked: false, unlockCost: 0 },
      { id: "sci4", name: "Computer Science", groupName: "Science & Technology", isLocked: true, unlockCost: 200 },
      
      // History & Geography
      { id: "hist1", name: "Ancient History", groupName: "History & Geography", isLocked: false, unlockCost: 0 },
      { id: "hist2", name: "Modern History", groupName: "History & Geography", isLocked: false, unlockCost: 0 },
      { id: "hist3", name: "World Geography", groupName: "History & Geography", isLocked: true, unlockCost: 200 },
      { id: "hist4", name: "U.S. Geography", groupName: "History & Geography", isLocked: false, unlockCost: 0 },
      
      // Arts & Literature
      { id: "art1", name: "Classical Music", groupName: "Arts & Literature", isLocked: false, unlockCost: 0 },
      { id: "art2", name: "Modern Art", groupName: "Arts & Literature", isLocked: false, unlockCost: 0 },
      { id: "art3", name: "Literature", groupName: "Arts & Literature", isLocked: false, unlockCost: 0 },
      { id: "art4", name: "Poetry", groupName: "Arts & Literature", isLocked: true, unlockCost: 300 },
      
      // Entertainment
      { id: "ent1", name: "Movies", groupName: "Entertainment", isLocked: false, unlockCost: 0 },
      { id: "ent2", name: "TV Shows", groupName: "Entertainment", isLocked: false, unlockCost: 0 },
      { id: "ent3", name: "Music", groupName: "Entertainment", isLocked: false, unlockCost: 0 },
      { id: "ent4", name: "Video Games", groupName: "Entertainment", isLocked: true, unlockCost: 200 },
      
      // Sports & Games
      { id: "sport1", name: "Football", groupName: "Sports & Games", isLocked: false, unlockCost: 0 },
      { id: "sport2", name: "Basketball", groupName: "Sports & Games", isLocked: false, unlockCost: 0 },
      { id: "sport3", name: "Tennis", groupName: "Sports & Games", isLocked: false, unlockCost: 0 },
      { id: "sport4", name: "Olympics", groupName: "Sports & Games", isLocked: true, unlockCost: 200 },
      
      // General Knowledge
      { id: "gen1", name: "World Capitals", groupName: "General Knowledge", isLocked: false, unlockCost: 0 },
      { id: "gen2", name: "Famous People", groupName: "General Knowledge", isLocked: false, unlockCost: 0 },
      { id: "gen3", name: "Inventions", groupName: "General Knowledge", isLocked: false, unlockCost: 0 },
      { id: "gen4", name: "Mythology", groupName: "General Knowledge", isLocked: true, unlockCost: 250 },
    ];

    categories.forEach(cat => this.categories.set(cat.id, cat));
  }

  private initializeQuestions() {
    const categoryIds = Array.from(this.categories.keys());
    
    categoryIds.forEach(categoryId => {
      [200, 400, 600].forEach(points => {
        const question: Question = {
          id: `${categoryId}-${points}`,
          categoryId,
          points,
          questionText: `Sample question for ${categoryId} worth ${points} points`,
          answer: `Sample answer for ${categoryId} (${points} points)`,
          mediaPlaceholder: undefined,
        };
        this.questions.set(question.id, question);
      });
    });
  }

  async createGame(teams: Team[]): Promise<GameState> {
    const id = randomUUID();
    this.gameState = {
      id,
      teams: teams.map((team, index) => ({
        ...team,
        id: index + 1,
        isActive: index === 0, // First team starts
      })),
      selectedCategories: [],
      answeredQuestions: [],
      currentTurnTeamId: 1,
      isGameStarted: false,
      isGameEnded: false,
    };
    return this.gameState;
  }

  async getCurrentGame(): Promise<GameState | null> {
    return this.gameState;
  }

  async updateGameState(updates: Partial<GameState>): Promise<GameState> {
    if (!this.gameState) {
      throw new Error("No active game");
    }
    this.gameState = { ...this.gameState, ...updates };
    return this.gameState;
  }

  async resetGame(): Promise<void> {
    this.gameState = null;
    this.unlockedCategories.clear();
  }

  async getAllCategories(): Promise<Category[]> {
    return Array.from(this.categories.values()).map(cat => ({
      ...cat,
      isLocked: cat.isLocked && !this.unlockedCategories.has(cat.id),
    }));
  }

  async unlockCategory(categoryId: string): Promise<Category> {
    const category = this.categories.get(categoryId);
    if (!category) {
      throw new Error("Category not found");
    }
    this.unlockedCategories.add(categoryId);
    return { ...category, isLocked: false };
  }

  async getQuestionsByCategoryId(categoryId: string): Promise<Question[]> {
    return Array.from(this.questions.values()).filter(q => q.categoryId === categoryId);
  }

  async markQuestionAnswered(questionId: string): Promise<void> {
    if (!this.gameState) {
      throw new Error("No active game");
    }
    if (!this.gameState.answeredQuestions.includes(questionId)) {
      this.gameState.answeredQuestions.push(questionId);
    }
  }

  async updateTeamScore(teamId: number, points: number): Promise<Team> {
    if (!this.gameState) {
      throw new Error("No active game");
    }
    
    const team = this.gameState.teams.find(t => t.id === teamId);
    if (!team) {
      throw new Error("Team not found");
    }
    
    team.score = Math.max(0, team.score + points);
    return team;
  }

  async setActiveTurn(teamId: number): Promise<GameState> {
    if (!this.gameState) {
      throw new Error("No active game");
    }
    
    this.gameState.teams = this.gameState.teams.map(team => ({
      ...team,
      isActive: team.id === teamId,
    }));
    this.gameState.currentTurnTeamId = teamId;
    
    return this.gameState;
  }
}

export const storage = new MemStorage();
