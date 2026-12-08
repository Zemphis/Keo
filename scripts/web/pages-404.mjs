// Writes <site>/404.html for GitHub Pages (.github/workflows/pages.yml). Pages has no rewrites: an address it has no
// file for, such as /Keo/app/lesson/two-sum or the sign-in return /Keo/app/auth/callback?code=…, gets the site's one
// 404.html. That page is the web app's index.html, so the app starts and its router opens the address (the app's
// files are referenced by absolute paths, so they load from any depth). Missing pages outside the app go to the home
// page instead. Once installed, the app's service worker answers these addresses itself.
//
//   node scripts/web/pages-404.mjs _site
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const site = process.argv[2];
if (!site) throw new Error('usage: node scripts/web/pages-404.mjs <site folder>');

const APP = '/Keo/app/';
const HOME = '/Keo/';

const index = readFileSync(join(site, 'app', 'index.html'), 'utf8');
const guard = `<script>if (!location.pathname.startsWith(${JSON.stringify(APP)})) location.replace(${JSON.stringify(HOME)});</script>`;
if (!index.includes('<head>')) throw new Error('app/index.html has no <head>');
writeFileSync(join(site, '404.html'), index.replace('<head>', `<head>\n    ${guard}`));
console.log(`pages-404: wrote ${join(site, '404.html')}`);
