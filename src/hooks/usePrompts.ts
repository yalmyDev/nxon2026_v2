import { useState, useEffect } from "react";
import type { AIPrompt } from "../types";

const STORAGE_KEY = "vibe-prompts";

const DEFAULT_PROMPT: AIPrompt = {
  id: "default",
  name: "코딩 어시스턴트",
  role: "친절한 시니어 개발자",
  codeStyle: "functional",
  responseLength: "normal",
  systemMessage: "",
  isActive: true,
};

// localStorage에서 불러오기
function loadPrompts(): AIPrompt[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [DEFAULT_PROMPT];
    const parsed = JSON.parse(raw) as AIPrompt[];
    return parsed.length > 0 ? parsed : [DEFAULT_PROMPT];
  } catch {
    return [DEFAULT_PROMPT];
  }
}

// localStorage에 저장
function savePrompts(prompts: AIPrompt[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prompts));
  } catch {
    console.error("프롬프트 저장 실패");
  }
}

let idCounter = Date.now();

export function usePrompts() {
  const [prompts, setPrompts] = useState<AIPrompt[]>(loadPrompts);

  // prompts가 바뀔 때마다 자동 저장
  useEffect(() => {
    savePrompts(prompts);
  }, [prompts]);

  const activePrompt = prompts.find((p) => p.isActive) ?? prompts[0];

  // ── 새 프롬프트 생성 ──────────────────────────────────
  const createPrompt = (): AIPrompt => {
    const id = `prompt-${++idCounter}`;
    const newPrompt: AIPrompt = {
      id,
      name: `새 프롬프트`,
      role: "",
      codeStyle: "none",
      responseLength: "normal",
      systemMessage: "",
      isActive: false,
    };
    setPrompts((prev) => [...prev, newPrompt]);
    return newPrompt;
  };

  // ── 프롬프트 수정 ─────────────────────────────────────
  const updatePrompt = (updated: AIPrompt) => {
    setPrompts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  // ── 프롬프트 적용 ─────────────────────────────────────
  const activatePrompt = (id: string) => {
    setPrompts((prev) => prev.map((p) => ({ ...p, isActive: p.id === id })));
  };

  // ── 프롬프트 삭제 ─────────────────────────────────────
  const deletePrompt = (id: string) => {
    setPrompts((prev) => {
      const filtered = prev.filter((p) => p.id !== id);
      if (filtered.length === 0) return [{ ...DEFAULT_PROMPT, id: "default-new" }];
      // 삭제된 게 active면 첫 번째를 active로
      if (!filtered.some((p) => p.isActive)) {
        filtered[0] = { ...filtered[0], isActive: true };
      }
      return filtered;
    });
  };

  return {
    prompts,
    activePrompt,
    createPrompt,
    updatePrompt,
    activatePrompt,
    deletePrompt,
  };
}
