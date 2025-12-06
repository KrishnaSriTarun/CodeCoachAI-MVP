import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Navbar } from "@/components/navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Users, Plus, ArrowRight, Loader2 } from "lucide-react";
import type { Language, Difficulty, CollabSession } from "@shared/schema";
import { XP_PER_LEVEL } from "@shared/schema";

export default function CollabLobbyPage() {
  const [, navigate] = useLocation();
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();
  const { toast } = useToast();

  const [joinSessionId, setJoinSessionId] = useState("");
  const [createLanguage, setCreateLanguage] = useState<Language>("python");
  const [createDifficulty, setCreateDifficulty] = useState<Difficulty>("easy");

  const createSessionMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/collab/sessions", {
        language: createLanguage,
        difficulty: createDifficulty,
      });
      return res.json() as Promise<CollabSession>;
    },
    onSuccess: (data) => {
      toast({
        title: "Session Created",
        description: "Share the session code with others to collaborate!",
      });
      navigate(`/collab/${data.id}`);
    },
    onError: (err: any) => {
      toast({
        title: "Failed to create session",
        description: err.message || "Please try again",
        variant: "destructive",
      });
    },
  });

  const handleJoinSession = () => {
    if (!joinSessionId.trim()) {
      toast({
        title: "Enter Session Code",
        description: "Please enter a valid session code to join",
        variant: "destructive",
      });
      return;
    }
    navigate(`/collab/${joinSessionId.trim().toUpperCase()}`);
  };

  const progress = isAuthenticated && user ? {
    xp: user.xp,
    level: user.level,
    streak: user.streak,
  } : { xp: 0, level: 1, streak: 0 };

  const xpProgress = user ? ((user.xp % XP_PER_LEVEL) / XP_PER_LEVEL) * 100 : 0;

  if (authLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background" data-testid="collab-lobby-page">
      <Navbar
        xp={progress.xp}
        level={progress.level}
        streak={progress.streak}
        xpProgress={xpProgress}
        selectedLanguage="python"
        onLanguageChange={() => {}}
      />

      <div className="container max-w-4xl mx-auto py-12 px-4">
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
            <Users className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-3xl font-bold mb-2">Collaborative Coding</h1>
          <p className="text-muted-foreground max-w-md mx-auto">
            Code together in real-time with other developers. Create a session or join an existing one.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5" />
                Create Session
              </CardTitle>
              <CardDescription>
                Start a new collaborative coding session
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!isAuthenticated ? (
                <div className="text-center py-4">
                  <p className="text-muted-foreground mb-4">
                    You need to be logged in to create a session
                  </p>
                  <Button onClick={() => navigate("/api/login")}>
                    Sign in to Create
                  </Button>
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    <Label>Language</Label>
                    <Select value={createLanguage} onValueChange={(v) => setCreateLanguage(v as Language)}>
                      <SelectTrigger data-testid="select-create-language">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="python">Python</SelectItem>
                        <SelectItem value="javascript">JavaScript</SelectItem>
                        <SelectItem value="java">Java</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Starting Difficulty</Label>
                    <Select value={createDifficulty} onValueChange={(v) => setCreateDifficulty(v as Difficulty)}>
                      <SelectTrigger data-testid="select-create-difficulty">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="easy">Easy</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="hard">Hard</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <Button
                    className="w-full"
                    onClick={() => createSessionMutation.mutate()}
                    disabled={createSessionMutation.isPending}
                    data-testid="button-create-session"
                  >
                    {createSessionMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <Plus className="h-4 w-4 mr-2" />
                    )}
                    Create Session
                  </Button>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ArrowRight className="h-5 w-5" />
                Join Session
              </CardTitle>
              <CardDescription>
                Enter a session code to join an existing session
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Session Code</Label>
                <Input
                  placeholder="Enter session code (e.g., ABC123)"
                  value={joinSessionId}
                  onChange={(e) => setJoinSessionId(e.target.value.toUpperCase())}
                  className="font-mono uppercase"
                  data-testid="input-session-code"
                />
              </div>

              <Button
                className="w-full"
                variant="outline"
                onClick={handleJoinSession}
                disabled={!joinSessionId.trim()}
                data-testid="button-join-session"
              >
                <ArrowRight className="h-4 w-4 mr-2" />
                Join Session
              </Button>

              <p className="text-xs text-muted-foreground text-center">
                Get a session code from the person who created the session
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="mt-8 text-center">
          <Button variant="ghost" onClick={() => navigate("/practice")}>
            Or practice solo
          </Button>
        </div>
      </div>
    </div>
  );
}
