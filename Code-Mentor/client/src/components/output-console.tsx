import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  CheckCircle2, 
  XCircle, 
  Clock, 
  ChevronDown, 
  ChevronUp,
  Terminal,
  AlertTriangle
} from "lucide-react";
import type { TestCaseResult, SubmissionResult } from "@shared/schema";
import { cn } from "@/lib/utils";
import { useState } from "react";

interface OutputConsoleProps {
  output: string | null;
  error: string | null;
  isRunning: boolean;
  testResults: SubmissionResult | null;
  executionTime?: number;
}

export function OutputConsole({ 
  output, 
  error, 
  isRunning, 
  testResults,
  executionTime 
}: OutputConsoleProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [activeTab, setActiveTab] = useState<"output" | "tests">(
    testResults ? "tests" : "output"
  );

  const hasContent = output || error || testResults;

  return (
    <div className={cn(
      "border-t bg-editor transition-all duration-200",
      isExpanded ? "h-48" : "h-10"
    )}>
      <div className="flex items-center justify-between px-3 h-10 border-b border-border/30">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium text-editor-foreground">Console</span>
          
          {hasContent && (
            <div className="flex gap-1 ml-2">
              <button
                onClick={() => setActiveTab("output")}
                className={cn(
                  "px-2 py-0.5 text-xs rounded transition-colors",
                  activeTab === "output" 
                    ? "bg-primary/20 text-primary" 
                    : "text-muted-foreground hover:text-editor-foreground"
                )}
                data-testid="tab-output"
              >
                Output
              </button>
              {testResults && (
                <button
                  onClick={() => setActiveTab("tests")}
                  className={cn(
                    "px-2 py-0.5 text-xs rounded transition-colors flex items-center gap-1",
                    activeTab === "tests" 
                      ? "bg-primary/20 text-primary" 
                      : "text-muted-foreground hover:text-editor-foreground"
                  )}
                  data-testid="tab-tests"
                >
                  Tests
                  <Badge 
                    variant="outline" 
                    className={cn(
                      "h-4 px-1 text-[10px]",
                      testResults.allPassed 
                        ? "border-success/30 text-success" 
                        : "border-destructive/30 text-destructive"
                    )}
                  >
                    {testResults.passedTests}/{testResults.totalTests}
                  </Badge>
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {isRunning && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <div className="w-2 h-2 rounded-full bg-warning animate-pulse" />
              Running...
            </div>
          )}
          {executionTime !== undefined && !isRunning && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              {executionTime}ms
            </div>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 text-muted-foreground"
            onClick={() => setIsExpanded(!isExpanded)}
            data-testid="button-toggle-console"
          >
            {isExpanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronUp className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      {isExpanded && (
        <ScrollArea className="h-[calc(100%-2.5rem)]">
          <div className="p-3 font-mono text-sm" data-testid="console-content">
            {activeTab === "output" && (
              <>
                {!hasContent && !isRunning && (
                  <p className="text-muted-foreground text-xs">
                    Run your code to see output here...
                  </p>
                )}
                {error && (
                  <div className="text-destructive whitespace-pre-wrap">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertTriangle className="h-4 w-4" />
                      <span className="font-medium">Error</span>
                    </div>
                    {error}
                  </div>
                )}
                {output && !error && (
                  <pre className="text-editor-foreground whitespace-pre-wrap">{output}</pre>
                )}
              </>
            )}

            {activeTab === "tests" && testResults && (
              <div className="space-y-2">
                {testResults.testResults.map((result, index) => (
                  <TestCaseRow key={index} result={result} index={index} />
                ))}
              </div>
            )}
          </div>
        </ScrollArea>
      )}
    </div>
  );
}

function TestCaseRow({ result, index }: { result: TestCaseResult; index: number }) {
  const [isOpen, setIsOpen] = useState(!result.passed);

  return (
    <div 
      className={cn(
        "rounded border",
        result.passed 
          ? "border-success/20 bg-success/5" 
          : "border-destructive/20 bg-destructive/5"
      )}
      data-testid={`test-case-${index}`}
    >
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-2 text-left"
      >
        <div className="flex items-center gap-2">
          {result.passed ? (
            <CheckCircle2 className="h-4 w-4 text-success" />
          ) : (
            <XCircle className="h-4 w-4 text-destructive" />
          )}
          <span className="text-xs font-medium text-editor-foreground">
            Test Case {index + 1}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {result.executionTime !== undefined && (
            <span className="text-xs text-muted-foreground">
              {result.executionTime}ms
            </span>
          )}
          {isOpen ? (
            <ChevronUp className="h-3 w-3 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-3 w-3 text-muted-foreground" />
          )}
        </div>
      </button>
      
      {isOpen && (
        <div className="px-3 pb-3 pt-1 border-t border-border/30 space-y-2 text-xs">
          <div>
            <span className="text-muted-foreground">Input: </span>
            <code className="text-editor-foreground">{result.input}</code>
          </div>
          <div>
            <span className="text-muted-foreground">Expected: </span>
            <code className="text-success">{result.expectedOutput}</code>
          </div>
          <div>
            <span className="text-muted-foreground">Actual: </span>
            <code className={result.passed ? "text-success" : "text-destructive"}>
              {result.actualOutput}
            </code>
          </div>
        </div>
      )}
    </div>
  );
}
