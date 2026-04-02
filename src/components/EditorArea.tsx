import { useRef, useCallback, useState } from "react";
import type { LayoutNode, LeafNode, SplitNode, SplitDirection } from "../hooks/useEditorGroups";
import { useDrag } from "../context/DragContext";
import TabBar       from "./TabBar";
import CodeEditor   from "./CodeEditor";
import PromptEditor from "./PromptEditor";
import Terminal     from "./Terminal";
import "../styles/editorArea.css";

type DropZone = "left" | "right" | "top" | "bottom" | "center" | null;

// ── Leaf 패널 ─────────────────────────────────────────
interface LeafPaneProps {
  leaf: LeafNode;
  isActive: boolean;
  prompts: any[];
  activeLeafId: string;
  onFocus: () => void;
  onTabSelect: (tabId: string) => void;
  onTabClose: (tabId: string) => void;
  onContentChange: (tabId: string, content: string) => void;
  onSave: (tabId: string) => void;
  onClose: () => void;
  onPromptChange: (p: any) => void;
  onPromptSave: (p: any) => void;
  canClose: boolean;
  onTabDropOnTabBar: (dragTabId: string, dragLeafId: string) => void;
  onDropToSplit: (dragTabId: string, dragLeafId: string, zone: "left" | "right" | "top" | "bottom") => void;
}

