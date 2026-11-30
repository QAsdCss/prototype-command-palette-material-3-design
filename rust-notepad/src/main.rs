mod markdown;
mod theme;
mod window_chrome;

use eframe::egui::{self, Align, Layout, RichText, Rounding, ScrollArea, TextEdit, Vec2, ViewportBuilder};
use theme::{apply_m3_visuals, install_jetbrains_mono, palette_for, M3Seed};
use window_chrome::{render_m3_titlebar, WindowAction};

#[derive(Clone, Copy, PartialEq, Eq)]
enum ViewMode {
    Write,
    Split,
    Preview,
}

#[derive(Clone, serde::Serialize, serde::Deserialize)]
struct Note {
    id: usize,
    title: String,
    content: String,
}

struct M3NotepadApp {
    notes: Vec<Note>,
    active_idx: usize,
    dark_mode: bool,
    seed: M3Seed,
    view_mode: ViewMode,
    show_sidebar: bool,
    show_settings: bool,
    font_size: f32,
}

impl Default for M3NotepadApp {
    fn default() -> Self {
        Self {
            notes: vec![Note {
                id: 1,
                title: "Заметка.md".to_owned(),
                content: "# Минималистичный блокнот\n\nШрифт **JetBrains Mono** и система тонов **Material 3 Expressive**.\n\n- [x] Поддержка Markdown\n- [x] 10 тональных палитр и светлая/тёмная тема\n- [x] Кнопки окна: Свернуть, Развернуть, Закрыть\n\n```rust\nfn main() {\n    println!(\"Material 3 Expressive\");\n}\n```\n"
                    .to_owned(),
            }],
            active_idx: 0,
            dark_mode: false,
            seed: M3Seed::Baseline,
            view_mode: ViewMode::Split,
            show_sidebar: true,
            show_settings: false,
            font_size: 14.0,
        }
    }
}

impl eframe::App for M3NotepadApp {
    fn clear_color(&self, _visuals: &egui::Visuals) -> [f32; 4] {
        egui::Rgba::TRANSPARENT.to_array()
    }

