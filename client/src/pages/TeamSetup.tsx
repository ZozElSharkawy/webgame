import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Navbar } from "@/components/Navbar";
import { ScoreCards } from "@/components/ScoreCards";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Lock, Check, X, Sparkles, Loader2 } from "lucide-react";
import type { Category, GameState } from "@shared/schema";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

export default function TeamSetup() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const [team1Name, setTeam1Name] = useState("");
  const [team1Score, setTeam1Score] = useState(0);
  const [team2Name, setTeam2Name] = useState("");
  const [team2Score, setTeam2Score] = useState(0);
  const [unlockDialogOpen, setUnlockDialogOpen] = useState(false);
  const [categoryToUnlock, setCategoryToUnlock] = useState<Category | null>(null);

  // Fetch categories
  const { data: categories = [], isLoading: categoriesLoading } = useQuery<Category[]>({
    queryKey: ['/api/categories'],
  });

  // Fetch game state
  const { data: gameState } = useQuery<GameState>({
    queryKey: ['/api/game'],
    retry: false,
  });

  // Derive selected categories from server state
  const selectedCategories = gameState?.selectedCategories || [];

  // Create game mutation
  const createGameMutation = useMutation({
    mutationFn: async (teams: { name: string; score: number; isActive: boolean }[]) => {
      const response = await apiRequest('POST', '/api/game', { teams });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/game'] });
      toast({
        title: "Teams assigned!",
        description: `Game created successfully`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error creating game",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Update game state mutation
  const updateGameMutation = useMutation({
    mutationFn: async (updates: Partial<GameState>) => {
      const response = await apiRequest('PATCH', '/api/game', updates);
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/game'] });
    },
  });

  // Update score mutation
  const updateScoreMutation = useMutation({
    mutationFn: async ({ teamId, points }: { teamId: number; points: number }) => {
      const response = await apiRequest('POST', '/api/game/score', { teamId, points });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/game'] });
    },
  });

  // Set active turn mutation
  const setActiveTurnMutation = useMutation({
    mutationFn: async (teamId: number) => {
      const response = await apiRequest('POST', '/api/game/turn', { teamId });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/game'] });
    },
  });

  // Unlock category mutation
  const unlockCategoryMutation = useMutation({
    mutationFn: async ({ categoryId, teamId }: { categoryId: string; teamId: number }) => {
      const response = await apiRequest('POST', '/api/categories/unlock', { 
        categoryId, 
        teamId,
      });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/categories'] });
      queryClient.invalidateQueries({ queryKey: ['/api/game'] });
      toast({
        title: "Category unlocked!",
        description: `${categoryToUnlock?.name} is now available`,
      });
      setUnlockDialogOpen(false);
      setCategoryToUnlock(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error unlocking category",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleAssignTeams = () => {
    if (!team1Name.trim() || !team2Name.trim()) {
      toast({
        title: "Team names required",
        description: "Please enter names for both teams",
        variant: "destructive",
      });
      return;
    }

    createGameMutation.mutate([
      { name: team1Name, score: team1Score, isActive: true },
      { name: team2Name, score: team2Score, isActive: false },
    ]);
  };

  const handleScoreChange = (teamId: number, delta: number) => {
    updateScoreMutation.mutate({ teamId, points: delta });
  };

  const handleSetActiveTurn = (teamId: number) => {
    setActiveTurnMutation.mutate(teamId);
  };

  const handleCategoryClick = (category: Category) => {
    if (category.isLocked) {
      if (!gameState) {
        toast({
          title: "Create teams first",
          description: "Please assign teams before unlocking categories",
          variant: "destructive",
        });
        return;
      }
      setCategoryToUnlock(category);
      setUnlockDialogOpen(true);
      return;
    }

    const newSelected = selectedCategories.includes(category.id)
      ? selectedCategories.filter(id => id !== category.id)
      : selectedCategories.length < 6
        ? [...selectedCategories, category.id]
        : selectedCategories;

    if (newSelected === selectedCategories && selectedCategories.length >= 6) {
      toast({
        title: "Maximum categories reached",
        description: "You can only select 6 categories",
        variant: "destructive",
      });
      return;
    }

    if (gameState) {
      updateGameMutation.mutate({ selectedCategories: newSelected });
    }
  };

  const handleUnlockCategory = (teamId: number) => {
    if (!categoryToUnlock || !gameState) return;

    const team = gameState.teams.find(t => t.id === teamId);
    if (!team || team.score < categoryToUnlock.unlockCost) {
      toast({
        title: "Insufficient points",
        description: `${team?.name} doesn't have enough points to unlock this category`,
        variant: "destructive",
      });
      return;
    }

    unlockCategoryMutation.mutate({
      categoryId: categoryToUnlock.id,
      teamId,
    });
  };

  const handleStartGame = () => {
    if (selectedCategories.length !== 6) {
      toast({
        title: "Select 6 categories",
        description: `You have selected ${selectedCategories.length}/6 categories`,
        variant: "destructive",
      });
      return;
    }

    if (!gameState) {
      toast({
        title: "Create teams first",
        description: "Please assign teams before starting the game",
        variant: "destructive",
      });
      return;
    }

    updateGameMutation.mutate({ isGameStarted: true });
    setLocation('/game');
  };

  const groupedCategories = categories.reduce((acc, cat) => {
    if (!acc[cat.groupName]) {
      acc[cat.groupName] = [];
    }
    acc[cat.groupName].push(cat);
    return acc;
  }, {} as Record<string, Category[]>);

  const selectedCategoryObjects = categories.filter(cat => selectedCategories.includes(cat.id));

  if (categoriesLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-12 h-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      {gameState && (
        <ScoreCards 
          teams={gameState.teams}
          onScoreChange={handleScoreChange}
          onSetActiveTurn={handleSetActiveTurn}
        />
      )}
      
      {/* Hero Section */}
      <div className="pt-16 bg-orange-gradient">
        <div className="max-w-7xl mx-auto px-4 py-16 text-center">
          <h1 className="text-5xl md:text-6xl font-display font-bold text-white mb-4">
            Challenge Your Knowledge
          </h1>
          <p className="text-xl text-white/90 max-w-2xl mx-auto">
            Compete head-to-head in the ultimate trivia showdown
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-12">
        {/* Team Setup Section */}
        <div className="mb-12">
          <h2 className="text-3xl font-display font-bold mb-6 text-center">
            Team Setup
          </h2>
          
          <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {/* Team 1 */}
            <Card className="p-6 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="team1-name">Team 1 Name</Label>
                <Input
                  id="team1-name"
                  data-testid="input-team1-name"
                  placeholder="Enter team name"
                  value={team1Name}
                  onChange={(e) => setTeam1Name(e.target.value)}
                  disabled={!!gameState}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="team1-score">Initial Score</Label>
                <Input
                  id="team1-score"
                  data-testid="input-team1-score"
                  type="number"
                  placeholder="0"
                  value={team1Score}
                  onChange={(e) => setTeam1Score(Number(e.target.value))}
                  disabled={!!gameState}
                />
              </div>
            </Card>

            {/* Team 2 */}
            <Card className="p-6 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="team2-name">Team 2 Name</Label>
                <Input
                  id="team2-name"
                  data-testid="input-team2-name"
                  placeholder="Enter team name"
                  value={team2Name}
                  onChange={(e) => setTeam2Name(e.target.value)}
                  disabled={!!gameState}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="team2-score">Initial Score</Label>
                <Input
                  id="team2-score"
                  data-testid="input-team2-score"
                  type="number"
                  placeholder="0"
                  value={team2Score}
                  onChange={(e) => setTeam2Score(Number(e.target.value))}
                  disabled={!!gameState}
                />
              </div>
            </Card>
          </div>

          <div className="flex justify-center mt-6">
            <Button
              data-testid="button-assign-teams"
              onClick={handleAssignTeams}
              size="lg"
              className="bg-orange-gradient text-white font-semibold px-8"
              disabled={createGameMutation.isPending || !!gameState}
            >
              {createGameMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Assigning...
                </>
              ) : gameState ? (
                "Teams Assigned"
              ) : (
                "Assign Teams"
              )}
            </Button>
          </div>
        </div>

        {/* Category Selection */}
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <h2 className="text-3xl font-display font-bold mb-6">
              Select Categories
            </h2>

            <Accordion type="multiple" className="space-y-4">
              {Object.entries(groupedCategories).map(([groupName, cats]) => (
                <AccordionItem key={groupName} value={groupName} className="border rounded-lg">
                  <AccordionTrigger 
                    className="px-6 py-4 hover:no-underline hover-elevate"
                    data-testid={`accordion-trigger-${groupName}`}
                  >
                    <span className="text-lg font-semibold">{groupName}</span>
                  </AccordionTrigger>
                  <AccordionContent className="px-6 pb-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {cats.map((category) => {
                        const isSelected = selectedCategories.includes(category.id);
                        
                        return (
                          <button
                            key={category.id}
                            data-testid={`button-category-${category.id}`}
                            onClick={() => handleCategoryClick(category)}
                            disabled={!gameState}
                            className={cn(
                              "relative p-4 rounded-lg text-left transition-all duration-200 border-2",
                              category.isLocked && "opacity-60 border-warning",
                              !category.isLocked && !isSelected && "border-border hover-elevate",
                              isSelected && "bg-team1/20 border-team1",
                              !gameState && "opacity-50 cursor-not-allowed"
                            )}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-medium">{category.name}</span>
                              {category.isLocked && (
                                <Lock className="w-4 h-4 text-warning" />
                              )}
                              {isSelected && (
                                <Check className="w-5 h-5 text-team1" />
                              )}
                            </div>
                            {category.isLocked && (
                              <div className="text-xs text-warning mt-1">
                                {category.unlockCost} points to unlock
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>

          {/* Selected Categories Panel */}
          <div className="lg:sticky lg:top-24 lg:self-start">
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-display font-bold">
                  Selected Categories
                </h3>
                <div className="text-sm font-medium text-muted-foreground">
                  {selectedCategories.length}/6
                </div>
              </div>

              {selectedCategories.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Sparkles className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">Select 6 categories to start</p>
                </div>
              ) : (
                <div className="space-y-2 mb-6">
                  {selectedCategoryObjects.map((category) => (
                    <div
                      key={category.id}
                      data-testid={`selected-category-${category.id}`}
                      className="flex items-center justify-between p-3 rounded-lg bg-muted"
                    >
                      <span className="text-sm font-medium">{category.name}</span>
                      <button
                        data-testid={`button-remove-category-${category.id}`}
                        onClick={() => handleCategoryClick(category)}
                        className="text-muted-foreground hover:text-destructive transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <Button
                data-testid="button-start-game"
                onClick={handleStartGame}
                disabled={selectedCategories.length !== 6 || !gameState || updateGameMutation.isPending}
                className="w-full bg-orange-gradient text-white font-semibold"
                size="lg"
              >
                {updateGameMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Starting...
                  </>
                ) : (
                  "Start Game"
                )}
              </Button>
            </Card>
          </div>
        </div>
      </div>

      {/* Unlock Category Dialog */}
      <Dialog open={unlockDialogOpen} onOpenChange={setUnlockDialogOpen}>
        <DialogContent data-testid="dialog-unlock-category">
          <DialogHeader>
            <DialogTitle>Unlock Category</DialogTitle>
            <DialogDescription>
              {categoryToUnlock && (
                <>
                  <span className="font-semibold">{categoryToUnlock.name}</span> is locked.
                  Which team will spend <span className="font-semibold">{categoryToUnlock.unlockCost} points</span> to unlock it?
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setUnlockDialogOpen(false)}
              data-testid="button-cancel-unlock"
              disabled={unlockCategoryMutation.isPending}
            >
              Cancel
            </Button>
            {gameState?.teams.map((team, index) => (
              <Button
                key={team.id}
                data-testid={`button-unlock-with-team-${team.id}`}
                onClick={() => handleUnlockCategory(team.id)}
                disabled={unlockCategoryMutation.isPending}
                className={cn(
                  "font-semibold",
                  index === 0 ? "bg-team1-gradient" : "bg-team2-gradient"
                )}
              >
                {unlockCategoryMutation.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : null}
                {team.name} ({team.score} pts)
              </Button>
            ))}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
