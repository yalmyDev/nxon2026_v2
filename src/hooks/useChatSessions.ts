import { useState, useEffect } from "react";
import type { ChatSession, ChatMessage } from "../types";

const STORAGE_KEY = "vibe-chat-sessions";
const ACTIVE_KEY  = "vibe-active-session";

let sessionIdCounter = Date.now();

function loadSessions(): ChatSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function loadActiveSessionId(): string | null {
  return localStorage.getItem(ACTIVE_KEY);
}

function saveSessions(sessions: ChatSession[]) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions)); }
  catch { console.error("세션 저장 실패"); }
}

function saveActiveSessionId(id: string | null) {
  if (id) localStorage.setItem(ACTIVE_KEY, id);
  else    localStorage.removeItem(ACTIVE_KEY);
}

// 첫 메시지로 세션 제목 자동 생성
function makeTitle(firstMessage: string): string {
  const trimmed = firstMessage.trim().slice(0, 40);
  return trimmed.length < firstMessage.trim().length ? trimmed + "..." : trimmed;
}

function nowISO() { return new Date().toISOString(); }

export function useChatSessions(promptId: string) {
  const [sessions, setSessions]         = useState<ChatSession[]>(loadSessions);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(
    loadActiveSessionId
  );

  // sessions 변경 시 localStorage 저장
  useEffect(() => { saveSessions(sessions); }, [sessions]);
  useEffect(() => { saveActiveSessionId(activeSessionId); }, [activeSessionId]);

  // 현재 프롬프트의 세션들
  const promptSessions = sessions
    .filter((s) => s.promptId === promptId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  // 현재 활성 세션
  const activeSession = sessions.find((s) => s.id === activeSessionId) ?? null;

  // ── 새 세션 생성 ──────────────────────────────────────
  const createSession = (forPromptId = promptId): ChatSession => {
    const id = `session-${++sessionIdCounter}`;
    const session: ChatSession = {
      id,
      promptId: forPromptId,
      title: "새 채팅",
      messages: [],
      createdAt: nowISO(),
      updatedAt: nowISO(),
    };
    setSessions((prev) => [session, ...prev]);
    setActiveSessionId(id);
    return session;
  };

  // ── 세션 선택 ─────────────────────────────────────────
  const selectSession = (id: string) => {
    setActiveSessionId(id);
  };

  // ── 메시지 추가 ───────────────────────────────────────
  const addMessage = (sessionId: string, message: ChatMessage) => {
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sessionId) return s;
        const messages = [...s.messages, message];
        // 첫 유저 메시지로 제목 자동 생성
        const title =
          s.title === "새 채팅" && message.role === "user"
            ? makeTitle(message.content)
            : s.title;
        return { ...s, messages, title, updatedAt: nowISO() };
      })
    );
  };

  // ── 세션 삭제 ─────────────────────────────────────────
  const deleteSession = (id: string) => {
    setSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== id);
      // 삭제된 게 active면 같은 프롬프트의 다음 세션으로
      if (activeSessionId === id) {
        const next = remaining.find((s) => s.promptId === promptId);
        setActiveSessionId(next?.id ?? null);
      }
      return remaining;
    });
  };

  // ── 세션 이름 변경 ────────────────────────────────────
  const renameSession = (id: string, title: string) => {
    setSessions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, title } : s))
    );
  };

  // ── 모든 세션의 메시지 업데이트 (assistant 응답 추가) ──
  const updateSessionMessages = (sessionId: string, messages: ChatMessage[]) => {
    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId ? { ...s, messages, updatedAt: nowISO() } : s
      )
    );
  };

  return {
    sessions,
    promptSessions,
    activeSession,
    activeSessionId,
    createSession,
    selectSession,
    addMessage,
    deleteSession,
    renameSession,
    updateSessionMessages,
  };
}
