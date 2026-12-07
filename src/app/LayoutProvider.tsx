import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import { COMPACT_QUERY, MOBILE_QUERY, useMediaQuery } from '../hooks/useMediaQuery';
import { LayoutContext, readDocked, saveDocked, type DockedState } from './layout';

type Drawer = 'sidebar' | 'right';

export function LayoutProvider({
  children,
  rightPanelTarget,
}: {
  children: ReactNode;
  rightPanelTarget: HTMLElement | null;
}) {
  const isMobile = useMediaQuery(MOBILE_QUERY);
  const isCompact = useMediaQuery(COMPACT_QUERY) && !isMobile;
  // On mobile both panels are drawers; in a compact window only the right one is, so the page keeps its width.
  const isDrawer = (which: Drawer) => isMobile || (isCompact && which === 'right');
  // Desktop docking is remembered; mobile drawers always start closed.
  const [docked, setDocked] = useState<DockedState>(readDocked);
  const [rightPanelCount, setRightPanelCount] = useState(0);
  const { pathname } = useLocation();
  // A drawer belongs to the page it was opened on: navigating (or leaving mobile width) closes it.
  const [openDrawer, setOpenDrawer] = useState<{ which: Drawer; pathname: string } | null>(null);
  const drawer: Drawer | null =
    openDrawer && openDrawer.pathname === pathname && isDrawer(openDrawer.which) ? openDrawer.which : null;
  const setDrawer = useCallback(
    (update: (current: Drawer | null) => Drawer | null) =>
      setOpenDrawer(() => {
        const which = update(drawer);
        return which ? { which, pathname } : null;
      }),
    [drawer, pathname],
  );

  const updateDocked = useCallback((change: (s: DockedState) => DockedState) => {
    setDocked((s) => {
      const next = change(s);
      saveDocked(next);
      return next;
    });
  }, []);

  const toggleSidebar = useCallback(() => {
    if (isMobile) setDrawer((d) => (d === 'sidebar' ? null : 'sidebar'));
    else updateDocked((s) => ({ ...s, sidebar: !s.sidebar }));
  }, [isMobile, updateDocked, setDrawer]);

  const rightIsDrawer = isMobile || isCompact;
  const toggleRight = useCallback(() => {
    if (rightIsDrawer) setDrawer((d) => (d === 'right' ? null : 'right'));
    else updateDocked((s) => ({ ...s, right: !s.right }));
  }, [rightIsDrawer, updateDocked, setDrawer]);

  const registerRightPanel = useCallback(() => {
    setRightPanelCount((n) => n + 1);
    return () => setRightPanelCount((n) => n - 1);
  }, []);

  // Ctrl+\ (Cmd+\ on Mac) toggles the sidebar, Esc closes an open drawer.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '\\' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        toggleSidebar();
      } else if (e.key === 'Escape' && drawer) {
        setOpenDrawer(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleSidebar, drawer]);

  const value = useMemo(
    () => ({
      isMobile,
      isCompact,
      sidebarOpen: isMobile ? drawer === 'sidebar' : docked.sidebar,
      rightOpen: rightIsDrawer ? drawer === 'right' : docked.right,
      toggleSidebar,
      toggleRight,
      closeDrawers: () => setOpenDrawer(null),
      rightPanelTarget,
      rightPanelCount,
      registerRightPanel,
    }),
    [
      isMobile,
      isCompact,
      rightIsDrawer,
      drawer,
      docked,
      toggleSidebar,
      toggleRight,
      rightPanelTarget,
      rightPanelCount,
      registerRightPanel,
    ],
  );

  return <LayoutContext value={value}>{children}</LayoutContext>;
}
