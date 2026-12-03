import { RouterProvider } from 'react-router';
import { router } from './app/router';
import { ToastProvider } from './components/Toast/ToastProvider';
import { TooltipProvider } from './components/Tooltip/Tooltip';
import { ThemeProvider } from './theme/ThemeProvider';

export default function App() {
  return (
    <ThemeProvider>
      <TooltipProvider delayDuration={300}>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </TooltipProvider>
    </ThemeProvider>
  );
}
