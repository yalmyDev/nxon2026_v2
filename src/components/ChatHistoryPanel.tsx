import { useState } from "react";
import type { ChatSession, AIPrompt } from "../types";
import "../styles/chatHistory.css";

interface Props {
  sessions: ChatSession[];
  prompts: AIPrompt[];
  activeSessionId: string | null;
  onSelectSession: (id: string) => void;
  onNewSession: (promptId: string) => void;
  onDeleteSession: (id: string) => void;
  onRenameSession: (id: string, title: string) => void;
}

// 날짜 포맷
function formatDate(iso: string): string {
  const date = new Date(iso);
  const now  = new Date();
  const diff = now.getTime() - date.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  if (days === 0) return "오늘";
  if (days === 1) return "어제";
  if (days < 7)  return `${days}일 전`;
  return date.toLocaleDateString("ko-KR", { month: "short", day: "numeric" });
}

export default function ChatHistoryPanel({
  sessions, prompts, activeSessionId,
  onSelectSession, onNewSession, onDeleteSession, onRenameSession,
}: Props) {
  const [editingId, setEditingId]     = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [collapsedPrompts, setCollapsedPrompts] = useState<Record<string, boolean>>({});

  const toggleCollapse = (promptId: string) =>
    setCollapsedPrompts((prev) => ({ ...prev, [promptId]: !prev[promptId] }));

  const startRename = (session: ChatSession, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(session.id);
    setEditingTitle(session.title);
  };

  const commitRename = (id: string) => {
    if (editingTitle.trim()) onRenameSession(id, editingTitle.trim());
    setEditingId(null);
  };

  // 프롬프트별로 세션 그룹핑
  const grouped = prompts.map((prompt) => ({
    prompt,
    sessions: sessions
      .filter((s) => s.promptId === prompt.id)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
  }));

  // 어느 프롬프트에도 속하지 않는 세션 (삭제된 프롬프트)
  const orphanSessions = sessions.filter(
    (s) => !prompts.find((p) => p.id === s.promptId)
  );

  const totalCount = sessions.length;

  return (
    <div className="chat-history">
      {/* 헤더 */}
      <div className="chat-history__header">
        <span>채팅 히스토리</span>
        <span className="chat-history__count">{totalCount}</span>
      </div>

      {totalCount === 0 && (
        <div className="chat-history__empty">
          아직 대화 기록이 없습니다.<br />
          AI 채팅창에서 대화를 시작해보세요!
        </div>
      )}

      <div className="chat-history__list">
        {/* 프롬프트별 그룹 */}
        {grouped.map(({ prompt, sessions: pSessions }) => (
          <div key={prompt.id} className="chat-history__group">
            {/* 그룹 헤더 */}
            <div
              className="chat-history__group-header"
              onClick={() => toggleCollapse(prompt.id)}
            >
              <span className="chat-history__group-arrow">
                {collapsedPrompts[prompt.id] ? "▸" : "▾"}
              </span>
              <span className="chat-history__group-icon">📝</span>
              <span className="chat-history__group-name">{prompt.name}</span>
              <span className="chat-history__group-count">{pSessions.length}</span>
              <button
                className="chat-history__new-btn"
                title="이 프롬프트로 새 채팅"
                onClick={(e) => { e.stopPropagation(); onNewSession(prompt.id); }}
              >＋</button>
            </div>

            {/* 세션 목록 */}
            {!collapsedPrompts[prompt.id] && (
              <div className="chat-history__sessions">
                {pSessions.length === 0 && (
                  <div className="chat-history__sessions-empty">
                    대화 기록이 없습니다
                  </div>
                )}
                {pSessions.map((session) => (
                  <div
                    key={session.id}
                    className={`chat-history__session${session.id === activeSessionId ? " chat-history__session--active" : ""}`}
                    onClick={() => onSelectSession(session.id)}
                  >
                    <div className="chat-history__session-top">
                      {editingId === session.id ? (
                        <input
                          className="chat-history__session-rename"
                          value={editingTitle}
                          autoFocus
                          onChange={(e) => setEditingTitle(e.target.value)}
                          onBlur={() => commitRename(session.id)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") commitRename(session.id);
                            if (e.key === "Escape") setEditingId(null);
                          }}
                          onClick={(e) => e.stopPropagation()}
                        />
                      ) : (
                        <span className="chat-history__session-title">
                          {session.title}
                        </span>
                      )}
                    </div>
                    <div className="chat-history__session-meta">
                      <span className="chat-history__session-date">
                        {formatDate(session.updatedAt)}
                      </span>
                      <span className="chat-history__session-msg-count">
                        {Math.floor(session.messages.length / 2)}턴
                      </span>
                    </div>
                    {/* 호버 시 액션 버튼 */}
                    <div className="chat-history__session-actions">
                      <button
                        title="이름 변경"
                        onClick={(e) => startRename(session, e)}
                      >✏️</button>
                      <button
                        title="삭제"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteSession(session.id);
                        }}
                      >🗑</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}

        {/* 고아 세션 (삭제된 프롬프트) */}
        {orphanSessions.length > 0 && (
          <div className="chat-history__group">
            <div className="chat-history__group-header"
              onClick={() => toggleCollapse("__orphan__")}>
              <span className="chat-history__group-arrow">
                {collapsedPrompts["__orphan__"] ? "▸" : "▾"}
              </span>
              <span className="chat-history__group-icon">🗂</span>
              <span className="chat-history__group-name">기타</span>
              <span className="chat-history__group-count">{orphanSessions.length}</span>
            </div>
            {!collapsedPrompts["__orphan__"] && (
              <div className="chat-history__sessions">
                {orphanSessions.map((session) => (
                  <div
                    key={session.id}
                    className={`chat-history__session${session.id === activeSessionId ? " chat-history__session--active" : ""}`}
                    onClick={() => onSelectSession(session.id)}
                  >
                    <span className="chat-history__session-title">{session.title}</span>
                    <div className="chat-history__session-actions">
                      <button onClick={(e) => { e.stopPropagation(); onDeleteSession(session.id); }}>🗑</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
