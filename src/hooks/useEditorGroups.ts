import { useState, useCallback } from "react";
import type { Tab } from "../types";
import { MOCK_TABS } from "../data/mockData";

export type SplitDirection = "horizontal" | "vertical";

// ── 트리 노드 ─────────────────────────────────────────
export interface LeafNode {
  kind: "leaf";
  id: string;
  tabs: Tab[];
  activeTabId: string;
}

export interface SplitNode {
  kind: "split";
  id: string;
  direction: SplitDirection;
  children: LayoutNode[];   // 항상 2개
  sizes: [number, number];  // 퍼센트, 합계 100
}

export type LayoutNode = LeafNode | SplitNode;

// 편의 타입 (기존 코드 호환)
export type EditorGroup  = LeafNode;
export type EditorLayout = { root: LayoutNode; activeLeafId: string };

let idCounter = 1;
const newId = () => `n-${++idCounter}`;

function makeLeaf(tabs: Tab[], activeTabId?: string): LeafNode {
  return {
    kind: "leaf",
    id: newId(),
    tabs,
    activeTabId: activeTabId ?? tabs[0]?.id ?? "",
  };
}

function cloneTab(tab: Tab): Tab {
  return { ...tab, id: `tab-clone-${++idCounter}` };
}

// ── 트리 유틸 ─────────────────────────────────────────
function findLeaf(node: LayoutNode, leafId: string): LeafNode | null {
  if (node.kind === "leaf") return node.id === leafId ? node : null;
  for (const c of node.children) {
    const found = findLeaf(c, leafId);
    if (found) return found;
  }
  return null;
}

function mapLeaves(node: LayoutNode, fn: (leaf: LeafNode) => LayoutNode): LayoutNode {
  if (node.kind === "leaf") return fn(node);
  return { ...node, children: node.children.map((c) => mapLeaves(c, fn)) as [LayoutNode, LayoutNode] };
}

function allLeaves(node: LayoutNode): LeafNode[] {
  if (node.kind === "leaf") return [node];
  return node.children.flatMap(allLeaves);
}

// 노드 수 (leaf 기준)
function leafCount(node: LayoutNode): number {
  return allLeaves(node).length;
}

// 특정 leaf를 split 노드로 교체
function splitLeaf(
  root: LayoutNode,
  leafId: string,
  direction: SplitDirection,
  newLeaf: LeafNode,
  side: "before" | "after",
): LayoutNode {
  return mapLeaves(root, (leaf) => {
    if (leaf.id !== leafId) return leaf;
    const children: [LayoutNode, LayoutNode] = side === "after"
      ? [leaf, newLeaf] : [newLeaf, leaf];
    return { kind: "split", id: newId(), direction, children, sizes: [50, 50] };
  });
}

// leaf에서 탭 제거, 탭 없으면 leaf 제거 (부모 split → 남은 자식으로 교체)
function removeTabFromLeaf(root: LayoutNode, leafId: string, tabId: string): LayoutNode {
  function process(node: LayoutNode): LayoutNode | null {
    if (node.kind === "leaf") {
      if (node.id !== leafId) return node;
      const tabs = node.tabs.filter((t) => t.id !== tabId);
      if (tabs.length === 0) return null; // leaf 제거
      const activeTabId = node.activeTabId === tabId
        ? tabs[0].id : node.activeTabId;
      return { ...node, tabs, activeTabId };
    }
    // split node
    const [a, b] = node.children.map(process) as [LayoutNode | null, LayoutNode | null];
    if (!a && !b) return null;
    if (!a) return b!;
    if (!b) return a!;
    return { ...node, children: [a, b] };
  }
  return process(root) ?? makeLeaf(MOCK_TABS, MOCK_TABS[0]?.id);
}

// ── 훅 ───────────────────────────────────────────────
const INITIAL_ROOT = makeLeaf(MOCK_TABS, MOCK_TABS[0]?.id);

