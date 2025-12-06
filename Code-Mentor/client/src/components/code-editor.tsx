import Editor from "@monaco-editor/react";
import { Loader2 } from "lucide-react";
import type { Language } from "@shared/schema";

interface CodeEditorProps {
  code: string;
  onChange: (value: string | undefined) => void;
  language: Language;
  readOnly?: boolean;
}

const languageMap: Record<Language, string> = {
  python: "python",
  javascript: "javascript",
  java: "java",
};

export function CodeEditor({ code, onChange, language, readOnly = false }: CodeEditorProps) {
  return (
    <div className="h-full w-full" data-testid="code-editor">
      <Editor
        height="100%"
        language={languageMap[language]}
        value={code}
        onChange={onChange}
        theme="vs-dark"
        loading={
          <div className="flex items-center justify-center h-full bg-editor">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        }
        options={{
          fontSize: 14,
          fontFamily: "JetBrains Mono, Menlo, Monaco, 'Courier New', monospace",
          lineHeight: 1.6,
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          padding: { top: 16, bottom: 16 },
          automaticLayout: true,
          tabSize: 4,
          insertSpaces: true,
          wordWrap: "on",
          readOnly,
          renderLineHighlight: "all",
          cursorBlinking: "smooth",
          smoothScrolling: true,
          contextmenu: true,
          folding: true,
          lineNumbers: "on",
          glyphMargin: false,
          lineDecorationsWidth: 8,
          lineNumbersMinChars: 3,
          renderWhitespace: "selection",
          bracketPairColorization: {
            enabled: true,
          },
        }}
      />
    </div>
  );
}
