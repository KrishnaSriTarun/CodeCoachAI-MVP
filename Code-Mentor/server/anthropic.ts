import Anthropic from "@anthropic-ai/sdk";
import pLimit from "p-limit";
import pRetry from "p-retry";
import type { 
  CodingQuestion, 
  Language, 
  Difficulty, 
  AIFeedback, 
  SubmissionResult,
  TestCaseResult,
  HintResponse
} from "@shared/schema";
import { XP_REWARDS, HINT_COSTS } from "@shared/schema";

const anthropic = new Anthropic({
  apiKey: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL,
});

const limit = pLimit(2);

function isRateLimitError(error: any): boolean {
  const errorMsg = error?.message || String(error);
  return (
    errorMsg.includes("429") ||
    errorMsg.includes("RATELIMIT_EXCEEDED") ||
    errorMsg.toLowerCase().includes("quota") ||
    errorMsg.toLowerCase().includes("rate limit")
  );
}

async function callAnthropic(systemPrompt: string, userPrompt: string): Promise<string> {
  return limit(() =>
    pRetry(
      async () => {
        try {
          const message = await anthropic.messages.create({
            model: "claude-sonnet-4-5",
            max_tokens: 4096,
            system: systemPrompt,
            messages: [
              {
                role: "user",
                content: userPrompt,
              },
            ],
          });

          const content = message.content[0];
          if (content.type === "text") {
            return content.text;
          }
          throw new Error("Unexpected response type");
        } catch (error: any) {
          if (isRateLimitError(error)) {
            throw error;
          }
          throw new pRetry.AbortError(error);
        }
      },
      {
        retries: 5,
        minTimeout: 2000,
        maxTimeout: 32000,
        factor: 2,
      }
    )
  );
}

function parseJsonResponse<T>(text: string): T {
  const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/);
  if (jsonMatch) {
    return JSON.parse(jsonMatch[1]);
  }
  
  const directJson = text.match(/\{[\s\S]*\}/);
  if (directJson) {
    return JSON.parse(directJson[0]);
  }
  
  throw new Error("Could not parse JSON from response");
}

