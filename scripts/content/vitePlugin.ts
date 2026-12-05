// Dev server only: builds content/ into public/content/ on start and again whenever a content file changes,
// then reloads the page. Build problems show in the terminal and as Vite's error overlay; the last good
// output stays in place meanwhile.
import { join, relative, sep } from 'node:path';
import type { Plugin, ViteDevServer } from 'vite';
import { buildContent, formatIssues, writeLock, writeOutput } from './build.ts';
import { contentPaths } from './load.ts';

export function contentPlugin(): Plugin {
  return {
    name: 'keo-content',
    // Vitest also starts Vite in serve mode; building there would overwrite public/content under a running dev server.
    apply: (_config, { command }) => command === 'serve' && !process.env.VITEST,
    configureServer(server: ViteDevServer) {
      const paths = contentPaths(server.config.root);
      const outDir = join(server.config.root, 'public', 'content');
      const log = server.config.logger;

      const rebuild = (reload: boolean) => {
        const result = buildContent(paths);
        if (result.issues.length) {
          const text = `content build failed (${result.issues.length} problem(s)):\n${formatIssues(result.issues)}`;
          log.error(`[keo-content] ${text}`, { timestamp: true });
          server.ws.send({ type: 'error', err: { message: text, stack: '', plugin: 'keo-content' } });
          return;
        }
        if (result.lockChanged) writeLock(paths, result.lock);
        writeOutput(outDir, result);
        log.info(`[keo-content] built ${result.lessons.length} lesson(s)`, { timestamp: true });
        if (reload) server.ws.send({ type: 'full-reload' });
      };

      rebuild(false);

      let timer: ReturnType<typeof setTimeout> | undefined;
      server.watcher.add(paths.content);
      server.watcher.on('all', (event, file) => {
        // Creating an empty folder changes nothing that gets built.
        if (event === 'addDir') return;
        const rel = relative(paths.content, file);
        if (rel.startsWith('..') || rel.startsWith(`_drafts${sep}`) || rel === '_drafts' || rel === 'ids.lock.json')
          return;
        clearTimeout(timer);
        timer = setTimeout(() => rebuild(true), 150);
      });
    },
  };
}
