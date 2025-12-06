import { useState, useEffect, useCallback, useRef } from "react";
import type { Language, WSMessage } from "@shared/schema";

interface CursorPosition {
  lineNumber: number;
  column: number;
}

interface Participant {
  userId: string;
  userName: string;
  cursor?: CursorPosition;
}

interface CollabSessionState {
  isConnected: boolean;
  code: string;
  language: Language;
  questionId?: string;
  participants: Participant[];
  error: string | null;
}

interface UseCollabSessionOptions {
  sessionId: string;
  userId: string;
  userName: string;
  onCodeChange?: (code: string) => void;
  onLanguageChange?: (language: Language) => void;
  onQuestionChange?: (questionId: string) => void;
}

export function useCollabSession({
  sessionId,
  userId,
  userName,
  onCodeChange,
  onLanguageChange,
  onQuestionChange,
}: UseCollabSessionOptions) {
  const [state, setState] = useState<CollabSessionState>({
    isConnected: false,
    code: "",
    language: "python",
    participants: [],
    error: null,
  });

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 5;

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
    wsRef.current = ws;

    ws.onopen = () => {
      reconnectAttempts.current = 0;
      ws.send(JSON.stringify({
        type: "join",
        sessionId,
        userId,
        userName,
      }));
    };

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);

        switch (message.type) {
          case "initial_state":
            setState((prev) => ({
              ...prev,
              isConnected: true,
              code: message.code,
              language: message.language,
              questionId: message.questionId,
              participants: message.participants,
              error: null,
            }));
            onCodeChange?.(message.code);
            onLanguageChange?.(message.language);
            if (message.questionId) {
              onQuestionChange?.(message.questionId);
            }
            break;

          case "code_update":
            if (message.userId !== userId) {
              setState((prev) => ({ ...prev, code: message.code }));
              onCodeChange?.(message.code);
            }
            break;

          case "cursor_update":
            setState((prev) => ({
              ...prev,
              participants: prev.participants.map((p) =>
                p.userId === message.userId
                  ? { ...p, cursor: message.position }
                  : p
              ),
            }));
            break;

          case "language_update":
            setState((prev) => ({ ...prev, language: message.language }));
            onLanguageChange?.(message.language);
            break;

          case "question_update":
            setState((prev) => ({ ...prev, questionId: message.questionId }));
            onQuestionChange?.(message.questionId);
            break;

          case "user_joined":
            setState((prev) => ({
              ...prev,
              participants: message.participants,
            }));
            break;

          case "user_left":
            setState((prev) => ({
              ...prev,
              participants: message.participants,
            }));
            break;

          case "error":
            setState((prev) => ({ ...prev, error: message.message }));
            break;
        }
      } catch (error) {
        console.error("Failed to parse WebSocket message:", error);
      }
    };

    ws.onclose = () => {
      setState((prev) => ({ ...prev, isConnected: false }));
      if (reconnectAttempts.current < maxReconnectAttempts) {
        reconnectAttempts.current++;
        setTimeout(connect, 1000 * Math.pow(2, reconnectAttempts.current));
      }
    };

    ws.onerror = (error) => {
      console.error("WebSocket error:", error);
      setState((prev) => ({ ...prev, error: "Connection error" }));
    };
  }, [sessionId, userId, userName, onCodeChange, onLanguageChange, onQuestionChange]);

  const disconnect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.send(JSON.stringify({
        type: "leave",
        sessionId,
        userId,
      }));
      wsRef.current.close();
      wsRef.current = null;
    }
  }, [sessionId, userId]);

  const sendCodeChange = useCallback((code: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: "code_change",
        sessionId,
        userId,
        code,
      }));
    }
  }, [sessionId, userId]);

  const sendCursorMove = useCallback((position: CursorPosition) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: "cursor_move",
        sessionId,
        userId,
        userName,
        position,
      }));
    }
  }, [sessionId, userId, userName]);

  const sendLanguageChange = useCallback((language: Language) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: "language_change",
        sessionId,
        userId,
        language,
      }));
    }
  }, [sessionId, userId]);

  const sendQuestionChange = useCallback((questionId: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: "question_change",
        sessionId,
        userId,
        questionId,
      }));
    }
  }, [sessionId, userId]);

  useEffect(() => {
    connect();
    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  return {
    ...state,
    sendCodeChange,
    sendCursorMove,
    sendLanguageChange,
    sendQuestionChange,
    disconnect,
  };
}
