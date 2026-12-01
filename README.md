# Balatro Tab

A Balatro-inspired New Tab extension for Chromium-based browsers (Brave, Chrome, Helium, etc.) featuring a real-time WebGL Balatro swirl shader, customizable CRT screen effects, and an interactive draggable Ace of Spades card.

## Features

- **Balatro WebGL Background:** Real-time swirling shader with optional **Blur** and low-power/visibility-aware GPU rendering.
- **Customizable CRT Effect (Advanced):** Phosphor shadow mask, aperture grille & horizontal scanlines, bloom/halation, analog noise, vignette, **CRT on top of blur**, and borderless **Curved CRT display**.
- **Interactive Ace of Spades Card:** Centered inside the `BALATRO` title logo with 3D hover tilt, dynamic shadow, and elastic spring drag-and-fling physics, plus **Blend card into CRT** support.
- **Search & Bangs:** Quick search bar with custom width, dark frosted glass, `!bang` shortcuts with autocomplete, and inline math/unit calculator.
- **Shortcuts & Widgets:** Customizable shortcuts with adjustable tile size, clock & weather bar, Focus Mode, horizontal alignment, vertical position offset, and JSON backup/restore.

## Build & Load Unpacked

```bash
npm install
npm run build
```

1. Open `brave://extensions` or `chrome://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked** and select the generated `dist` folder.

## Credits & License

- Built upon [shimmer-tab](https://github.com/dmitthedazed/shimmer-tab) by Dmytrii Savin (GPL-3.0).
- Original Balatro background shader by [localthunk](https://www.playbalatro.com/).
- Licensed under the [GNU General Public License v3.0](LICENSE).
