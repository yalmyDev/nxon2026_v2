import "../styles/statusBar.css";

interface Props {
  activePromptName?: string;
}

export default function StatusBar({ activePromptName }: Props) {
  return (
    <div className="status-bar">
      <span className="status-bar__item">
        <span>⎇</span>
        <span>main</span>
      </span>
      <span className="status-bar__item">✓ 0  ⚠ 2</span>
      <div className="status-bar__spacer" />
      <span className="status-bar__item">TypeScript React</span>
      <span className="status-bar__item">UTF-8</span>
      <span className="status-bar__item">LF</span>
      <span className="status-bar__item">Ln 12, Col 8</span>
      {activePromptName && (
        <span className="status-bar__ai-badge">🤖 {activePromptName}</span>
      )}
    </div>
  );
}
