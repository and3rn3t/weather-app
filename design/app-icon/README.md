# App icon

![All variants](preview-sheet.png)

All platform icons are generated from one parametric SVG in [`icon.mjs`](icon.mjs):
a sun behind a frosted-glass rain cloud on a blue-to-violet sky.

| Output | Where |
|---|---|
| iOS light / dark / tinted (1024², single-size) | `weather/Assets.xcassets/AppIcon.appiconset` |
| Widget extension (same three) | `Andernet Weather Widget/Assets.xcassets/AppIcon.appiconset` |
| Android legacy `ic_launcher` / `ic_launcher_round` | `android-app/app/src/main/res/mipmap-*` |
| Android adaptive layers + themed (monochrome) | `mipmap-*/ic_launcher_{background,foreground,monochrome}.png`, wired in `mipmap-anydpi-v26/` |

## Regenerate

```bash
NODE_PATH=$(npm root -g) node design/app-icon/icon.mjs
```

Requires Playwright + Chromium installed globally (`npm i -g playwright && npx playwright install chromium`).
Edit colours in `PALETTES`, geometry in `CLOUD` / `SUN` / `FRAME`.
