'use strict';
(() => {
const $ = id => document.getElementById(id);
const canvas = $('stage'), ctx = canvas.getContext('2d', { alpha: false });
const audio = $('audio'), body = document.body;

const DURATION = 20.0;
const DROP_TIME = 7.45;
const SONG_TITLE = 'Stress Relief';
const SONG_ARTIST = 'late night drive home';
const LYRIC_SS = 2; // 2x supersampling for razor-sharp tilted text

const THEMES = [
  { name: 'Crimson Glass', bg: '#050308', orb1: '#ff2a6d', orb2: '#7b2cbf', orb3: '#ff8a5b', glow: '#ff6b98' },
  { name: 'Cyber Aurora',  bg: '#03070d', orb1: '#00d4ff', orb2: '#6c2bd9', orb3: '#00ffa3', glow: '#7ce8ff' }
];

let lines = [
  {
    sync: true, start: 1.55, end: 6.90,
    words: [
      { text: "It's",       start: 1.55, end: 1.88 },
      { text: "stress",     start: 1.88, end: 2.38 },
      { text: "relief",     start: 2.38, end: 3.45 },
      { text: "from",       start: 3.55, end: 3.95 },
      { text: "everything", start: 3.95, end: 6.85 }
    ]
  },
  {
    sync: true, start: 7.45, end: 10.60,
    words: [
      { text: "Tell",   start: 7.45, end: 8.15 },
      { text: "me,",    start: 8.15, end: 8.80 },
      { text: "tell",   start: 8.85, end: 9.22 },
      { text: "me",     start: 9.22, end: 9.55 },
      { text: "you",    start: 9.55, end: 9.88 },
      { text: "love",   start: 9.88, end: 10.25 },
      { text: "me",     start: 10.25, end: 10.60 }
    ]
  },
  {
    sync: true, start: 10.68, end: 13.70,
    words: [
      { text: "Come",   start: 10.68, end: 11.30 },
      { text: "back,",  start: 11.30, end: 11.95 },
      { text: "come",   start: 12.00, end: 12.38 },
      { text: "back",   start: 12.38, end: 12.70 },
      { text: "to",     start: 12.70, end: 12.98 },
      { text: "haunt",  start: 12.98, end: 13.35 },
      { text: "me",     start: 13.35, end: 13.70 }
    ]
  },
  {
    sync: true, start: 13.78, end: 17.30,
    words: [
      { text: "Won't",  start: 13.78, end: 14.38 },
      { text: "you,",   start: 14.38, end: 15.05 },
      { text: "won't",  start: 15.10, end: 15.48 },
      { text: "you",    start: 15.48, end: 15.80 },
      { text: "let",    start: 15.80, end: 16.18 },
      { text: "me",     start: 16.18, end: 16.70 },
      { text: "be",     start: 16.70, end: 17.30 }
    ]
  },
  {
    sync: true, start: 17.55, end: 19.95,
    words: [
      { text: "myself", start: 17.55, end: 19.95 }
    ]
  },
  {
    sync: false, start: 21.0, end: 26.0,
    words: "I was holding on, but you didn't see my shots, baby".split(' ').map(text => ({ text, start: 21.0, end: 26.0 }))
  },
  {
    sync: false, start: 27.0, end: 32.0,
    words: "All the times that I couldn't speak my thoughts, well maybe".split(' ').map(text => ({ text, start: 27.0, end: 32.0 }))
  },
  {
    sync: false, start: 33.0, end: 36.5,
    words: "What I wanted, please don't feel so bad".split(' ').map(text => ({ text, start: 33.0, end: 36.5 }))
  },
  {
    sync: false, start: 37.0, end: 40.5,
    words: "In love with a ghost, please don't come back".split(' ').map(text => ({ text, start: 37.0, end: 40.5 }))
  }
];

const stars = Array.from({ length: 54 }, (_, i) => ({
  x: (i * 137.5) % 1080,
  y: (i * 223.1) % 1920,
  r: 1.3 + (i % 4) * 0.9,
  sp: 18 + (i % 6) * 8,
  ph: i * 1.7
}));

// Fine anti-banding film grain tile (prevents H.264 macroblocking in dark areas)
const grainCanvas = document.createElement('canvas');
grainCanvas.width = grainCanvas.height = 128;
const gx = grainCanvas.getContext('2d');
const gImg = gx.createImageData(128, 128);
for (let i = 0; i < gImg.data.length; i += 4) {
  const v = (Math.random() * 255) | 0;
  gImg.data[i] = gImg.data[i + 1] = gImg.data[i + 2] = v;
  gImg.data[i + 3] = 9;
}
gx.putImageData(gImg, 0, 0);

// 2x supersampled offscreen layer for crisp feathered lyrics
const lyricCanvas = document.createElement('canvas');
const lctx = lyricCanvas.getContext('2d');

let T = 0, playing = true, saving = false, scrubbing = false;
let themeIdx = 0, showCodePanel = false, audioLoaded = false;
let last = performance.now(), syncMode = false, syncFlat = [], syncIdx = 0;
let scrollY = 0;

function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('on'), 2200);
}

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function layoutCardLines(c, maxW) {
  c.font = '700 46px system-ui, -apple-system, sans-serif';
  return lines.map(line => {
    const rows = [[]];
    let rowW = 0;
    const space = c.measureText(' ').width;
    for (const w of line.words) {
      const ww = c.measureText(w.text).width;
      if (rows[rows.length - 1].length && rowW + space + ww > maxW) {
        rows.push([]);
        rowW = 0;
      }
      rows[rows.length - 1].push({ ...w, w: ww });
      rowW += (rows[rows.length - 1].length > 1 ? space : 0) + ww;
    }
    return { ...line, rows, space };
  });
}

