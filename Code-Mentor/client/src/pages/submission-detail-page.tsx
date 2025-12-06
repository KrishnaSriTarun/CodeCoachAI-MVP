import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { Navbar } from "@/components/navbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, CheckCircle, XCircle, Clock, Zap } from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import type { Submission, TestCaseResult, AIFeedback } from "@shared/schema";

interface SubmissionWithJsonb extends Omit<Submission, 'testResults' | 'feedback'> {
  testResults?: TestCaseResult[] | null;
  feedback?: AIFeedback | null;
}

export default function SubmissionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  
  const { data: submission, isLoading, error } = useQuery<SubmissionWithJsonb>({
    queryKey: ["/api/submissions", id],
    enabled: !!id,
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

  const renderTestResults = () => {
    if (!submission?.testResults || !Array.isArray(submission.testResults)) return null;
    
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Test Results</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {submission.testResults.map((test, index) => (
              <div
                key={index}
                className={`p-3 rounded-lg border ${
                  test.passed
                    ? "bg-green-500/5 border-green-500/20"
                    : "bg-red-500/5 border-red-500/20"
                }`}
                data-testid={`test-result-${index}`}
              >
                <div className="flex items-center gap-2 mb-2">
                  {test.passed ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-500" />
                  )}
                  <span className="font-medium">Test Case {index + 1}</span>
                  {test.executionTime && (
                    <span className="text-xs text-muted-foreground ml-auto">
                      {test.executionTime}ms
                    </span>
                  )}
                </div>
                <div className="grid gap-2 text-sm">
                  <div className="flex gap-2">
                    <span className="text-muted-foreground w-20">Input:</span>
                    <code className="bg-muted px-2 py-1 rounded text-xs flex-1 overflow-x-auto">
                      {test.input}
                    </code>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-muted-foreground w-20">Expected:</span>
                    <code className="bg-muted px-2 py-1 rounded text-xs flex-1 overflow-x-auto">
                      {test.expectedOutput}
                    </code>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-muted-foreground w-20">Actual:</span>
                    <code className={`px-2 py-1 rounded text-xs flex-1 overflow-x-auto ${
                      test.passed ? "bg-green-500/10" : "bg-red-500/10"
                    }`}>
                      {test.actualOutput}
                    </code>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  };

  const renderFeedback = () => {
    if (!submission?.feedback) return null;
    
    const fb = submission.feedback;
    
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">AI Feedback</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h4 className="font-medium mb-2">Correctness</h4>
            <p className="text-sm text-muted-foreground">{fb.correctness}</p>
          </div>
          {fb.optimization && (
            <div>
              <h4 className="font-medium mb-2">Optimization</h4>
              <p className="text-sm text-muted-foreground">{fb.optimization}</p>
            </div>
          )}
          {fb.suggestions && fb.suggestions.length > 0 && (
            <div>
              <h4 className="font-medium mb-2">Suggestions</h4>
              <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                {fb.suggestions.map((suggestion, i) => (
                  <li key={i}>{suggestion}</li>
                ))}
              </ul>
            </div>
          )}
          {fb.complexity && (fb.complexity.time || fb.complexity.space) && (
            <div>
              <h4 className="font-medium mb-2">Complexity Analysis</h4>
              <div className="flex gap-4 text-sm">
                {fb.complexity.time && (
                  <Badge variant="outline">Time: {fb.complexity.time}</Badge>
                )}
                {fb.complexity.space && (
                  <Badge variant="outline">Space: {fb.complexity.space}</Badge>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="min-h-screen bg-background" data-testid="submission-detail-page">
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
            <Link href="/submissions">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold" data-testid="text-submission-title">
              Submission Details
            </h1>
            <p className="text-muted-foreground">View your submitted code and results</p>
          </div>
        </div>

        {isLoading ? (
          <Card className="animate-pulse">
            <CardContent className="p-6">
              <div className="h-6 bg-muted rounded w-1/3 mb-4" />
              <div className="h-4 bg-muted rounded w-1/4 mb-8" />
              <div className="h-64 bg-muted rounded" />
            </CardContent>
          </Card>
        ) : error ? (
          <Card>
            <CardContent className="py-12 text-center">
              <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <h3 className="font-semibold mb-2">Submission not found</h3>
              <p className="text-muted-foreground mb-4">
                This submission may have been deleted or you don't have access to it.
              </p>
              <Button asChild>
                <Link href="/submissions">Back to Submissions</Link>
              </Button>
            </CardContent>
          </Card>
        ) : submission ? (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <CardTitle className="text-xl flex items-center gap-2">
                      {submission.allPassed ? (
                        <CheckCircle className="h-6 w-6 text-green-500" />
                      ) : (
                        <XCircle className="h-6 w-6 text-red-500" />
                      )}
                      {submission.questionTitle}
                    </CardTitle>
                    <div className="flex items-center gap-2 mt-3 flex-wrap">
                      <Badge variant="secondary" className={getDifficultyColor(submission.difficulty)}>
                        {submission.difficulty}
                      </Badge>
                      <Badge variant="secondary" className={getLanguageColor(submission.language)}>
                        {submission.language}
                      </Badge>
                    </div>
                  </div>
                  <div className="text-right">
                    {submission.xpEarned > 0 && (
                      <div className="flex items-center gap-1 text-primary font-semibold mb-1">
                        <Zap className="h-4 w-4" />
                        +{submission.xpEarned} XP
                      </div>
                    )}
                    <div className="text-sm text-muted-foreground flex items-center gap-1">
                      <Clock className="h-4 w-4" />
                      {submission.createdAt && formatDistanceToNow(new Date(submission.createdAt), { addSuffix: true })}
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                  <div className="p-4 bg-muted/50 rounded-lg">
                    <div className="text-2xl font-bold">{submission.passedTests}</div>
                    <div className="text-sm text-muted-foreground">Tests Passed</div>
                  </div>
                  <div className="p-4 bg-muted/50 rounded-lg">
                    <div className="text-2xl font-bold">{submission.totalTests}</div>
                    <div className="text-sm text-muted-foreground">Total Tests</div>
                  </div>
                  <div className="p-4 bg-muted/50 rounded-lg">
                    <div className="text-2xl font-bold">
                      {Math.round((submission.passedTests / submission.totalTests) * 100)}%
                    </div>
                    <div className="text-sm text-muted-foreground">Success Rate</div>
                  </div>
                  <div className="p-4 bg-muted/50 rounded-lg">
                    <div className="text-2xl font-bold">{submission.executionTime || "-"}</div>
                    <div className="text-sm text-muted-foreground">Exec Time (ms)</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {renderTestResults()}
            {renderFeedback()}

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Submitted Code</CardTitle>
                {submission.createdAt && (
                  <p className="text-sm text-muted-foreground">
                    Submitted on {format(new Date(submission.createdAt), "PPpp")}
                  </p>
                )}
              </CardHeader>
              <CardContent>
                <div className="bg-[#1e1e1e] rounded-lg overflow-hidden">
                  <pre className="p-4 overflow-x-auto text-sm font-mono text-gray-300">
                    <code data-testid="text-submission-code">{submission.code}</code>
                  </pre>
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-center gap-4">
              <Button variant="outline" asChild>
                <Link href="/submissions">Back to Submissions</Link>
              </Button>
              <Button asChild>
                <Link href="/">Solve Another Problem</Link>
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
