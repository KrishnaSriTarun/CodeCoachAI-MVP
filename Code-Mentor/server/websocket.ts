import { WebSocket, WebSocketServer } from "ws";
import type { Server } from "http";
import type { WSMessage, Language } from "@shared/schema";
import { wsMessageSchema } from "@shared/schema";
import { storage } from "./storage";

interface CursorPosition {
  lineNumber: number;
  column: number;
}

interface Participant {
  ws: WebSocket;
  userId: string;
  userName: string;
  cursor?: CursorPosition;
}

interface SessionState {
  code: string;
  language: Language;
  questionId?: string;
  participants: Map<string, Participant>;
}

const sessions = new Map<string, SessionState>();

function broadcastToSession(
  sessionId: string,
  message: object,
  excludeUserId?: string
) {
  const session = sessions.get(sessionId);
  if (!session) return;

  const messageStr = JSON.stringify(message);
  session.participants.forEach((participant, odUserId) => {
    if (excludeUserId && odUserId === excludeUserId) return;
    if (participant.ws.readyState === WebSocket.OPEN) {
      participant.ws.send(messageStr);
    }
  });
}

function getParticipantsList(sessionId: string): Array<{ userId: string; userName: string; cursor?: CursorPosition }> {
  const session = sessions.get(sessionId);
  if (!session) return [];

  return Array.from(session.participants.values()).map((p) => ({
    userId: p.userId,
    userName: p.userName,
    cursor: p.cursor,
  }));
}

export function setupWebSocket(server: Server) {
  const wss = new WebSocketServer({ server, path: "/ws" });

  wss.on("connection", (ws: WebSocket) => {
    let currentSessionId: string | null = null;
    let currentUserId: string | null = null;

    ws.on("message", async (data: Buffer) => {
      try {
        const rawMessage = JSON.parse(data.toString());
        const parseResult = wsMessageSchema.safeParse(rawMessage);

        if (!parseResult.success) {
          ws.send(JSON.stringify({ type: "error", message: "Invalid message format" }));
          return;
        }

        const message = parseResult.data;

        switch (message.type) {
          case "join": {
            const { sessionId, userId, userName } = message;
            
            const dbSession = await storage.getCollabSession(sessionId);
            if (!dbSession || !dbSession.isActive) {
              ws.send(JSON.stringify({ type: "error", message: "Session not found or inactive" }));
              return;
            }

            let sessionState = sessions.get(sessionId);
            if (!sessionState) {
              sessionState = {
                code: dbSession.code || "",
                language: dbSession.language as Language,
                questionId: dbSession.questionId || undefined,
                participants: new Map(),
              };
              sessions.set(sessionId, sessionState);
            }

            if (sessionState.participants.has(userId)) {
              const existingParticipant = sessionState.participants.get(userId)!;
              if (existingParticipant.ws !== ws && existingParticipant.ws.readyState === WebSocket.OPEN) {
                existingParticipant.ws.close();
              }
            }

            sessionState.participants.set(userId, { ws, userId, userName });
            currentSessionId = sessionId;
            currentUserId = userId;

            const participantsList = getParticipantsList(sessionId);

            ws.send(JSON.stringify({
              type: "initial_state",
              code: sessionState.code,
              language: sessionState.language,
              questionId: sessionState.questionId,
              participants: participantsList,
            }));

            broadcastToSession(sessionId, {
              type: "user_joined",
              userId,
              userName,
              participants: participantsList,
            }, userId);

            break;
          }

          case "leave": {
            const { sessionId, userId } = message;
            const sessionState = sessions.get(sessionId);
            if (sessionState) {
              sessionState.participants.delete(userId);

              broadcastToSession(sessionId, {
                type: "user_left",
                userId,
                participants: getParticipantsList(sessionId),
              });

              if (sessionState.participants.size === 0) {
                await storage.updateCollabSessionCode(sessionId, sessionState.code);
                sessions.delete(sessionId);
              }
            }
            break;
          }

          case "code_change": {
            const { sessionId, userId, code } = message;
            const sessionState = sessions.get(sessionId);
            if (sessionState) {
              sessionState.code = code;
              broadcastToSession(sessionId, {
                type: "code_update",
                userId,
                code,
              }, userId);
            }
            break;
          }

          case "cursor_move": {
            const { sessionId, userId, userName, position } = message;
            const sessionState = sessions.get(sessionId);
            if (sessionState) {
              const participant = sessionState.participants.get(userId);
              if (participant) {
                participant.cursor = position;
              }
              broadcastToSession(sessionId, {
                type: "cursor_update",
                userId,
                userName,
                position,
              }, userId);
            }
            break;
          }

          case "language_change": {
            const { sessionId, userId, language } = message;
            const sessionState = sessions.get(sessionId);
            if (sessionState) {
              sessionState.language = language;
              await storage.updateCollabSessionLanguage(sessionId, language);
              broadcastToSession(sessionId, {
                type: "language_update",
                userId,
                language,
              }, userId);
            }
            break;
          }

          case "question_change": {
            const { sessionId, userId, questionId } = message;
            const sessionState = sessions.get(sessionId);
            if (sessionState) {
              sessionState.questionId = questionId;
              broadcastToSession(sessionId, {
                type: "question_update",
                userId,
                questionId,
              }, userId);
            }
            break;
          }
        }
      } catch (error) {
        console.error("WebSocket message error:", error);
        ws.send(JSON.stringify({ type: "error", message: "Failed to process message" }));
      }
    });

    ws.on("close", async () => {
      if (currentSessionId && currentUserId) {
        const sessionState = sessions.get(currentSessionId);
        if (sessionState) {
          sessionState.participants.delete(currentUserId);

          broadcastToSession(currentSessionId, {
            type: "user_left",
            userId: currentUserId,
            participants: getParticipantsList(currentSessionId),
          });

          if (sessionState.participants.size === 0) {
            await storage.updateCollabSessionCode(currentSessionId, sessionState.code);
            sessions.delete(currentSessionId);
          }
        }
      }
    });

    ws.on("error", (error) => {
      console.error("WebSocket error:", error);
    });
  });

  return wss;
}