function LeafPane({
  leaf, isActive, prompts,
  onFocus, onTabSelect, onTabClose,
  onContentChange, onSave, onClose,
  onPromptChange, onPromptSave, canClose,
  onTabDropOnTabBar, onDropToSplit,
}: LeafPaneProps) {
  const activeTab    = leaf.tabs.find((t) => t.id === leaf.activeTabId);
  const isPromptTab  = activeTab?.type === "prompt";
  const editingPrompt = isPromptTab
    ? prompts.find((p) => p.id === activeTab?.promptId)
    : undefined;

  const [dropZone, setDropZone] = useState<DropZone>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const { dragInfo } = useDrag();

  const getZone = (e: React.DragEvent): DropZone => {
    const el = bodyRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const E = 0.25;
    if (x < r.width * E)        return "left";
    if (x > r.width * (1 - E))  return "right";
    if (y < r.height * E)       return "top";
    if (y > r.height * (1 - E)) return "bottom";
    return "center";
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (!dragInfo.current) return;
    e.preventDefault();
    e.stopPropagation();
    setDropZone(getZone(e));
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (bodyRef.current?.contains(e.relatedTarget as Node)) return;
    setDropZone(null);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const info = dragInfo.current;
    if (!info) return;
    const zone = getZone(e);
    setDropZone(null);
    if (zone === "center") {
      onTabDropOnTabBar(info.tabId, info.sourceGroupId);
    } else if (zone !== null) {
      onDropToSplit(info.tabId, info.sourceGroupId, zone);
    }
  };

  return (
    <div
      className={`editor-group${isActive ? " editor-group--active" : ""}`}
      onMouseDown={onFocus}
    >
      {/* 헤더 */}
      <div className="editor-group__header">
        <div className="editor-group__tabs">
          <TabBar
            tabs={leaf.tabs}
            activeTab={leaf.activeTabId}
            groupId={leaf.id}
            setActiveTab={onTabSelect}
            closeTab={onTabClose}
            onTabDropOnTabBar={onTabDropOnTabBar}
          />
        </div>
        {canClose && (
          <div className="editor-group__actions">
            <button
              className="editor-group__action-btn editor-group__action-btn--close"
              title="그룹 닫기"
              onClick={(e) => { e.stopPropagation(); onClose(); }}
            >×</button>
          </div>
        )}
      </div>

      {/* 본문 + 드롭존 */}
      <div
        ref={bodyRef}
        className="editor-group__body"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {isPromptTab && editingPrompt ? (
          <PromptEditor
            prompt={editingPrompt}
            onChange={onPromptChange}
            onSave={onPromptSave}
          />
        ) : (
          <CodeEditor
            tab={activeTab}
            onContentChange={(_, content) => onContentChange(leaf.activeTabId, content)}
            onSave={() => onSave(leaf.activeTabId)}
          />
        )}

        {dropZone && (
          <div className={`drop-overlay drop-overlay--${dropZone}`}>
            <div className="drop-overlay__hint">
              {dropZone === "left"   && "← 왼쪽에 분할"}
              {dropZone === "right"  && "→ 오른쪽에 분할"}
              {dropZone === "top"    && "↑ 위에 분할"}
              {dropZone === "bottom" && "↓ 아래에 분할"}
              {dropZone === "center" && "이 그룹으로 이동"}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Split 리사이저 ─────────────────────────────────────
function SplitResizer({
  direction, splitId, sizes, onResize,
}: {
  direction: SplitDirection;
  splitId: string;
  sizes: [number, number];
  onResize: (splitId: string, sizes: [number, number]) => void;
}) {
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    const startPos = direction === "horizontal" ? e.clientX : e.clientY;
    const parent = (e.currentTarget as HTMLElement).parentElement;
    const containerSize = direction === "horizontal"
      ? parent?.offsetWidth ?? 0 : parent?.offsetHeight ?? 0;
    const startSizes = [...sizes] as [number, number];

    const onMove = (ev: MouseEvent) => {
      const delta = (direction === "horizontal" ? ev.clientX : ev.clientY) - startPos;
      const pct  = (delta / containerSize) * 100;
      const min  = 10;
      const newA = Math.max(min, Math.min(100 - min, startSizes[0] + pct));
      onResize(splitId, [newA, 100 - newA]);
    };
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  }, [direction, splitId, sizes, onResize]);

  return (
    <div
      className={`group-resizer group-resizer--${direction}`}
      onMouseDown={handleMouseDown}
    >
      <div className="group-resizer__line" />
    </div>
  );
}

// ── 십자 핸들 ─────────────────────────────────────────
// outerSplit: vertical, innerSplit(child[0] or child[1]): horizontal
// → 십자 교차점 = outerSplit의 수평선 ∩ innerSplit의 수직선
interface CrossHandleProps {
  outerSplitId: string;
  outerSizes: [number, number];
  innerSplitId: string;
  innerSizes: [number, number];
  innerIsFirst?: boolean;  // inner가 outer의 children[0]이면 true (미사용)
  onResizeOuter: (id: string, sizes: [number, number]) => void;
  onResizeInner: (id: string, sizes: [number, number]) => void;
}

function CrossHandle({
  outerSplitId, outerSizes,
  innerSplitId, innerSizes,
  onResizeOuter, onResizeInner,
}: CrossHandleProps) {
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const startX = e.clientX;
    const startY = e.clientY;

    // 컨테이너 크기: 핸들의 조상 split-container에서 가져옴
    const el = e.currentTarget as HTMLElement;
    // outer container (vertical) → 높이
    const outerContainer = el.closest(".split-container--vertical") as HTMLElement | null;
    // inner container (horizontal) → 너비
    const innerContainer = el.closest(".split-container--horizontal") as HTMLElement | null;

    const outerH = outerContainer?.offsetHeight ?? 600;
    const innerW = innerContainer?.offsetWidth  ?? 800;

    const startOuterSizes = [...outerSizes] as [number, number];
    const startInnerSizes = [...innerSizes] as [number, number];

    const onMove = (ev: MouseEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      const min = 10;

      // 수평 드래그 → inner (horizontal) 크기 조절
      const dxPct = (dx / innerW) * 100;
      const newInnerA = Math.max(min, Math.min(100 - min, startInnerSizes[0] + dxPct));
      onResizeInner(innerSplitId, [newInnerA, 100 - newInnerA]);

      // 수직 드래그 → outer (vertical) 크기 조절
      const dyPct = (dy / outerH) * 100;
      const newOuterA = Math.max(min, Math.min(100 - min, startOuterSizes[0] + dyPct));
      onResizeOuter(outerSplitId, [newOuterA, 100 - newOuterA]);
    };

    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  }, [outerSplitId, outerSizes, innerSplitId, innerSizes, onResizeOuter, onResizeInner]);

  // 십자 핸들 위치:
  // outer의 수평 분할 위치 = outerSizes[0]%
  // inner의 수직 분할 위치 = innerSizes[0]%
  // inner가 outer의 child[0]이면 top = outerSizes[0], left = innerSizes[0]
  // inner가 outer의 child[1]이면 top = outerSizes[0], left = innerSizes[0]
  const topPct  = outerSizes[0];
  const leftPct = innerSizes[0];

  return (
    <div
      className="cross-handle"
      style={{ top: `${topPct}%`, left: `${leftPct}%` }}
      onMouseDown={handleMouseDown}
      title="십자 드래그로 4개 패널 크기 조절"
    >
      <div className="cross-handle__icon">⊕</div>
    </div>
  );
}