function drawOrb(c, x, y, r, color, alpha) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.save();
  c.globalAlpha = alpha;
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function drawScene(c, W, H, t) {
  const th = THEMES[themeIdx];
  const scale = W / 1080;
  c.save();
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.scale(scale, scale);
  const vh = H / scale;

  const dropMix = Math.min(1, Math.max(0, (t - DROP_TIME) / 0.35));
  const beat = dropMix * Math.pow(0.5 + 0.5 * Math.sin((t - DROP_TIME) * 10.6), 4);

  // 1. Deep obsidian backdrop + moving liquid aurora orbs
  c.fillStyle = th.bg;
  c.fillRect(0, 0, 1080, vh);

  const ox1 = 540 + Math.sin(t * 0.55) * 340;
  const oy1 = vh * 0.36 + Math.cos(t * 0.42) * 260;
  const ox2 = 540 + Math.cos(t * 0.48) * 360;
  const oy2 = vh * 0.64 + Math.sin(t * 0.62) * 240;
  const ox3 = 540 + Math.sin(t * 0.8 + 2) * 260;
  const oy3 = vh * 0.50 + Math.cos(t * 0.7 + 1) * 300;

  drawOrb(c, ox1, oy1, 520 + beat * 90, th.orb1, 0.58 + beat * 0.25);
  drawOrb(c, ox2, oy2, 560 + beat * 70, th.orb2, 0.54 + beat * 0.20);
  drawOrb(c, ox3, oy3, 420 + beat * 80, th.orb3, 0.34 + dropMix * 0.22);

  // Subtle dither over background so H.264 preserves smooth gradients
  const pat = c.createPattern(grainCanvas, 'repeat');
  if (pat) {
    c.fillStyle = pat;
    c.fillRect(0, 0, 1080, vh);
  }

  // 2. Floating bokeh light particles
  for (const s of stars) {
    const py = (s.y - t * (s.sp + dropMix * 26) + vh * 2) % vh;
    const px = s.x + Math.sin(t * 0.9 + s.ph) * 24;
    const a = 0.16 + 0.28 * (0.5 + 0.5 * Math.sin(t * 2.2 + s.ph));
    c.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
    c.beginPath();
    c.arc(px, py, s.r * (1 + beat * 0.35), 0, Math.PI * 2);
    c.fill();
  }

  // 3. Dynamic 3D Floating Frosted Glass Card
  const cardW = 910, cardH = showCodePanel ? 920 : 1140;
  const floatX = Math.sin(t * 0.7) * 22;
  const floatY = Math.cos(t * 0.9) * 18 - dropMix * 12;
  const camZoom = 0.95 + dropMix * 0.065 + beat * 0.018 + Math.sin(t * 0.45) * 0.015;
  const tilt = -0.045 * Math.cos(t * 0.5) + Math.sin(t * 0.85) * 0.032;
  const skewX = 0.038 * Math.sin(t * 0.62);
  const skewY = 0.018 * Math.cos(t * 0.54);

  c.save();
  c.translate(540 + floatX, vh * 0.5 + floatY);
  c.rotate(tilt);
  c.transform(camZoom, skewY, skewX, camZoom, 0, 0);

  // Outer shadow
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.8)';
  c.shadowBlur = 90;
  c.shadowOffsetY = 44;
  roundRect(c, -cardW / 2, -cardH / 2, cardW, cardH, 46);
  c.fillStyle = 'rgba(18, 16, 26, 0.50)';
  c.fill();
  c.restore();

  // Clip inside frosted glass card
  c.save();
  roundRect(c, -cardW / 2, -cardH / 2, cardW, cardH, 46);
  c.clip();

  // Internal glass refraction
  drawOrb(c, (ox1 - 540) * 0.55, (oy1 - vh * 0.5) * 0.55, 480, th.orb1, 0.26 + beat * 0.14);
  drawOrb(c, (ox2 - 540) * 0.55, (oy2 - vh * 0.5) * 0.55, 480, th.orb2, 0.24);

  // Frosted diagonal glass sheen
  const glassGrad = c.createLinearGradient(-cardW / 2, -cardH / 2, cardW / 2, cardH / 2);
  glassGrad.addColorStop(0, 'rgba(255,255,255,0.18)');
  glassGrad.addColorStop(0.35, 'rgba(255,255,255,0.05)');
  glassGrad.addColorStop(0.65, 'rgba(255,255,255,0.01)');
  glassGrad.addColorStop(1, 'rgba(255,255,255,0.10)');
  c.fillStyle = glassGrad;
  c.fillRect(-cardW / 2, -cardH / 2, cardW, cardH);

  if (pat) {
    c.fillStyle = pat;
    c.fillRect(-cardW / 2, -cardH / 2, cardW, cardH);
  }

  // Animated glass specular sweep
  const sweepX = ((t * 210) % (cardW * 2.4)) - cardW * 1.2;
  const sweep = c.createLinearGradient(sweepX - 180, -cardH / 2, sweepX + 180, cardH / 2);
  sweep.addColorStop(0, 'rgba(255,255,255,0)');
  sweep.addColorStop(0.5, 'rgba(255,255,255,0.08)');
  sweep.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = sweep;
  c.fillRect(-cardW / 2, -cardH / 2, cardW, cardH);

  // Header
  const pad = 56, topY = -cardH / 2 + 52;
  const artG = c.createLinearGradient(-cardW / 2 + pad, topY, -cardW / 2 + pad + 86, topY + 86);
  artG.addColorStop(0, th.orb1);
  artG.addColorStop(1, th.orb2);
  roundRect(c, -cardW / 2 + pad, topY, 86, 86, 18);
  c.fillStyle = artG;
  c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.38)';
  c.lineWidth = 2;
  c.stroke();

  c.fillStyle = '#ffffff';
  c.font = '700 32px system-ui, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('♪', -cardW / 2 + pad + 43, topY + 44);

  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  c.fillStyle = '#ffffff';
  c.font = '700 34px system-ui, -apple-system, sans-serif';
  c.fillText(SONG_TITLE, -cardW / 2 + pad + 108, topY + 38);
  c.fillStyle = 'rgba(255,255,255,0.78)';
  c.font = '500 23px system-ui, -apple-system, sans-serif';
  c.fillText(SONG_ARTIST, -cardW / 2 + pad + 108, topY + 70);

  const bx = cardW / 2 - pad - 24, by = topY + 42;
  for (let b = 0; b < 5; b++) {
    const bh = 10 + (12 + dropMix * 20) * (0.5 + 0.5 * Math.sin(t * (7 + b * 1.7) + b));
    c.fillStyle = th.glow;
    roundRect(c, bx - 98 + b * 11, by - bh / 2, 5, bh, 3);
    c.fill();
  }

  c.fillStyle = '#1DB954';
  c.beginPath();
  c.arc(bx, by, 24, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#061a0d';
  c.lineWidth = 3.2;
  c.lineCap = 'round';
  for (let k = -1; k <= 1; k++) {
    c.beginPath();
    c.arc(bx, by + 10 + k * 7, 16 - k * 2.5, Math.PI * 1.28, Math.PI * 1.72);
    c.stroke();
  }

  c.fillStyle = 'rgba(255,255,255,0.14)';
  c.fillRect(-cardW / 2 + pad, topY + 114, cardW - pad * 2, 1.5);

  // 4. 2x Supersampled Feathered Word-by-Word Karaoke Lyrics
  const lyricTop = topY + 128;
  const lyricH = cardH - 270;
  const lw = cardW * LYRIC_SS, lh = lyricH * LYRIC_SS;
  if (lyricCanvas.width !== lw || lyricCanvas.height !== lh) {
    lyricCanvas.width = lw;
    lyricCanvas.height = lh;
  }
  lctx.setTransform(LYRIC_SS, 0, 0, LYRIC_SS, 0, 0);
  lctx.clearRect(0, 0, cardW, lyricH);

  const laid = layoutCardLines(lctx, cardW - pad * 2);
  let activeIdx = 0;
  for (let i = 0; i < laid.length; i++) {
    if (t >= laid[i].start - 0.18) activeIdx = i;
  }

  const lineHeights = laid.map(l => l.rows.length * 64 + 46);
  const targetScroll = lineHeights.slice(0, activeIdx).reduce((a, b) => a + b, 0) + (laid[activeIdx].rows.length * 64) / 2;
  scrollY += (targetScroll - scrollY) * (saving ? 0.22 : 0.12);

  let y = lyricH * 0.42 - scrollY;
  lctx.font = '700 46px system-ui, -apple-system, sans-serif';
  lctx.textAlign = 'left';
  lctx.textBaseline = 'middle';

  laid.forEach((line, li) => {
    const dist = Math.abs(li - activeIdx);
    const lineAlpha = dist === 0 ? 1 : dist === 1 ? 0.54 : dist === 2 ? 0.34 : 0.20;

    for (const row of line.rows) {
      let x = pad;
      for (const word of row) {
        const isCurrent = line.sync && t >= word.start && t <= word.end + 0.14;
        const isSpoken = line.sync && t > word.end + 0.14;

        lctx.save();
        if (isCurrent) {
          const prog = Math.min(1, (t - word.start) / Math.max(0.15, word.end - word.start));
          const pop = 1 + 0.065 * Math.sin(prog * Math.PI);
          lctx.shadowColor = th.glow;
          lctx.shadowBlur = 28;
          lctx.fillStyle = '#ffffff';
          lctx.translate(x + word.w / 2, y);
          lctx.scale(pop, pop);
          lctx.fillText(word.text, -word.w / 2, 0);
        } else if (isSpoken) {
          lctx.fillStyle = `rgba(255,255,255,${(lineAlpha * 0.94).toFixed(3)})`;
          lctx.fillText(word.text, x, y);
        } else {
          lctx.fillStyle = `rgba(255,255,255,${(lineAlpha * 0.42).toFixed(3)})`;
          lctx.fillText(word.text, x, y);
        }
        lctx.restore();
        x += word.w + line.space;
      }
      y += 64;
    }
    y += 46;
  });

  // Smooth top & bottom alpha dissolve mask
  lctx.save();
  lctx.globalCompositeOperation = 'destination-in';
  const mask = lctx.createLinearGradient(0, 0, 0, lyricH);
  mask.addColorStop(0.00, 'rgba(0,0,0,0)');
  mask.addColorStop(0.16, 'rgba(0,0,0,1)');
  mask.addColorStop(0.80, 'rgba(0,0,0,1)');
  mask.addColorStop(1.00, 'rgba(0,0,0,0)');
  lctx.fillStyle = mask;
  lctx.fillRect(0, 0, cardW, lyricH);
  lctx.restore();

  c.drawImage(lyricCanvas, 0, 0, lw, lh, -cardW / 2, lyricTop, cardW, lyricH);

  // Bottom glowing progress bar
  const barY = cardH / 2 - 52, barW = cardW - pad * 2;
  c.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(c, -barW / 2, barY, barW, 6, 3);
  c.fill();
  const progG = c.createLinearGradient(-barW / 2, 0, barW / 2, 0);
  progG.addColorStop(0, th.orb1);
  progG.addColorStop(1, '#ffffff');
  c.fillStyle = progG;
  roundRect(c, -barW / 2, barY, barW * Math.min(1, t / DURATION), 6, 3);
  c.fill();

  c.restore(); // end card clip

  // Crisp specular glass rim border
  roundRect(c, -cardW / 2, -cardH / 2, cardW, cardH, 46);
  const rim = c.createLinearGradient(-cardW / 2, -cardH / 2, cardW / 2, cardH / 2);
  rim.addColorStop(0, 'rgba(255,255,255,0.55)');
  rim.addColorStop(0.5, 'rgba(255,255,255,0.14)');
  rim.addColorStop(1, 'rgba(255,255,255,0.36)');
  c.strokeStyle = rim;
  c.lineWidth = 2.5;
  c.stroke();

  c.restore(); // end card transform
  c.restore(); // end scale
}

