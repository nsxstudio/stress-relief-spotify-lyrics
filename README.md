# Stress Relief • 3D Glass Lyric Player

A self-contained, mobile-first **3D frosted-glass Spotify-style karaoke lyric video generator** built in pure HTML5 Canvas, CSS, and JavaScript. No backend, no Python, and no FFmpeg required — runs and exports crisp **1080×1920 (9:16) 30fps MP4** videos directly in the browser.

## Features
- **3D Frosted-Glass UI:** Dynamic floating glass card with animated liquid aurora orbs, specular rim lighting, subtle anti-banding film grain, and beat-reactive motion.
- **Word-by-Word Karaoke Sync:** Smoothly scrolling lyrics with alpha-feathered top/bottom dissolve masks, active-word glow, and micro-scale pulse.
- **Built-In Tap-to-Sync Studio:** Load any `.mp3` audio file and tap on beat to lock exact word-level timestamps in seconds.
- **Split-Screen Code Mode:** Toggle a live scrolling syntax-highlighted code panel (`65%` visual / `35%` code) for developer reels.
- **Hardware MP4 Export (`WebCodecs`):** Deterministic 1080×1920 @ 30fps H.264 (`avc1`) encoding with a pure-JS MP4 muxer directly on mobile or desktop.
- **Dual Themes:** Switch between **Crimson Glass** and **Cyber Aurora**.

## Quick Start
1. Clone or download the repository:
   ```bash
   git clone [https://github.com/nsxstudio/stress-relief-spotify-lyrics.git](https://github.com/nsxstudio/stress-relief-spotify-lyrics.git)
   ```
2. Open `index.html` in any modern browser (Chrome, Edge, Safari, or HopWeb on Android).
3. Tap **MP3** to load your audio clip.
4. *(Optional)* Tap **Sync** to re-time words, **Theme** to switch palettes, or **Code** to enable the split-screen view.
5. Tap **Save MP4** to render and download `stress-relief-spotify-lyrics.mp4`.

## Tech Stack
- **HTML5 Canvas 2D** (2× supersampled offscreen lyric masking & procedural glass rendering)
- **WebCodecs API (`VideoEncoder`)** + custom pure-JavaScript MP4 muxer
- **Vanilla CSS3** (Glassmorphic floating mobile controls)

## Author
Built by **Nischay Soni** — [NSX Studio](https://nsxstudio.unaux.com) • [@nischaykrsoni.dev](https://instagram.com/nischaykrsoni.dev)
