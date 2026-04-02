import { useState } from "react";
import type { Tab, AIPrompt } from "../types";
import { MOCK_TABS } from "../data/mockData";

let tabIdCounter = 100;

export function useCodeEditor() {
  const [tabs, setTabs]         = useState<Tab[]>(MOCK_TABS);
  const [activeTabId, setActiveTabId] = useState<string>(MOCK_TABS[0]?.id ?? "");

  const activeTab = tabs.find((t) => t.id === activeTabId);

  // ── 탭 닫기 ──────────────────────────────────────────
  const closeTab = (id: string) => {
    setTabs((prev) => {
      const remaining = prev.filter((t) => t.id !== id);
      if (activeTabId === id && remaining.length > 0) {
        const idx = prev.findIndex((t) => t.id === id);
        setActiveTabId(remaining[Math.max(0, idx - 1)].id);
      }
      return remaining;
    });
  };

  // ── 코드 내용 변경 ────────────────────────────────────
  const updateTabContent = (id: string, content: string) => {
    setTabs((prev) =>
      prev.map((t) => (t.id === id ? { ...t, content, modified: true } : t))
    );
  };

  // ── 탭 저장 (modified 해제) ───────────────────────────
  const saveTab = (id: string) => {
    setTabs((prev) =>
      prev.map((t) => (t.id === id ? { ...t, modified: false } : t))
    );
  };

  // ── 프롬프트 탭 열기 ──────────────────────────────────
  const openPromptTab = (prompt: AIPrompt) => {
    const tabId = `prompt-${prompt.id}`;
    const exists = tabs.find((t) => t.id === tabId);
    if (exists) {
      setActiveTabId(tabId);
      return;
    }
    const newTab: Tab = {
      id: tabId,
      name: `${prompt.name || "프롬프트"}.prompt`,
      ext: "prompt",
      content: "",
      modified: false,
      type: "prompt",
      promptId: prompt.id,
    };
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(tabId);
  };

  // ── 프롬프트 탭 이름 동기화 ───────────────────────────
  const syncPromptTabName = (promptId: string, name: string, modified = false) => {
    setTabs((prev) =>
      prev.map((t) =>
        t.promptId === promptId
          ? { ...t, name: `${name || "프롬프트"}.prompt`, modified }
          : t
      )
    );
  };

  // ── 프롬프트 탭 닫기 ──────────────────────────────────
  const closePromptTab = (promptId: string) => {
    closeTab(`prompt-${promptId}`);
  };

  // ── 새 코드 탭 열기 ───────────────────────────────────
  const openNewTab = (name: string, ext: string, content = "") => {
    const id = `tab-${++tabIdCounter}`;
    const newTab: Tab = {
      id,
      name,
      ext,
      content,
      modified: false,
      type: "code",
    };
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(id);
  };

  return {
    tabs,
    activeTabId,
    activeTab,
    setActiveTabId,
    closeTab,
    updateTabContent,
    saveTab,
    openPromptTab,
    syncPromptTabName,
    closePromptTab,
    openNewTab,
  };
}
