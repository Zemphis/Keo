import { createContext, use } from 'react';

export const LAYOUT_KEY = 'keo.layout';

export interface LayoutContextValue {
  isMobile: boolean;
  /** Narrow but not mobile: the sidebar docks, the right panel is a drawer. */
  isCompact: boolean;
  /** Desktop: docked panel shown. Mobile: drawer open. */
  sidebarOpen: boolean;
  rightOpen: boolean;
  toggleSidebar: () => void;
  toggleRight: () => void;
  closeDrawers: () => void;
  /** Element the active route's right-panel content is portaled into. */
  rightPanelTarget: HTMLElement | null;
  /** Number of mounted <RightPanel> contents; the panel and its toggle hide when 0. */
  rightPanelCount: number;
  registerRightPanel: () => () => void;
}

export const LayoutContext = createContext<LayoutContextValue | null>(null);

export function useLayout(): LayoutContextValue {
  const ctx = use(LayoutContext);
  if (!ctx) throw new Error('useLayout must be used inside <LayoutProvider>');
  return ctx;
}

export interface DockedState {
  sidebar: boolean;
  right: boolean;
}

export function readDocked(): DockedState {
  try {
    const raw = JSON.parse(localStorage.getItem(LAYOUT_KEY) ?? '{}') as Partial<DockedState>;
    return { sidebar: raw.sidebar !== false, right: raw.right !== false };
  } catch {
    return { sidebar: true, right: true };
  }
}

export function saveDocked(state: DockedState) {
  try {
    localStorage.setItem(LAYOUT_KEY, JSON.stringify(state));
  } catch {
    // Not saved this visit; the layout still works.
  }
}
