# M3 Mono Notepad (Rust / eframe + egui)

Минималистичный Markdown-блокнот на Rust в стиле Material 3 Expressive со шрифтом **JetBrains Mono**, поддержкой 10 тональных палитр (светлая и тёмная полярность) и собственным заголовком окна (Свернуть, Развернуть, Закрыть).

## Сборка и запуск

1. Скачайте шрифт `JetBrainsMono-Regular.ttf` и поместите его в `assets/fonts/JetBrainsMono-Regular.ttf`.
2. Раскомментируйте строку `install_jetbrains_mono(...)` в `src/main.rs`.
3. Запустите:

```bash
cargo run --release
```
