// Keo's desktop shell: one window showing the same React app as the web build (../dist, bundled into the binary).
// Everything Keo does happens in the page; this side only adds what a browser tab can't do on its own.
use tauri::menu::{AboutMetadata, Menu, MenuBuilder, SubmenuBuilder};
use tauri::{AppHandle, Emitter, Manager, Runtime};
use tauri_plugin_opener::OpenerExt;

const GITHUB_URL: &str = "https://github.com/Zemphis/Keo";
const ISSUES_URL: &str = "https://github.com/Zemphis/Keo/issues";
const KOFI_URL: &str = "https://ko-fi.com/zemphis";

/// The page listens for this (src/desktop/bridge.ts) and handles the menu items that act inside the app.
const MENU_EVENT: &str = "keo://menu";

fn about_metadata<R: Runtime>(app: &AppHandle<R>) -> AboutMetadata<'static> {
    AboutMetadata {
        name: Some("Keo".into()),
        version: Some(app.package_info().version.to_string()),
        comments: Some("Learn, drill, code and review for software-engineering interviews.".into()),
        website: Some(GITHUB_URL.into()),
        website_label: Some("Keo on GitHub".into()),
        license: Some("GPL-3.0-or-later (code), CC BY-SA 4.0 (lessons)".into()),
        // macOS's About panel shows copyright and credits instead of the fields above.
        copyright: Some("Code GPL-3.0-or-later, lessons CC BY-SA 4.0".into()),
        credits: Some(format!(
            "Learn, drill, code and review for software-engineering interviews.
{GITHUB_URL}"
        )),
        ..Default::default()
    }
}

/// Windows and Linux: File, View, Help, with Alt-key mnemonics.
#[cfg(not(target_os = "macos"))]
fn build_menu<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<Menu<R>> {
    let file = SubmenuBuilder::new(app, "&File")
        .text("settings", "&Settings")
        .separator()
        .text("quit", "E&xit")
        .build()?;
    let view = SubmenuBuilder::new(app, "&View")
        .text("reload", "&Reload")
        .build()?;
    let help = SubmenuBuilder::new(app, "&Help")
        .text("shortcuts", "&Keyboard shortcuts")
        .separator()
        .text("github", "Keo on &GitHub")
        .text("issue", "&Report a problem")
        .text("kofi", "Support Keo on K&o-fi")
        .separator()
        .text("updates", "Check for &updates")
        .about_with_text("&About Keo", Some(about_metadata(app)))
        .build()?;
    MenuBuilder::new(app).items(&[&file, &view, &help]).build()
}

/// macOS: the app menu (About, Settings, Hide, Quit) plus Edit and Window. Without the Edit menu's items, Cmd+C/V/X/A/Z
/// do nothing in the page's text fields and code editor.
#[cfg(target_os = "macos")]
fn build_menu<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<Menu<R>> {
    use tauri::menu::MenuItemBuilder;
    let settings = MenuItemBuilder::with_id("settings", "Settings…")
        .accelerator("Cmd+,")
        .build(app)?;
    let reload = MenuItemBuilder::with_id("reload", "Reload")
        .accelerator("Cmd+R")
        .build(app)?;
    let keo = SubmenuBuilder::new(app, "Keo")
        .about(Some(about_metadata(app)))
        .text("updates", "Check for Updates…")
        .separator()
        .item(&settings)
        .separator()
        .services()
        .separator()
        .hide()
        .hide_others()
        .show_all()
        .separator()
        .quit()
        .build()?;
    let edit = SubmenuBuilder::new(app, "Edit")
        .undo()
        .redo()
        .separator()
        .cut()
        .copy()
        .paste()
        .select_all()
        .build()?;
    let view = SubmenuBuilder::new(app, "View")
        .item(&reload)
        .separator()
        .fullscreen()
        .build()?;
    let window = SubmenuBuilder::new(app, "Window")
        .minimize()
        .maximize()
        .separator()
        .close_window()
        .build()?;
    let help = SubmenuBuilder::new(app, "Help")
        .text("shortcuts", "Keyboard Shortcuts")
        .separator()
        .text("github", "Keo on GitHub")
        .text("issue", "Report a Problem")
        .text("kofi", "Support Keo on Ko-fi")
        .build()?;
    MenuBuilder::new(app)
        .items(&[&keo, &edit, &view, &window, &help])
        .build()
}

fn on_menu<R: Runtime>(app: &AppHandle<R>, id: &str) {
    let open = |url: &str| {
        if let Err(e) = app.opener().open_url(url, None::<&str>) {
            eprintln!("could not open {url}: {e}");
        }
    };
    match id {
        "quit" => app.exit(0),
        "reload" => {
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.eval("location.reload()");
            }
        }
        "github" => open(GITHUB_URL),
        "issue" => open(ISSUES_URL),
        "kofi" => open(KOFI_URL),
        // settings, shortcuts, updates: the page navigates, opens its overlay or checks for an update.
        other => {
            let _ = app.emit(MENU_EVENT, other);
        }
    }
}

/// Brings the existing window forward (a second launch, or a sign-in link coming back from the browser).
fn focus_main<R: Runtime>(app: &AppHandle<R>) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let mut builder = tauri::Builder::default();

    // Must be the first plugin: a second launch hands over to the running window and exits.
    #[cfg(desktop)]
    {
        builder = builder.plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            focus_main(app);
        }));
    }

    builder
        // Restores the window's size, position and maximized state from the last run.
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .plugin(tauri_plugin_opener::init())
        // keo:// links: sign-in comes back as keo://auth/callback (src/desktop/authLink.ts). The installer registers
        // the scheme (and the uninstaller removes it); development builds register themselves at startup.
        .plugin(tauri_plugin_deep_link::init())
        // Signed updates from GitHub Releases (latest.json); the page checks and asks (src/desktop/updates.ts).
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .setup(|app| {
            #[cfg(all(debug_assertions, any(windows, target_os = "linux")))]
            {
                use tauri_plugin_deep_link::DeepLinkExt;
                if let Err(e) = app.deep_link().register_all() {
                    eprintln!("could not register keo:// links: {e}");
                }
            }
            let _ = app;
            Ok(())
        })
        .menu(build_menu)
        .on_menu_event(|app, event| on_menu(app, event.id().as_ref()))
        .run(tauri::generate_context!())
        .expect("error while running Keo");
}
