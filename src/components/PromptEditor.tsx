import { useState, useEffect } from "react";
import type { AIPrompt, CodeStyle, ResponseLength } from "../types";
import "../styles/promptEditor.css";

interface Props {
  prompt: AIPrompt;
  onChange: (updated: AIPrompt) => void;
  onSave: (updated: AIPrompt) => void;
}

const CODE_STYLE_OPTIONS: { value: CodeStyle; label: string }[] = [
  { value: "none",       label: "스타일 지정 안 함" },
  { value: "functional", label: "함수형 (Functional)" },
  { value: "oop",        label: "객체지향 (OOP)" },
];

const LENGTH_OPTIONS: { value: ResponseLength; label: string; desc: string }[] = [
  { value: "short",    label: "짧게",      desc: "핵심만 간단히" },
  { value: "normal",   label: "보통",      desc: "적절한 설명 포함" },
  { value: "detailed", label: "상세하게",  desc: "예시와 설명 풍부하게" },
];

export default function PromptEditor({ prompt, onChange, onSave }: Props) {
  const [draft, setDraft] = useState<AIPrompt>(prompt);
  const [saved, setSaved] = useState(false);

  // 외부에서 다른 프롬프트로 전환되면 draft 동기화
  useEffect(() => {
    setDraft(prompt);
    setSaved(false);
  }, [prompt.id]);

  const update = (partial: Partial<AIPrompt>) => {
    const updated = { ...draft, ...partial };
    setDraft(updated);
    onChange(updated);
    setSaved(false);
  };

  const handleSave = () => {
    onSave(draft);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="prompt-editor">
      {/* 상단 툴바 */}
      <div className="prompt-editor__toolbar">
        <span className="prompt-editor__icon">📝</span>
        <span className="prompt-editor__title">프롬프트 에디터</span>
        <span className="prompt-editor__filename">{draft.name || "이름 없음"}.prompt</span>
        <div className="prompt-editor__spacer" />
        {draft.isActive && (
          <span className="prompt-editor__active-badge">● 현재 적용 중</span>
        )}
        <button
          className={`prompt-editor__save-btn${saved ? " prompt-editor__save-btn--saved" : ""}`}
          onClick={handleSave}
        >
          {saved ? "✓ 저장됨" : "저장"}
        </button>
      </div>

      {/* 에디터 본문 */}
      <div className="prompt-editor__body">

        {/* AI 이름 */}
        <div className="prompt-editor__section">
          <label className="prompt-editor__label">
            <span className="prompt-editor__label-icon">🤖</span>
            AI 이름
            <span className="prompt-editor__label-hint">채팅 패널에 표시되는 이름</span>
          </label>
          <input
            className="prompt-editor__input"
            value={draft.name}
            onChange={(e) => update({ name: e.target.value })}
            placeholder="예: 코딩 어시스턴트, 시니어 개발자..."
          />
        </div>

        {/* 역할/성향 */}
        <div className="prompt-editor__section">
          <label className="prompt-editor__label">
            <span className="prompt-editor__label-icon">🎭</span>
            역할 / 성향
            <span className="prompt-editor__label-hint">AI가 어떤 방식으로 답변할지 설정</span>
          </label>
          <input
            className="prompt-editor__input"
            value={draft.role}
            onChange={(e) => update({ role: e.target.value })}
            placeholder="예: 친절한 시니어 개발자, 간결하고 정확한 코드 리뷰어..."
          />
        </div>

        {/* 코드 스타일 */}
        <div className="prompt-editor__section">
          <label className="prompt-editor__label">
            <span className="prompt-editor__label-icon">💻</span>
            코드 스타일
          </label>
          <div className="prompt-editor__radio-group">
            {CODE_STYLE_OPTIONS.map((opt) => (
              <label
                key={opt.value}
                className={`prompt-editor__radio${draft.codeStyle === opt.value ? " prompt-editor__radio--selected" : ""}`}
              >
                <input
                  type="radio"
                  name="codeStyle"
                  value={opt.value}
                  checked={draft.codeStyle === opt.value}
                  onChange={() => update({ codeStyle: opt.value })}
                />
                {opt.label}
              </label>
            ))}
          </div>
        </div>

        {/* 답변 길이 */}
        <div className="prompt-editor__section">
          <label className="prompt-editor__label">
            <span className="prompt-editor__label-icon">📏</span>
            답변 길이
          </label>
          <div className="prompt-editor__radio-group">
            {LENGTH_OPTIONS.map((opt) => (
              <label
                key={opt.value}
                className={`prompt-editor__radio${draft.responseLength === opt.value ? " prompt-editor__radio--selected" : ""}`}
              >
                <input
                  type="radio"
                  name="responseLength"
                  value={opt.value}
                  checked={draft.responseLength === opt.value}
                  onChange={() => update({ responseLength: opt.value })}
                />
                <span>{opt.label}</span>
                <span className="prompt-editor__radio-desc">{opt.desc}</span>
              </label>
            ))}
          </div>
        </div>

        {/* 시스템 메시지 */}
        <div className="prompt-editor__section prompt-editor__section--grow">
          <label className="prompt-editor__label">
            <span className="prompt-editor__label-icon">⚙️</span>
            시스템 메시지
            <span className="prompt-editor__label-hint">직접 작성 (위 설정을 덮어씁니다)</span>
          </label>
          <textarea
            className="prompt-editor__textarea"
            value={draft.systemMessage}
            onChange={(e) => update({ systemMessage: e.target.value })}
            placeholder={`예:\n당신은 사내 JavaScript/TypeScript 코드베이스를 잘 아는 시니어 개발자입니다.\n항상 한국어로 답변하고, 코드 예시를 포함해 주세요.`}
          />
          <div className="prompt-editor__char-count">
            {draft.systemMessage.length}자
          </div>
        </div>

        {/* 미리보기 */}
        <div className="prompt-editor__section">
          <label className="prompt-editor__label">
            <span className="prompt-editor__label-icon">👁</span>
            최종 시스템 메시지 미리보기
          </label>
          <div className="prompt-editor__preview">
            {buildSystemMessage(draft) || <span className="prompt-editor__preview-empty">설정을 입력하면 미리보기가 표시됩니다</span>}
          </div>
        </div>

      </div>
    </div>
  );
}

// ── 설정값으로 시스템 메시지 자동 생성 ───────────────
export function buildSystemMessage(p: AIPrompt): string {
  // 직접 입력한 시스템 메시지가 있으면 우선 사용
  if (p.systemMessage.trim()) return p.systemMessage.trim();

  const parts: string[] = [];

  if (p.name)
    parts.push(`당신의 이름은 "${p.name}"입니다.`);

  if (p.role)
    parts.push(`당신은 ${p.role}입니다.`);

  if (p.codeStyle === "functional")
    parts.push("코드를 작성할 때 함수형 프로그래밍 스타일을 사용하세요.");
  else if (p.codeStyle === "oop")
    parts.push("코드를 작성할 때 객체지향 프로그래밍 스타일을 사용하세요.");

  if (p.responseLength === "short")
    parts.push("답변은 핵심만 간결하게 작성하세요.");
  else if (p.responseLength === "detailed")
    parts.push("답변은 예시와 설명을 풍부하게 포함해 상세하게 작성하세요.");

  parts.push("항상 한국어로 답변하세요.");

  return parts.join(" ");
}
