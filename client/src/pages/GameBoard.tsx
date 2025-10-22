import { useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Navbar } from "@/components/Navbar";
import { ScoreCards } from "@/components/ScoreCards";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Trophy, Loader2 } from "lucide-react";
import type { GameState, Category } from "@shared/schema";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useState } from "react";

export default function GameBoard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [endGameDialogOpen, setEndGameDialogOpen] = useState(false);

  // Fetch game state
  const { data: gameState, isLoading, isError, error } = useQuery<GameState>({
    queryKey: ['/api/game'],
    refetchInterval: 1000, // Refresh every second to pick up changes from question page
    retry: false, // Don't retry 404s
  });

  // Fetch categories
  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['/api/categories'],
  });

  // Redirect to setup if no game exists or error occurs
  useEffect(() => {
    if (!isLoading && (isError || !gameState)) {
      // No active game (404) or other error - go back to setup
      setLocation('/');
    }
  }, [gameState, isLoading, isError, setLocation]);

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

  // Reset game mutation
  const resetGameMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/game/reset', {});
      return response;
    },
    onSuccess: () => {
      // Invalidate all queries: game, categories, and all questions
      queryClient.invalidateQueries({ queryKey: ['/api/game'] });
      queryClient.invalidateQueries({ queryKey: ['/api/categories'] });
      queryClient.invalidateQueries({ queryKey: ['/api/questions'], exact: false });
      setLocation('/');
    },
  });

  const handleScoreChange = (teamId: number, delta: number) => {
    updateScoreMutation.mutate({ teamId, points: delta });
  };

  const handleSetActiveTurn = (teamId: number) => {
    setActiveTurnMutation.mutate(teamId);
  };

  const handleQuestionClick = (categoryId: string, points: number) => {
    const questionKey = `${categoryId}-${points}`;
    
    if (gameState?.answeredQuestions.includes(questionKey)) {
      return;
    }

    // Navigate to question page - game state will be fetched there
    setLocation(`/question/${categoryId}/${points}`);
  };

  const handleEndGame = () => {
    setEndGameDialogOpen(true);
  };

  const handleResetGame = () => {
    resetGameMutation.mutate();
  };

  // Show loader only while initial fetch is in progress
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-12 h-12 animate-spin text-primary" />
      </div>
    );
  }

  // If no game or error, return null (useEffect will redirect)
  if (!gameState || isError) {
    return null;
  }

  const winner = gameState.teams.length === 2 
    ? gameState.teams[0].score > gameState.teams[1].score 
      ? gameState.teams[0] 
      : gameState.teams[1].score > gameState.teams[0].score 
        ? gameState.teams[1] 
        : null
    : null;

  const selectedCategoryObjects = categories.filter(cat => gameState.selectedCategories.includes(cat.id));

  return (
    <div className="min-h-screen bg-background pb-20">
      <Navbar />
      <ScoreCards 
        teams={gameState.teams}
        onScoreChange={handleScoreChange}
        onSetActiveTurn={handleSetActiveTurn}
      />
      
      <div className="pt-44 px-4">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-4xl font-display font-bold text-center mb-12">
            Game Board
          </h1>

          {/* Game Board Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {selectedCategoryObjects.map((category, index) => {
              return (
                <div 
                  key={category.id}
                  className="rounded-lg overflow-hidden shadow-lg"
                  style={{ 
                    animation: `fadeIn 0.3s ease-out ${index * 0.1}s backwards` 
                  }}
                >
                  {/* Category Header */}
                  <div className="bg-orange-gradient py-6 px-4 text-center">
                    <h2 
                      className="text-2xl font-display font-bold text-white"
                      data-testid={`text-category-${category.id}`}
                    >
                      {category.name}
                    </h2>
                  </div>

                  {/* Question Buttons */}
                  <div className="bg-card p-4 space-y-3">
                    {[200, 400, 600].map((points) => {
                      const questionKey = `${category.id}-${points}`;
                      const isAnswered = gameState.answeredQuestions.includes(questionKey);
                      const activeTeam = gameState.teams.find(t => t.isActive);
                      const teamGradient = activeTeam?.id === 1 ? "bg-team1-gradient" : "bg-team2-gradient";

                      return (
                        <button
                          key={points}
                          data-testid={`button-question-${category.id}-${points}`}
                          onClick={() => handleQuestionClick(category.id, points)}
                          disabled={isAnswered}
                          className={cn(
                            "w-full py-6 rounded-lg font-mono text-3xl font-bold transition-all duration-200",
                            isAnswered 
                              ? "opacity-30 grayscale cursor-not-allowed bg-muted" 
                              : `${teamGradient} text-white hover-elevate hover:scale-102 active-elevate-2`
                          )}
                        >
                          {points}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* End Game Button */}
      <div className="fixed bottom-6 right-6">
        <Button
          data-testid="button-end-game"
          onClick={handleEndGame}
          variant="outline"
          size="lg"
          className="border-2 border-orange font-semibold text-orange hover:bg-orange hover:text-white"
        >
          End Game
        </Button>
      </div>

      {/* End Game Dialog */}
      <Dialog open={endGameDialogOpen} onOpenChange={setEndGameDialogOpen}>
        <DialogContent data-testid="dialog-end-game" className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-3xl font-display font-bold text-center">
              Game Over!
            </DialogTitle>
          </DialogHeader>
          
          <div className="py-8">
            {winner ? (
              <div className="text-center space-y-4">
                <Trophy className="w-20 h-20 mx-auto text-warning" />
                <h2 className="text-2xl font-display font-bold">
                  {winner.name} Wins!
                </h2>
                <div className="text-5xl font-mono font-bold text-success">
                  {winner.score} points
                </div>
              </div>
            ) : (
              <div className="text-center space-y-4">
                <Trophy className="w-20 h-20 mx-auto text-muted-foreground" />
                <h2 className="text-2xl font-display font-bold">
                  It's a Tie!
                </h2>
                <div className="text-3xl font-mono font-bold">
                  {gameState.teams[0]?.score} points each
                </div>
              </div>
            )}

            <div className="mt-8 space-y-2">
              <h3 className="font-semibold text-center mb-4">Final Scores</h3>
              {gameState.teams.map((team, index) => (
                <div 
                  key={team.id}
                  data-testid={`final-score-team-${team.id}`}
                  className={cn(
                    "flex justify-between items-center p-4 rounded-lg",
                    index === 0 ? "bg-team1/20" : "bg-team2/20"
                  )}
                >
                  <span className="font-semibold">{team.name}</span>
                  <span className="text-2xl font-mono font-bold">{team.score}</span>
                </div>
              ))}
            </div>
          </div>
          
          <DialogFooter>
            <Button
              data-testid="button-play-again"
              onClick={handleResetGame}
              disabled={resetGameMutation.isPending}
              className="w-full bg-orange-gradient text-white font-semibold"
              size="lg"
            >
              {resetGameMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Resetting...
                </>
              ) : (
                "Play Again"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}
