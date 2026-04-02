import { useState } from "react";
import type { FileItem, AIPrompt, ChatSession } from "../types";
import { MOCK_FILES, EXT_COLOR, EXT_ICON } from "../data/mockData";
import ChatHistoryPanel from "./ChatHistoryPanel";
import "../styles/sidebar.css";

// ── 헬퍼 ──────────────────────────────────────────────
const extColor = (ext?: string) => EXT_COLOR[ext ?? ""] ?? "#CDD6F4";
const extIcon  = (ext?: string) => EXT_ICON[ext ?? ""]  ?? "📄";

// ── FileTree ───────────────────────────────────────────
interface FileTreeProps {
  files: FileItem[];
  depth?: number;
}

function FileTree({ files, depth = 0 }: FileTreeProps) {
  const [openFolders, setOpenFolders] = useState<Record<string, boolean>>({});
  const [selected, setSelected] = useState<string>("");

  const toggle = (name: string) =>
    setOpenFolders((prev) => ({ ...prev, [name]: !prev[name] }));

  return (
    <div>
      {files.map((f) => {
        const isOpen    = f.open || openFolders[f.name];
        const isSelected = selected === f.name;
        return (
          <div key={f.name}>
            <div
              className={`file-tree-item${isSelected ? " file-tree-item--selected" : ""}`}
              style={{ paddingLeft: 8 + depth * 12 }}
              onClick={() => f.type === "folder" ? toggle(f.name) : setSelected(f.name)}
            >
              {f.type === "folder" ? (
                <>
                  <span className="file-tree-item__arrow">{isOpen ? "▾" : "▸"}</span>
                  <span className="file-tree-item__icon">{isOpen ? "📂" : "📁"}</span>
                  <span className="file-tree-item__name">{f.name}</span>
                </>
              ) : (
                <>
                  <span className="file-tree-item__arrow" />
                  <span className="file-tree-item__icon" style={{ fontSize: 12 }}>{extIcon(f.ext)}</span>
                  <span className="file-tree-item__name" style={{ color: extColor(f.ext) }}>{f.name}</span>
                </>
              )}
            </div>
            {f.type === "folder" && isOpen && f.children && (
              <FileTree files={f.children} depth={depth + 1} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── 프롬프트 목록 패널 ────────────────────────────────
interface PromptPanelProps {
  prompts: AIPrompt[];
  onOpen: (prompt: AIPrompt) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
}

function PromptPanel({ prompts, onOpen, onNew, onDelete }: PromptPanelProps) {
  // 편집을 위해 클릭한 프롬프트 (isActive와 별개)
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const handleClick = (p: AIPrompt) => {
    setSelectedId(p.id);
    onOpen(p);
  };

  return (
    <div className="sidebar__prompt-panel">
      <div className="sidebar__prompt-header">
        <span>프롬프트 목록</span>
        <button className="sidebar__prompt-new-btn" onClick={onNew} title="새 프롬프트">＋</button>
      </div>
      <div className="sidebar__prompt-list">
        {prompts.length === 0 && (
          <div className="sidebar__prompt-empty">
            프롬프트가 없습니다.<br />＋ 버튼으로 추가해보세요
          </div>
        )}
        {prompts.map((p) => (
          <div
            key={p.id}
            className={[
              "sidebar__prompt-item",
              p.isActive      ? "sidebar__prompt-item--active"   : "",
              selectedId === p.id ? "sidebar__prompt-item--selected" : "",
            ].filter(Boolean).join(" ")}
            onClick={() => handleClick(p)}
          >
            <div className="sidebar__prompt-item-top">
              <span className="sidebar__prompt-item-icon">📝</span>
              <span className="sidebar__prompt-item-name">{p.name || "이름 없음"}</span>
              {p.isActive && <span className="sidebar__prompt-item-badge">적용 중</span>}
            </div>
            <div className="sidebar__prompt-item-role">{p.role || "역할 미설정"}</div>
            <div className="sidebar__prompt-item-actions">
              <button
                className="sidebar__prompt-action-btn sidebar__prompt-action-btn--delete"
                onClick={(e) => { e.stopPropagation(); onDelete(p.id); }}
                title="삭제"
              >
                🗑
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Sidebar ────────────────────────────────────────────
interface SidebarProps {
  active: string;
  prompts: AIPrompt[];
  sessions: ChatSession[];
  activeSessionId: string | null;
  onOpenPrompt: (prompt: AIPrompt) => void;
  onNewPrompt: () => void;
  onDeletePrompt: (id: string) => void;
  onSelectSession: (id: string) => void;
  onNewSession: (promptId: string) => void;
  onDeleteSession: (id: string) => void;
  onRenameSession: (id: string, title: string) => void;
}

export default function Sidebar({
  active, prompts, sessions, activeSessionId,
  onOpenPrompt, onNewPrompt, onDeletePrompt,
  onSelectSession, onNewSession, onDeleteSession, onRenameSession,
}: SidebarProps) {
  const title: Record<string, string> = {
    explorer: "탐색기", search: "검색", git: "소스 제어",
    extensions: "확장", ai: "AI 어시스턴트",
    prompts: "프롬프트 관리", history: "채팅 히스토리",
  };

  return (
    <div className="sidebar">
      <div className="sidebar__header">{title[active] ?? active}</div>

      {active === "explorer" && (
        <>
          <div className="sidebar__section-title">
            <span>MY-PROJECT</span><span>⋯</span>
          </div>
          <div className="sidebar__tree">
            <FileTree files={MOCK_FILES} />
          </div>
        </>
      )}

      {active === "search" && (
        <div className="sidebar__search">
          <input className="sidebar__search-input" placeholder="파일에서 검색..." />
          <p className="sidebar__search-hint">검색어를 입력하세요</p>
        </div>
      )}

      {active === "ai" && (
        <div className="sidebar__ai">
          <div className="sidebar__ai-status">● AI 연결됨 · CodeLlama</div>
          <div className="sidebar__ai-info">
            사내 코드 인덱싱 완료<br />
            <span>187개 청크 · 24개 파일</span>
          </div>
        </div>
      )}

      {active === "prompts" && (
        <PromptPanel
          prompts={prompts}
          onOpen={onOpenPrompt}
          onNew={onNewPrompt}
          onDelete={onDeletePrompt}
        />
      )}

      {active === "history" && (
        <ChatHistoryPanel
          sessions={sessions}
          prompts={prompts}
          activeSessionId={activeSessionId}
          onSelectSession={onSelectSession}
          onNewSession={onNewSession}
          onDeleteSession={onDeleteSession}
          onRenameSession={onRenameSession}
        />
      )}
    </div>
  );
}
