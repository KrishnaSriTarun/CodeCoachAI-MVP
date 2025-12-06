import { useState, useCallback, useEffect, useRef } from "react";
import { useLocation, useRoute } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useCollabSession } from "@/hooks/useCollabSession";
import { Navbar } from "@/components/navbar";
import { ProblemPanel } from "@/components/problem-panel";
import { CodeEditor } from "@/components/code-editor";
import { EditorToolbar } from "@/components/editor-toolbar";
import { OutputConsole } from "@/components/output-console";
import { FeedbackPanel } from "@/components/feedback-panel";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Users, Copy, Check, ArrowLeft, Loader2, Wifi, WifiOff } from "lucide-react";
import type { Language, Difficulty, CodingQuestion, AIFeedback, SubmissionResult, TestCaseResult, CollabSession } from "@shared/schema";
import { XP_PER_LEVEL, languageConfigs } from "@shared/schema";

const cursorColors = [
  "#FF6B6B", "#4ECDC4", "#45B7D1", "#96CEB4", 
  "#FFEAA7", "#DDA0DD", "#98D8C8", "#F7DC6F",
];

function getCursorColor(userId: string): string {
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = userId.charCodeAt(i) + ((hash << 5) - hash);
  }
  return cursorColors[Math.abs(hash) % cursorColors.length];
}

