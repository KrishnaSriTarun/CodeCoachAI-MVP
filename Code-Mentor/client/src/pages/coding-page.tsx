import { useState, useCallback, useEffect, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable";
import { Navbar } from "@/components/navbar";
import { ProblemPanel } from "@/components/problem-panel";
import { CodeEditor } from "@/components/code-editor";
import { EditorToolbar } from "@/components/editor-toolbar";
import { OutputConsole } from "@/components/output-console";
import { FeedbackPanel } from "@/components/feedback-panel";
import { LevelUpModal } from "@/components/level-up-modal";
import { useXp } from "@/hooks/use-xp";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { 
  Language, 
  Difficulty, 
  CodingQuestion, 
  SubmissionResult,
  AIFeedback,
  ExecutionResult
} from "@shared/schema";
import { starterCodeTemplates, XP_PER_LEVEL } from "@shared/schema";

export default function CodingPage() {
  const [language, setLanguage] = useState<Language>("python");
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [code, setCode] = useState(starterCodeTemplates.python);
  const [question, setQuestion] = useState<CodingQuestion | null>(null);
  const [output, setOutput] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<SubmissionResult | null>(null);
  const [feedback, setFeedback] = useState<AIFeedback | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [previousLevel, setPreviousLevel] = useState(1);
  const [xpEarned, setXpEarned] = useState(0);
  const [executionTime, setExecutionTime] = useState<number | undefined>();
  const initialLoadRef = useRef(false);

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user, isAuthenticated } = useAuth();
  
  const {
    progress: localProgress,
    addXp,
    xpAnimation,
    levelUpAnimation,
    xpProgress: localXpProgress,
    isQuestionCompleted,
  } = useXp();

  // Use database progress for authenticated users, localStorage for anonymous
  const progress = isAuthenticated && user ? {
    xp: user.xp,
    level: user.level,
    questionsCompleted: user.questionsCompleted,
    streak: user.streak,
    completedQuestionIds: user.completedQuestionIds || [],
    lastActiveDate: user.lastActiveDate || undefined,
  } : localProgress;

  const xpProgress = isAuthenticated && user 
    ? ((user.xp % XP_PER_LEVEL) / XP_PER_LEVEL) * 100
    : localXpProgress;

  useEffect(() => {
    if (levelUpAnimation && progress.level > previousLevel) {
      setShowLevelUp(true);
      setPreviousLevel(progress.level);
    }
  }, [levelUpAnimation, progress.level, previousLevel]);

  const generateQuestionMutation = useMutation({
    mutationFn: async (vars: { lang: Language; diff: Difficulty }) => {
      const response = await apiRequest("POST", "/api/questions/generate", {
        language: vars.lang,
        difficulty: vars.diff,
      });
      return response.json() as Promise<CodingQuestion>;
    },
    onSuccess: (data) => {
      setQuestion(data);
      setCode(data.starterCode);
      setOutput(null);
      setError(null);
      setTestResults(null);
      setFeedback(null);
      setExecutionTime(undefined);
    },
    onError: (err) => {
      toast({
        title: "Failed to generate question",
        description: err instanceof Error ? err.message : "Please try again",
        variant: "destructive",
      });
    },
  });

  const generateQuestion = useCallback(() => {
    generateQuestionMutation.mutate({ lang: language, diff: difficulty });
  }, [language, difficulty, generateQuestionMutation]);

  const handleLanguageChange = useCallback((newLang: Language) => {
    setLanguage(newLang);
    setCode(starterCodeTemplates[newLang]);
    setOutput(null);
    setError(null);
    setTestResults(null);
    setExecutionTime(undefined);
    generateQuestionMutation.mutate({ lang: newLang, diff: difficulty });
  }, [difficulty, generateQuestionMutation]);

  useEffect(() => {
    generateQuestionMutation.mutate({ lang: language, diff: difficulty });
  }, []);

  const runCodeMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/code/execute", {
        language,
        code,
        input: question?.examples[0]?.input,
      });
      return response.json() as Promise<ExecutionResult>;
    },
    onSuccess: (data) => {
      setOutput(data.output);
      setError(data.error || null);
      setExecutionTime(data.executionTime);
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : "Execution failed");
      setOutput(null);
    },
  });

  const submitCodeMutation = useMutation({
    mutationFn: async () => {
      if (!question) throw new Error("No question loaded");
      
      const response = await apiRequest("POST", "/api/code/submit", {
        language,
        code,
        questionId: question.id,
      });
      return response.json() as Promise<{ submission: SubmissionResult; feedback: AIFeedback }>;
    },
    onSuccess: (data) => {
      setTestResults(data.submission);
      setFeedback(data.feedback);
      setShowFeedback(true);
      
      const earned = data.feedback.xpEarned;
      setXpEarned(earned);
      
      if (earned > 0 && question && !isQuestionCompleted(question.id)) {
        // For anonymous users, update localStorage
        if (!isAuthenticated) {
          addXp(earned, question.id);
        } else {
          // For authenticated users, refresh from database
          queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
        }
        toast({
          title: `+${earned} XP earned!`,
          description: data.submission.allPassed 
            ? "Excellent work! All tests passed." 
            : "Keep practicing to earn more XP.",
        });
      }
    },
    onError: (err) => {
      toast({
        title: "Submission failed",
        description: err instanceof Error ? err.message : "Please try again",
        variant: "destructive",
      });
    },
  });

  const handleReset = useCallback(() => {
    if (question) {
      setCode(question.starterCode);
    } else {
      setCode(starterCodeTemplates[language]);
    }
    setOutput(null);
    setError(null);
    setTestResults(null);
    setExecutionTime(undefined);
  }, [question, language]);

  const handleCloseFeedback = useCallback(() => {
    setShowFeedback(false);
    if (feedback?.isCorrect) {
      generateQuestion();
    }
  }, [feedback, generateQuestion]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        if (e.shiftKey) {
          submitCodeMutation.mutate();
        } else {
          runCodeMutation.mutate();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [runCodeMutation, submitCodeMutation]);

  return (
    <div className="h-screen flex flex-col bg-background" data-testid="coding-page">
      <Navbar
        xp={progress.xp}
        level={progress.level}
        streak={progress.streak}
        xpProgress={xpProgress}
        xpAnimation={xpAnimation}
        selectedLanguage={language}
        onLanguageChange={handleLanguageChange}
      />

      <div className="flex-1 overflow-hidden">
        <ResizablePanelGroup direction="horizontal" className="h-full">
          <ResizablePanel defaultSize={40} minSize={25} maxSize={60}>
            <ProblemPanel
              question={question}
              isLoading={generateQuestionMutation.isPending}
              user={user}
            />
          </ResizablePanel>

          <ResizableHandle withHandle className="bg-border" />

          <ResizablePanel defaultSize={60} minSize={40}>
            <div className="h-full flex flex-col bg-editor">
              <EditorToolbar
                language={language}
                difficulty={difficulty}
                onDifficultyChange={setDifficulty}
                onRun={() => runCodeMutation.mutate()}
                onSubmit={() => submitCodeMutation.mutate()}
                onReset={handleReset}
                onNewProblem={generateQuestion}
                isRunning={runCodeMutation.isPending}
                isSubmitting={submitCodeMutation.isPending}
                isGenerating={generateQuestionMutation.isPending}
              />

              <div className="flex-1 overflow-hidden">
                <CodeEditor
                  code={code}
                  onChange={(value) => setCode(value || "")}
                  language={language}
                />
              </div>

              <OutputConsole
                output={output}
                error={error}
                isRunning={runCodeMutation.isPending}
                testResults={testResults}
                executionTime={executionTime}
              />
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>

      {showFeedback && (
        <FeedbackPanel
          feedback={feedback}
          submissionResult={testResults}
          isLoading={submitCodeMutation.isPending}
          onClose={handleCloseFeedback}
          xpEarned={xpEarned}
        />
      )}

      <LevelUpModal
        isOpen={showLevelUp}
        level={progress.level}
        onClose={() => setShowLevelUp(false)}
      />
    </div>
  );
}
