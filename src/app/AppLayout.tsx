import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { AccountButton } from '../auth/AccountButton';
import { IconButton } from '../components/Button/Button';
import { Icon } from '../components/Icon/Icon';
import { Logo } from '../components/Logo/Logo';
import { Sidebar } from '../components/Sidebar/Sidebar';
import { StatusBar } from '../components/StatusBar/StatusBar';
import { useToast } from '../components/Toast/toast';
import { ContentBoundary } from '../content/ContentBoundary';
import { isDesktop } from '../desktop/platform';
import { useLayout } from './layout';
import { LayoutProvider } from './LayoutProvider';
import { useUpdateReady } from './offline';
import { KeyboardShortcuts } from './KeyboardShortcuts';
import styles from './AppLayout.module.css';

function Shell({ setRightTarget }: { setRightTarget: (el: HTMLElement | null) => void }) {
  const { isMobile, isCompact, sidebarOpen, rightOpen, toggleSidebar, toggleRight, closeDrawers, rightPanelCount } =
    useLayout();
  const { pathname } = useLocation();
  const hasRight = rightPanelCount > 0;
  const showRight = hasRight && rightOpen;
  const drawerOpen = (isMobile && sidebarOpen) || ((isMobile || isCompact) && showRight);
  const main = useRef<HTMLElement>(null);
  const firstPath = useRef(pathname);

  // After navigating, keyboard and screen-reader users continue from the new page rather than from the link (or
  // wherever focus was). Not on the first load, and not when the page already focused something of its own.
  useEffect(() => {
    if (pathname === firstPath.current) return;
    firstPath.current = '';
    const el = main.current;
    if (el && !el.contains(document.activeElement)) el.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <div
      className={styles.app}
      data-mobile={isMobile}
      data-compact={isCompact}
      data-sidebar={sidebarOpen ? 'open' : 'closed'}
      data-right={showRight ? 'open' : 'closed'}
      data-testid="app-shell"
    >
      <a href="#main" className={styles.skipLink} onClick={(e) => (e.preventDefault(), main.current?.focus())}>
        Skip to content
      </a>
      <header className={styles.topbar}>
        <IconButton
          label={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
          onClick={toggleSidebar}
          aria-expanded={sidebarOpen}
          aria-controls="sidebar"
          data-testid="toggle-sidebar"
        >
          <Icon name={isMobile ? 'menu' : 'sidebar'} />
        </IconButton>
        <span className={styles.brand}>
          <Logo height={18} />
          Keo
        </span>
        <span className={styles.spacer} />
        <AccountButton />
        {hasRight && (
          <IconButton
            label={rightOpen ? 'Hide side panel' : 'Show side panel'}
            onClick={toggleRight}
            aria-expanded={rightOpen}
            aria-controls="right-panel"
            data-testid="toggle-right"
          >
            <Icon name="panelRight" />
          </IconButton>
        )}
      </header>

      <aside
        id="sidebar"
        className={styles.sidebar}
        aria-label="Sidebar"
        aria-hidden={!sidebarOpen}
        inert={!sidebarOpen}
      >
        <Sidebar />
      </aside>

      <main className={styles.main} id="main" ref={main} tabIndex={-1}>
        <ContentBoundary resetKey={pathname}>
          <Outlet />
        </ContentBoundary>
      </main>

      <aside
        id="right-panel"
        className={styles.right}
        aria-label="Side panel"
        aria-hidden={!showRight}
        inert={!showRight}
        ref={setRightTarget}
      />

      {drawerOpen && <div className={styles.scrim} onClick={closeDrawers} data-testid="drawer-scrim" />}

      <div className={styles.status}>
        <StatusBar />
      </div>
    </div>
  );
}

/** Says once when a new version of Keo has been stored, with a Reload button. */
function UpdatePrompt() {
  const ready = useUpdateReady();
  const toast = useToast();
  useEffect(() => {
    if (!ready) return;
    toast({
      title: 'A new version of Keo is ready',
      description: 'Reload to use it. Your progress is kept.',
      action: { label: 'Reload', onClick: () => location.reload() },
      duration: 60_000,
    });
  }, [ready, toast]);
  return null;
}

/** Menu items from the desktop app's window (desktop only, so browsers never load it). */
const DesktopBridge = isDesktop ? lazy(() => import('../desktop/DesktopBridge')) : null;

/** Obsidian-style shell: sidebar | main view | optional right panel, with a status bar along the bottom. */
export function AppLayout() {
  const [rightTarget, setRightTarget] = useState<HTMLElement | null>(null);
  return (
    <LayoutProvider rightPanelTarget={rightTarget}>
      <Shell setRightTarget={setRightTarget} />
      <UpdatePrompt />
      <KeyboardShortcuts />
      {DesktopBridge && (
        <Suspense fallback={null}>
          <DesktopBridge />
        </Suspense>
      )}
    </LayoutProvider>
  );
}