export function useEditorGroups() {
  const [root, setRoot]               = useState<LayoutNode>(INITIAL_ROOT);
  const [activeLeafId, setActiveLeafId] = useState(INITIAL_ROOT.id);

  const layout: EditorLayout = { root, activeLeafId };
  const activeGroup = findLeaf(root, activeLeafId) ?? allLeaves(root)[0];
  const activeTab   = activeGroup?.tabs.find((t) => t.id === activeGroup.activeTabId);

  // ── 포커스 ──────────────────────────────────────────
  const focusGroup = useCallback((leafId: string) => {
    setActiveLeafId(leafId);
  }, []);

  // ── 탭 선택 ─────────────────────────────────────────
  const setActiveTab = useCallback((leafId: string, tabId: string) => {
    setActiveLeafId(leafId);
    setRoot((prev) => mapLeaves(prev, (leaf) =>
      leaf.id === leafId ? { ...leaf, activeTabId: tabId } : leaf
    ));
  }, []);

  // ── 탭 닫기 ─────────────────────────────────────────
  const closeTab = useCallback((leafId: string, tabId: string) => {
    setRoot((prev) => {
      const newRoot = removeTabFromLeaf(prev, leafId, tabId);
      // 활성 leaf가 사라졌으면 첫 번째 leaf로
      if (!findLeaf(newRoot, leafId)) {
        setActiveLeafId(allLeaves(newRoot)[0]?.id ?? "");
      }
      return newRoot;
    });
  }, []);

  // ── 내용 변경 ────────────────────────────────────────
  const updateTabContent = useCallback((leafId: string, tabId: string, content: string) => {
    setRoot((prev) => mapLeaves(prev, (leaf) =>
      leaf.id !== leafId ? leaf : {
        ...leaf,
        tabs: leaf.tabs.map((t) => t.id === tabId ? { ...t, content, modified: true } : t),
      }
    ));
  }, []);

  // ── 저장 ────────────────────────────────────────────
  const saveTab = useCallback((leafId: string, tabId: string) => {
    setRoot((prev) => mapLeaves(prev, (leaf) =>
      leaf.id !== leafId ? leaf : {
        ...leaf,
        tabs: leaf.tabs.map((t) => t.id === tabId ? { ...t, modified: false } : t),
      }
    ));
  }, []);

  // ── 그룹 닫기 ────────────────────────────────────────
  const closeGroup = useCallback((leafId: string) => {
    setRoot((prev) => {
      if (leafCount(prev) <= 1) return prev;

      function process(node: LayoutNode): LayoutNode | null {
        if (node.kind === "leaf") return node.id === leafId ? null : node;
        const [a, b] = node.children.map(process) as [LayoutNode | null, LayoutNode | null];
        if (!a && !b) return null;
        if (!a) return b!;
        if (!b) return a!;
        return { ...node, children: [a, b] };
      }

      const newRoot = process(prev) ?? prev;
      const leaves = allLeaves(newRoot);
      if (!leaves.find((l) => l.id === leafId)) {
        setActiveLeafId(leaves[leaves.length - 1]?.id ?? "");
      }
      return newRoot;
    });
  }, []);

  // ── 리사이즈 ─────────────────────────────────────────
  const resizeSplit = useCallback((splitId: string, sizes: [number, number]) => {
    function process(node: LayoutNode): LayoutNode {
      if (node.kind === "leaf") return node;
      if (node.id === splitId) return { ...node, sizes };
      return { ...node, children: node.children.map(process) as [LayoutNode, LayoutNode] };
    }
    setRoot((prev) => process(prev));
  }, []);

  // ── 탭 드래그 → 다른 그룹으로 이동 ──────────────────
  const moveTabToGroup = useCallback((
    tabId: string,
    sourceLeafId: string,
    targetLeafId: string,
  ) => {
    if (sourceLeafId === targetLeafId) return;
    setRoot((prev) => {
      const sourceLeaf = findLeaf(prev, sourceLeafId);
      const tab = sourceLeaf?.tabs.find((t) => t.id === tabId);
      if (!tab) return prev;

      // 소스에서 제거
      let newRoot = removeTabFromLeaf(prev, sourceLeafId, tabId);
      // 타겟에 추가 (id가 바뀔 수 있으니 현재 트리에서 다시 찾음)
      newRoot = mapLeaves(newRoot, (leaf) =>
        leaf.id !== targetLeafId ? leaf : {
          ...leaf,
          tabs: [...leaf.tabs, tab],
          activeTabId: tabId,
        }
      );
      setActiveLeafId(targetLeafId);
      return newRoot;
    });
  }, []);

  // ── 탭 드래그 → 분할 ────────────────────────────────
  const dropTabToSplit = useCallback((
    tabId: string,
    sourceLeafId: string,
    targetLeafId: string,
    zone: "left" | "right" | "top" | "bottom",
  ) => {
    setRoot((prev) => {
      if (leafCount(prev) >= 4) return prev;

      const sourceLeaf = findLeaf(prev, sourceLeafId);
      const tab = sourceLeaf?.tabs.find((t) => t.id === tabId);
      if (!tab) return prev;

      const direction: SplitDirection =
        zone === "left" || zone === "right" ? "horizontal" : "vertical";
      const side = zone === "right" || zone === "bottom" ? "after" : "before";

      const newLeaf = makeLeaf([cloneTab(tab)]);

      // 소스에서 탭 제거 (같은 leaf면 탭만 남기고 분할)
      let newRoot: LayoutNode;
      if (sourceLeafId === targetLeafId && sourceLeaf!.tabs.length === 1) {
        // 마지막 탭을 분할 → 소스 leaf 자체를 split으로
        newRoot = splitLeaf(prev, targetLeafId, direction, newLeaf, side);
        // 원본 leaf에서 탭 제거는 안 함 (이미 분할됨)
      } else {
        newRoot = removeTabFromLeaf(prev, sourceLeafId, tabId);
        newRoot = splitLeaf(newRoot, targetLeafId, direction, newLeaf, side);
      }

      setActiveLeafId(newLeaf.id);
      return newRoot;
    });
  }, []);

  // ── 프롬프트 탭 열기 ─────────────────────────────────
  const openPromptTab = useCallback((prompt: { id: string; name: string }) => {
    const tabId = `prompt-${prompt.id}`;
    setRoot((prev) => {
      const leaf = findLeaf(prev, activeLeafId) ?? allLeaves(prev)[0];
      if (!leaf) return prev;
      if (leaf.tabs.find((t) => t.id === tabId)) {
        return mapLeaves(prev, (l) =>
          l.id === leaf.id ? { ...l, activeTabId: tabId } : l
        );
      }
      const newTab: Tab = {
        id: tabId,
        name: `${prompt.name || "프롬프트"}.prompt`,
        ext: "prompt", content: "", modified: false,
        type: "prompt", promptId: prompt.id,
      };
      return mapLeaves(prev, (l) =>
        l.id === leaf.id
          ? { ...l, tabs: [...l.tabs, newTab], activeTabId: tabId }
          : l
      );
    });
  }, [activeLeafId]);

  // ── 프롬프트 탭 이름 동기화 ──────────────────────────
  const syncPromptTabName = useCallback((promptId: string, name: string, modified = false) => {
    const tabId = `prompt-${promptId}`;
    setRoot((prev) => mapLeaves(prev, (leaf) => ({
      ...leaf,
      tabs: leaf.tabs.map((t) =>
        t.id === tabId ? { ...t, name: `${name || "프롬프트"}.prompt`, modified } : t
      ),
    })));
  }, []);

  // ── 프롬프트 탭 닫기 ─────────────────────────────────
  const closePromptTab = useCallback((promptId: string) => {
    const tabId = `prompt-${promptId}`;
    setRoot((prev) => {
      let newRoot = prev;
      allLeaves(prev).forEach((leaf) => {
        if (leaf.tabs.find((t) => t.id === tabId)) {
          newRoot = removeTabFromLeaf(newRoot, leaf.id, tabId);
        }
      });
      return newRoot;
    });
  }, []);

  return {
    layout,
    root,
    activeGroup,
    activeTab,
    focusGroup,
    setActiveTab,
    closeTab,
    updateTabContent,
    saveTab,
    closeGroup,
    resizeSplit,
    moveTabToGroup,
    dropTabToSplit,
    openPromptTab,
    syncPromptTabName,
    closePromptTab,
  };
}
