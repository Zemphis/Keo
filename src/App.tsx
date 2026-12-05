import { RouterProvider } from 'react-router';
import { router } from './app/router';
import { AuthProvider } from './auth/AuthProvider';
import { ToastProvider } from './components/Toast/ToastProvider';
import { TooltipProvider } from './components/Tooltip/Tooltip';
import { SyncProvider } from './sync/SyncProvider';
import { ThemeProvider } from './theme/ThemeProvider';

export default function App() {
  return (
    <ThemeProvider>
      <TooltipProvider delayDuration={300}>
        <ToastProvider>
          <AuthProvider>
            <SyncProvider>
              <RouterProvider router={router} />
            </SyncProvider>
          </AuthProvider>
        </ToastProvider>
      </TooltipProvider>
    </ThemeProvider>
  );
}