function getCodeSource() {
  return (drawScene.toString() + '\n\n' + layoutCardLines.toString());
}
function renderCodePanel() {
  const esc = getCodeSource().replace(/&/g, '&amp;').replace(/</g, '&lt;');
  $('code').innerHTML = esc.replace(/\b(const|let|for|if|else|return|of|function)\b|\b(\d*\.?\d+)\b/g, (m, k) => k ? `<b>${m}</b>` : `<i>${m}</i>`);
}
renderCodePanel();

function syncAudioToT() {
  if (!audioLoaded) return;
  if (Math.abs(audio.currentTime - T) > 0.12) audio.currentTime = T;
}

canvas.onclick = () => {
  if (syncMode || saving) return;
  playing = !playing;
  if (audioLoaded) {
    if (playing) { syncAudioToT(); audio.play().catch(() => {}); }
    else audio.pause();
  }
  toast(playing ? 'Playing' : 'Paused');
};

$('mp3Input').onchange = e => {
  const file = e.target.files[0];
  if (!file) return;
  audio.src = URL.createObjectURL(file);
  audioLoaded = true;
  playing = true;
  T = 0; scrollY = 0;
  audio.currentTime = 0;
  audio.play().catch(() => {});
  toast('MP3 Loaded!');
};

$('themeBtn').onclick = () => {
  themeIdx = (themeIdx + 1) % THEMES.length;
  toast(THEMES[themeIdx].name);
};

