import { createContext, useContext, useRef } from "react";

export interface DragInfo {
  tabId: string;
  sourceGroupId: string;
}

interface DragContextValue {
  dragInfo: React.MutableRefObject<DragInfo | null>;
}

const DragContext = createContext<DragContextValue>({
  dragInfo: { current: null },
});

export function DragProvider({ children }: { children: React.ReactNode }) {
  const dragInfo = useRef<DragInfo | null>(null);
  return (
    <DragContext.Provider value={{ dragInfo }}>
      {children}
    </DragContext.Provider>
  );
}

export function useDrag() {
  return useContext(DragContext);
}
