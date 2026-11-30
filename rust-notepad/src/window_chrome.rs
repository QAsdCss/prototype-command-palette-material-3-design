use eframe::egui::{self, Align, Layout, Pos2, Rect, Rounding, Sense, Stroke, Vec2, ViewportCommand};

use crate::theme::M3Palette;

pub enum WindowAction {
    None,
    ToggleSettings,
    ToggleSidebar,
}

/// Renders a custom Material 3 Expressive borderless window header
/// with drag-to-move, double-click to maximize/restore, and
/// tonal M3 caption controls (Свернуть / Развернуть / Закрыть).
pub fn render_m3_titlebar(
    ui: &mut egui::Ui,
    ctx: &egui::Context,
    palette: M3Palette,
    title: &str,
    is_maximized: bool,
    settings_open: bool,
) -> WindowAction {
    let mut action = WindowAction::None;
    let bar_height = 46.0;

    let (rect, response) = ui.allocate_exact_size(
        Vec2::new(ui.available_width(), bar_height),
        Sense::click_and_drag(),
    );

    if response.drag_started_by(egui::PointerButton::Primary) {
        ctx.send_viewport_cmd(ViewportCommand::StartDrag);
    }
    if response.double_clicked() {
        ctx.send_viewport_cmd(ViewportCommand::Maximized(!is_maximized));
    }

    // Tonal surface bar background
    ui.painter().rect_filled(
        rect,
        Rounding {
            nw: if is_maximized { 0.0 } else { 20.0 },
            ne: if is_maximized { 0.0 } else { 20.0 },
            sw: 0.0,
            se: 0.0,
        },
        palette.surface_container_low,
    );

    // Subtle hairline bottom separator
    ui.painter().line_segment(
        [
            Pos2::new(rect.left(), rect.bottom()),
            Pos2::new(rect.right(), rect.bottom()),
        ],
        Stroke::new(1.0, palette.outline_variant),
    );

    let mut child_ui = ui.new_child(egui::UiBuilder::new().max_rect(rect.shrink2(Vec2::new(14.0, 6.0))));
    child_ui.horizontal_centered(|ui| {
        // Left: Sidebar toggle & document title
        if m3_tonal_icon_button(ui, palette, "≡", "Список заметок", false).clicked() {
            action = WindowAction::ToggleSidebar;
        }
        ui.add_space(8.0);
        ui.label(
            egui::RichText::new(title)
                .size(13.0)
                .strong()
                .color(palette.on_surface),
        );

        // Right: Settings + M3 Window Controls (Свернуть / Развернуть / Закрыть)
        ui.with_layout(Layout::right_to_left(Align::Center), |ui| {
            // Закрыть (Close) — M3 error container hover
            if m3_window_caption_button(ui, palette, CaptionKind::Close, is_maximized).clicked() {
                ctx.send_viewport_cmd(ViewportCommand::Close);
            }
            ui.add_space(6.0);

            // Развернуть / Восстановить (Maximize / Restore)
            if m3_window_caption_button(ui, palette, CaptionKind::Maximize, is_maximized).clicked() {
                ctx.send_viewport_cmd(ViewportCommand::Maximized(!is_maximized));
            }
            ui.add_space(6.0);

            // Свернуть (Minimize)
            if m3_window_caption_button(ui, palette, CaptionKind::Minimize, is_maximized).clicked() {
                ctx.send_viewport_cmd(ViewportCommand::Minimized(true));
            }

            ui.add_space(12.0);
            if m3_tonal_icon_button(ui, palette, "⚙", "Настройки темы и палитры", settings_open)
                .clicked()
            {
                action = WindowAction::ToggleSettings;
            }
        });
    });

    action
}

#[derive(Clone, Copy)]
enum CaptionKind {
    Minimize,
    Maximize,
    Close,
}

fn m3_tonal_icon_button(
    ui: &mut egui::Ui,
    palette: M3Palette,
    glyph: &str,
    tooltip: &str,
    active: bool,
) -> egui::Response {
    let size = Vec2::new(32.0, 32.0);
    let (rect, response) = ui.allocate_exact_size(size, Sense::click());

    let bg = if active {
        palette.secondary_container
    } else if response.hovered() {
        palette.surface_container_high
    } else {
        palette.surface_container
    };
    let fg = if active {
        palette.on_secondary_container
    } else {
        palette.on_surface_variant
    };

    ui.painter().rect_filled(rect, Rounding::same(11.0), bg);
    ui.painter().text(
        rect.center(),
        egui::Align2::CENTER_CENTER,
        glyph,
        egui::FontId::proportional(14.0),
        fg,
    );

    response.on_hover_text(tooltip)
}

fn m3_window_caption_button(
    ui: &mut egui::Ui,
    palette: M3Palette,
    kind: CaptionKind,
    is_maximized: bool,
) -> egui::Response {
    let size = Vec2::new(32.0, 32.0);
    let (rect, response) = ui.allocate_exact_size(size, Sense::click());

    let (bg, fg, tooltip) = match kind {
        CaptionKind::Minimize => (
            if response.hovered() {
                palette.surface_container_highest
            } else {
                palette.surface_container
            },
            palette.on_surface_variant,
            "Свернуть",
        ),
        CaptionKind::Maximize => (
            if response.hovered() {
                palette.surface_container_highest
            } else {
                palette.surface_container
            },
            palette.on_surface_variant,
            if is_maximized {
                "Восстановить окно"
            } else {
                "Развернуть"
            },
        ),
        CaptionKind::Close => (
            if response.hovered() {
                palette.error_container
            } else {
                palette.surface_container
            },
            if response.hovered() {
                palette.on_error_container
            } else {
                palette.on_surface_variant
            },
            "Закрыть",
        ),
    };

    // Expressive corner radius morphing on hover
    let radius = if response.hovered() { 16.0 } else { 11.0 };
    ui.painter().rect_filled(rect, Rounding::same(radius), bg);

    let c = rect.center();
    let stroke = Stroke::new(1.5, fg);
    match kind {
        CaptionKind::Minimize => {
            ui.painter().line_segment(
                [Pos2::new(c.x - 5.0, c.y + 3.0), Pos2::new(c.x + 5.0, c.y + 3.0)],
                stroke,
            );
        }
        CaptionKind::Maximize => {
            let box_rect = Rect::from_center_size(c, Vec2::splat(9.5));
            ui.painter().rect_stroke(box_rect, Rounding::same(2.0), stroke);
        }
        CaptionKind::Close => {
            ui.painter().line_segment(
                [Pos2::new(c.x - 4.2, c.y - 4.2), Pos2::new(c.x + 4.2, c.y + 4.2)],
                stroke,
            );
            ui.painter().line_segment(
                [Pos2::new(c.x + 4.2, c.y - 4.2), Pos2::new(c.x - 4.2, c.y + 4.2)],
                stroke,
            );
        }
    }

    response.on_hover_text(tooltip)
}
