// Keyboard-first navigation (ROADMAP step 37): every shortcut, listed for the "?" overlay (KeyboardShortcuts.tsx),
// including the ones screens handle themselves (drills, review, the code workspace). Keep this list in step with
// those handlers.
import { useSyncExternalStore } from 'react';

export interface Shortcut {
  /** Key combinations, each a list of keys pressed together. */
  keys: string[][];
  /** How several combinations relate: alternatives (default), a sequence, or a range. */
  joiner?: 'or' | 'then' | 'to';
  label: string;
}

const mod = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl';

/** Pages reachable with "g" then a letter. */
export const GO_TO: Record<string, { path: string; label: string }> = {
  h: { path: '/', label: 'Home' },
  r: { path: '/review', label: 'Review' },
  c: { path: '/cards', label: 'Cards' },
  s: { path: '/stats', label: 'Stats' },
};

export const SHORTCUT_GROUPS: { title: string; shortcuts: Shortcut[] }[] = [
  {
    title: 'Anywhere',
    shortcuts: [
      ...Object.entries(GO_TO).map(([key, { label }]) => ({
        keys: [['G'], [key.toUpperCase()]],
        joiner: 'then' as const,
        label: `Go to ${label}`,
      })),
      { keys: [[mod, ',']], label: 'Open Settings' },
      { keys: [[mod, '\\']], label: 'Show or hide the sidebar' },
      { keys: [['?']], label: 'Show these shortcuts' },
      { keys: [['Esc']], label: 'Close a dialog or drawer' },
    ],
  },
  {
    title: 'Curriculum sidebar',
    shortcuts: [
      { keys: [['↑'], ['↓']], label: 'Move between lessons and units' },
      { keys: [['←'], ['→']], label: 'Collapse or expand a unit' },
      { keys: [['Home'], ['End']], label: 'First or last item' },
    ],
  },
  {
    title: 'Lessons and drills',
    shortcuts: [
      { keys: [['1'], ['9']], joiner: 'to', label: 'Pick a choice' },
      { keys: [['Enter']], label: 'Check the answer, then continue' },
    ],
  },
  {
    title: 'Review',
    shortcuts: [
      { keys: [['Space'], ['Enter']], label: 'Show the answer' },
      { keys: [['1'], ['2'], ['3'], ['4']], label: 'Rate Again, Hard, Good or Easy' },
      { keys: [['Z']], label: 'Undo the last rating' },
    ],
  },
  {
    title: 'Code workspace',
    shortcuts: [
      { keys: [[mod, 'Enter']], label: 'Run the examples' },
      { keys: [[mod, 'Shift', 'Enter']], label: 'Submit against all tests' },
      { keys: [['Tab']], label: 'Leave the editor (Tab moves focus)' },
      {
        keys: [
          [mod, ']'],
          [mod, '['],
        ],
        label: 'Indent or outdent lines',
      },
    ],
  },
];

/** True when a key press belongs to a text field, select or editor rather than to shortcuts. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT'
  );
}

// Whether the overlay is open, shared so the status bar's button can open it too.
let open = false;
const listeners = new Set<() => void>();
export function setShortcutsOpen(next: boolean) {
  open = next;
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Whether the shortcuts overlay is open. */
export function useShortcutsOpen(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => open,
    () => false,
  );
}
