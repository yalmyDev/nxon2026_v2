import type { Tab } from "../types";
import { EXT_COLOR, EXT_ICON } from "../data/mockData";
import { useDrag } from "../context/DragContext";
import "../styles/tabBar.css";

const extColor = (ext?: string) => EXT_COLOR[ext ?? ""] ?? "#CDD6F4";
const extIcon  = (ext?: string) => {
  if (ext === "prompt") return "📝";
  return EXT_ICON[ext ?? ""] ?? "📄";
};

interface Props {
  tabs: Tab[];
  activeTab: string;
  groupId: string;
  setActiveTab: (id: string) => void;
  closeTab: (id: string) => void;
  onTabDropOnTabBar?: (dragTabId: string, dragGroupId: string) => void;
}

export default function TabBar({
  tabs, activeTab, groupId,
  setActiveTab, closeTab,
  onTabDropOnTabBar,
}: Props) {
  const { dragInfo } = useDrag();

  const handleDragStart = (e: React.DragEvent, tabId: string) => {
    dragInfo.current = { tabId, sourceGroupId: groupId };
    e.dataTransfer.effectAllowed = "move";
    // 드래그 고스트 이미지 제거 (직접 커서 표시)
    const ghost = document.createElement("div");
    ghost.style.position = "absolute";
    ghost.style.top = "-9999px";
    document.body.appendChild(ghost);
    e.dataTransfer.setDragImage(ghost, 0, 0);
    setTimeout(() => document.body.removeChild(ghost), 0);
  };

  const handleDragEnd = () => {
    dragInfo.current = null;
  };

  const handleTabBarDragOver = (e: React.DragEvent) => {
    if (!dragInfo.current) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleTabBarDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const info = dragInfo.current;
    if (!info) return;
    onTabDropOnTabBar?.(info.tabId, info.sourceGroupId);
    dragInfo.current = null;
  };

  return (
    <div
      className="tab-bar"
      onDragOver={handleTabBarDragOver}
      onDrop={handleTabBarDrop}
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          draggable
          className={`tab-bar__tab${activeTab === tab.id ? " tab-bar__tab--active" : ""}`}
          onClick={() => setActiveTab(tab.id)}
          onDragStart={(e) => handleDragStart(e, tab.id)}
          onDragEnd={handleDragEnd}
        >
          <span className="tab-bar__ext-icon">{extIcon(tab.ext)}</span>
          <span style={{ color: extColor(tab.ext) }}>{tab.name}</span>
          {tab.modified && <span className="tab-bar__modified" />}
          <span
            className="tab-bar__close"
            onClick={(e) => { e.stopPropagation(); closeTab(tab.id); }}
          >
            ×
          </span>
        </button>
      ))}
    </div>
  );
}