// ── 트리 렌더러 ───────────────────────────────────────
interface TreeRendererProps {
  node: LayoutNode;
  activeLeafId: string;
  prompts: any[];
  leafCount: number;
  onFocusLeaf: (id: string) => void;
  onTabSelect: (leafId: string, tabId: string) => void;
  onTabClose: (leafId: string, tabId: string) => void;
  onContentChange: (leafId: string, tabId: string, content: string) => void;
  onSave: (leafId: string, tabId: string) => void;
  onCloseLeaf: (id: string) => void;
  onResizeSplit: (splitId: string, sizes: [number, number]) => void;
  onPromptChange: (p: any) => void;
  onPromptSave: (p: any) => void;
  onTabDropToLeaf: (tabId: string, srcLeafId: string, tgtLeafId: string) => void;
  onTabDropToSplit: (tabId: string, srcLeafId: string, tgtLeafId: string, zone: "left" | "right" | "top" | "bottom") => void;
}

function TreeRenderer({
  node, activeLeafId, prompts, leafCount,
  onFocusLeaf, onTabSelect, onTabClose,
  onContentChange, onSave, onCloseLeaf,
  onResizeSplit, onPromptChange, onPromptSave,
  onTabDropToLeaf, onTabDropToSplit,
}: TreeRendererProps) {
  const shared = {
    activeLeafId, prompts, leafCount,
    onFocusLeaf, onTabSelect, onTabClose,
    onContentChange, onSave, onCloseLeaf,
    onResizeSplit, onPromptChange, onPromptSave,
    onTabDropToLeaf, onTabDropToSplit,
  };

  if (node.kind === "leaf") {
    return (
      <LeafPane
        leaf={node}
        isActive={node.id === activeLeafId}
        prompts={prompts}
        activeLeafId={activeLeafId}
        onFocus={() => onFocusLeaf(node.id)}
        onTabSelect={(tabId) => onTabSelect(node.id, tabId)}
        onTabClose={(tabId) => onTabClose(node.id, tabId)}
        onContentChange={(tabId, content) => onContentChange(node.id, tabId, content)}
        onSave={(tabId) => onSave(node.id, tabId)}
        onClose={() => onCloseLeaf(node.id)}
        onPromptChange={onPromptChange}
        onPromptSave={onPromptSave}
        canClose={leafCount > 1}
        onTabDropOnTabBar={(tabId, srcLeafId) => onTabDropToLeaf(tabId, srcLeafId, node.id)}
        onDropToSplit={(tabId, srcLeafId, zone) => onTabDropToSplit(tabId, srcLeafId, node.id, zone)}
      />
    );
  }

  // split node
  const split = node as SplitNode;

  // ── 십자 핸들 패턴 감지 ──────────────────────────────
  // 패턴 A: outer=vertical, child[0]=horizontal  (정삼각형: 상단 좌우분할)
  // 패턴 B: outer=vertical, child[1]=horizontal  (역삼각형: 하단 좌우분할)
  let crossHandle: React.ReactNode = null;

  if (split.direction === "vertical") {
    const c0 = split.children[0];
    const c1 = split.children[1];

    if (c0.kind === "split" && c0.direction === "horizontal") {
      // 상단이 좌우 분할 → 교차점: top=sizes[0]%, left=c0.sizes[0]%
      crossHandle = (
        <CrossHandle
          outerSplitId={split.id}
          outerSizes={split.sizes}
          innerSplitId={c0.id}
          innerSizes={c0.sizes}
          innerIsFirst={true}
          onResizeOuter={onResizeSplit}
          onResizeInner={onResizeSplit}
        />
      );
    } else if (c1.kind === "split" && c1.direction === "horizontal") {
      // 하단이 좌우 분할 → 교차점: top=sizes[0]%, left=c1.sizes[0]%
      crossHandle = (
        <CrossHandle
          outerSplitId={split.id}
          outerSizes={split.sizes}
          innerSplitId={c1.id}
          innerSizes={c1.sizes}
          innerIsFirst={false}
          onResizeOuter={onResizeSplit}
          onResizeInner={onResizeSplit}
        />
      );
    }
  } else if (split.direction === "horizontal") {
    const c0 = split.children[0];
    const c1 = split.children[1];

    if (c0.kind === "split" && c0.direction === "vertical") {
      crossHandle = (
        <CrossHandle
          outerSplitId={split.id}
          outerSizes={split.sizes}
          innerSplitId={c0.id}
          innerSizes={c0.sizes}
          innerIsFirst={true}
          onResizeOuter={onResizeSplit}
          onResizeInner={onResizeSplit}
        />
      );
    } else if (c1.kind === "split" && c1.direction === "vertical") {
      crossHandle = (
        <CrossHandle
          outerSplitId={split.id}
          outerSizes={split.sizes}
          innerSplitId={c1.id}
          innerSizes={c1.sizes}
          innerIsFirst={false}
          onResizeOuter={onResizeSplit}
          onResizeInner={onResizeSplit}
        />
      );
    }
  }

  return (
    <div
      className={`split-container split-container--${split.direction}`}
      style={{ position: "relative" }}
    >
      <div className="split-slot" style={{ flexBasis: `${split.sizes[0]}%` }}>
        <TreeRenderer node={split.children[0]} {...shared} />
      </div>
      <SplitResizer
        direction={split.direction}
        splitId={split.id}
        sizes={split.sizes}
        onResize={onResizeSplit}
      />
      <div className="split-slot" style={{ flexBasis: `${split.sizes[1]}%` }}>
        <TreeRenderer node={split.children[1]} {...shared} />
      </div>
      {crossHandle}
    </div>
  );
}

