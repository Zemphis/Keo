// The app-wide shortcuts (go-to keys, Settings, "?") and the overlay listing every shortcut (shortcuts.ts).
import { Fragment, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { Modal } from '../components/Modal/Modal';
import { GO_TO, isTypingTarget, setShortcutsOpen, SHORTCUT_GROUPS, useShortcutsOpen } from './shortcuts';
import styles from './Shortcuts.module.css';

/** How long after "g" the second key still counts. */
const SEQUENCE_MS = 1500;

/** The app-wide shortcuts and the shortcuts overlay. Mounted once, in the app shell. */
export function KeyboardShortcuts() {
  const isOpen = useShortcutsOpen();
  const navigate = useNavigate();
  const pendingG = useRef(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey) return;
      if ((e.ctrlKey || e.metaKey) && e.key === ',') {
        e.preventDefault();
        void navigate('/settings');
        return;
      }
      if (e.ctrlKey || e.metaKey || isTypingTarget(e.target)) return;
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
      if (e.key === '?' || (e.key === '/' && e.shiftKey)) {
        e.preventDefault();
        setShortcutsOpen(true);
        return;
      }
      const key = e.key.toLowerCase();
      if (pendingG.current && performance.now() - pendingG.current < SEQUENCE_MS) {
        pendingG.current = 0;
        const to = GO_TO[key];
        if (to) {
          e.preventDefault();
          void navigate(to.path);
        }
        return;
      }
      pendingG.current = key === 'g' && !e.shiftKey ? performance.now() : 0;
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);

  return (
    <Modal open={isOpen} onOpenChange={setShortcutsOpen} title="Keyboard shortcuts">
      <div className={styles.groups} data-testid="shortcuts">
        {SHORTCUT_GROUPS.map((g) => (
          <section key={g.title} className={styles.group}>
            <h3 className={styles.groupTitle}>{g.title}</h3>
            <dl className={styles.list}>
              {g.shortcuts.map((s) => (
                <div key={s.label} className={styles.row}>
                  <dt className={styles.keys}>
                    {s.keys.map((combo, i) => (
                      <Fragment key={i}>
                        {i > 0 && <span className={styles.sep}>{s.joiner ?? 'or'}</span>}
                        {combo.map((k, j) => (
                          <Fragment key={j}>
                            {j > 0 && <span className={styles.plus}>+</span>}
                            <kbd>{k}</kbd>
                          </Fragment>
                        ))}
                      </Fragment>
                    ))}
                  </dt>
                  <dd className={styles.label}>{s.label}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </Modal>
  );
}
