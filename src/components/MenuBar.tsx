import { useState, useRef, useEffect, useCallback } from "react";
import "../styles/menuBar.css";

interface MenuItem {
  label: string;
  shortcut?: string;
  action?: string;
  divider?: boolean;
  disabled?: boolean;
}
interface MenuDef { label: string; items: MenuItem[]; }

const MENU_DATA: MenuDef[] = [
  {
    label: "파일",
    items: [
      { label: "새 파일",            shortcut: "Ctrl+N",        action: "file:new" },
      { label: "새 창",              shortcut: "Ctrl+Shift+N",  action: "file:new-window" },
      { divider: true, label: "" },
      { label: "폴더 열기",          shortcut: "Ctrl+K Ctrl+O", action: "file:open-folder" },
      { label: "최근 항목 열기",                                 action: "file:recent", disabled: true },
      { divider: true, label: "" },
      { label: "저장",               shortcut: "Ctrl+S",        action: "file:save" },
      { label: "다른 이름으로 저장",  shortcut: "Ctrl+Shift+S",  action: "file:save-as" },
      { label: "모두 저장",          shortcut: "Ctrl+K S",      action: "file:save-all" },
      { divider: true, label: "" },
      { label: "기본 설정",                                      action: "file:preferences" },
    ],
  },
  {
    label: "편집",
    items: [
      { label: "실행 취소",  shortcut: "Ctrl+Z", action: "edit:undo" },
      { label: "다시 실행",  shortcut: "Ctrl+Y", action: "edit:redo" },
      { divider: true, label: "" },
      { label: "잘라내기",   shortcut: "Ctrl+X", action: "edit:cut" },
      { label: "복사",       shortcut: "Ctrl+C", action: "edit:copy" },
      { label: "붙여넣기",   shortcut: "Ctrl+V", action: "edit:paste" },
      { divider: true, label: "" },
      { label: "모두 선택",  shortcut: "Ctrl+A", action: "edit:select-all" },
      { label: "찾기",       shortcut: "Ctrl+F", action: "edit:find" },
      { label: "바꾸기",     shortcut: "Ctrl+H", action: "edit:replace" },
    ],
  },
  {
    label: "선택",
    items: [
      { label: "모두 선택",      shortcut: "Ctrl+A",      action: "select:all" },
      { label: "행 선택",        shortcut: "Ctrl+L",      action: "select:line" },
      { divider: true, label: "" },
      { label: "위로 행 복사",   shortcut: "Shift+Alt+↑", action: "select:copy-up" },
      { label: "아래로 행 복사", shortcut: "Shift+Alt+↓", action: "select:copy-down" },
      { label: "위로 행 이동",   shortcut: "Alt+↑",       action: "select:move-up" },
      { label: "아래로 행 이동", shortcut: "Alt+↓",       action: "select:move-down" },
    ],
  },
  {
    label: "보기",
    items: [
      { label: "사이드바 토글",  shortcut: "Ctrl+B",       action: "view:sidebar" },
      { label: "터미널 토글",    shortcut: "Ctrl+`",        action: "view:terminal" },
      { label: "AI 채팅 토글",   shortcut: "Ctrl+Shift+A", action: "view:chat" },
      { divider: true, label: "" },
      { label: "확대",           shortcut: "Ctrl++",        action: "view:zoom-in" },
      { label: "축소",           shortcut: "Ctrl+-",        action: "view:zoom-out" },
      { label: "초기화",         shortcut: "Ctrl+0",        action: "view:zoom-reset" },
      { divider: true, label: "" },
      { label: "탐색기",         shortcut: "Ctrl+Shift+E", action: "view:explorer" },
      { label: "검색",           shortcut: "Ctrl+Shift+F", action: "view:search" },
      { label: "소스 제어",      shortcut: "Ctrl+Shift+G", action: "view:git" },
      { label: "프롬프트 관리",                             action: "view:prompts" },
      { label: "채팅 히스토리",                             action: "view:history" },
    ],
  },
  {
    label: "이동",
    items: [
      { label: "뒤로",         shortcut: "Alt+←",          action: "go:back" },
      { label: "앞으로",       shortcut: "Alt+→",          action: "go:forward" },
      { divider: true, label: "" },
      { label: "파일로 이동",  shortcut: "Ctrl+P",         action: "go:file" },
      { label: "줄로 이동",    shortcut: "Ctrl+G",         action: "go:line" },
      { divider: true, label: "" },
      { label: "다음 탭",      shortcut: "Ctrl+Tab",       action: "go:next-tab" },
      { label: "이전 탭",      shortcut: "Ctrl+Shift+Tab", action: "go:prev-tab" },
    ],
  },
  {
    label: "실행",
    items: [
      { label: "▶ 개발 서버 시작",  shortcut: "F5",           action: "run:dev-start" },
      { label: "■ 개발 서버 중지",                             action: "run:dev-stop", disabled: true },
      { divider: true, label: "" },
      { label: "▶ FastAPI 시작",                              action: "run:backend-start" },
      { label: "■ FastAPI 중지",                               action: "run:backend-stop", disabled: true },
      { divider: true, label: "" },
      { label: "📂 코드 인덱싱",   shortcut: "Ctrl+Shift+I", action: "run:ingest" },
      { label: "🔄 인덱싱 상태",                              action: "run:ingest-status" },
    ],
  },
  {
    label: "터미널",
    items: [
      { label: "새 터미널",    shortcut: "Ctrl+Shift+`", action: "terminal:new" },
      { label: "터미널 분할",  shortcut: "Ctrl+Shift+5", action: "terminal:split" },
      { divider: true, label: "" },
      { label: "터미널 지우기",                           action: "terminal:clear" },
      { label: "터미널 닫기",                             action: "terminal:close" },
    ],
  },
  {
    label: "도움말",
    items: [
      { label: "시작하기",                                action: "help:start" },
      { label: "키보드 단축키", shortcut: "Ctrl+K Ctrl+S", action: "help:shortcuts" },
      { divider: true, label: "" },
      { label: "문제 보고",                               action: "help:issue" },
      { divider: true, label: "" },
      { label: "버전 정보",                               action: "help:about" },
    ],
  },
];

