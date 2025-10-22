import { useState, useEffect, useRef } from "react";
import { useLocation, useRoute } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Play, Pause, RotateCcw, Loader2 } from "lucide-react";
import type { GameState, Question } from "@shared/schema";
import { cn } from "@/lib/utils";
import { apiRequest, queryClient } from "@/lib/queryClient";

export default function QuestionPage() {
  const [, setLocation] = useLocation();
  const [, params] = useRoute("/question/:categoryId/:points");
  
  const [showAnswer, setShowAnswer] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const [isPaused, setIsPaused] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const categoryId = params?.categoryId;
  const points = params?.points ? parseInt(params.points) : 0;
  const questionKey = `${categoryId}-${points}`;

  useEffect(() => {
    if (!categoryId || !points) {
      setLocation('/game');
    }
  }, [categoryId, points, setLocation]);

  // Fetch game state
  const { data: gameState } = useQuery<GameState>({
    queryKey: ['/api/game'],
  });

  // Fetch questions for this category
  const { data: questions = [] } = useQuery<Question[]>({
    queryKey: ['/api/questions', categoryId],
    enabled: !!categoryId,
  });

  // Answer question mutation
  const answerQuestionMutation = useMutation({
    mutationFn: async ({ teamId, questionPoints }: { teamId: number | null; questionPoints: number }) => {
      if (!questionKey) throw new Error("No question key");
      
      const response = await apiRequest('POST', '/api/questions/answer', {
        questionId: questionKey,
        teamId,
        points: questionPoints,
      });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/game'] });
      setLocation('/game');
    },
  });

  // Timer logic
  useEffect(() => {
    if (!isPaused && timeLeft > 0) {
      timerRef.current = setTimeout(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [timeLeft, isPaused]);

  const handlePauseResume = () => {
    setIsPaused(prev => !prev);
  };

  const handleReset = () => {
    setTimeLeft(60);
    setIsPaused(false);
  };

  const handleRestart = () => {
    setTimeLeft(60);
    setIsPaused(false);
    setShowAnswer(false);
  };

  const handleTeamAnswer = (teamId: number | null) => {
    if (!points) return;
    
    answerQuestionMutation.mutate({
      teamId,
      questionPoints: points,
    });
  };

  const question = questions.find(q => q.points === points);
  
  if (!gameState || !question) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-12 h-12 animate-spin text-primary" />
      </div>
    );
  }

  const timerColor = timeLeft > 30 ? "text-success" : timeLeft > 10 ? "text-warning" : "text-destructive";
  const progressPercentage = (timeLeft / 60) * 100;
  const circumference = 2 * Math.PI * 90;
  const strokeDashoffset = circumference - (progressPercentage / 100) * circumference;

  const activeTeam = gameState.teams.find(t => t.isActive);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      
      <div className="flex-1 flex items-center justify-center px-4 pt-24 pb-12">
        <div className="max-w-4xl w-full space-y-8">
          {/* Category and Points */}
          <div className="text-center space-y-4">
            <Badge 
              className="bg-orange-gradient text-white text-base px-4 py-2"
              data-testid="badge-category"
            >
              {categoryId}
            </Badge>
            <div 
              className={cn(
                "text-6xl font-mono font-bold",
                activeTeam?.id === 1 ? "text-team1" : "text-team2"
              )}
              data-testid="text-points"
            >
              {points}
            </div>
          </div>

          {/* Question */}
          <div className="bg-card rounded-lg p-8 shadow-xl">
            <p 
              className="text-2xl text-center leading-relaxed"
              data-testid="text-question"
            >
              {question.questionText}
            </p>
          </div>

          {/* Media Placeholder */}
          <div className="aspect-video border-2 border-dashed border-border rounded-lg flex items-center justify-center bg-muted/30">
            <p className="text-muted-foreground text-sm">Media Placeholder</p>
          </div>

          {/* Timer */}
          <div className="flex flex-col items-center gap-4">
            <div className="relative">
              <svg width="200" height="200" className="transform -rotate-90">
                <circle
                  cx="100"
                  cy="100"
                  r="90"
                  stroke="currentColor"
                  strokeWidth="8"
                  fill="none"
                  className="text-muted"
                />
                <circle
                  cx="100"
                  cy="100"
                  r="90"
                  stroke="currentColor"
                  strokeWidth="8"
                  fill="none"
                  className={timerColor}
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  style={{ transition: 'stroke-dashoffset 1s linear' }}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span 
                  className={cn("text-4xl font-mono font-bold", timerColor)}
                  data-testid="text-timer"
                >
                  {timeLeft}s
                </span>
              </div>
            </div>

            {/* Timer Controls */}
            <div className="flex gap-3">
              <Button
                data-testid="button-pause-resume"
                onClick={handlePauseResume}
                size="icon"
                variant="outline"
                className="w-12 h-12"
              >
                {isPaused ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
              </Button>
              <Button
                data-testid="button-reset-timer"
                onClick={handleReset}
                size="icon"
                variant="outline"
                className="w-12 h-12"
              >
                <RotateCcw className="w-5 h-5" />
              </Button>
              <Button
                data-testid="button-restart-timer"
                onClick={handleRestart}
                size="icon"
                variant="outline"
                className="w-12 h-12"
              >
                <RotateCcw className="w-5 h-5" />
              </Button>
            </div>
          </div>

          {/* Show Answer Button */}
          {!showAnswer ? (
            <div className="flex justify-center">
              <Button
                data-testid="button-show-answer"
                onClick={() => setShowAnswer(true)}
                size="lg"
                className="bg-orange-gradient text-white font-semibold px-8 py-4 text-lg"
              >
                Show Answer
              </Button>
            </div>
          ) : (
            <>
              {/* Answer */}
              <div 
                className="bg-success/20 border-2 border-success rounded-lg p-6 text-center animate-in fade-in duration-500"
                data-testid="container-answer"
              >
                <p className="text-sm font-semibold text-success mb-2">ANSWER</p>
                <p className="text-2xl font-bold">{question.answer}</p>
              </div>

              {/* Team Selection Buttons */}
              <div className="grid grid-cols-3 gap-4">
                {gameState.teams.map((team, index) => (
                  <Button
                    key={team.id}
                    data-testid={`button-score-team-${team.id}`}
                    onClick={() => handleTeamAnswer(team.id)}
                    disabled={answerQuestionMutation.isPending}
                    size="lg"
                    className={cn(
                      "font-semibold flex flex-col items-center gap-2 py-6",
                      index === 0 ? "bg-team1-gradient" : "bg-team2-gradient"
                    )}
                  >
                    {answerQuestionMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <span>{team.name}</span>
                        <span className="text-sm opacity-90">+{points} pts</span>
                      </>
                    )}
                  </Button>
                ))}
                <Button
                  data-testid="button-score-no-one"
                  onClick={() => handleTeamAnswer(null)}
                  disabled={answerQuestionMutation.isPending}
                  size="lg"
                  variant="outline"
                  className="font-semibold flex flex-col items-center gap-2 py-6"
                >
                  {answerQuestionMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <span>No One</span>
                      <span className="text-sm opacity-70">+0 pts</span>
                    </>
                  )}
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