$('codeBtn').onclick = () => {
  showCodePanel = !showCodePanel;
  body.classList.toggle('code', showCodePanel);
  $('codeBtn').classList.toggle('on', showCodePanel);
};

$('hideBtn').onclick = () => body.classList.add('hidden');
$('pill').onclick = () => body.classList.remove('hidden');

const bar = $('scrub');
const scrubTo = e => {
  const r = bar.getBoundingClientRect();
  T = Math.min(DURATION - 0.01, Math.max(0, (e.clientX - r.left) / r.width * DURATION));
  syncAudioToT();
};
bar.onpointerdown = e => { bar.setPointerCapture(e.pointerId); scrubbing = true; scrubTo(e); };
bar.onpointermove = e => { if (scrubbing) scrubTo(e); };
bar.onpointerup = bar.onpointercancel = () => scrubbing = false;

$('syncBtn').onclick = () => {
  syncMode = true;
  syncFlat = [];
  lines.forEach((l, li) => {
    if (l.sync) l.words.forEach((w, wi) => syncFlat.push({ li, wi, text: w.text }));
  });
  syncIdx = 0;
  T = 0; scrollY = 0;
  playing = true;
  if (audioLoaded) { audio.currentTime = 0; audio.play().catch(() => {}); }
  $('syncWord').textContent = `Next: "${syncFlat[0].text}"`;
  $('syncOverlay').classList.add('on');
};

