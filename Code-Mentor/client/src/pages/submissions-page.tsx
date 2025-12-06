import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Link } from "wouter";
import { Navbar } from "@/components/navbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Clock, CheckCircle, XCircle, Code } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import type { Submission } from "@shared/schema";

export default function SubmissionsPage() {
  const { user } = useAuth();
  
  const { data: submissions, isLoading } = useQuery<Submission[]>({
    queryKey: ["/api/submissions"],
  });

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "easy": return "bg-green-500/10 text-green-600 dark:text-green-400";
      case "medium": return "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400";
      case "hard": return "bg-red-500/10 text-red-600 dark:text-red-400";
      default: return "";
    }
  };

  const getLanguageColor = (language: string) => {
    switch (language) {
      case "python": return "bg-blue-500/10 text-blue-600 dark:text-blue-400";
      case "javascript": return "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400";
      case "java": return "bg-orange-500/10 text-orange-600 dark:text-orange-400";
      default: return "";
    }
  };

  return (
    <div className="min-h-screen bg-background" data-testid="submissions-page">
      <Navbar
        xp={user?.xp || 0}
        level={user?.level || 1}
        streak={user?.streak || 0}
        xpProgress={((user?.xp || 0) % 100) / 100}
        xpAnimation={false}
        selectedLanguage="python"
        onLanguageChange={() => {}}
        showLanguageSelector={false}
      />

      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="flex items-center gap-4 mb-8">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold" data-testid="text-submissions-title">Submission History</h1>
            <p className="text-muted-foreground">View your past solutions and performance</p>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="h-6 bg-muted rounded w-1/3 mb-4" />
                  <div className="h-4 bg-muted rounded w-1/4" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : submissions && submissions.length > 0 ? (
          <div className="space-y-4">
            {submissions.map((submission) => (
              <Card key={submission.id} data-testid={`card-submission-${submission.id}`}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div>
                      <CardTitle className="text-lg flex items-center gap-2">
                        {submission.allPassed ? (
                          <CheckCircle className="h-5 w-5 text-green-500" />
                        ) : (
                          <XCircle className="h-5 w-5 text-red-500" />
                        )}
                        {submission.questionTitle}
                      </CardTitle>
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        <Badge variant="secondary" className={getDifficultyColor(submission.difficulty)}>
                          {submission.difficulty}
                        </Badge>
                        <Badge variant="secondary" className={getLanguageColor(submission.language)}>
                          {submission.language}
                        </Badge>
                        {submission.xpEarned > 0 && (
                          <Badge variant="secondary" className="bg-primary/10 text-primary">
                            +{submission.xpEarned} XP
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="text-right text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        {submission.createdAt && formatDistanceToNow(new Date(submission.createdAt), { addSuffix: true })}
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between gap-4 flex-wrap">
                    <div className="flex items-center gap-4 text-sm">
                      <span className={submission.allPassed ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}>
                        {submission.passedTests}/{submission.totalTests} tests passed
                      </span>
                      {submission.executionTime && (
                        <span className="text-muted-foreground">
                          {submission.executionTime}ms
                        </span>
                      )}
                    </div>
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/submissions/${submission.id}`}>
                        <Code className="h-4 w-4 mr-2" />
                        View Code
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="py-12 text-center">
              <Code className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold mb-2">No submissions yet</h3>
              <p className="text-muted-foreground mb-4">
                Start solving problems to see your submission history here.
              </p>
              <Button asChild>
                <Link href="/">Start Coding</Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
