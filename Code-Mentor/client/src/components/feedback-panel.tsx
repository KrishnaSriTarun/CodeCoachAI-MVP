import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import {
  CheckCircle2,
  XCircle,
  Lightbulb,
  Zap,
  Clock,
  HardDrive,
  ChevronRight,
  Sparkles,
  X
} from "lucide-react";
import type { AIFeedback, SubmissionResult } from "@shared/schema";
import { cn } from "@/lib/utils";

interface FeedbackPanelProps {
  feedback: AIFeedback | null;
  submissionResult: SubmissionResult | null;
  isLoading: boolean;
  onClose: () => void;
  xpEarned: number;
}

export function FeedbackPanel({
  feedback,
  submissionResult,
  isLoading,
  onClose,
  xpEarned,
}: FeedbackPanelProps) {
  if (isLoading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
        <Card className="w-full max-w-lg mx-4 p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
              <Sparkles className="h-5 w-5 text-primary animate-pulse" />
            </div>
            <div>
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-4 w-48 mt-1" />
            </div>
          </div>
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-16 w-full" />
          <div className="flex gap-2">
            <Skeleton className="h-8 w-24" />
            <Skeleton className="h-8 w-24" />
          </div>
        </Card>
      </div>
    );
  }

  if (!feedback || !submissionResult) return null;

  const allPassed = submissionResult.allPassed;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4 overflow-y-auto">
      <Card className="w-full max-w-lg relative max-h-[90vh] flex flex-col" data-testid="feedback-panel">
        <Button
          variant="ghost"
          size="icon"
          className="absolute right-2 top-2 z-10"
          onClick={onClose}
          data-testid="button-close-feedback"
        >
          <X className="h-4 w-4" />
        </Button>

        <ScrollArea className="flex-1 overflow-auto">
          <div className="p-6 space-y-6">
            <div className="flex items-start gap-4">
              <div className={cn(
                "w-12 h-12 rounded-full flex items-center justify-center shrink-0",
                allPassed ? "bg-success/20" : "bg-destructive/20"
              )}>
                {allPassed ? (
                  <CheckCircle2 className="h-6 w-6 text-success" />
                ) : (
                  <XCircle className="h-6 w-6 text-destructive" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-xl font-semibold" data-testid="text-result-title">
                    {allPassed ? "All Tests Passed!" : "Some Tests Failed"}
                  </h2>
                  {xpEarned > 0 && (
                    <Badge className="bg-primary/20 text-primary border-primary/30 gap-1">
                      <Zap className="h-3 w-3" />
                      +{xpEarned} XP
                    </Badge>
                  )}
                </div>
                <p className="text-muted-foreground text-sm mt-1">
                  {submissionResult.passedTests} of {submissionResult.totalTests} test cases passed
                </p>
              </div>
            </div>

            <div className={cn(
              "rounded-lg p-4 border",
              allPassed 
                ? "bg-success/5 border-success/20" 
                : "bg-card border-border"
            )}>
              <h3 className="font-medium text-sm mb-2 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                AI Analysis
              </h3>
              <p className="text-sm text-muted-foreground" data-testid="text-correctness">
                {feedback.correctness}
              </p>
            </div>

            {feedback.optimization && (
              <div className="rounded-lg p-4 border bg-warning/5 border-warning/20">
                <h3 className="font-medium text-sm mb-2 flex items-center gap-2">
                  <Lightbulb className="h-4 w-4 text-warning" />
                  Optimization Suggestions
                </h3>
                <p className="text-sm text-muted-foreground" data-testid="text-optimization">
                  {feedback.optimization}
                </p>
              </div>
            )}

            {feedback.complexity && (feedback.complexity.time || feedback.complexity.space) && (
              <div className="flex gap-4">
                {feedback.complexity.time && (
                  <div className="flex-1 rounded-lg p-3 bg-muted/50">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                      <Clock className="h-3.5 w-3.5" />
                      Time Complexity
                    </div>
                    <code className="text-sm font-medium font-mono" data-testid="text-time-complexity">
                      {feedback.complexity.time}
                    </code>
                  </div>
                )}
                {feedback.complexity.space && (
                  <div className="flex-1 rounded-lg p-3 bg-muted/50">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                      <HardDrive className="h-3.5 w-3.5" />
                      Space Complexity
                    </div>
                    <code className="text-sm font-medium font-mono" data-testid="text-space-complexity">
                      {feedback.complexity.space}
                    </code>
                  </div>
                )}
              </div>
            )}

            {feedback.suggestions.length > 0 && (
              <div>
                <h3 className="font-medium text-sm mb-3 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  Tips for Improvement
                </h3>
                <ul className="space-y-2" data-testid="list-suggestions">
                  {feedback.suggestions.map((suggestion, index) => (
                    <li 
                      key={index}
                      className="flex items-start gap-2 text-sm text-muted-foreground"
                    >
                      <ChevronRight className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      <span>{suggestion}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <Button 
              className="w-full" 
              onClick={onClose}
              data-testid="button-continue"
            >
              {allPassed ? "Continue to Next Problem" : "Try Again"}
            </Button>
          </div>
        </ScrollArea>
      </Card>
    </div>
  );
}