// ── EditorArea ────────────────────────────────────────
interface EditorAreaProps {
  root: LayoutNode;
  activeLeafId: string;
  prompts: any[];
  terminalOpen: boolean;
  terminalHeight: number;
  onFocusGroup: (id: string) => void;
  onTabSelect: (leafId: string, tabId: string) => void;
  onTabClose: (leafId: string, tabId: string) => void;
  onContentChange: (leafId: string, tabId: string, content: string) => void;
  onSave: (leafId: string, tabId: string) => void;
  onCloseGroup: (id: string) => void;
  onResizeSplit: (splitId: string, sizes: [number, number]) => void;
  onPromptChange: (p: any) => void;
  onPromptSave: (p: any) => void;
  onTerminalToggle: () => void;
  onTerminalHeightChange: (h: number) => void;
  onEditorDoubleClick: () => void;
  onTabDropToGroup: (tabId: string, srcLeafId: string, tgtLeafId: string) => void;
  onTabDropToSplit: (tabId: string, srcLeafId: string, tgtLeafId: string, zone: "left" | "right" | "top" | "bottom") => void;
}

function countLeaves(node: LayoutNode): number {
  if (node.kind === "leaf") return 1;
  return node.children.reduce((s, c) => s + countLeaves(c), 0);
}

export default function EditorArea({
  root, activeLeafId, prompts,
  terminalOpen, terminalHeight,
  onFocusGroup, onTabSelect, onTabClose,
  onContentChange, onSave, onCloseGroup, onResizeSplit,
  onPromptChange, onPromptSave,
  onTerminalToggle, onTerminalHeightChange,
  onEditorDoubleClick,
  onTabDropToGroup, onTabDropToSplit,
}: EditorAreaProps) {
  const total = countLeaves(root);

  return (
    <div className="editor-area" onDoubleClick={onEditorDoubleClick}>
      <div className="editor-groups editor-tree">
        <TreeRenderer
          node={root}
          activeLeafId={activeLeafId}
          prompts={prompts}
          leafCount={total}
          onFocusLeaf={onFocusGroup}
          onTabSelect={onTabSelect}
          onTabClose={onTabClose}
          onContentChange={onContentChange}
          onSave={onSave}
          onCloseLeaf={onCloseGroup}
          onResizeSplit={onResizeSplit}
          onPromptChange={onPromptChange}
          onPromptSave={onPromptSave}
          onTabDropToLeaf={onTabDropToGroup}
          onTabDropToSplit={onTabDropToSplit}
        />
      </div>
      <Terminal
        isOpen={terminalOpen}
        height={terminalHeight}
        onToggle={onTerminalToggle}
        onHeightChange={onTerminalHeightChange}
      />
    </div>
  );
}
