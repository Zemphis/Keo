// Whether this page runs inside Keo's desktop app (Tauri, src-tauri/) rather than a browser tab. The same build
// serves both; the desktop shell is detected at runtime from the globals Tauri injects before the page's scripts.

export const isDesktop = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
