import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useLayout } from './layout';

/** Render children in the layout's right panel while this route is shown. */
export function RightPanel({ children }: { children: ReactNode }) {
  const { rightPanelTarget, registerRightPanel } = useLayout();
  useEffect(registerRightPanel, [registerRightPanel]);
  return rightPanelTarget ? createPortal(children, rightPanelTarget) : null;
}
