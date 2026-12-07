import * as RadixToast from '@radix-ui/react-toast';
import { useCallback, useState, type ReactNode } from 'react';
import { Button, IconButton } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { punFor } from '../../app/playful';
import { ToastContext, type ToastOptions } from './toast';
import styles from './Toast.module.css';

interface ActiveToast extends ToastOptions {
  id: number;
  open: boolean;
}

let nextId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ActiveToast[]>([]);

  const show = useCallback((toast: ToastOptions) => {
    // Now and then a success with nothing more to say gets a gentle pun (Settings → Appearance turns them off).
    const pun = toast.tone === 'success' && !toast.description && !toast.action ? punFor(Math.random()) : null;
    if (pun) toast = { ...toast, description: pun };
    setToasts((list) => [...list.slice(-3), { ...toast, id: nextId++, open: true }]);
  }, []);

  const close = (id: number) => setToasts((list) => list.map((t) => (t.id === id ? { ...t, open: false } : t)));
  const remove = (id: number) => setToasts((list) => list.filter((t) => t.id !== id));

  return (
    <ToastContext value={show}>
      <RadixToast.Provider swipeDirection="right">
        {children}
        {toasts.map((t) => (
          <RadixToast.Root
            key={t.id}
            open={t.open}
            duration={t.duration ?? 4000}
            onOpenChange={(open) => (open ? undefined : close(t.id))}
            onAnimationEnd={() => !t.open && remove(t.id)}
            className={`${styles.toast} ${styles[t.tone ?? 'info']}`}
          >
            <div className={styles.text}>
              <RadixToast.Title className={styles.title}>{t.title}</RadixToast.Title>
              {t.description && (
                <RadixToast.Description className={styles.description}>{t.description}</RadixToast.Description>
              )}
            </div>
            {t.action && (
              <RadixToast.Action asChild altText={t.action.label}>
                <Button size="sm" onClick={t.action.onClick}>
                  {t.action.label}
                </Button>
              </RadixToast.Action>
            )}
            <RadixToast.Close asChild>
              <IconButton label="Dismiss">
                <Icon name="x" size={14} />
              </IconButton>
            </RadixToast.Close>
          </RadixToast.Root>
        ))}
        <RadixToast.Viewport className={styles.viewport} />
      </RadixToast.Provider>
    </ToastContext>
  );
}