const WIN_BTNS = ["—", "□", "×"];

interface Props { onAction?: (action: string) => void; }

// ── 드롭다운 ──────────────────────────────────────────
function Dropdown({
  items, onAction, onClose,
}: {
  items: MenuItem[];
  onAction: (a: string) => void;
  onClose: () => void;
}) {
  return (
    <div className="menu-dropdown">
      {items.map((item, i) =>
        item.divider ? (
          <div key={i} className="menu-dropdown__divider" />
        ) : (
          <button
            key={i}
            className={`menu-dropdown__item${item.disabled ? " menu-dropdown__item--disabled" : ""}`}
            onClick={() => { if (!item.disabled && item.action) { onAction(item.action); onClose(); } }}
            disabled={item.disabled}
          >
            <span className="menu-dropdown__item-label">{item.label}</span>
            {item.shortcut && (
              <span className="menu-dropdown__item-shortcut">{item.shortcut}</span>
            )}
          </button>
        )
      )}
    </div>
  );
}

// ── MenuBar ───────────────────────────────────────────
export default function MenuBar({ onAction }: Props) {
  const [openMenu, setOpenMenu]   = useState<string | null>(null);
  const [hiddenFrom, setHiddenFrom] = useState<number>(MENU_DATA.length); // 이 인덱스부터 숨김
  const barRef      = useRef<HTMLDivElement>(null);
  const menusRef    = useRef<HTMLDivElement>(null);
  const btnRefs     = useRef<(HTMLButtonElement | null)[]>([]);
  const overflowRef = useRef<HTMLDivElement>(null);

  // ── 실제 DOM 너비로 몇 개 표시할지 계산 ──────────────
  const measure = useCallback(() => {
    if (!barRef.current || !menusRef.current) return;

    const barW       = barRef.current.offsetWidth;
    const overflowW  = overflowRef.current?.scrollWidth ?? 36;
    const rightFixed = 200 + 40 + 90 + 16;
    const logoW      = 40;
    const available  = barW - logoW - rightFixed - overflowW;

    let used = 0;
    let cutAt = MENU_DATA.length;

    for (let i = 0; i < btnRefs.current.length; i++) {
      const btn = btnRefs.current[i];
      if (!btn) continue;
      // width:0으로 줄어든 경우 scrollWidth로 원래 너비 측정
      const w = btn.scrollWidth + 2;
      if (used + w > available) {
        cutAt = i;
        break;
      }
      used += w;
    }

    setHiddenFrom(cutAt);
  }, []);

  // ResizeObserver
  useEffect(() => {
    if (!barRef.current) return;
    const ro = new ResizeObserver(measure);
    ro.observe(barRef.current);
    // 초기 측정은 버튼이 렌더된 뒤 실행
    const t = setTimeout(measure, 0);
    return () => { ro.disconnect(); clearTimeout(t); };
  }, [measure]);

  // 외부 클릭 닫기
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node))
        setOpenMenu(null);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const handleAction = (action: string) => { onAction?.(action); setOpenMenu(null); };
  const handleClick  = (label: string) => setOpenMenu((p) => p === label ? null : label);
  const handleHover  = (label: string) => { if (openMenu !== null) setOpenMenu(label); };

  const hasOverflow = hiddenFrom < MENU_DATA.length;

  // ⋯ 에 들어갈 아이템
  const overflowItems: MenuItem[] = MENU_DATA.slice(hiddenFrom).flatMap((m, i) => [
    ...(i > 0 ? [{ divider: true, label: "" } as MenuItem] : []),
    { label: `── ${m.label}`, disabled: true, action: "" },
    ...m.items,
  ]);

  return (
    <div className="menu-bar" ref={barRef}>
      <span className="menu-bar__logo">💻</span>

      {/* 모든 메뉴 버튼 항상 렌더 — 넘치는 것만 visibility:hidden */}
      <div className="menu-bar__menus" ref={menusRef}>
        {MENU_DATA.map((menu, i) => (
          <div
            key={menu.label}
            className="menu-bar__item-wrapper"
            style={
              i >= hiddenFrom
                ? { width: 0, overflow: "hidden", padding: 0, flexShrink: 0 }
                : undefined
            }
          >
            <button
              ref={(el) => { btnRefs.current[i] = el; }}
              className={`menu-bar__item${openMenu === menu.label ? " menu-bar__item--active" : ""}`}
              onClick={() => i < hiddenFrom && handleClick(menu.label)}
              onMouseEnter={() => i < hiddenFrom && handleHover(menu.label)}
              tabIndex={i < hiddenFrom ? 0 : -1}
            >
              {menu.label}
            </button>
            {openMenu === menu.label && i < hiddenFrom && (
              <Dropdown
                items={menu.items}
                onAction={handleAction}
                onClose={() => setOpenMenu(null)}
              />
            )}
          </div>
        ))}

        {/* ⋯ 오버플로우 버튼 */}
        <div
          ref={overflowRef}
          className="menu-bar__item-wrapper"
          style={!hasOverflow ? { width: 0, overflow: "hidden", padding: 0 } : undefined}
        >
          <button
            className={`menu-bar__item menu-bar__overflow-btn${openMenu === "__overflow__" ? " menu-bar__item--active" : ""}`}
            onClick={() => hasOverflow && handleClick("__overflow__")}
            onMouseEnter={() => hasOverflow && handleHover("__overflow__")}
            tabIndex={hasOverflow ? 0 : -1}
            title="더 보기"
          >
            ⋯
          </button>
          {openMenu === "__overflow__" && hasOverflow && (
            <Dropdown
              items={overflowItems}
              onAction={handleAction}
              onClose={() => setOpenMenu(null)}
            />
          )}
        </div>
      </div>

      <div className="menu-bar__spacer" />

      <div className="menu-bar__search">
        <span className="menu-bar__search-icon">🔍</span>
        <span className="menu-bar__search-label">VibeCoding Tool</span>
      </div>

      <div className="menu-bar__spacer" />

      <div className="menu-bar__win-btns">
        {WIN_BTNS.map((btn, i) => (
          <button key={i} className="menu-bar__win-btn">{btn}</button>
        ))}
      </div>
    </div>
  );
}
