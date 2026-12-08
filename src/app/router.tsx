import type { ComponentType } from 'react';
import { createBrowserRouter } from 'react-router';
import { RequireAccount } from '../auth/RequireAccount';
import Home from '../routes/Home';
import NotFound from '../routes/NotFound';
import { AppLayout } from './AppLayout';

/**
 * A route whose page loads on demand: only Home and Not found are in the first download (ROADMAP step 41). Pages are
 * small and stored offline by the service worker, so after the first visit they open instantly.
 */
const page = (load: () => Promise<{ default: ComponentType }>) => async () => ({ Component: (await load()).default });

export const router = createBrowserRouter(
  [
    {
      element: <AppLayout />,
      // A first load straight onto a lazy page waits for its chunk (stored offline, so a moment) before rendering.
      HydrateFallback: () => null,
      children: [
        { index: true, element: <Home /> },
        { path: 'lesson/:lessonId', lazy: page(() => import('../routes/Lesson')) },
        // The coding workspace: the editor and the runtimes come with it.
        { path: 'lesson/:lessonId/code', lazy: page(() => import('../routes/Problem')) },
        { path: 'unit/:unitId/test-out', lazy: page(() => import('../routes/TestOut')) },
        { path: 'review', lazy: page(() => import('../routes/Review')) },
        { path: 'cards', lazy: page(() => import('../routes/Cards')) },
        { path: 'stats', lazy: page(() => import('../routes/Stats')) },
        { path: 'settings', lazy: page(() => import('../routes/Settings')) },
        { path: 'signin', lazy: page(() => import('../routes/SignIn')) },
        { path: 'auth/callback', lazy: page(() => import('../routes/AuthCallback')) },
        { element: <RequireAccount />, children: [{ path: 'account', lazy: page(() => import('../routes/Account')) }] },
        // Developer pages, kept in production builds for the e2e tests.
        { path: 'dev', lazy: page(() => import('../routes/dev/DevSpikes')) },
        { path: 'dev/review', lazy: page(() => import('../routes/dev/ContentReview')) },
        { path: 'dev/ui', lazy: page(() => import('../routes/dev/UiGallery')) },
        { path: '*', element: <NotFound /> },
      ],
    },
  ],
  // The web build is served from a subfolder (/Keo/app/ on GitHub Pages, `npm run build:web`); elsewhere this is '/'.
  { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' },
);
