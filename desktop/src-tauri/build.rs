fn main() {
    println!("cargo:rerun-if-changed=src/platform/sound_meter.h");
    println!("cargo:rerun-if-changed=src/platform/sound_meter.c");
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("macos") {
        let source = "src/platform/appkit.m";
        println!("cargo:rerun-if-changed={source}");
        println!("cargo:rerun-if-changed=src/platform/microphone.m");
        cc::Build::new()
            .file(source)
            .file("src/platform/microphone.m")
            .flag("-fobjc-arc")
            .flag("-fblocks")
            .compile("futari_appkit");
        for framework in [
            "AppKit",
            "Carbon",
            "AVFoundation",
            "CoreMedia",
            "CoreGraphics",
            "ApplicationServices",
        ] {
            println!("cargo:rustc-link-lib=framework={framework}");
        }
    }
    cc::Build::new()
        .file("src/platform/sound_meter.c")
        .compile("futari_sound_meter");
    let commands = &[
        "microphone",
        "desktop_view",
        "update_status",
        "check_update",
        "apply_ui_update",

        "ui_bundle_info",
        "ui_bundle_rollback",

        "focused_shortcut",
        "capture_desktop",
        "update_hit",
        "move_furnishing",
        "furniture_contact",
        "close_notebook",
        "report_scene",
        "scene_list",
        "scene_layer",
        "set_option",
        "finish_fence",
        "tend",
        "stage_act",
        "stage_satiety",
        "exit_stage_mode",
        "open_card",
        "food_drag",
        "set_atmosphere",
        "start_camera",
        "album_list",
        "album_image",
        "album_upload",
        "album_title",
        "album_delete",
        "save_print",
        "home",
        "rename",
        "mail",
        "account_mode",
    ];
    tauri_build::try_build(
        tauri_build::Attributes::new()
            .app_manifest(tauri_build::AppManifest::new().commands(commands)),
    )
    .expect("desktop capabilities");
}
