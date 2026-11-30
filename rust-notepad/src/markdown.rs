use eframe::egui::{self, RichText, Rounding, Stroke};
use pulldown_cmark::{Event, HeadingLevel, Options, Parser, Tag, TagEnd};

use crate::theme::M3Palette;

/// Renders Markdown using pulldown-cmark inside an egui ScrollArea
/// styled strictly with Material 3 Expressive surface and text roles.
pub fn render_markdown_preview(ui: &mut egui::Ui, markdown: &str, palette: M3Palette, font_size: f32) {
    let mut opts = Options::empty();
    opts.insert(Options::ENABLE_STRIKETHROUGH);
    opts.insert(Options::ENABLE_TASKLISTS);
    opts.insert(Options::ENABLE_TABLES);

    let parser = Parser::new_ext(markdown, opts);

    let mut heading_level: Option<HeadingLevel> = None;
    let mut in_bold = false;
    let mut in_italic = false;
    let mut in_strike = false;
    let mut in_blockquote = false;
    let mut in_code_block = false;
    let mut code_buffer = String::new();
    let mut list_depth: usize = 0;
    let mut current_line = String::new();

    let flush_line = |ui: &mut egui::Ui,
                      text: &mut String,
                      heading: Option<HeadingLevel>,
                      bold: bool,
                      italic: bool,
                      strike: bool,
                      blockquote: bool| {
        if text.is_empty() {
            return;
        }
        let size = match heading {
            Some(HeadingLevel::H1) => font_size * 1.65,
            Some(HeadingLevel::H2) => font_size * 1.38,
            Some(HeadingLevel::H3) => font_size * 1.18,
            Some(_) => font_size * 1.05,
            None => font_size,
        };
        let mut rt = RichText::new(std::mem::take(text))
            .size(size)
            .color(if blockquote {
                palette.on_surface_variant
            } else {
                palette.on_surface
            });
        if heading.is_some() || bold {
            rt = rt.strong();
        }
        if italic {
            rt = rt.italics();
        }
        if strike {
            rt = rt.strikethrough();
        }

        if blockquote {
            egui::Frame::none()
                .fill(palette.surface_container)
                .stroke(Stroke::new(1.0, palette.outline_variant))
                .rounding(Rounding::same(12.0))
                .inner_margin(egui::Margin::symmetric(12.0, 8.0))
                .show(ui, |ui| {
                    ui.label(rt);
                });
        } else {
            ui.label(rt);
        }
        ui.add_space(4.0);
    };

    for event in parser {
        match event {
            Event::Start(tag) => match tag {
                Tag::Heading { level, .. } => heading_level = Some(level),
                Tag::Strong => in_bold = true,
                Tag::Emphasis => in_italic = true,
                Tag::Strikethrough => in_strike = true,
                Tag::BlockQuote(_) => in_blockquote = true,
                Tag::CodeBlock(_) => {
                    in_code_block = true;
                    code_buffer.clear();
                }
                Tag::List(_) => list_depth += 1,
                Tag::Item => {
                    let indent = "  ".repeat(list_depth.saturating_sub(1));
                    current_line.push_str(&format!("{indent}• "));
                }
                _ => {}
            },
            Event::End(tag_end) => match tag_end {
                TagEnd::Heading(_) => {
                    flush_line(
                        ui,
                        &mut current_line,
                        heading_level,
                        in_bold,
                        in_italic,
                        in_strike,
                        in_blockquote,
                    );
                    heading_level = None;
                    ui.add_space(4.0);
                }
                TagEnd::Paragraph | TagEnd::Item => {
                    flush_line(
                        ui,
                        &mut current_line,
                        heading_level,
                        in_bold,
                        in_italic,
                        in_strike,
                        in_blockquote,
                    );
                }
                TagEnd::Strong => in_bold = false,
                TagEnd::Emphasis => in_italic = false,
                TagEnd::Strikethrough => in_strike = false,
                TagEnd::BlockQuote(_) => in_blockquote = false,
                TagEnd::CodeBlock => {
                    in_code_block = false;
                    egui::Frame::none()
                        .fill(palette.surface_container_highest)
                        .rounding(Rounding::same(14.0))
                        .inner_margin(egui::Margin::same(12.0))
                        .show(ui, |ui| {
                            ui.label(
                                RichText::new(code_buffer.trim_end())
                                    .size(font_size * 0.92)
                                    .color(palette.on_surface),
                            );
                        });
                    ui.add_space(6.0);
                }
                TagEnd::List(_) => {
                    list_depth = list_depth.saturating_sub(1);
                    ui.add_space(4.0);
                }
                _ => {}
            },
            Event::Text(t) => {
                if in_code_block {
                    code_buffer.push_str(&t);
                } else {
                    current_line.push_str(&t);
                }
            }
            Event::Code(code) => {
                current_line.push('`');
                current_line.push_str(&code);
                current_line.push('`');
            }
            Event::TaskListMarker(checked) => {
                current_line.push_str(if checked { "[x] " } else { "[ ] " });
            }
            Event::SoftBreak => current_line.push(' '),
            Event::HardBreak => {
                flush_line(
                    ui,
                    &mut current_line,
                    heading_level,
                    in_bold,
                    in_italic,
                    in_strike,
                    in_blockquote,
                );
            }
            Event::Rule => {
                ui.add_space(6.0);
                ui.separator();
                ui.add_space(6.0);
            }
            _ => {}
        }
    }

    flush_line(
        ui,
        &mut current_line,
        heading_level,
        in_bold,
        in_italic,
        in_strike,
        in_blockquote,
    );
}
