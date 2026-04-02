import { useState, useCallback, useEffect, useRef } from "react";

import MenuBar          from "./components/MenuBar";
import ActivityBar      from "./components/ActivityBar";
import Sidebar          from "./components/Sidebar";
import EditorArea       from "./components/EditorArea";
import ChatPanel        from "./components/ChatPanel";
import StatusBar        from "./components/StatusBar";
// import ShortcutEditor   from "./components/ShortcutEditor";
import { DragProvider } from "./context/DragContext";

import { usePrompts }      from "./hooks/usePrompts";
import { useEditorGroups } from "./hooks/useEditorGroups";
import { useChatSessions } from "./hooks/useChatSessions";
// import { useShortcuts }    from "./hooks/useShortcuts";
import { buildSystemMessage } from "./components/PromptEditor";

import "./styles/global.css";

// ── 비율 기반 리사이저 훅 ─────────────────────────────
// minRatio, maxRatio, defaultRatio: 화면 너비 대비 비율 (0~1)
// axis: "width" | "height" 기준 축
function useResize(
  defaultRatio: number,
  minRatio: number,
  maxRatio: number,
  invert = false,
  axis: "width" | "height" = "width",
) {
  const getViewport  = () => axis === "width" ? window.innerWidth : window.innerHeight;
  const ratioToPx    = (r: number) => Math.round(getViewport() * r);

  const [size, setSize]           = useState(() => ratioToPx(defaultRatio));
  const [animating, setAnimating] = useState(false);
  const sizeRef     = useRef(ratioToPx(defaultRatio));
  const ratioRef    = useRef(defaultRatio);  // 현재 비율 저장 (창 리사이즈 시 재계산용)

  // ── 창 크기 변경 시 px 재계산 ──────────────────────────
  useEffect(() => {
    const handler = () => {
      const vp     = getViewport();
      const min    = Math.round(vp * minRatio);
      const max    = Math.round(vp * maxRatio);
      // 현재 비율 유지하되 min/max 범위 클램프
      const clamped = Math.min(max, Math.max(min, Math.round(vp * ratioRef.current)));
      sizeRef.current = clamped;
      setSize(clamped);
    };
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, [minRatio, maxRatio]);

  // ── 드래그 리사이즈 ───────────────────────────────────
  const onMouseDown = useCallback(
    (e: React.MouseEvent) => {
      const startPos  = axis === "width" ? e.clientX : e.clientY;
      const startSize = sizeRef.current;

      const onMove = (ev: MouseEvent) => {
        const pos   = axis === "width" ? ev.clientX : ev.clientY;
        const delta = invert ? startPos - pos : pos - startPos;
        const vp    = getViewport();
        const min   = Math.round(vp * minRatio);
        const max   = Math.round(vp * maxRatio);
        const next  = Math.min(max, Math.max(min, startSize + delta));
        sizeRef.current = next;
        ratioRef.current = next / vp;   // 현재 비율 갱신
        setSize(next);
      };
      const onUp = () => {
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
      };
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
      e.preventDefault();
    },
    [invert, minRatio, maxRatio, axis]
  );

  // ── 비율 threshold 기준 확장/축소 ────────────────────
  const expandTo = useCallback((thresholdRatio: number, targetRatio: number) => {
    const vp = getViewport();
    const threshold = Math.round(vp * thresholdRatio);
    const target    = Math.round(vp * targetRatio);
    if (sizeRef.current >= threshold) return;
    sizeRef.current  = target;
    ratioRef.current = targetRatio;
    setAnimating(true);
    setSize(target);
    setTimeout(() => setAnimating(false), 200);
  }, []);

  const shrinkTo = useCallback((thresholdRatio: number, targetRatio: number) => {
    const vp = getViewport();
    const threshold = Math.round(vp * thresholdRatio);
    const target    = Math.round(vp * targetRatio);
    if (sizeRef.current <= threshold) return;
    sizeRef.current  = target;
    ratioRef.current = targetRatio;
    setAnimating(true);
    setSize(target);
    setTimeout(() => setAnimating(false), 200);
  }, []);

  return { size, animating, onMouseDown, expandTo, shrinkTo };
}

function Resizer({ onMouseDown }: { onMouseDown: (e: React.MouseEvent) => void }) {
  return <div className="resizer" onMouseDown={onMouseDown}><div className="resizer__line" /></div>;
}

// ── App ───────────────────────────────────────────────
export default function App() {
  const [activeActivity, setActiveActivity] = useState("explorer");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  // const [showShortcutEditor, setShowShortcutEditor] = useState(false);

  const handleActivityClick = (id: string) => {
    // if (id === "shortcuts") { setShowShortcutEditor((v) => !v); return; }
    if (id === activeActivity) setSidebarCollapsed((v) => !v);
    else { setActiveActivity(id); setSidebarCollapsed(false); }
  };

  // 프롬프트
  const {
    prompts, activePrompt,
    createPrompt, updatePrompt, activatePrompt, deletePrompt,
  } = usePrompts();

  // 채팅 세션
  const {
    sessions, activeSession, activeSessionId,
    createSession, selectSession,
    addMessage, deleteSession, renameSession,
  } = useChatSessions(activePrompt?.id ?? "");

  // 에디터 그룹
  const {
    layout, root, activeGroup,
    focusGroup, setActiveTab, closeTab,
    updateTabContent, saveTab,
    closeGroup, resizeSplit,
    moveTabToGroup, dropTabToSplit,
    openPromptTab, syncPromptTabName, closePromptTab,
  } = useEditorGroups();

  // 패널 리사이즈 (비율 기반: 화면 너비/높이 대비)
  // sidebar: 기본 18%, 최소 10%, 최대 35%
  const sidebar = useResize(0.18, 0.10, 0.35, false, "width");
  // chat: 기본 22%, 최소 14%, 최대 40%
  const chat    = useResize(0.22, 0.14, 0.40, true,  "width");

  // 터미널 높이: 화면 높이의 22%, 최소 6%, 최대 55%
  const [terminalOpen, setTerminalOpen] = useState(true);
  const [terminalHeight, setTerminalHeight] = useState(
    () => Math.round(window.innerHeight * 0.22)
  );
  const [chatVisible, setChatVisible] = useState(true);

  // 에디터 더블클릭 → 양옆 줄이기 (비율 기준)
  const handleEditorDoubleClick = useCallback(() => {
    sidebar.shrinkTo(0.20, 0.12);  // 20% 초과면 → 12%로
    chat.shrinkTo(0.25, 0.16);     // 25% 초과면 → 16%로
  }, [sidebar, chat]);

  // 채팅 입력 포커스 → 확장 (비율 기준)
  const handleChatInputFocus = useCallback(() => {
    chat.expandTo(0.10, 0.24);     // 18% 미만이면 → 24%로
  }, [chat]);

  // 터미널 높이: 창 리사이즈 시 비율 유지
  const terminalHeightRatio = useRef(0.22);
  useEffect(() => {
    const handler = () => {
      const next = Math.round(window.innerHeight * terminalHeightRatio.current);
      setTerminalHeight(next);
    };
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);

  const handleTerminalHeightChange = useCallback((h: number) => {
    terminalHeightRatio.current = h / window.innerHeight;
    setTerminalHeight(h);
  }, []);
  // const { shortcuts, updateShortcut, resetShortcut, resetAll } = useShortcuts({
  //   "file.save":       () => { if (activeGroup) saveTab(activeGroup.id, activeGroup.activeTabId); },
  //   "view.sidebar":    () => setSidebarCollapsed((v) => !v),
  //   "view.terminal":   () => setTerminalOpen((v) => !v),
  //   "view.chat":       () => setChatVisible((v) => !v),
  //   "tab.close":       () => { if (activeGroup) closeTab(activeGroup.id, activeGroup.activeTabId); },
  //   "tab.next":        () => {
  //     if (!activeGroup) return;
  //     const idx = activeGroup.tabs.findIndex((t) => t.id === activeGroup.activeTabId);
  //     const next = activeGroup.tabs[(idx + 1) % activeGroup.tabs.length];
  //     if (next) setActiveTab(activeGroup.id, next.id);
  //   },
  //   "tab.prev":        () => {
  //     if (!activeGroup) return;
  //     const idx = activeGroup.tabs.findIndex((t) => t.id === activeGroup.activeTabId);
  //     const prev = activeGroup.tabs[(idx - 1 + activeGroup.tabs.length) % activeGroup.tabs.length];
  //     if (prev) setActiveTab(activeGroup.id, prev.id);
  //   },
  //   "terminal.new":    () => setTerminalOpen(true),
  //   "terminal.clear":  () => window.dispatchEvent(new CustomEvent("terminal:clear")),
  //   "run.devServer":   () => handleMenuAction("run:dev-start"),
  //   "run.ingest":      () => handleMenuAction("run:ingest-status"),
  //   "help.shortcuts":  () => setShowShortcutEditor(true),
  // });

  // 프롬프트 핸들러
  const handleNewPrompt = () => {
    const p = createPrompt();
    openPromptTab(p);
  };

  const handlePromptChange = (updated: any) => {
    updatePrompt(updated);
    syncPromptTabName(updated.id, updated.name, true);
  };

  const handlePromptSave = (updated: any) => {
    updatePrompt(updated);
    syncPromptTabName(updated.id, updated.name, false);
  };

  const handleDeletePrompt = (id: string) => {
    deletePrompt(id);
    closePromptTab(id);
  };

  const handleActivatePrompt = (id: string) => {
    activatePrompt(id);
    createSession(id);
  };

  const handleNewSession = (promptId?: string) => {
    createSession(promptId ?? activePrompt?.id ?? "");
  };

  // 메뉴 액션
  const handleMenuAction = (action: string) => {
    switch (action) {
      case "view:sidebar":    setSidebarCollapsed((v) => !v); break;
      case "view:terminal":   setTerminalOpen((v) => !v); break;
      case "view:chat":       setChatVisible((v) => !v); break;
      case "view:explorer":   setActiveActivity("explorer"); setSidebarCollapsed(false); break;
      case "view:search":     setActiveActivity("search");   setSidebarCollapsed(false); break;
      case "view:git":        setActiveActivity("git");      setSidebarCollapsed(false); break;
      case "view:prompts":    setActiveActivity("prompts");  setSidebarCollapsed(false); break;
      case "view:history":    setActiveActivity("history");  setSidebarCollapsed(false); break;
      case "terminal:clear":  window.dispatchEvent(new CustomEvent("terminal:clear")); break;
      case "terminal:new":    setTerminalOpen(true); break;
      case "terminal:close":  setTerminalOpen(false); break;
      case "file:save":
        if (activeGroup) saveTab(activeGroup.id, activeGroup.activeTabId);
        break;
      case "run:ingest-status":
        fetch("http://localhost:8000/api/rag/status")
          .then((r) => r.json())
          .then((d) => alert(d.message))
          .catch(() => alert("백엔드 서버에 연결할 수 없습니다."));
        break;
      case "help:shortcuts":
        alert("단축키\n\nCtrl+S  저장\nCtrl+`  터미널 토글\nCtrl+B  사이드바 토글\nCtrl+Shift+A  AI 채팅 토글\n에디터 더블클릭  에디터 넓히기");
        break;
      case "help:about":
        alert("VibeCoding Tool v1.0.0\nPowered by React + FastAPI + RAG");
        break;
      default:
        console.log("Menu action:", action);
    }
  };

  return (
    <DragProvider>
    <div className="app-root">
      <MenuBar onAction={handleMenuAction} />
      <div className="app-body">
        <ActivityBar active={activeActivity} setActive={handleActivityClick} />

        {/* 사이드바 */}
        {true && (
          <>
            <div style={{
              width: sidebarCollapsed ? 0 : sidebar.size,
              flexShrink: 0,
              display: "flex",
              overflow: "hidden",
              transition: "width 200ms ease",
            }}>
              <Sidebar
                active={activeActivity}
                prompts={prompts}
                sessions={sessions}
                activeSessionId={activeSessionId}
                onOpenPrompt={openPromptTab}
                onNewPrompt={handleNewPrompt}
                onDeletePrompt={handleDeletePrompt}
                onSelectSession={selectSession}
                onNewSession={handleNewSession}
                onDeleteSession={deleteSession}
                onRenameSession={renameSession}
              />
            </div>
            {!sidebarCollapsed && <Resizer onMouseDown={sidebar.onMouseDown} />}
          </>
        )}

        {/* 에디터 영역 */}
        <EditorArea
          root={root}
          activeLeafId={layout.activeLeafId}
          prompts={prompts}
          terminalOpen={terminalOpen}
          terminalHeight={terminalHeight}
          onFocusGroup={focusGroup}
          onTabSelect={setActiveTab}
          onTabClose={closeTab}
          onContentChange={updateTabContent}
          onSave={saveTab}
          onCloseGroup={closeGroup}
          onResizeSplit={resizeSplit}
          onPromptChange={handlePromptChange}
          onPromptSave={handlePromptSave}
          onTerminalToggle={() => setTerminalOpen((v) => !v)}
          onTerminalHeightChange={handleTerminalHeightChange}
          onEditorDoubleClick={handleEditorDoubleClick}
          onTabDropToGroup={moveTabToGroup}
          onTabDropToSplit={dropTabToSplit}
        />

        {/* AI 채팅 */}
        {chatVisible && (
          <>
            <Resizer onMouseDown={chat.onMouseDown} />
            <div style={{
              width: chat.size,
              flexShrink: 0,
              display: "flex",
              overflow: "hidden",
              transition: chat.animating ? "width 200ms ease" : "none",
            }}>
              <ChatPanel
                prompts={prompts}
                activePrompt={activePrompt}
                systemMessage={buildSystemMessage(activePrompt)}
                activeSession={activeSession}
                onActivatePrompt={handleActivatePrompt}
                onNewSession={handleNewSession}
                onAddMessage={addMessage}
                onUpdateMessages={() => {}}
                onInputFocus={handleChatInputFocus}
              />
            </div>
          </>
        )}
      </div>
      <StatusBar activePromptName={activePrompt?.name} />
    </div>
    </DragProvider>
  );
}
