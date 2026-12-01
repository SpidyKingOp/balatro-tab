# Balatro Tab

An unofficial, open-source New Tab browser extension for Chromium browsers (Brave, Chrome, Edge, Helium) featuring a real-time WebGL Balatro swirl shader, customizable CRT effects, a draggable Ace of Spades card, search with `!bangs`, and customizable shortcuts.

> **Disclaimer:** Unofficial fan project, not affiliated with or endorsed by LocalThunk or Playstack. Based on [shimmer-tab](https://github.com/dmitthedazed/shimmer-tab) by Dmytrii Savin (GPL-3.0).

## Features
- **Real-time WebGL Balatro Shader:** Smooth, low-power GPU shader with configurable blur, pausing automatically when tabs are hidden.
- **CRT & Curved Display:** Toggleable CRT phosphor mask, scanlines, bloom, analog noise, vignette, and borderless convex screen curvature (with advanced controls).
- **Interactive Ace of Spades Card:** Draggable card inside the logo with elastic spring physics, 3D tilt, and CRT blending.
- **Search & `!bangs`:** Darkened frosted glass search bar with `!bang` shortcuts, calculator answers, and adjustable width.
- **Shortcuts & Layout:** Drag-and-drop shortcut tiles with size slider, vertical position offset, focus mode, and hide-when-idle.

## Download & Install (Brave / Chrome)
1. Download the latest `balatro-tab-v1.0.0.zip` from the **Releases** page (or from this repo) and extract it to a folder.
2. Open `brave://extensions` (or `chrome://extensions`).
3. Enable **Developer mode** (top-right).
4. Click **Load unpacked** and select the extracted folder.

## Build from Source
```bash
npm install
npm run build
```
The built extension will be output to `dist/`.

## License
Licensed under the **GPL-3.0 License** — see [LICENSE](LICENSE).