    fn update(&mut self, ctx: &egui::Context, _frame: &mut eframe::Frame) {
        let palette = palette_for(self.seed, self.dark_mode);
        apply_m3_visuals(ctx, palette, self.dark_mode);

        let is_maximized = ctx.input(|i| i.viewport().maximized.unwrap_or(false));
        let active_title = self
            .notes
            .get(self.active_idx)
            .map(|n| n.title.as_str())
            .unwrap_or("Блокнот");

        let outer_rounding = if is_maximized {
            Rounding::ZERO
        } else {
            Rounding::same(20.0)
        };

        egui::CentralPanel::default()
            .frame(
                egui::Frame::none()
                    .fill(palette.surface)
                    .rounding(outer_rounding)
                    .stroke(egui::Stroke::new(1.0, palette.outline_variant)),
            )
            .show(ctx, |ui| {
                // Custom M3 Expressive Window Chrome (Свернуть / Развернуть / Закрыть)
                match render_m3_titlebar(
                    ui,
                    ctx,
                    palette,
                    active_title,
                    is_maximized,
                    self.show_settings,
                ) {
                    WindowAction::ToggleSettings => self.show_settings = !self.show_settings,
                    WindowAction::ToggleSidebar => self.show_sidebar = !self.show_sidebar,
                    WindowAction::None => {}
                }

                // Minimalist Workspace Toolbar
                ui.add_space(8.0);
                ui.horizontal(|ui| {
                    ui.add_space(14.0);
                    for (mode, label) in [
                        (ViewMode::Write, "Редактор"),
                        (ViewMode::Split, "Сплит"),
                        (ViewMode::Preview, "Просмотр"),
                    ] {
                        let selected = self.view_mode == mode;
                        let btn = egui::Button::new(
                            RichText::new(label).size(12.0).color(if selected {
                                palette.on_secondary_container
                            } else {
                                palette.on_surface_variant
                            }),
                        )
                        .fill(if selected {
                            palette.secondary_container
                        } else {
                            palette.surface_container
                        })
                        .rounding(Rounding::same(12.0));
                        if ui.add(btn).clicked() {
                            self.view_mode = mode;
                        }
                    }

                    ui.with_layout(Layout::right_to_left(Align::Center), |ui| {
                        ui.add_space(14.0);
                        if let Some(note) = self.notes.get(self.active_idx) {
                            let words = note.content.split_whitespace().count();
                            let chars = note.content.chars().count();
                            ui.label(
                                RichText::new(format!("{words} слов · {chars} симв."))
                                    .size(11.5)
                                    .color(palette.on_surface_variant),
                            );
                        }
                    });
                });
                ui.add_space(8.0);

                // Main Content Area
                ui.horizontal(|ui| {
                    // Optional Notes Sidebar
                    if self.show_sidebar {
                        ui.add_space(12.0);
                        egui::Frame::none()
                            .fill(palette.surface_container_low)
                            .rounding(Rounding::same(18.0))
                            .inner_margin(egui::Margin::same(10.0))
                            .show(ui, |ui| {
                                ui.set_width(210.0);
                                ui.set_min_height(ui.available_height() - 14.0);
                                if ui
                                    .add(
                                        egui::Button::new(
                                            RichText::new("+ Новая заметка")
                                                .size(12.0)
                                                .color(palette.on_primary),
                                        )
                                        .fill(palette.primary)
                                        .rounding(Rounding::same(12.0))
                                        .min_size(Vec2::new(ui.available_width(), 34.0)),
                                    )
                                    .clicked()
                                {
                                    let id = self.notes.len() + 1;
                                    self.notes.push(Note {
                                        id,
                                        title: format!("Заметка-{id}.md"),
                                        content: format!("# Заметка {id}\n\n"),
                                    });
                                    self.active_idx = self.notes.len() - 1;
                                }
                                ui.add_space(8.0);
                                for (idx, note) in self.notes.iter().enumerate() {
                                    let active = idx == self.active_idx;
                                    let btn = egui::Button::new(
                                        RichText::new(&note.title).size(12.0).color(if active {
                                            palette.on_secondary_container
                                        } else {
                                            palette.on_surface
                                        }),
                                    )
                                    .fill(if active {
                                        palette.secondary_container
                                    } else {
                                        palette.surface_container_lowest
                                    })
                                    .rounding(Rounding::same(12.0))
                                    .min_size(Vec2::new(ui.available_width(), 32.0));
                                    if ui.add(btn).clicked() {
                                        self.active_idx = idx;
                                    }
                                    ui.add_space(3.0);
                                }
                            });
                    }

                    // Editor & Markdown Preview
                    let avail = ui.available_size() - Vec2::new(if self.show_settings { 290.0 } else { 14.0 }, 14.0);
                    if let Some(note) = self.notes.get_mut(self.active_idx) {
                        ui.allocate_ui(avail, |ui| {
                            ui.columns(if self.view_mode == ViewMode::Split { 2 } else { 1 }, |cols| {
                                if self.view_mode != ViewMode::Preview {
                                    egui::Frame::none()
                                        .fill(palette.surface_container_lowest)
                                        .rounding(Rounding::same(18.0))
                                        .inner_margin(egui::Margin::same(14.0))
                                        .show(&mut cols[0], |ui| {
                                            ScrollArea::vertical().show(ui, |ui| {
                                                ui.add_sized(
                                                    ui.available_size(),
                                                    TextEdit::multiline(&mut note.content)
                                                        .frame(false)
                                                        .font(egui::FontId::monospace(self.font_size)),
                                                );
                                            });
                                        });
                                }

                                if self.view_mode != ViewMode::Write {
                                    let col_idx = if self.view_mode == ViewMode::Split { 1 } else { 0 };
                                    egui::Frame::none()
                                        .fill(palette.surface_container_low)
                                        .rounding(Rounding::same(18.0))
                                        .inner_margin(egui::Margin::same(16.0))
                                        .show(&mut cols[col_idx], |ui| {
                                            ScrollArea::vertical().show(ui, |ui| {
                                                markdown::render_markdown_preview(
                                                    ui,
                                                    &note.content,
                                                    palette,
                                                    self.font_size,
                                                );
                                            });
                                        });
                                }
                            });
                        });
                    }

                    // M3 Settings Drawer (Палитра и полярность)
                    if self.show_settings {
                        egui::Frame::none()
                            .fill(palette.surface_container_low)
                            .rounding(Rounding::same(18.0))
                            .inner_margin(egui::Margin::same(14.0))
                            .show(ui, |ui| {
                                ui.set_width(256.0);
                                ui.label(
                                    RichText::new("Палитра и полярность")
                                        .size(13.0)
                                        .strong()
                                        .color(palette.on_surface),
                                );
                                ui.add_space(8.0);
                                ui.horizontal(|ui| {
                                    for (dark, label) in [(false, "Светлая"), (true, "Тёмная")] {
                                        let active = self.dark_mode == dark;
                                        if ui
                                            .add(
                                                egui::Button::new(RichText::new(label).size(12.0))
                                                    .fill(if active {
                                                        palette.secondary_container
                                                    } else {
                                                        palette.surface_container
                                                    })
                                                    .rounding(Rounding::same(12.0)),
                                            )
                                            .clicked()
                                        {
                                            self.dark_mode = dark;
                                        }
                                    }
                                });
                                ui.add_space(10.0);
                                egui::Grid::new("m3_seed_grid").num_columns(2).spacing([6.0, 6.0]).show(ui, |ui| {
                                    for (i, seed) in M3Seed::ALL.iter().enumerate() {
                                        let active = self.seed == *seed;
                                        if ui
                                            .add(
                                                egui::Button::new(RichText::new(seed.label_ru()).size(11.5))
                                                    .fill(if active {
                                                        palette.secondary_container
                                                    } else {
                                                        palette.surface_container_lowest
                                                    })
                                                    .rounding(Rounding::same(12.0))
                                                    .min_size(Vec2::new(118.0, 32.0)),
                                            )
                                            .clicked()
                                        {
                                            self.seed = *seed;
                                        }
                                        if i % 2 == 1 {
                                            ui.end_row();
                                        }
                                    }
                                });
                            });
                    }
                });
            });
    }
}

fn main() -> eframe::Result<()> {
    let options = eframe::NativeOptions {
        viewport: ViewportBuilder::default()
            .with_inner_size([1120.0, 740.0])
            .with_min_inner_size([720.0, 480.0])
            .with_decorations(false)
            .with_transparent(true),
        ..Default::default()
    };

    eframe::run_native(
        "M3 Mono Notepad",
        options,
        Box::new(|cc| {
            // Place JetBrainsMono-Regular.ttf in rust-notepad/assets/fonts/ before compiling
            // install_jetbrains_mono(&cc.egui_ctx, include_bytes!("../assets/fonts/JetBrainsMono-Regular.ttf"));
            let _ = install_jetbrains_mono;
            Ok(Box::new(M3NotepadApp::default()))
        }),
    )
}
