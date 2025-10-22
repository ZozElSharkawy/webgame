import { Plus, Minus } from "lucide-react";
import type { Team } from "@shared/schema";
import { cn } from "@/lib/utils";

interface ScoreCardsProps {
  teams: Team[];
  onScoreChange: (teamId: number, delta: number) => void;
  onSetActiveTurn: (teamId: number) => void;
}

export function ScoreCards({ teams, onScoreChange, onSetActiveTurn }: ScoreCardsProps) {
  if (teams.length === 0) return null;

  return (
    <div className="fixed top-20 left-0 right-0 z-40 px-4">
      <div className="max-w-7xl mx-auto flex justify-between gap-4">
        {teams.map((team, index) => {
          const teamColor = index === 0 ? "team1" : "team2";
          const borderColor = index === 0 ? "border-team1" : "border-team2";
          
          return (
            <div
              key={team.id}
              data-testid={`card-team-${team.id}`}
              onClick={() => onSetActiveTurn(team.id)}
              className={cn(
                "flex-1 max-w-xs bg-card/95 backdrop-blur-sm rounded-lg p-4 border-l-4 transition-all duration-300 hover-elevate cursor-pointer",
                borderColor,
                team.isActive && "ring-4 ring-offset-2 ring-offset-background scale-105 shadow-2xl",
                team.isActive && (index === 0 ? "ring-team1/50" : "ring-team2/50")
              )}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 
                    className={cn(
                      "text-lg font-display font-bold",
                      `text-${teamColor}`
                    )}
                    data-testid={`text-team-name-${team.id}`}
                  >
                    {team.name}
                  </h3>
                  {team.isActive && (
                    <span className="text-xs font-medium text-muted-foreground px-2 py-1 bg-muted rounded">
                      Active Turn
                    </span>
                  )}
                </div>
                
                <div className="flex items-center justify-between">
                  <div 
                    className="text-4xl font-display font-bold font-mono tabular-nums"
                    data-testid={`text-score-${team.id}`}
                  >
                    {team.score}
                  </div>
                  
                  <div className="flex gap-2">
                    <button
                      data-testid={`button-decrease-score-${team.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onScoreChange(team.id, -100);
                      }}
                      className="w-10 h-10 rounded-md bg-destructive/20 border border-destructive/40 flex items-center justify-center hover-elevate transition-all duration-200"
                    >
                      <Minus className="w-4 h-4 text-destructive" />
                    </button>
                    <button
                      data-testid={`button-increase-score-${team.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onScoreChange(team.id, 100);
                      }}
                      className="w-10 h-10 rounded-md bg-success/20 border border-success/40 flex items-center justify-center hover-elevate transition-all duration-200"
                    >
                      <Plus className="w-4 h-4 text-success" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
