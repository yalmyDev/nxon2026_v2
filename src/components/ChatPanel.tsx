import { useState, useRef, useEffect } from "react";
import type { ChatMessage, AIPrompt, ChatSession } from "../types";
import "../styles/chatPanel.css";

interface Props {
  prompts: AIPrompt[];
  activePrompt?: AIPrompt;
  systemMessage?: string;
  activeSession: ChatSession | null;
  onActivatePrompt: (id: string) => void;
  onNewSession: (promptId?: string) => void;
  onAddMessage: (sessionId: string, message: ChatMessage) => void;
  onUpdateMessages: (sessionId: string, messages: ChatMessage[]) => void;
  onInputFocus?: () => void;
}

const WELCOME: ChatMessage = {
  role: "assistant",
  content: "안녕하세요! 코드에 대해 무엇이든 질문해 주세요",
  timestamp: "00:00",
};

export default function ChatPanel({
  prompts, activePrompt, systemMessage,
  activeSession, onActivatePrompt, onNewSession,
  onAddMessage, onUpdateMessages, onInputFocus,
}: Props) {
  const [input, setInput]         = useState("");
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState<string | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const bottomRef   = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // 메시지 목록: 세션 있으면 세션 메시지, 없으면 웰컴 메시지
  const messages: ChatMessage[] = activeSession?.messages.length
    ? activeSession.messages
    : [WELCOME];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // 드롭다운 외부 클릭 닫기
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node))
        setDropdownOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const modelLabel = activePrompt?.name ?? "AI 어시스턴트";

  const now = () =>
    new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" });

  // ── 프롬프트 선택 → 새 세션 생성 ─────────────────────
  const handleSelectPrompt = (id: string) => {
    onActivatePrompt(id);
    onNewSession(id);        // 초기화 대신 새 세션 생성
    setDropdownOpen(false);
  };

  // ── 메시지 전송 ───────────────────────────────────────
  const send = async () => {
    if (!input.trim() || loading) return;
    setError(null);

    // 세션이 없으면 자동 생성
    if (!activeSession) {
      onNewSession(activePrompt?.id);
      return; // 세션 생성 후 재시도는 다음 render에서 처리
    }

    const userMessage: ChatMessage = { role: "user", content: input, timestamp: now() };
    onAddMessage(activeSession.id, userMessage);
    setInput("");
    setLoading(true);

    const updatedHistory = [...(activeSession.messages), userMessage];

    try {
      const res = await fetch("http://localhost:8000/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: input,
          system_message: systemMessage ?? "",
          history: updatedHistory.slice(-10).map((m) => ({
            role: m.role, content: m.content,
          })),
        }),
      });
      if (!res.ok) throw new Error(`서버 오류: ${res.status}`);
      const data = await res.json();

      const aiMessage: ChatMessage = {
        role: "assistant", content: data.answer, timestamp: now(),
      };
      onAddMessage(activeSession.id, aiMessage);
    } catch (err) {
      setError(err instanceof Error ? err.message : "백엔드 서버에 연결할 수 없습니다.");
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  };

  return (
    <div className="chat-panel">

      {/* ── 헤더 ── */}
      <div className="chat-panel__header">
        <span className="chat-panel__status-dot" />
        <span className="chat-panel__title">AI 코딩 어시스턴트</span>
        <div className="chat-panel__spacer" />
        <button
          className="chat-panel__new-chat-btn"
          title="새 채팅"
          onClick={() => onNewSession(activePrompt?.id)}
        >＋ 새 채팅</button>
      </div>

      {/* ── 프롬프트 선택 바 ── */}
      <div className="chat-panel__prompt-bar" ref={dropdownRef}>
        <button
          className="chat-panel__prompt-selector"
          onClick={() => setDropdownOpen((v) => !v)}
        >
          <span className="chat-panel__prompt-selector-icon"></span>
          <span className="chat-panel__prompt-selector-name">{modelLabel}</span>
          <span className="chat-panel__prompt-selector-role">
            {activePrompt?.role ? `· ${activePrompt.role}` : ""}
          </span>
          <span className="chat-panel__prompt-selector-arrow">
            {dropdownOpen ? "▴" : "▾"}
          </span>
        </button>

        {dropdownOpen && (
          <div className="chat-panel__prompt-dropdown">
            {prompts.length === 0 && (
              <div className="chat-panel__prompt-dropdown-empty">프롬프트가 없습니다</div>
            )}
            {prompts.map((p) => (
              <button
                key={p.id}
                className={`chat-panel__prompt-option${p.id === activePrompt?.id ? " chat-panel__prompt-option--active" : ""}`}
                onClick={() => handleSelectPrompt(p.id)}
              >
                <div className="chat-panel__prompt-option-top">
                  <span className="chat-panel__prompt-option-name">{p.name || "이름 없음"}</span>
                  {p.id === activePrompt?.id && (
                    <span className="chat-panel__prompt-option-check">✓</span>
                  )}
                </div>
                {p.role && (
                  <div className="chat-panel__prompt-option-role">{p.role}</div>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── 세션 제목 ── */}
      {activeSession && (
        <div className="chat-panel__session-title">
          {activeSession.title}
        </div>
      )}

      {/* ── 메시지 목록 ── */}
      <div className="chat-panel__messages">
        {messages.map((msg, i) => (
          <div key={i} className={`chat-msg chat-msg--${msg.role}`}>
            <span className="chat-msg__meta">
              {msg.role === "user" ? "나" : `${modelLabel}`} · {msg.timestamp}
            </span>
            <div className="chat-msg__bubble">{msg.content}</div>
          </div>
        ))}

        {loading && (
          <div className="chat-panel__loading">
            <span className="chat-panel__loading-meta">{modelLabel}</span>
            <div className="chat-panel__dots">
              {[0, 1, 2].map((i) => (
                <div key={i} className="chat-panel__dot"
                  style={{ animation: `bounce 1s ${i * 0.2}s infinite` }} />
              ))}
            </div>
          </div>
        )}
        {error && <div className="chat-panel__error">⚠️ {error}</div>}
        <div ref={bottomRef} />
      </div>

      {/* ── 입력 영역 ── */}
      <div className="chat-panel__input-area">
        <div className="chat-panel__input-box">
          <textarea
            className="chat-panel__textarea"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            onFocus={() => {
              if(!activeSession) onNewSession(activePrompt?.id);
            }}
            placeholder="코드에 대해 질문하세요... (Enter 전송, Shift+Enter 줄바꿈)"
            rows={2}
            disabled={loading}
          />
          <button
            className="chat-panel__send-btn"
            onClick={send}
            disabled={loading || !activeSession}
          >↑</button>
        </div>
        <p className="chat-panel__hint">Enter 전송 · Shift+Enter 줄바꿈</p>
      </div>
    </div>
  );
}
