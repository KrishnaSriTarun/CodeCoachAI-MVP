import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Play, Send, RotateCcw, Plus, Loader2 } from "lucide-react";
import type { Language, Difficulty } from "@shared/schema";
import { cn } from "@/lib/utils";

interface EditorToolbarProps {
  language: Language;
  difficulty: Difficulty;
  onDifficultyChange: (difficulty: Difficulty) => void;
  onRun: () => void;
  onSubmit: () => void;
  onReset: () => void;
  onNewProblem: () => void;
  isRunning: boolean;
  isSubmitting: boolean;
  isGenerating: boolean;
}

const difficulties: { value: Difficulty; label: string }[] = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
];

export function EditorToolbar({
  language,
  difficulty,
  onDifficultyChange,
  onRun,
  onSubmit,
  onReset,
  onNewProblem,
  isRunning,
  isSubmitting,
  isGenerating,
}: EditorToolbarProps) {
  const isDisabled = isRunning || isSubmitting || isGenerating;

  return (
    <div className="h-12 border-b bg-editor flex items-center justify-between px-3 gap-2">
      <div className="flex items-center gap-2">
        <Select
          value={difficulty}
          onValueChange={(value) => onDifficultyChange(value as Difficulty)}
          disabled={isDisabled}
        >
          <SelectTrigger 
            className="w-28 h-8 bg-muted/10 border-border/30 text-editor-foreground text-sm"
            data-testid="select-difficulty"
          >
            <SelectValue placeholder="Difficulty" />
          </SelectTrigger>
          <SelectContent>
            {difficulties.map((diff) => (
              <SelectItem key={diff.value} value={diff.value}>
                {diff.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button
          variant="outline"
          size="sm"
          onClick={onNewProblem}
          disabled={isDisabled}
          className="bg-muted/10 border-border/30 text-editor-foreground gap-1.5"
          data-testid="button-new-problem"
        >
          {isGenerating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          <span className="hidden sm:inline">New Problem</span>
        </Button>

        <Button
          variant="ghost"
          size="icon"
          onClick={onReset}
          disabled={isDisabled}
          className="text-muted-foreground"
          data-testid="button-reset-code"
        >
          <RotateCcw className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={onRun}
          disabled={isDisabled}
          className={cn(
            "gap-1.5 border-success/30 text-success",
            "bg-success/10"
          )}
          data-testid="button-run-code"
        >
          {isRunning ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Play className="h-4 w-4" />
          )}
          Run
        </Button>

        <Button
          size="sm"
          onClick={onSubmit}
          disabled={isDisabled}
          className="gap-1.5"
          data-testid="button-submit"
        >
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
          Submit
        </Button>
      </div>
    </div>
  );
}
