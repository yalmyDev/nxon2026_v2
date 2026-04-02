import type { FileItem, Tab } from "../types";

export const MOCK_FILES: FileItem[] = [
  {
    name: "src", type: "folder", open: true, children: [
      {
        name: "components", type: "folder", open: false, children: [
          { name: "ChatPanel.tsx",   type: "file", ext: "tsx" },
          { name: "Sidebar.tsx",     type: "file", ext: "tsx" },
          { name: "CodeEditor.tsx",  type: "file", ext: "tsx" },
          { name: "ActivityBar.tsx", type: "file", ext: "tsx" },
          { name: "TabBar.tsx",      type: "file", ext: "tsx" },
          { name: "Terminal.tsx",    type: "file", ext: "tsx" },
          { name: "StatusBar.tsx",   type: "file", ext: "tsx" },
          { name: "MenuBar.tsx",     type: "file", ext: "tsx" },
        ],
      },
      {
        name: "styles", type: "folder", open: false, children: [
          { name: "global.css",      type: "file", ext: "css" },
          { name: "activityBar.css", type: "file", ext: "css" },
          { name: "sidebar.css",     type: "file", ext: "css" },
          { name: "chatPanel.css",   type: "file", ext: "css" },
        ],
      },
      {
        name: "types", type: "folder", open: false, children: [
          { name: "index.ts", type: "file", ext: "ts" },
        ],
      },
      {
        name: "data", type: "folder", open: false, children: [
          { name: "mockData.ts", type: "file", ext: "ts" },
        ],
      },
      { name: "App.tsx",   type: "file", ext: "tsx" },
      { name: "main.tsx",  type: "file", ext: "tsx" },
    ],
  },
  {
    name: "backend", type: "folder", open: false, children: [
      { name: "main.py",    type: "file", ext: "py" },
      { name: "rag.py",     type: "file", ext: "py" },
      { name: "ingest.py",  type: "file", ext: "py" },
      { name: "config.py",  type: "file", ext: "py" },
    ],
  },
  { name: "package.json",  type: "file", ext: "json" },
  { name: "tsconfig.json", type: "file", ext: "json" },
  { name: ".env",          type: "file", ext: "env"  },
];

export const MOCK_TABS: Tab[] = [
  {
    id: "1", name: "App.tsx", ext: "tsx", modified: false,
    content: `import { useState } from "react"
import ActivityBar  from "./components/ActivityBar"
import Sidebar      from "./components/Sidebar"
import TabBar       from "./components/TabBar"
import CodeEditor   from "./components/CodeEditor"
import Terminal     from "./components/Terminal"
import ChatPanel    from "./components/ChatPanel"
import StatusBar    from "./components/StatusBar"
import MenuBar      from "./components/MenuBar"

function App() {
  const [activeActivity, setActiveActivity] = useState("explorer")

  return (
    <div className="app-root">
      <MenuBar />
      <div className="app-body">
        <ActivityBar
          active={activeActivity}
          setActive={setActiveActivity}
        />
        <Sidebar active={activeActivity} />
        <div className="editor-area">
          <TabBar />
          <CodeEditor />
          <Terminal />
        </div>
        <ChatPanel />
      </div>
      <StatusBar />
    </div>
  )
}

export default App`,
  },
  {
    id: "2", name: "rag.ts", ext: "ts", modified: true,
    content: `import { ChromaClient } from "chromadb"

const client = new ChromaClient({
  path: "http://localhost:8000"
})

export async function queryRAG(
  question: string,
  topK: number = 5
): Promise<string[]> {
  const collection = await client.getCollection({
    name: "codebase",
  })

  const results = await collection.query({
    queryTexts: [question],
    nResults: topK,
  })

  return results.documents[0] ?? []
}`,
  },
  {
    id: "3", name: "ChatPanel.tsx", ext: "tsx", modified: false,
    content: `import { useState, useRef, useEffect } from "react"
import type { ChatMessage } from "../types"
import "../styles/chatPanel.css"

export default function ChatPanel() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput]       = useState("")
  const [loading, setLoading]   = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const send = async () => {
    if (!input.trim()) return
    // ...fetch /api/chat
  }

  return (
    <div className="chat-panel">
      <div className="chat-messages">
        {messages.map((m, i) => (
          <div key={i} className={\`chat-msg \${m.role}\`}>
            {m.content}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      <div className="chat-input-area">
        <textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="코드에 대해 질문하세요..."
        />
        <button onClick={send}>↑</button>
      </div>
    </div>
  )
}`,
  },
];

export const MOCK_TERMINAL_LINES = [
  { type: "cmd",     text: "PS C:\\my-project> npm run dev" },
  { type: "info",    text: "> vite" },
  { type: "success", text: "  VITE v5.0.0  ready in 342 ms" },
  { type: "success", text: "  ➜  Local:   http://localhost:3000/" },
  { type: "info",    text: "  ➜  Network: use --host to expose" },
  { type: "cmd",     text: "PS C:\\my-project> python backend/ingest.py" },
  { type: "success", text: "✅ components/ChatPanel.tsx 로드" },
  { type: "success", text: "✅ utils/rag.ts 로드" },
  { type: "success", text: "✅ backend/main.py 로드" },
  { type: "info",    text: "총 24개 파일 → 187개 청크 저장 완료" },
];

export const EXT_COLOR: Record<string, string> = {
  tsx: "#4EC9B0", ts: "#3B9BD4", py: "#4DA3FF",
  css: "#CE9178", json: "#DCDCAA", env: "#9CDCFE",
  js: "#DCDCAA", jsx: "#4EC9B0",
};

export const EXT_ICON: Record<string, string> = {
  tsx: "⚛", ts: "𝗧𝗦", py: "🐍", css: "🎨",
  json: "{}", env: "⚙", js: "JS", jsx: "⚛",
};
