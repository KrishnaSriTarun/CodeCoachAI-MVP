import type { Language, ExecutionResult, TestCaseResult, SubmissionResult, CodingQuestion } from "@shared/schema";
import { languageConfigs } from "@shared/schema";

const PISTON_API_URL = "https://emkc.org/api/v2/piston";

interface PistonExecuteRequest {
  language: string;
  version: string;
  files: { name: string; content: string }[];
  stdin?: string;
  run_timeout?: number;
  compile_timeout?: number;
}

interface PistonExecuteResponse {
  run: {
    stdout: string;
    stderr: string;
    code: number | null;
    signal: string | null;
    output: string;
  };
  compile?: {
    stdout: string;
    stderr: string;
    code: number | null;
    signal: string | null;
    output: string;
  };
}

const languageNames: Record<Language, string> = {
  python: "python",
  javascript: "javascript",
  java: "java",
};

const fileExtensions: Record<Language, string> = {
  python: "py",
  javascript: "js",
  java: "java",
};

export async function executeCode(
  language: Language,
  code: string,
  input?: string
): Promise<ExecutionResult> {
  const startTime = Date.now();

  try {
    const config = languageConfigs[language];
    const fileName = language === "java" ? "Main.java" : `solution.${fileExtensions[language]}`;

    const request: PistonExecuteRequest = {
      language: languageNames[language],
      version: config.version,
      files: [{ name: fileName, content: code }],
      stdin: input || "",
      run_timeout: 10000,
      compile_timeout: 10000,
    };

    const response = await fetch(`${PISTON_API_URL}/execute`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Piston API error: ${response.status} - ${errorText}`);
    }

    const result: PistonExecuteResponse = await response.json();
    const executionTime = Date.now() - startTime;

    if (result.compile?.stderr) {
      return {
        output: "",
        error: result.compile.stderr,
        executionTime,
      };
    }

    if (result.run.stderr && result.run.code !== 0) {
      return {
        output: result.run.stdout,
        error: result.run.stderr,
        executionTime,
      };
    }

    return {
      output: result.run.stdout.trim(),
      error: result.run.stderr || undefined,
      executionTime,
    };
  } catch (error) {
    const executionTime = Date.now() - startTime;
    return {
      output: "",
      error: error instanceof Error ? error.message : "Unknown execution error",
      executionTime,
    };
  }
}

function normalizeOutput(output: string): string {
  return output
    .trim()
    .replace(/\r\n/g, "\n")
    .replace(/\s+$/gm, "")
    .toLowerCase();
}

export async function runTestCases(
  language: Language,
  code: string,
  question: CodingQuestion
): Promise<SubmissionResult> {
  const testResults: TestCaseResult[] = [];
  let totalExecutionTime = 0;

  for (const testCase of question.testCases) {
    const modifiedCode = wrapCodeWithInput(language, code, testCase.input);
    const result = await executeCode(language, modifiedCode);
    
    const actualOutput = normalizeOutput(result.output);
    const expectedOutput = normalizeOutput(testCase.expectedOutput);
    const passed = actualOutput === expectedOutput;

    testResults.push({
      input: testCase.input,
      expectedOutput: testCase.expectedOutput,
      actualOutput: result.output || result.error || "",
      passed,
      executionTime: result.executionTime,
    });

    if (result.executionTime) {
      totalExecutionTime += result.executionTime;
    }
  }

  const passedTests = testResults.filter((r) => r.passed).length;

  return {
    allPassed: passedTests === testResults.length,
    testResults,
    totalTests: testResults.length,
    passedTests,
    executionTime: totalExecutionTime,
  };
}

function wrapCodeWithInput(language: Language, code: string, input: string): string {
  switch (language) {
    case "python":
      return `
import sys
from io import StringIO

# Capture the input
sys.stdin = StringIO("""${input}""")

${code}
`;
    case "javascript":
      return `
const readline = require('readline');
const inputLines = \`${input}\`.split('\\n');
let inputIndex = 0;

global.input = () => inputLines[inputIndex++] || '';
global.readline = global.input;

${code}
`;
    case "java":
      // Insert scanner after the opening brace of main method
      return code.replace(
        /public\s+static\s+void\s+main\s*\(\s*String\s*\[\s*\]\s*args\s*\)\s*\{/,
        `public static void main(String[] args) {
        java.util.Scanner scanner = new java.util.Scanner(new java.io.StringReader("${input.replace(/"/g, '\\"').replace(/\n/g, '\\n')}"));`
      );
    default:
      return code;
  }
}
