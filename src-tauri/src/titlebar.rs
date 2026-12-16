//! The main window's title bar (contract C4). Windows and Linux open without the system frame and the page draws the title
//! bar (menus, caption buttons, resize edges). On Linux the person may choose the desktop's title bar instead; the choice is
//! kept in titlebar.json in the app's config folder and read before the window is built, so a window that should have the
//! desktop's frame never starts frameless. macOS keeps its own frame with the traffic lights.

use std::path::PathBuf;

use tauri::{AppHandle, Manager, Runtime};

const FILE: &str = "titlebar.json";

fn file<R: Runtime>(app: &AppHandle<R>) -> Option<PathBuf> {
    app.path().app_config_dir().ok().map(|dir| dir.join(FILE))
}

/// Linux only: whether the person chose the desktop's title bar.
pub fn desktop_titlebar<R: Runtime>(app: &AppHandle<R>) -> bool {
    cfg!(target_os = "linux")
        && file(app)
            .and_then(|path| std::fs::read_to_string(path).ok())
            .and_then(|text| serde_json::from_str::<serde_json::Value>(&text).ok())
            .and_then(|value| value.get("desktop").and_then(|on| on.as_bool()))
            .unwrap_or(false)
}

/// Whether the main window is built with the system frame.
pub fn decorated<R: Runtime>(app: &AppHandle<R>) -> bool {
    cfg!(target_os = "macos") || desktop_titlebar(app)
}

/// The script that tells the page, before it runs, which title bar the window was built with.
pub fn script<R: Runtime>(app: &AppHandle<R>) -> String {
    format!("window.__FORMVIS_TITLEBAR = {:?};", if decorated(app) { "desktop" } else { "own" })
}

#[tauri::command]
pub fn titlebar_get<R: Runtime>(app: AppHandle<R>) -> serde_json::Value {
    serde_json::json!({ "own": !decorated(&app), "desktop": desktop_titlebar(&app), "setting": cfg!(target_os = "linux") })
}

/// Linux: keeps the choice for the next start and puts the frame on or takes it off now. Elsewhere it changes nothing.
#[tauri::command]
pub fn titlebar_set<R: Runtime>(app: AppHandle<R>, desktop: bool) -> Result<serde_json::Value, String> {
    if !cfg!(target_os = "linux") {
        return Ok(titlebar_get(app));
    }
    if let Some(path) = file(&app) {
        if let Some(dir) = path.parent() {
            std::fs::create_dir_all(dir).map_err(|e| e.to_string())?;
        }
        std::fs::write(&path, format!("{{\"desktop\":{desktop}}}")).map_err(|e| e.to_string())?;
    }
    if let Some(window) = app.get_webview_window("main") {
        window.set_decorations(desktop).map_err(|e| e.to_string())?;
    }
    Ok(titlebar_get(app))
}
