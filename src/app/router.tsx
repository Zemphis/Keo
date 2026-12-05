import { createBrowserRouter } from 'react-router';
import { RequireAccount } from '../auth/RequireAccount';
import Account from '../routes/Account';
import AuthCallback from '../routes/AuthCallback';
import Home from '../routes/Home';
import Lesson from '../routes/Lesson';
import NotFound from '../routes/NotFound';
import Review from '../routes/Review';
import Settings from '../routes/Settings';
import SignIn from '../routes/SignIn';
import TestOut from '../routes/TestOut';
import { AppLayout } from './AppLayout';

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'lesson/:lessonId', element: <Lesson /> },
      // The coding workspace: loaded on demand with the editor and the C++ runner.
      { path: 'lesson/:lessonId/code', lazy: async () => ({ Component: (await import('../routes/Problem')).default }) },
      { path: 'unit/:unitId/test-out', element: <TestOut /> },
      { path: 'review', element: <Review /> },
      // Loaded on demand: they pull in the chart and table code.
      { path: 'cards', lazy: async () => ({ Component: (await import('../routes/Cards')).default }) },
      { path: 'stats', lazy: async () => ({ Component: (await import('../routes/Stats')).default }) },
      { path: 'settings', element: <Settings /> },
      { path: 'signin', element: <SignIn /> },
      { path: 'auth/callback', element: <AuthCallback /> },
      { element: <RequireAccount />, children: [{ path: 'account', element: <Account /> }] },
      // Developer pages: loaded on demand, kept in production builds for the e2e tests.
      { path: 'dev', lazy: async () => ({ Component: (await import('../routes/dev/DevSpikes')).default }) },
      { path: 'dev/review', lazy: async () => ({ Component: (await import('../routes/dev/ContentReview')).default }) },
      { path: 'dev/ui', lazy: async () => ({ Component: (await import('../routes/dev/UiGallery')).default }) },
      { path: '*', element: <NotFound /> },
    ],
  },
]);