$('tapBtn').onclick = () => {
  if (!syncMode || syncIdx >= syncFlat.length) return;
  const cur = syncFlat[syncIdx];
  const wordObj = lines[cur.li].words[cur.wi];
  wordObj.start = T;
  if (syncIdx > 0) {
    const prev = syncFlat[syncIdx - 1];
    lines[prev.li].words[prev.wi].end = Math.max(lines[prev.li].words[prev.wi].start + 0.12, T);
  }
  if (cur.wi === 0) lines[cur.li].start = T;
  wordObj.end = Math.min(DURATION, T + 0.45);
  syncIdx++;
  if (syncIdx < syncFlat.length) {
    $('syncWord').textContent = `Next: "${syncFlat[syncIdx].text}"`;
  } else {
    $('syncOverlay').classList.remove('on');
    syncMode = false;
    toast('Lyrics Synced!');
  }
};

$('syncDone').onclick = () => {
  $('syncOverlay').classList.remove('on');
  syncMode = false;
};

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  if (!saving) {
    if (playing && !scrubbing) {
      if (audioLoaded && !audio.paused) {
        T = audio.currentTime;
        if (T >= DURATION || T < 0) { T = 0; audio.currentTime = 0; scrollY = 0; }
      } else {
        T = (T + dt) % DURATION;
        if (T < dt) scrollY = 0;
      }
    }
    // Full native screen DPR (up to 3x) for crisp mobile preview
    const dpr = Math.min(devicePixelRatio || 1, 3);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    drawScene(ctx, w, h, T);
    $('fill').style.width = (T / DURATION * 100) + '%';
    if (showCodePanel) {
      const c = $('code');
      c.scrollTop = (T / DURATION) * (c.scrollHeight - c.clientHeight);
    }
  }
  requestAnimationFrame(frame);
}