export async function generateCodingQuestion(
  language: Language,
  difficulty: Difficulty
): Promise<CodingQuestion> {
  const systemPrompt = `You are an expert coding instructor who creates programming challenges. Generate coding problems that are educational, practical, and appropriately challenging.

Always respond with valid JSON only, no additional text. The JSON should match this exact structure:
{
  "title": "Problem Title",
  "description": "Clear problem description explaining what needs to be solved",
  "difficulty": "${difficulty}",
  "language": "${language}",
  "examples": [
    {
      "input": "example input",
      "output": "expected output",
      "explanation": "optional explanation"
    }
  ],
  "constraints": ["constraint 1", "constraint 2"],
  "starterCode": "starter code template",
  "testCases": [
    {
      "input": "test input",
      "expectedOutput": "expected output",
      "isHidden": false
    }
  ]
}`;

  const difficultyGuidelines = {
    easy: "Basic concepts like loops, conditionals, string manipulation, or simple math. Should be solvable in 5-10 lines.",
    medium: "Moderate complexity involving data structures, algorithms, or problem-solving patterns. Should require 15-30 lines.",
    hard: "Advanced concepts requiring optimization, complex algorithms, or multi-step solutions. May need 30-50+ lines.",
  };

  const languageTemplates = {
    python: `def solution(input_data):
    # Write your solution here
    pass

# Example usage
if __name__ == "__main__":
    result = solution("example_input")
    print(result)`,
    javascript: `function solution(inputData) {
    // Write your solution here
    
}

// Example usage
console.log(solution("example_input"));`,
    java: `public class Main {
    public static String solution(String inputData) {
        // Write your solution here
        return "";
    }
    
    public static void main(String[] args) {
        System.out.println(solution("example_input"));
    }
}`,
  };

  const userPrompt = `Generate a ${difficulty} difficulty coding problem for ${language}.

Difficulty guidelines: ${difficultyGuidelines[difficulty]}

Requirements:
1. Create a unique, practical problem (not a common "hello world" type)
2. Include 2-3 clear examples with input/output
3. Include 3-5 test cases (some visible, some hidden)
4. The starter code should use this template style:
${languageTemplates[language]}

5. Ensure test cases are varied and cover edge cases
6. The problem should be self-contained (no external dependencies)

Respond with only the JSON, no markdown code blocks or additional text.`;

  const response = await callAnthropic(systemPrompt, userPrompt);
  const parsed = parseJsonResponse<Omit<CodingQuestion, "id">>(response);
  
  return {
    ...parsed,
    id: `q_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    difficulty,
    language,
  };
}

export async function evaluateSolution(
  question: CodingQuestion,
  code: string,
  testResults: SubmissionResult
): Promise<AIFeedback> {
  const systemPrompt = `You are an expert code reviewer providing constructive feedback on coding solutions. Analyze the code for correctness, efficiency, and best practices.

Always respond with valid JSON only matching this structure:
{
  "isCorrect": boolean,
  "correctness": "Explanation of whether the solution is correct and why",
  "optimization": "Suggestions for improving performance or code quality",
  "suggestions": ["specific improvement suggestion 1", "suggestion 2"],
  "xpEarned": number,
  "complexity": {
    "time": "O(n) or similar",
    "space": "O(1) or similar"
  }
}`;

  const testSummary = testResults.testResults
    .map((t, i) => `Test ${i + 1}: ${t.passed ? "PASSED" : "FAILED"} - Input: ${t.input}, Expected: ${t.expectedOutput}, Got: ${t.actualOutput}`)
    .join("\n");

  const baseXp = XP_REWARDS[question.difficulty];
  const perfectBonus = testResults.allPassed ? XP_REWARDS.perfect : 0;

  const userPrompt = `Evaluate this ${question.language} solution for the problem "${question.title}":

Problem Description:
${question.description}

Submitted Code:
\`\`\`${question.language}
${code}
\`\`\`

Test Results:
${testSummary}

Tests Passed: ${testResults.passedTests}/${testResults.totalTests}

Calculate XP based on:
- Base XP for ${question.difficulty}: ${baseXp}
- Perfect solution bonus (all tests pass): ${perfectBonus}
- Only award XP if at least some tests pass

Provide detailed feedback focusing on:
1. Correctness - Does the solution work? What's wrong if not?
2. Optimization - How can the code be improved?
3. Best practices - Are there ${question.language} idioms or patterns to apply?

Respond with only the JSON.`;

  const response = await callAnthropic(systemPrompt, userPrompt);
  return parseJsonResponse<AIFeedback>(response);
}

export async function generateHint(
  question: CodingQuestion,
  level: 1 | 2 | 3
): Promise<HintResponse> {
  const hintDescriptions = {
    1: "Give a general strategy or approach without revealing specific code. Focus on the algorithm or data structure to use.",
    2: "Provide more specific guidance including key steps or pseudocode, but don't give the complete solution.",
    3: "Provide a detailed hint that includes specific implementation details and code snippets, nearly revealing the solution.",
  };

  const systemPrompt = `You are a helpful coding tutor providing hints to students solving programming problems. Your goal is to guide students toward the solution without directly giving it away.

Provide a hint at the specified level of detail. Do not include complete working solutions.`;

  const userPrompt = `Provide a Level ${level} hint for this ${question.language} problem:

Problem: ${question.title}
Description: ${question.description}

Examples:
${question.examples.map(e => `Input: ${e.input} → Output: ${e.output}`).join("\n")}

Hint Level ${level} means: ${hintDescriptions[level]}

Provide a helpful hint that matches this level of detail. Be encouraging and educational.`;

  const response = await callAnthropic(systemPrompt, userPrompt);
  
  return {
    level,
    hint: response.trim(),
    cost: HINT_COSTS[level],
  };
}
