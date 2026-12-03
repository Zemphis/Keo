import { RouterProvider } from 'react-router';
import { router } from './app/router';
import { AuthProvider } from './auth/AuthProvider';
import { GuestProgressUpload } from './db/GuestProgressUpload';
import { ToastProvider } from './components/Toast/ToastProvider';
import { TooltipProvider } from './components/Tooltip/Tooltip';
import { ThemeProvider } from './theme/ThemeProvider';

export default function App() {
  return (
    <ThemeProvider>
      <TooltipProvider delayDuration={300}>
        <ToastProvider>
          <AuthProvider>
            <GuestProgressUpload />
            <RouterProvider router={router} />
          </AuthProvider>
        </ToastProvider>
      </TooltipProvider>
    </ThemeProvider>
  );
}
