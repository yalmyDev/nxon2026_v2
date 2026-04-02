// ── AI 프롬프트 ───────────────────────────────────────
export type ResponseLength = "short" | "normal" | "detailed";
export type CodeStyle      = "functional" | "oop" | "none";

export interface AIPrompt {
  id: string;
  name: string;
  role: string;
  codeStyle: CodeStyle;
  responseLength: ResponseLength;
  systemMessage: string;
  isActive: boolean;
}

// ── 채팅 세션 ─────────────────────────────────────────
export interface ChatSession {
  id: string;
  promptId: string;       // 어떤 프롬프트로 만들어진 세션인지
  title: string;          // 첫 메시지로 자동 생성
  messages: ChatMessage[];
  createdAt: string;      // ISO 날짜 문자열
  updatedAt: string;
}

export interface FileItem {
  name: string;
  type: "file" | "folder";
  ext?: string;
  children?: FileItem[];
  open?: boolean;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export interface Tab {
  id: string;
  name: string;
  ext: string;
  content: string;
  modified: boolean;
  type?: "code" | "prompt"; // 탭 종류 구분
  promptId?: string;        // prompt 탭일 경우 연결된 프롬프트 id
}
