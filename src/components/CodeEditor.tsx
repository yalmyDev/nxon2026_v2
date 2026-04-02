import { useRef, useEffect, useCallback } from "react";
import type { Tab } from "../types";
import "../styles/codeEditor.css";

const KEYWORDS = new Set([
  "import","export","default","function","const","let","var",
  "return","from","async","await","interface","type","extends",
  "if","else","for","while","class","new","true","false","null",
  "undefined","typeof","instanceof","in","of","try","catch","throw",
  "def","pass","self","None","True","False","and","or","not",
  "useState","useEffect","useRef","useCallback","useMemo",
]);

function renderLine(line: string) {
  if (line.trim().startsWith("//") || line.trim().startsWith("#"))
    return <span className="token-comment">{line}</span>;
  const tokens = line.split(/(\s+|[(){}[\]=<>.,;:!+\-*/&|?`"'])/);
  return (
    <>
      {tokens.map((token, i) => {
        if (KEYWORDS.has(token)) return <span key={i} className="token-keyword">{token}</span>;
        if (/^["'`].*["'`]$/.test(token)) return <span key={i} className="token-string">{token}</span>;
        if (/^[A-Z][a-zA-Z0-9]+$/.test(token)) return <span key={i} className="token-type">{token}</span>;
        if (/^[a-z_][a-zA-Z0-9_]*\($/.test(token)) return <span key={i} className="token-func">{token}</span>;
        return <span key={i} className="token-default">{token}</span>;
      })}
    </>
  );
}

interface Props {
  tab: Tab | undefined;
  onContentChange: (id: string, content: string) => void;
  onSave: (id: string) => void;
}

export default function CodeEditor({ tab, onContentChange, onSave }: Props) {
  const textareaRef  = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLDivElement>(null);

  const syncScroll = useCallback(() => {
    if (textareaRef.current && highlightRef.current) {
      highlightRef.current.scrollTop  = textareaRef.current.scrollTop;
      highlightRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  }, []);

  useEffect(() => {
    if (tab?.type !== "prompt") textareaRef.current?.focus();
  }, [tab?.id]);

  if (!tab) {
    return (
      <div className="code-editor--empty">
        <div className="code-editor__welcome">
          <div className="code-editor__welcome-icon">💻</div>
          <div className="code-editor__welcome-title">VibeCoding Tool</div>
          <div className="code-editor__welcome-sub">파일을 열거나 탐색기에서 파일을 선택하세요</div>
        </div>
      </div>
    );
  }

  const lines = (tab.content || "").split("\n");

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const ta = e.currentTarget;
    if ((e.ctrlKey || e.metaKey) && e.key === "s") {
      e.preventDefault();
      onSave(tab.id);
      return;
    }
    if (e.key === "Tab") {
      e.preventDefault();
      const start  = ta.selectionStart;
      const end    = ta.selectionEnd;
      const newVal = ta.value.substring(0, start) + "  " + ta.value.substring(end);
      onContentChange(tab.id, newVal);
      requestAnimationFrame(() => { ta.selectionStart = ta.selectionEnd = start + 2; });
    }
  };

  return (
    <div className="code-editor">
      <div className="code-editor__gutter">
        {lines.map((_, i) => (
          <span key={i} className="code-editor__lineno">{i + 1}</span>
        ))}
      </div>
      <div className="code-editor__pane">
        <div className="code-editor__highlight" ref={highlightRef} aria-hidden>
          {lines.map((line, i) => (
            <span key={i} className="code-editor__line">{renderLine(line)}{"\n"}</span>
          ))}
          <span className="code-editor__line">&nbsp;</span>
        </div>
        <textarea
          ref={textareaRef}
          className="code-editor__textarea"
          value={tab.content}
          onChange={(e) => onContentChange(tab.id, e.target.value)}
          onKeyDown={handleKeyDown}
          onScroll={syncScroll}
          spellCheck={false}
          autoCorrect="off"
          autoCapitalize="off"
        />
      </div>
    </div>
  );
}
