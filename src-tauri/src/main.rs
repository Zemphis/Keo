// No console window next to the app in release builds on Windows. DO NOT REMOVE.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    keo_lib::run()
}
