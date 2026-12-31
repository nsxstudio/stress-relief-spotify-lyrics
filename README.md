# Stress Relief • 3D Glass Lyric Player

A self-contained, mobile-first **3D frosted-glass Spotify-style karaoke lyric video generator** built in pure HTML5 Canvas, CSS, and JavaScript. No backend, no Python, and no FFmpeg required — runs and exports crisp **1080×1920 (9:16) 30fps MP4** videos directly in the browser.

[![Live Preview](https://img.shields.io/badge/LIVE_PREVIEW-f59e0b?style=for-the-badge)](https://nsxstudio.github.io/stress-relief-spotify-lyrics/)

## Features
- **3D Frosted-Glass UI:** Dynamic floating glass card with animated liquid aurora orbs, specular rim lighting, subtle anti-banding film grain, and beat-reactive motion.
- **Word-by-Word Karaoke Sync:** Smoothly scrolling lyrics with alpha-feathered top/bottom dissolve masks, active-word glow, and micro-scale pulse.
- **Built-In Tap-to-Sync Studio:** Load any `.mp3` audio file and tap on beat to lock exact word-level timestamps in seconds.
- **Split-Screen Code Mode:** Toggle a live scrolling syntax-highlighted code panel (`65%` visual / `35%` code) for developer reels.
- **Hardware MP4 Export (`WebCodecs`):** Deterministic 1080×1920 @ 30fps H.264 (`avc1`) encoding with a pure-JS MP4 muxer directly on mobile or desktop.
- **Dual Themes:** Switch between **Crimson Glass** and **Cyber Aurora**.

## Run Locally
```bash
git clone [https://github.com/nsxstudio/stress-relief-spotify-lyrics.git](https://github.com/nsxstudio/stress-relief-spotify-lyrics.git)
cd stress-relief-spotify-lyrics
npx serve .
```

## Tech Stack
- **Engine:** Vanilla HTML5, CSS3 & HTML5 Canvas 2D (2× supersampled offscreen lyric masking & procedural glass rendering)
- **Video Export:** Browser WebCodecs API (`VideoEncoder`) + pure-JS MP4 muxer

## Author
Built by **Nischay Soni** — [NSX Studio](https://nsxstudio.unaux.com) • [@nischaykrsoni.dev](https://instagram.com/nischaykrsoni.dev)
