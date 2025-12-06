import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, BookOpen, CheckCircle2, Lightbulb, Loader2, Lock, Sparkles } from "lucide-react";
import type { CodingQuestion, Difficulty, User, HintResponse } from "@shared/schema";
import { HINT_COSTS } from "@shared/schema";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface ProblemPanelProps {
  question: CodingQuestion | null;
  isLoading: boolean;
  user?: User | null;
}

const difficultyColors: Record<Difficulty, string> = {
  easy: "bg-success/10 text-success border-success/20",
  medium: "bg-warning/10 text-warning border-warning/20",
  hard: "bg-destructive/10 text-destructive border-destructive/20",
};

const difficultyLabels: Record<Difficulty, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
};

const hintLevelDescriptions = {
  1: "General approach",
  2: "Specific guidance",
  3: "Detailed solution",
};

export function ProblemPanel({ question, isLoading, user }: ProblemPanelProps) {
  const [hints, setHints] = useState<Record<number, string>>({});
  const [activeHintLevel, setActiveHintLevel] = useState<number | null>(null);
  const { toast } = useToast();

  const hintMutation = useMutation({
    mutationFn: async (level: number) => {
      const res = await apiRequest("POST", "/api/hints", {
        questionId: question?.id,
        level,
      });
      return res.json() as Promise<HintResponse>;
    },
    onSuccess: (data) => {
      setHints(prev => ({ ...prev, [data.level]: data.hint }));
      setActiveHintLevel(null);
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: `Hint Level ${data.level} Unlocked`,
        description: `${data.cost} XP deducted from your balance.`,
      });
    },
    onError: (error: any) => {
      setActiveHintLevel(null);
      const message = error?.message || "Failed to get hint";
      toast({
        title: "Could not get hint",
        description: message,
        variant: "destructive",
      });
    },
  });

  const requestHint = (level: number) => {
    if (!question) {
      return;
    }

    if (!user) {
      toast({
        title: "Login Required",
        description: "You need to be logged in to use hints.",
        variant: "destructive",
      });
      return;
    }

    const cost = HINT_COSTS[level as keyof typeof HINT_COSTS];
    if ((user.xp || 0) < cost) {
      toast({
        title: "Not Enough XP",
        description: `You need ${cost} XP but only have ${user.xp || 0} XP.`,
        variant: "destructive",
      });
      return;
    }

    setActiveHintLevel(level);
    hintMutation.mutate(level);
  };

  if (isLoading) {
    return (
      <div className="h-full p-4 space-y-4">
        <div className="flex items-center gap-3">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-6 w-16" />
        </div>
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-5/6" />
        <div className="mt-6 space-y-3">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-24 w-full" />
        </div>
        <div className="mt-4 space-y-3">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    );
  }

  if (!question) {
    return (
      <div className="h-full flex items-center justify-center p-8">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto">
            <BookOpen className="h-8 w-8 text-muted-foreground" />
          </div>
          <div>
            <h3 className="font-medium text-lg">No Problem Selected</h3>
            <p className="text-muted-foreground text-sm mt-1">
              Click "New Problem" to generate a coding challenge
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <ScrollArea className="h-full">
      <div className="p-4 space-y-6">
        <div>
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <h1 className="text-xl font-semibold" data-testid="text-problem-title">
              {question.title}
            </h1>
            <Badge 
              variant="outline" 
              className={cn("capitalize border", difficultyColors[question.difficulty])}
              data-testid="badge-difficulty"
            >
              {difficultyLabels[question.difficulty]}
            </Badge>
          </div>
          <p className="text-muted-foreground text-sm mt-2" data-testid="text-problem-description">
            {question.description}
          </p>
        </div>

        <div className="space-y-3">
          <h2 className="font-medium flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-success" />
            Examples
          </h2>
          <div className="space-y-3" data-testid="problem-examples">
            {question.examples.map((example, index) => (
              <Card key={index} className="p-3 bg-muted/30">
                <div className="space-y-2 font-mono text-sm">
                  <div>
                    <span className="text-muted-foreground">Input: </span>
                    <code className="text-foreground">{example.input}</code>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Output: </span>
                    <code className="text-success">{example.output}</code>
                  </div>
                  {example.explanation && (
                    <div className="text-muted-foreground text-xs mt-2 pt-2 border-t border-border/50">
                      <span className="font-sans">Explanation: </span>
                      {example.explanation}
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="font-medium flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-warning" />
            Constraints
          </h2>
          <ul className="space-y-1.5 text-sm text-muted-foreground" data-testid="problem-constraints">
            {question.constraints.map((constraint, index) => (
              <li key={index} className="flex items-start gap-2">
                <span className="text-muted-foreground/50 mt-0.5">•</span>
                <code className="font-mono text-foreground/80">{constraint}</code>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3">
          <h2 className="font-medium flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            AI Hints
            {user && (
              <span className="text-xs text-muted-foreground font-normal ml-auto">
                Your XP: {user.xp || 0}
              </span>
            )}
          </h2>
          <div className="space-y-2" data-testid="hints-section">
            {[1, 2, 3].map((level) => {
              const cost = HINT_COSTS[level as keyof typeof HINT_COSTS];
              const isUnlocked = hints[level] !== undefined;
              const isLoading = activeHintLevel === level;
              const canAfford = user && (user.xp || 0) >= cost;
              const previousUnlocked = level === 1 || hints[level - 1] !== undefined;

              return (
                <div key={level} className="space-y-2">
                  {isUnlocked ? (
                    <Card className="p-3 bg-success/5 border-success/20">
                      <div className="flex items-start gap-2">
                        <Lightbulb className="h-4 w-4 text-success mt-0.5 shrink-0" />
                        <div className="space-y-1 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-medium text-success">
                              Hint {level}: {hintLevelDescriptions[level as keyof typeof hintLevelDescriptions]}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                            {hints[level]}
                          </p>
                        </div>
                      </div>
                    </Card>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full justify-between"
                      onClick={() => requestHint(level)}
                      disabled={isLoading || !previousUnlocked || !user}
                      data-testid={`button-hint-${level}`}
                    >
                      <span className="flex items-center gap-2">
                        {!previousUnlocked ? (
                          <Lock className="h-3.5 w-3.5" />
                        ) : isLoading ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Lightbulb className="h-3.5 w-3.5" />
                        )}
                        Hint {level}: {hintLevelDescriptions[level as keyof typeof hintLevelDescriptions]}
                      </span>
                      <Badge 
                        variant={canAfford ? "secondary" : "outline"} 
                        className={cn(
                          "text-xs",
                          !canAfford && "text-muted-foreground"
                        )}
                      >
                        {cost} XP
                      </Badge>
                    </Button>
                  )}
                </div>
              );
            })}
            {!user && (
              <p className="text-xs text-muted-foreground text-center py-1">
                Log in to use hints
              </p>
            )}
          </div>
        </div>

        <div className="pt-2">
          <Card className="p-3 bg-primary/5 border-primary/20">
            <div className="flex items-start gap-2">
              <Lightbulb className="h-4 w-4 text-primary mt-0.5 shrink-0" />
              <p className="text-sm text-muted-foreground">
                Write your solution in the editor. Use the "Run Code" button to test with examples,
                or "Submit" to run all test cases and get AI feedback.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </ScrollArea>
  );
}
