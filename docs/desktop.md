# The desktop app

Keo ships as a Windows desktop app built with [Tauri 2](https://tauri.app): `src-tauri/` wraps the same Vite build
the browser runs (`dist/`), in a WebView2 window. Everything in `dist/` (the app, every lesson, the C++ toolchain
and Pyodide) is compiled into `keo.exe`, so the app works offline from the first launch.

## Building locally

Needs Node 22, [Rust](https://rustup.rs) (stable) and the Visual Studio C++ Build Tools ("Desktop development with
C++"). On Windows 11, WebView2 is already installed.

```sh
npm run desktop          # dev: Vite with hot reload inside the app window
npm run desktop:build    # release build + installer: src-tauri/target/release/bundle/nsis/Keo_<version>_x64-setup.exe
```

The build reads `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` from `.env.local` like `npm run build`; without them
the app runs in guest-only mode. A release build takes ~6 minutes, mostly compressing the runtimes into the binary.
The Rust build output in `src-tauri/target/` is several GB: if the repo is in a synced folder (OneDrive), exclude it.

To inspect the running release app, start it with WebView2's debugging port and attach Chrome DevTools
(`chrome://inspect`) or Playwright (`chromium.connectOverCDP`):

```powershell
$env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = '--remote-debugging-port=9333'; .\src-tauri\target\release\keo.exe
```

## What the shell adds

| Piece                                             | Where                                                                 |
| ------------------------------------------------- | --------------------------------------------------------------------- |
| Window size/position remembered                   | window-state plugin (`src-tauri/src/lib.rs`)                          |
| One running instance                              | single-instance plugin                                                |
| Menu (Settings, shortcuts, links, About, updates) | `lib.rs`, page side in `src/desktop/DesktopBridge.tsx`                |
| Off-site links open in the browser                | `src/desktop/links.ts`                                                |
| Sign-in through `keo://auth/callback`             | deep-link plugin, `src/desktop/signIn.ts` (docs/supabase-setup.md §8) |
| Signed updates from GitHub Releases               | updater plugin, `src/desktop/updates.ts`                              |

The page detects the shell at runtime (`src/desktop/platform.ts`), so the same build still runs in a browser. The
capabilities the page may use are listed in `src-tauri/capabilities/default.json`, and the content security policy is
in `tauri.conf.json`.

User data lives in WebView2's storage under `%LOCALAPPDATA%\dev.zemphis.keo\EBWebView` (progress in IndexedDB,
settings in localStorage). The identifier `dev.zemphis.keo` must never change, or installed copies would lose their
data. The installer (NSIS, per-user, no administrator rights) never touches that folder; uninstalling offers to delete
it.

## Releases and updates

1. Bump the version: `npm version <x.y.z> --no-git-tag-version`. The app's version comes from `package.json`; the
   `version` script copies it into `src-tauri/Cargo.toml` (the exe's Windows file version).
2. Commit, tag `v<x.y.z>` and push the tag. `.github/workflows/release.yml` builds the installer and a signed update
   bundle and attaches them, with `latest.json`, to a **draft** release.
3. Download the installer from the draft, try it, then **publish** the release. Installed copies check
   `releases/latest/download/latest.json` 15 seconds after starting and every 6 hours (and from Help → Check for
   updates), offer the update in a toast, and install it with the installer's passive mode.

### The updater signing key

Updates are signed; the app only installs a bundle signed by the key whose public half is `plugins.updater.pubkey`
in `tauri.conf.json`. The private key and its password are kept **outside the repo** (they were generated into
`%USERPROFILE%\.tauri\keo-updater.key` and `keo-updater.key.password`).

- Add both as repository secrets: `TAURI_SIGNING_PRIVATE_KEY` (the key file's contents) and
  `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`.
- Back them up in your password manager. **If the key is lost, installed copies can never update again**; users
  would have to download a new installer by hand.
- To replace it before the first release: `npx tauri signer generate -w ~/.tauri/keo-updater.key`, then paste the
  new `.pub` contents into `tauri.conf.json`.

### Code signing

The installer isn't Authenticode-signed, so Windows SmartScreen warns "Windows protected your PC" on first install
(More info → Run anyway). The release notes say so and list each file's SHA-256. If the warning puts people off, buy
a code-signing certificate (or use Azure Trusted Signing) and add it to the release job (`bundle.windows` in
`tauri.conf.json`). This is separate from the updater key above.
