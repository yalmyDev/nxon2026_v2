import { useState, useRef, useEffect, useCallback } from "react";
import { MOCK_TERMINAL_LINES } from "../data/mockData";
import "../styles/terminal.css";

const TAB_LABELS = ["터미널", "출력", "문제", "디버그 콘솔"];
const MIN_HEIGHT  = 80;
const MAX_HEIGHT  = 600;
const DEFAULT_HEIGHT = 200;

interface Props {
  isOpen: boolean;
  height: number;
  onToggle: () => void;
  onHeightChange: (h: number) => void;
}

export default function Terminal({ isOpen, height, onToggle, onHeightChange }: Props) {
  const [lines, setLines]       = useState(MOCK_TERMINAL_LINES);
  const [input, setInput]       = useState("");
  const [activeTab, setActiveTab] = useState("터미널");
  const bottomRef  = useRef<HTMLDivElement>(null);
  const dragging   = useRef(false);
  const startY     = useRef(0);
  const startH     = useRef(height);

  useEffect(() => {
    if (isOpen) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [lines, isOpen]);

  // 메뉴바에서 터미널 지우기 이벤트 수신
  useEffect(() => {
    const handler = () => setLines([]);
    window.addEventListener("terminal:clear", handler);
    return () => window.removeEventListener("terminal:clear", handler);
  }, []);

  const handleKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && input.trim()) {
      setLines((prev) => [...prev, { type: "cmd", text: `PS C:\\my-project> ${input}` }]);
      setInput("");
    }
  };

  // ── 드래그 리사이즈 (터미널 상단 핸들) ──────────────────
  const onDragStart = useCallback((e: React.MouseEvent) => {
    dragging.current = true;
    startY.current   = e.clientY;
    startH.current   = height;

    const onMove = (ev: MouseEvent) => {
      if (!dragging.current) return;
      // 위로 드래그 → 높아짐 (delta 반전)
      const delta  = startY.current - ev.clientY;
      const newH   = Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, startH.current + delta));
      onHeightChange(newH);
    };
    const onUp = () => {
      dragging.current = false;
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    e.preventDefault();
  }, [height, onHeightChange]);

  return (
    <div
      className={`terminal${isOpen ? "" : " terminal--closed"}`}
      style={isOpen ? { height } : undefined}
    >
      {/* 드래그 핸들 (열려있을 때만) */}
      {isOpen && (
        <div className="terminal__resize-handle" onMouseDown={onDragStart}>
          <div className="terminal__resize-dots" />
        </div>
      )}

      {/* 탭 헤더 */}
      <div className="terminal__tabs">
        {TAB_LABELS.map((label) => (
          <button
            key={label}
            className={`terminal__tab${activeTab === label ? " terminal__tab--active" : ""}`}
            onClick={() => { setActiveTab(label); if (!isOpen) onToggle(); }}
          >
            {label}
          </button>
        ))}
        <span className="terminal__tab-spacer" />
        <button className="terminal__tab-btn" title="새 터미널">＋</button>
        {/* 토글 버튼 */}
        <button
          className="terminal__tab-btn terminal__toggle-btn"
          title={isOpen ? "터미널 닫기" : "터미널 열기"}
          onClick={onToggle}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ transform: isOpen ? "rotate(0deg)" : "rotate(180deg)", transition: "transform 0.2s ease" }}>
            <path d="M2 4.5L7 9.5L12 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>

      {/* 본문 (열려있을 때만 렌더) */}
      {isOpen && (
        <>
          <div className="terminal__output">
            {lines.map((line, i) => (
              <div key={i} className={`terminal__line terminal__line--${line.type}`}>
                {line.text}
              </div>
            ))}
            <div ref={bottomRef} />
          </div>
          <div className="terminal__input-row">
            <span className="terminal__prompt">❯</span>
            <input
              className="terminal__input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKey}
              placeholder="명령어 입력..."
            />
          </div>
        </>
      )}
    </div>
  );
}