export default function CollabPage() {
  const [, params] = useRoute("/collab/:sessionId");
  const [, navigate] = useLocation();
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();
  const { toast } = useToast();

  const [code, setCode] = useState("");
  const [question, setQuestion] = useState<CodingQuestion | null>(null);
  const [language, setLanguage] = useState<Language>("python");
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<SubmissionResult | null>(null);
  const [executionTime, setExecutionTime] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<AIFeedback | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [copied, setCopied] = useState(false);

  const sessionId = params?.sessionId;
  const codeChangeRef = useRef<NodeJS.Timeout | null>(null);

  const { data: session, isLoading: sessionLoading, error: sessionError } = useQuery<CollabSession>({
    queryKey: ["/api/collab/sessions", sessionId],
    queryFn: async () => {
      const res = await fetch(`/api/collab/sessions/${sessionId}`, { credentials: "include" });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Session not found");
      }
      return res.json();
    },
    enabled: !!sessionId,
  });

  const handleCodeChange = useCallback((newCode: string) => {
    setCode(newCode);
  }, []);

  const handleLanguageChange = useCallback((newLang: Language) => {
    setLanguage(newLang);
  }, []);

  const handleQuestionChange = useCallback((questionId: string) => {
    queryClient.invalidateQueries({ queryKey: ["/api/questions", questionId] });
  }, []);

  const collab = useCollabSession({
    sessionId: sessionId || "",
    userId: user?.id || `anon_${Date.now()}`,
    userName: user ? `${user.firstName || ""} ${user.lastName || ""}`.trim() || "User" : "Anonymous",
    onCodeChange: handleCodeChange,
    onLanguageChange: handleLanguageChange,
    onQuestionChange: handleQuestionChange,
  });

  const handleLocalCodeChange = useCallback((newCode: string | undefined) => {
    if (newCode === undefined) return;
    setCode(newCode);
    
    if (codeChangeRef.current) {
      clearTimeout(codeChangeRef.current);
    }
    codeChangeRef.current = setTimeout(() => {
      collab.sendCodeChange(newCode);
    }, 200);
  }, [collab]);

  const handleLocalLanguageChange = useCallback((newLang: Language) => {
    setLanguage(newLang);
    collab.sendLanguageChange(newLang);
    setCode(languageConfigs[newLang].version ? "" : "");
  }, [collab]);

  const runCodeMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/code/execute", {
        language,
        code,
        input: question?.examples[0]?.input || "",
      });
      return res.json();
    },
    onSuccess: (data) => {
      setOutput(data.output || "");
      setError(data.error || null);
      setExecutionTime(data.executionTime || null);
    },
    onError: (err: any) => {
      setError(err.message || "Failed to run code");
    },
  });

  const submitCodeMutation = useMutation({
    mutationFn: async () => {
      if (!question) throw new Error("No question loaded");
      const res = await apiRequest("POST", "/api/code/submit", {
        language,
        code,
        questionId: question.id,
      });
      return res.json();
    },
    onSuccess: (data) => {
      setTestResults(data.submission);
      setExecutionTime(data.submission.executionTime);
      setFeedback(data.feedback);
      setShowFeedback(true);
      setError(null);
      if (data.submission.allPassed) {
        setOutput("All tests passed!");
      } else {
        setOutput(`${data.submission.passedTests}/${data.submission.totalTests} tests passed`);
      }
    },
    onError: (err: any) => {
      setError(err.message || "Failed to submit code");
    },
  });

  const generateQuestionMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/questions/generate", {
        language,
        difficulty,
      });
      return res.json() as Promise<CodingQuestion>;
    },
    onSuccess: (data) => {
      setQuestion(data);
      setCode(data.starterCode);
      setOutput("");
      setError(null);
      setTestResults(null);
      setFeedback(null);
      collab.sendCodeChange(data.starterCode);
      collab.sendQuestionChange(data.id);
    },
    onError: (err: any) => {
      toast({
        title: "Failed to generate question",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const copySessionLink = () => {
    const link = `${window.location.origin}/collab/${sessionId}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({
      title: "Link Copied",
      description: "Session link copied to clipboard. Share it with others to collaborate!",
    });
  };

  const handleReset = () => {
    if (question?.starterCode) {
      setCode(question.starterCode);
      collab.sendCodeChange(question.starterCode);
    }
    setOutput("");
    setError(null);
    setTestResults(null);
  };

  const progress = isAuthenticated && user ? {
    xp: user.xp,
    level: user.level,
    streak: user.streak,
  } : { xp: 0, level: 1, streak: 0 };

  const xpProgress = user ? ((user.xp % XP_PER_LEVEL) / XP_PER_LEVEL) * 100 : 0;

  if (authLoading || sessionLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <p className="text-muted-foreground">Loading session...</p>
        </div>
      </div>
    );
  }

  if (sessionError || !session) {
    return (
      <div className="h-screen flex items-center justify-center bg-background">
        <Card className="p-8 max-w-md text-center space-y-4">
          <h2 className="text-xl font-semibold">Session Not Found</h2>
          <p className="text-muted-foreground">
            {sessionError instanceof Error ? sessionError.message : "This session doesn't exist or has ended."}
          </p>
          <Button onClick={() => navigate("/practice")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Go to Practice
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-background" data-testid="collab-page">
      <Navbar
        xp={progress.xp}
        level={progress.level}
        streak={progress.streak}
        xpProgress={xpProgress}
        selectedLanguage={language}
        onLanguageChange={handleLocalLanguageChange}
      />

      <div className="flex items-center justify-between px-4 py-2 border-b bg-muted/30">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => navigate("/practice")}>
            <ArrowLeft className="h-4 w-4 mr-1" />
            Exit
          </Button>
          <div className="flex items-center gap-2">
            {collab.isConnected ? (
              <Wifi className="h-4 w-4 text-success" />
            ) : (
              <WifiOff className="h-4 w-4 text-destructive" />
            )}
            <Badge variant="outline" className="font-mono">
              {sessionId}
            </Badge>
            <Button variant="ghost" size="icon" onClick={copySessionLink} data-testid="button-copy-session">
              {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">
            {collab.participants.length} participant{collab.participants.length !== 1 ? "s" : ""}
          </span>
          <div className="flex -space-x-2">
            {collab.participants.slice(0, 5).map((participant) => (
              <Avatar key={participant.userId} className="h-7 w-7 border-2 border-background">
                <AvatarFallback 
                  style={{ backgroundColor: getCursorColor(participant.userId) }}
                  className="text-xs text-white"
                >
                  {participant.userName.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            ))}
            {collab.participants.length > 5 && (
              <Avatar className="h-7 w-7 border-2 border-background">
                <AvatarFallback className="text-xs bg-muted">
                  +{collab.participants.length - 5}
                </AvatarFallback>
              </Avatar>
            )}
          </div>
        </div>
      </div>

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
                onNewProblem={() => generateQuestionMutation.mutate()}
                isRunning={runCodeMutation.isPending}
                isSubmitting={submitCodeMutation.isPending}
                isGenerating={generateQuestionMutation.isPending}
              />

              <div className="flex-1 overflow-hidden relative">
                <CodeEditor
                  code={code}
                  onChange={handleLocalCodeChange}
                  language={language}
                />
                {collab.participants
                  .filter((p) => p.userId !== user?.id && p.cursor)
                  .map((participant) => (
                    <div
                      key={participant.userId}
                      className="absolute pointer-events-none z-50"
                      style={{
                        left: `${(participant.cursor!.column - 1) * 7.2}px`,
                        top: `${(participant.cursor!.lineNumber - 1) * 19}px`,
                      }}
                    >
                      <div
                        className="w-0.5 h-5"
                        style={{ backgroundColor: getCursorColor(participant.userId) }}
                      />
                      <div
                        className="text-xs px-1 py-0.5 rounded text-white whitespace-nowrap"
                        style={{ backgroundColor: getCursorColor(participant.userId) }}
                      >
                        {participant.userName}
                      </div>
                    </div>
                  ))}
              </div>

              <OutputConsole
                output={output}
                error={error}
                isRunning={runCodeMutation.isPending}
                testResults={testResults}
                executionTime={executionTime ?? undefined}
              />
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>

      {showFeedback && feedback && (
        <FeedbackPanel
          feedback={feedback}
          submissionResult={testResults}
          isLoading={submitCodeMutation.isPending}
          xpEarned={feedback.xpEarned}
          onClose={() => setShowFeedback(false)}
        />
      )}
    </div>
  );
}
