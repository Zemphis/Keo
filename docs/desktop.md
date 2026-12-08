# The desktop app

Keo ships as a Windows and macOS desktop app built with [Tauri 2](https://tauri.app): `src-tauri/` wraps the same
Vite build the browser runs (`dist/`), in a WebView2 window on Windows and a WKWebView (Safari's engine) on macOS.
Everything in `dist/` (the app, every lesson, the C++ toolchain and Pyodide) is compiled into the binary, so the app
works offline from the first launch.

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

### On a Mac

Needs Node 22, Rust and the Xcode Command Line Tools (`xcode-select --install`). Add both architectures to build the
universal app the releases ship:

```sh
rustup target add aarch64-apple-darwin x86_64-apple-darwin
npm run desktop:build -- --target universal-apple-darwin
# → src-tauri/target/universal-apple-darwin/release/bundle/dmg/Keo_<version>_universal.dmg
```

`src-tauri/tauri.macos.conf.json` (merged over `tauri.conf.json` on macOS only) adds the `.app` and `.dmg` targets,
the minimum system (macOS 12) and ad-hoc signing. Without a Mac, run the **macOS test build** workflow
(`.github/workflows/macos-build.yml`) from the Actions tab and download the `.dmg` from the run's artifacts.

Debug builds (`npm run desktop`) can be inspected with Safari's Web Inspector (Safari → Settings → Advanced → Show
features for web developers, then Develop → your Mac's name → Keo). `keo://` links only reach a bundled app that macOS
has seen in Applications, so sign-in through the browser can't be tried with `npm run desktop`.

## What the shell adds

| Piece                                             | Where                                                                 |
| ------------------------------------------------- | --------------------------------------------------------------------- |
| Window size/position remembered                   | window-state plugin (`src-tauri/src/lib.rs`)                          |
| One running instance                              | single-instance plugin (macOS does this itself)                       |
| Menu (Settings, shortcuts, links, About, updates) | `lib.rs`, page side in `src/desktop/DesktopBridge.tsx`                |
| macOS app, Edit and Window menus (Cmd+C/V/Z work) | `lib.rs` (`build_menu` for macOS)                                     |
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

On macOS the data lives under `~/Library/WebKit/dev.zemphis.keo`. Users install by dragging Keo from the `.dmg` into
Applications and uninstall by moving it to the Trash, which leaves that folder in place.

## Releases and updates

1. Bump the version: `npm version <x.y.z> --no-git-tag-version`. The app's version comes from `package.json`; the
   `version` script copies it into `src-tauri/Cargo.toml` (the exe's Windows file version).
2. Commit, tag `v<x.y.z>` and push the tag. `.github/workflows/release.yml` builds the Windows installer, then the
   universal macOS `.dmg`, each with a signed update bundle (`.nsis.zip` / `.app.tar.gz`), and attaches them, with one
   `latest.json` covering both platforms, to a **draft** release. The macOS job waits for the Windows one so the two
   never update `latest.json` at the same time.
3. Download the installers from the draft, try them, then **publish** the release. Installed copies check
   `releases/latest/download/latest.json` 15 seconds after starting and every 6 hours (and from Help → Check for
   updates), offer the update in a toast, and install it: on Windows with the installer's passive mode, on macOS by
   replacing `Keo.app` in place.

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

The macOS app is ad-hoc signed but not signed with an Apple Developer ID or notarized, so Gatekeeper blocks the first
launch ("Apple could not verify Keo is free of malware"): the user clicks Done, then System Settings → Privacy &
Security → Open Anyway (on macOS 12–14, right-click → Open also works). The release notes explain this. To remove the
warning, join the Apple Developer Program, then add the Developer ID certificate and an App Store Connect API key as
secrets and pass them to the macOS job (`APPLE_CERTIFICATE`, `APPLE_CERTIFICATE_PASSWORD`, `APPLE_SIGNING_IDENTITY`,
`APPLE_API_ISSUER`, `APPLE_API_KEY`, `APPLE_API_KEY_PATH`; see Tauri's macOS signing guide), and drop
`signingIdentity` from `tauri.macos.conf.json`. Updates keep working across the switch: the updater checks its own
signature, not Apple's.