function mp4(samples, description) {
  const join = parts => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out; };
  const u32 = (...v) => { const d = new DataView(new ArrayBuffer(v.length * 4)); v.forEach((n, i) => d.setUint32(i * 4, n >>> 0)); return new Uint8Array(d.buffer); };
  const u16 = (...v) => new Uint8Array(v.flatMap(n => [n >> 8 & 255, n & 255]));
  const str = t => new TextEncoder().encode(t);
  const box = (type, ...parts) => { const data = join(parts); return join([u32(data.length + 8), str(type), data]); };
  const full = (type, flags, ...parts) => box(type, u32(flags), ...parts);
  const count = samples.length, length = count * 1000, matrix = u32(65536, 0, 0, 0, 65536, 0, 0, 0, 1073741824);
  const keys = samples.flatMap((s, i) => s.key ? [i + 1] : []);
  const shifts = samples.flatMap((s, i) => [1, Math.round(s.time * 0.03) - i * 1000]);
  const ftyp = box('ftyp', str('isom'), u32(512), str('isomiso2avc1mp41'));
  const avc1 = box('avc1', u16(0, 0, 0, 1), new Uint8Array(16), u16(1080, 1920), u32(0x480000, 0x480000, 0), u16(1), new Uint8Array(32), u16(24, 65535), box('avcC', description));
  const moov = offset => box('moov',
    full('mvhd', 0, u32(0, 0, 30000, length, 65536), u16(256, 0), u32(0, 0), matrix, u32(0, 0, 0, 0, 0, 0, 2)),
    box('trak',
      full('tkhd', 7, u32(0, 0, 1, 0, length, 0, 0), u16(0, 0, 0, 0), matrix, u32(1080 * 65536, 1920 * 65536)),
      box('mdia',
        full('mdhd', 0, u32(0, 0, 30000, length), u16(0x55c4, 0)),
        full('hdlr', 0, u32(0), str('vide'), u32(0, 0, 0), str('Video\0')),
        box('minf',
          full('vmhd', 1, u32(0, 0)),
          box('dinf', full('dref', 0, u32(1), full('url ', 1))),
          box('stbl',
            full('stsd', 0, u32(1), avc1),
            full('stts', 0, u32(1, count, 1000)),
            full('ctts', 0x01000000, u32(count, ...shifts)),
            full('stss', 0, u32(keys.length, ...keys)),
            full('stsc', 0, u32(1, 1, count, 1)),
            full('stsz', 0, u32(0, count, ...samples.map(s => s.data.length))),
            full('stco', 0, u32(1, offset)))))));
  const head = moov(ftyp.length + moov(0).length + 8);
  const total = samples.reduce((n, s) => n + s.data.length, 8);
  return new Blob([ftyp, head, u32(total), str('mdat'), ...samples.map(s => s.data)], { type: 'video/mp4' });
}

function buildCodeLines(x) {
  x.font = '18px monospace';
  return getCodeSource().split('\n').flatMap(line => line.match(/.{1,62}/g) || ['']).map(line => {
    let left = 18;
    return line.split(/(\b(?:const|let|for|if|else|return|of|function)\b|\b\d*\.?\d+\b)/).map(text => {
      const part = { text, left, color: /^(const|let|for|if|else|return|of|function)$/.test(text) ? '#ff6b98' : /^\d*\.?\d+$/.test(text) ? '#7ce8ff' : '#dfd4e2' };
      left += x.measureText(text).width;
      return part;
    });
  });
}

function composeExport(x, t, H, codeLines) {
  drawScene(x, 1080, H, t);
  x.save();
  x.scale(1.5, 1.5);
  x.font = 'italic 700 30px system-ui, sans-serif';
  x.textAlign = 'right';
  x.fillStyle = 'rgba(255,255,255,0.28)';
  x.fillText('NSX', 696, H / 1.5 - 24);
  if (codeLines) {
    x.fillStyle = '#06050a';
    x.fillRect(0, 832, 720, 448);
    x.save();
    x.beginPath();
    x.rect(0, 834, 720, 446);
    x.clip();
    x.font = '18px monospace';
    x.textAlign = 'left';
    const top = 862 - (t / DURATION) * Math.max(0, codeLines.length * 28 - 420);
    for (let i = Math.max(0, ((820 - top) / 28) | 0); i < codeLines.length && top + i * 28 < 1300; i++) {
      for (const part of codeLines[i]) {
        x.fillStyle = part.color;
        x.fillText(part.text, part.left, top + i * 28);
      }
    }
    x.restore();
    x.fillStyle = 'rgba(255,255,255,0.16)';
    x.fillRect(0, 832, 720, 2);
  }
  x.restore();
}

async function exportMP4() {
  if (!window.VideoEncoder) return toast('Browser does not support MP4 export');
  const btn = $('saveBtn');
  btn.disabled = true;
  const base = { width: 1080, height: 1920, framerate: 30, bitrate: 20_000_000, latencyMode: 'quality', avc: { format: 'avc' } };
  let config;
  search: for (const extra of [{ bitrateMode: 'constant' }, {}]) {
    for (const codec of ['avc1.64002a', 'avc1.4d002a', 'avc1.42002a']) {
      const c = { ...base, ...extra, codec };
      try { if ((await VideoEncoder.isConfigSupported(c)).supported) { config = c; break search; } } catch {}
    }
  }
  if (!config) { btn.disabled = false; return toast('Codec not supported'); }

  const out = document.createElement('canvas');
  out.width = 1080; out.height = 1920;
  const ox = out.getContext('2d', { alpha: false });
  const H = showCodePanel ? 1248 : 1920;
  const cLines = showCodePanel ? buildCodeLines(ox) : null;
  const totalFrames = Math.round(DURATION * 30);
  const samples = [];
  let encoder, description, failure;
  const savedT = T;
  saving = true;
  if (audioLoaded) audio.pause();
  body.classList.add('saving');
  scrollY = 0;

  try {
    encoder = new VideoEncoder({
      output: (chunk, meta) => {
        if (meta?.decoderConfig?.description) {
          const d = meta.decoderConfig.description;
          description = new Uint8Array(ArrayBuffer.isView(d) ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d.slice(0));
        }
        const data = new Uint8Array(chunk.byteLength);
        chunk.copyTo(data);
        samples.push({ data, key: chunk.type === 'key', time: chunk.timestamp });
      },
      error: e => failure = e
    });
    encoder.configure(config);
    for (let i = 0; i < totalFrames; i++) {
      if (failure) throw failure;
      const t = i / 30;
      composeExport(ox, t, H, cLines);
      const vf = new VideoFrame(out, { timestamp: Math.round(i * 1e6 / 30), duration: Math.round(1e6 / 30) });
      encoder.encode(vf, { keyFrame: i % 15 === 0 });
      vf.close();
      btn.textContent = Math.round((i / totalFrames) * 100) + '%';
      do await new Promise(r => setTimeout(r, 0)); while (encoder.encodeQueueSize > 4 && !failure);
    }
    await encoder.flush();
    if (failure || !description) throw failure || new Error('Export failed');
    const blob = mp4(samples, description);
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'stress-relief-spotify-lyrics.mp4';
    body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    toast(`Saved ${(blob.size / 1048576).toFixed(1)} MB${config.bitrateMode ? ' (CBR)' : ''}`);
  } catch (err) {
    console.error(err);
    toast('Could not export MP4');
  }
  if (encoder && encoder.state !== 'closed') encoder.close();
  T = savedT; saving = false; last = performance.now();
  body.classList.remove('saving');
  btn.textContent = 'Save MP4';
  btn.disabled = false;
}

$('saveBtn').onclick = exportMP4;
requestAnimationFrame(frame);
})();
