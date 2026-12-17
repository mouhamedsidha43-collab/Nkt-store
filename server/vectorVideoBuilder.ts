import {GlobalFonts, createCanvas, type SKRSContext2D} from '@napi-rs/canvas';
import {spawn} from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

const W = 1080;
const H = 1920;
const FPS = 30;
const TOTAL_SEC = 40.0;
const TOTAL_FRAMES = Math.round(TOTAL_SEC * FPS);
const SAMPLE_RATE = 48000;

const EMERALD = '#006B3C';
const EMERALD_DARK = '#004728';
const GOLD = '#FFC400';
const RED = '#C8102E';
const BLUE = '#1D4ED8';
const WHITE = '#FFFFFF';
const INK = '#0B2418';

const CUTS = [0, 6.5, 13.0, 19.5, 26.0, 32.5, 40.0];

let fontRegistered = false;
function ensureFonts() {
  if (fontRegistered) return;
  const boldPath = '/usr/share/fonts/truetype/noto/NotoKufiArabic-Bold.ttf';
  const regPath = '/usr/share/fonts/truetype/noto/NotoKufiArabic-Regular.ttf';
  const sansPath = '/usr/share/fonts/truetype/noto/NotoSansArabic-Bold.ttf';
  if (fs.existsSync(boldPath)) {
    GlobalFonts.registerFromPath(boldPath, 'NotoKufiArabic');
  } else if (fs.existsSync(sansPath)) {
    GlobalFonts.registerFromPath(sansPath, 'NotoKufiArabic');
  }
  if (fs.existsSync(regPath)) {
    GlobalFonts.registerFromPath(regPath, 'NotoKufiArabicReg');
  }
  fontRegistered = true;
}

const clamp = (v: number, min = 0, max = 1) => Math.max(min, Math.min(max, v));
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
const easeInOut = (t: number) => {
  const x = clamp(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
};
const easeOutBack = (t: number) => {
  const x = clamp(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

function rr(
  ctx: SKRSContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawStar4(
  ctx: SKRSContext2D,
  cx: number,
  cy: number,
  size: number,
  rot: number,
  color: string,
  alpha: number
) {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  const inner = size * 0.28;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? size : inner;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCrescentStar(
  ctx: SKRSContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  // Outer bowl: bottom half of circle from right (+w, 0) through bottom (0, +w) to left (-w, 0)
  const w = radius * 0.88;
  ctx.arc(0, 0, w, 0, Math.PI, false);
  // Inner cutout arc curving from left (-w, 0) through (0, 0.52*radius) back to right (+w, 0)
  const s = radius * 0.52;
  const r2 = (w * w + s * s) / (2 * s);
  const cy2 = s - r2;
  const aLeft = Math.atan2(-cy2, -w);
  const aRight = Math.atan2(-cy2, w);
  ctx.arc(0, cy2, r2, aLeft, aRight, true);
  ctx.closePath();
  ctx.fill();

  // 5-pointed star nestled cleanly inside the crescent bowl
  const sy = -radius * 0.22;
  const sr = radius * 0.34;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? sr : sr * 0.4;
    const px = Math.cos(a) * r;
    const py = sy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawArabicText(
  ctx: SKRSContext2D,
  text: string,
  x: number,
  y: number,
  fontSize: number,
  color: string,
  align: 'center' | 'right' | 'left' = 'center',
  alpha = 1
) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  ctx.fillStyle = color;
  ctx.font = `bold ${fontSize}px NotoKufiArabic`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawScene1(ctx: SKRSContext2D, lt: number) {
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 0, W, H);

  // Subtle vector rings
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(W / 2, H * 0.56, 460, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([22, 20]);
  ctx.strokeStyle = 'rgba(0,107,60,0.14)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(W / 2, H * 0.56, 590, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Headline
  const tp = easeOutCubic(lt / 0.65);
  ctx.save();
  ctx.translate(0, (1 - tp) * -70);
  drawArabicText(ctx, 'أهلاً بك في شركة', W / 2, 235, 58, INK, 'center', tp);
  drawArabicText(ctx, 'موريتانيا للتطبيقات', W / 2, 322, 66, EMERALD_DARK, 'center', tp);
  ctx.restore();

  // Phone sliding in from bottom
  const pp = easeOutBack((lt - 0.25) / 0.85);
  const pAlpha = clamp((lt - 0.25) / 0.4);
  if (pAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = pAlpha;
    ctx.translate(W / 2, 1140 + (1 - pp) * 520);

    // Drop shadow + chassis
    ctx.fillStyle = 'rgba(11,36,24,0.28)';
    rr(ctx, -370, -585, 740, 1210, 88);
    ctx.fill();

    ctx.fillStyle = '#071910';
    rr(ctx, -375, -605, 750, 1210, 88);
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = WHITE;
    ctx.stroke();

    // Inner light screen
    ctx.fillStyle = '#F4F7F5';
    rr(ctx, -342, -572, 684, 1144, 68);
    ctx.fill();

    // Notch & mini crest
    ctx.fillStyle = '#071910';
    rr(ctx, -95, -545, 190, 26, 13);
    ctx.fill();

    drawCrescentStar(ctx, 245, -455, 22, EMERALD);
    drawArabicText(ctx, 'شركة موريتانيا للتطبيقات', -35, -455, 27, EMERALD, 'center', 1);

    const cards = [
      {label: 'تطبيقات جاهزة', bg: EMERALD, fg: WHITE, accent: GOLD, icon: 'grid'},
      {label: 'اطلب تطبيقك', bg: GOLD, fg: INK, accent: INK, icon: 'pen'},
      {label: 'تتبع حالة طلبك', bg: RED, fg: WHITE, accent: GOLD, icon: 'box'},
      {label: 'تسجيل حساب / دخول', bg: BLUE, fg: WHITE, accent: WHITE, icon: 'user'},
    ];

    cards.forEach((c, i) => {
      const start = 1.15 + i * 0.72;
      const cp = easeOutBack((lt - start) / 0.55);
      const calpha = clamp((lt - start) / 0.25);
      if (calpha <= 0) return;

      const cy = -285 + i * 218;
      ctx.save();
      ctx.translate(0, cy + (1 - clamp(cp)) * 45);
      ctx.scale(clamp(cp, 0.1, 1.12), clamp(cp, 0.1, 1.12));
      ctx.globalAlpha = calpha;

      ctx.fillStyle = c.bg;
      rr(ctx, -295, -82, 590, 164, 38);
      ctx.fill();

      drawArabicText(ctx, c.label, 235, 0, 42, c.fg, 'right', 1);

      // Clean vector icon on left
      ctx.save();
      ctx.translate(-210, 0);
      ctx.strokeStyle = c.accent;
      ctx.fillStyle = c.accent;
      ctx.lineWidth = 6;
      if (c.icon === 'grid') {
        rr(ctx, -26, -26, 22, 22, 6); ctx.fill();
        rr(ctx, 4, -26, 22, 22, 6); ctx.fill();
        rr(ctx, -26, 4, 22, 22, 6); ctx.fill();
        rr(ctx, 4, 4, 22, 22, 6); ctx.fill();
      } else if (c.icon === 'pen') {
        ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
      } else if (c.icon === 'box') {
        rr(ctx, -26, -24, 52, 48, 10); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-26, -4); ctx.lineTo(26, -4); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(0, -12, 14, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(0, 24, 24, Math.PI, 0); ctx.fill();
      }
      ctx.restore();
      ctx.restore();
    });

    ctx.restore();
  }
}

function drawScene2(ctx: SKRSContext2D, lt: number) {
  ctx.fillStyle = EMERALD;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = 'rgba(255,196,0,0.12)';
  ctx.beginPath(); ctx.arc(140, 320, 240, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.beginPath(); ctx.arc(920, 1580, 310, 0, Math.PI * 2); ctx.fill();

  const tp = easeOutCubic(lt / 0.55);
  ctx.save();
  ctx.translate(0, (1 - tp) * -60);
  drawArabicText(ctx, 'أكثر من 30 تطبيقاً جاهزاً', W / 2, 250, 58, WHITE, 'center', tp);
  ctx.restore();

  // Grid Card Container
  const gx = 95;
  const gy = 390;
  const gw = W - 190;
  const gh = 1140;
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  rr(ctx, gx, gy, gw, gh, 54);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(255,196,0,0.4)';
  ctx.stroke();

  // 30 Small App Icons (5 columns x 6 rows)
  const cols = 5;
  const pad = 42;
  const gap = 22;
  const tileSize = (gw - pad * 2 - gap * (cols - 1)) / cols;
  const startY = gy + 58;
  const iconPalette = [EMERALD, RED, BLUE, '#B45309'];
  let featuredCx = 0;
  let featuredCy = 0;

  for (let i = 0; i < 30; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const tx = gx + pad + col * (tileSize + gap) + tileSize / 2;
    const ty = startY + row * (tileSize + gap) + tileSize / 2;
    if (i === 7) {
      featuredCx = tx;
      featuredCy = ty;
    }

    const delay = 0.2 + i * 0.055;
    const p = easeOutBack((lt - delay) / 0.48);
    const alpha = clamp((lt - delay) / 0.2);
    if (alpha <= 0) continue;

    ctx.save();
    ctx.translate(tx, ty + (1 - p) * -190);
    ctx.scale(clamp(p, 0.2, 1.1), clamp(p, 0.2, 1.1));
    ctx.globalAlpha = alpha;

    ctx.fillStyle = i === 7 ? GOLD : WHITE;
    rr(ctx, -tileSize / 2, -tileSize / 2, tileSize, tileSize, 28);
    ctx.fill();
    if (i === 7) {
      ctx.lineWidth = 6;
      ctx.strokeStyle = WHITE;
      ctx.stroke();
    }

    const colr = iconPalette[i % iconPalette.length];
    ctx.strokeStyle = colr;
    ctx.fillStyle = colr;
    ctx.lineWidth = 5;
    if (i === 7) {
      // Pizza triangle icon
      ctx.fillStyle = RED;
      ctx.beginPath();
      ctx.moveTo(0, -34); ctx.lineTo(-30, 28); ctx.lineTo(30, 28);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = WHITE;
      ctx.beginPath(); ctx.arc(-4, 4, 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(10, 14, 5, 0, Math.PI * 2); ctx.fill();
    } else if (i % 4 === 0) {
      rr(ctx, -24, -20, 48, 40, 10); ctx.stroke();
    } else if (i % 4 === 1) {
      ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.stroke();
    } else if (i % 4 === 2) {
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(24, 20); ctx.lineTo(-24, 20); ctx.closePath(); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // Finger Tap & Ripple at tile #7
  const fx = featuredCx + (1 - easeInOut((lt - 2.2) / 1.0)) * 220;
  const fy = featuredCy + (1 - easeInOut((lt - 2.2) / 1.0)) * 420;
  const fAlpha = clamp((lt - 2.1) / 0.3) * (1 - clamp((lt - 4.2) / 0.25));

  if (lt >= 3.4) {
    const rp = clamp((lt - 3.4) / 0.75);
    ctx.save();
    ctx.globalAlpha = 1 - rp;
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(featuredCx, featuredCy, 35 + rp * 170, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (fAlpha > 0) {
    const tapScale = lt >= 3.35 && lt <= 3.7 ? 0.84 : 1.0;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.scale(tapScale, tapScale);
    ctx.globalAlpha = fAlpha;
    ctx.fillStyle = WHITE;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    rr(ctx, -18, 0, 36, 92, 18);
    ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(16, 65, 38, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // Opened Restaurant App Card popup
  if (lt >= 3.75) {
    const op = easeOutBack((lt - 3.75) / 0.55);
    const oa = clamp((lt - 3.75) / 0.25);
    ctx.save();
    ctx.translate(W / 2, gy + gh / 2);
    ctx.scale(clamp(op, 0.3, 1.06), clamp(op, 0.3, 1.06));
    ctx.globalAlpha = oa;

    ctx.fillStyle = WHITE;
    rr(ctx, -gw / 2 + 28, -gh / 2 + 28, gw - 56, gh - 56, 48);
    ctx.fill();

    // Pizza emblem badge
    ctx.fillStyle = '#FFF4CC';
    rr(ctx, -110, -340, 220, 220, 48);
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = GOLD;
    ctx.stroke();

    ctx.fillStyle = RED;
    ctx.beginPath();
    ctx.moveTo(0, -295); ctx.lineTo(-64, -170); ctx.lineTo(64, -170);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = GOLD;
    ctx.beginPath(); ctx.arc(-10, -210, 12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(18, -195, 10, 0, Math.PI * 2); ctx.fill();

    drawArabicText(ctx, 'تطبيق مطعم جاهز', 0, -40, 62, EMERALD, 'center', 1);
    drawArabicText(ctx, 'واجهات طلب وتوصيل باسم محلك', 0, 55, 36, '#475569', 'center', 1);

    ctx.fillStyle = EMERALD;
    rr(ctx, -290, 150, 580, 118, 30);
    ctx.fill();
    drawArabicText(ctx, '80,000 أوقية · التسليم 9 أيام', 0, 209, 40, WHITE, 'center', 1);

    ctx.restore();
  }
}

function drawScene3(ctx: SKRSContext2D, lt: number) {
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  rr(ctx, -60, 190, 320, 320, 56); ctx.fill();
  ctx.fillStyle = 'rgba(0,107,60,0.12)';
  rr(ctx, W - 260, 1420, 340, 340, 64); ctx.fill();
  ctx.restore();

  const tp = easeOutCubic(lt / 0.55);
  ctx.save();
  ctx.translate(0, (1 - tp) * -60);
  drawArabicText(ctx, 'اطلب تطبيقك الخاص', W / 2, 260, 64, INK, 'center', tp);
  ctx.restore();

  // White Form Card
  const fx = 100;
  const fy = 400;
  const fw = W - 200;
  const fh = 1080;
  ctx.fillStyle = WHITE;
  rr(ctx, fx, fy, fw, fh, 56);
  ctx.fill();

  const labels = ['الاسم', 'رقم الهاتف', 'فكرة التطبيق'];
  const texts = ['متجر الشاطئ', '38120095', 'تطبيق متجر وتوصيل سريع'];
  const starts = [0.35, 1.15, 2.05];
  const spans = [0.75, 0.75, 1.1];

  labels.forEach((lbl, idx) => {
    const fp = easeOutBack((lt - starts[idx]) / 0.45);
    const fa = clamp((lt - starts[idx]) / 0.2);
    if (fa <= 0) return;

    const by = fy + 85 + idx * 235;
    ctx.save();
    ctx.translate((1 - clamp(fp)) * 110, 0);
    ctx.globalAlpha = fa;

    ctx.fillStyle = '#F6F9F7';
    rr(ctx, fx + 55, by, fw - 110, 185, 32);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#D9E4DD';
    ctx.stroke();

    drawArabicText(ctx, lbl, fx + fw - 95, by + 48, 30, EMERALD, 'right', 1);

    const typedRatio = clamp((lt - (starts[idx] + 0.15)) / spans[idx]);
    const typed = texts[idx].slice(0, Math.floor(typedRatio * texts[idx].length));
    drawArabicText(ctx, typed, fx + fw - 95, by + 122, 38, INK, 'right', 1);
    ctx.restore();
  });

  // Send Button
  const btnScale = lt >= 3.75 && lt <= 4.15 ? 0.92 : 1.0;
  ctx.save();
  ctx.translate(W / 2, fy + 895);
  ctx.scale(btnScale, btnScale);
  ctx.fillStyle = EMERALD;
  rr(ctx, -(fw - 110) / 2, -68, fw - 110, 136, 34);
  ctx.fill();
  drawArabicText(ctx, 'إرسال', 0, 0, 48, WHITE, 'center', 1);
  ctx.restore();

  // Success Overlay with Popping Checkmark
  if (lt >= 4.1) {
    const dp = easeOutCubic((lt - 4.1) / 0.4);
    const cp = easeOutBack((lt - 4.25) / 0.5);
    ctx.save();
    ctx.globalAlpha = dp;
    ctx.fillStyle = EMERALD;
    rr(ctx, fx, fy, fw, fh, 56);
    ctx.fill();

    ctx.save();
    ctx.translate(W / 2, fy + 400);
    ctx.scale(clamp(cp, 0.2, 1.16), clamp(cp, 0.2, 1.16));
    ctx.fillStyle = GOLD;
    ctx.beginPath(); ctx.arc(0, 0, 125, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = EMERALD_DARK;
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-48, 4); ctx.lineTo(-10, 42); ctx.lineTo(54, -36);
    ctx.stroke();
    ctx.restore();

    drawArabicText(ctx, 'تم استلام فكرتك!', W / 2, fy + 640, 56, WHITE, 'center', 1);
    drawArabicText(ctx, 'تقدير السعر والمدة يظهر فوراً', W / 2, fy + 740, 36, GOLD, 'center', 1);
    ctx.restore();
  }
}

function drawScene4(ctx: SKRSContext2D, lt: number) {
  ctx.fillStyle = RED;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(255,196,0,0.22)';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(W / 2, H * 0.54, 480, 0, Math.PI * 2); ctx.stroke();

  const tp = easeOutCubic(lt / 0.55);
  ctx.save();
  ctx.translate(0, (1 - tp) * -60);
  drawArabicText(ctx, 'تابع حالة طلبك', W / 2, 260, 66, WHITE, 'center', tp);
  ctx.restore();

  const cx = 80;
  const cy = 440;
  const cw = W - 160;
  const ch = 920;
  ctx.fillStyle = WHITE;
  rr(ctx, cx, cy, cw, ch, 56);
  ctx.fill();

  // Order Code Header
  ctx.fillStyle = '#FFF6D6';
  rr(ctx, cx + 52, cy + 70, cw - 104, 130, 30);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = GOLD;
  ctx.stroke();

  drawArabicText(ctx, 'رقم الطلب المباشر', cx + cw - 92, cy + 135, 36, EMERALD, 'right', 1);
  drawArabicText(ctx, 'NKC-5140', cx + 92, cy + 135, 44, RED, 'left', 1);

  // 4-Step Progress Rail (Right -> Left in RTL)
  const progress = easeInOut((lt - 0.5) / 4.6);
  const railRight = cx + cw - 125;
  const railLeft = cx + 125;
  const railW = railRight - railLeft;
  const railY = cy + 430;

  ctx.fillStyle = '#E4EBE7';
  rr(ctx, railLeft, railY - 10, railW, 20, 10);
  ctx.fill();

  const fillW = railW * progress;
  ctx.fillStyle = EMERALD;
  rr(ctx, railRight - fillW, railY - 10, fillW, 20, 10);
  ctx.fill();

  // Moving Vector Package Box
  const pkgX = railRight - fillW;
  const bounceY = Math.abs(Math.sin(lt * 8)) * -18 * (progress < 0.99 ? 1 : 0);
  ctx.save();
  ctx.translate(pkgX, railY - 58 + bounceY);
  ctx.fillStyle = GOLD;
  rr(ctx, -48, -48, 96, 96, 20);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = EMERALD;
  ctx.fillRect(-10, -48, 20, 96);
  ctx.strokeRect(-48, -14, 96, 2);
  ctx.restore();

  const stepLabels = ['استلام', 'تصميم', 'اختبار', 'تسليم'];
  const thresholds = [0.05, 0.34, 0.66, 0.96];
  const statuses = [
    '١. تم استلام طلبك بنجاح',
    '٢. جارٍ تصميم الواجهات والهوية',
    '٣. مرحلة الاختبار والجودة',
    '٤. مكتمل وجاهز للتسليم ✓',
  ];
  let statusText = statuses[0];

  stepLabels.forEach((lbl, idx) => {
    const sx = railRight - (railW * idx) / 3;
    const done = progress >= thresholds[idx];
    if (done) statusText = statuses[idx];

    ctx.save();
    ctx.translate(sx, railY + 92);
    ctx.fillStyle = done ? EMERALD : '#DCE5DF';
    ctx.beginPath(); ctx.arc(0, 0, done ? 36 : 30, 0, Math.PI * 2); ctx.fill();
    drawArabicText(ctx, idx === 3 ? '✓' : String(idx + 1), 0, 1, 30, done ? WHITE : '#4B5E53', 'center', 1);
    drawArabicText(ctx, lbl, 0, 72, 34, done ? EMERALD : '#5E7066', 'center', 1);
    ctx.restore();
  });

  drawArabicText(ctx, statusText, W / 2, cy + 780, 38, EMERALD, 'center', 1);
}

function drawScene5(ctx: SKRSContext2D, lt: number) {
  ctx.fillStyle = WHITE;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = 'rgba(0,107,60,0.06)';
  ctx.beginPath(); ctx.arc(W - 140, 260, 220, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,196,0,0.16)';
  ctx.beginPath(); ctx.arc(160, 1620, 260, 0, Math.PI * 2); ctx.fill();

  const tp = easeOutCubic(lt / 0.55);
  ctx.save();
  ctx.translate(0, (1 - tp) * -60);
  drawArabicText(ctx, 'راسلنا على واتساب', W / 2, 270, 64, EMERALD, 'center', tp);
  ctx.restore();

  // Pulsing Green WhatsApp Button
  const pulseY = 560;
  for (let r = 0; r < 2; r++) {
    const phase = (lt * 0.95 + r * 0.5) % 1;
    ctx.save();
    ctx.globalAlpha = (1 - phase) * 0.35;
    ctx.fillStyle = EMERALD;
    rr(ctx, W / 2 - 220 * (0.85 + phase * 0.45), pulseY - 70 * (0.85 + phase * 0.45), 440 * (0.85 + phase * 0.45), 140 * (0.85 + phase * 0.45), 70);
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = EMERALD;
  rr(ctx, W / 2 - 210, pulseY - 68, 420, 136, 68);
  ctx.fill();
  drawArabicText(ctx, '38120095', W / 2 + 40, pulseY, 46, WHITE, 'center', 1);

  // Chat Icon inside pill
  ctx.save();
  ctx.translate(W / 2 - 135, pulseY);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();

  // Chat Card Box
  const bx = 95;
  const by = 780;
  const bw = W - 190;
  const bh = 680;
  ctx.fillStyle = '#F1F6F3';
  rr(ctx, bx, by, bw, bh, 50);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#DCE9E1';
  ctx.stroke();

  // Outgoing customer bubble
  const b1p = easeOutBack((lt - 0.85) / 0.5);
  const b1a = clamp((lt - 0.85) / 0.25);
  if (b1a > 0) {
    ctx.save();
    ctx.translate(bx + bw - 50, by + 165 + (1 - clamp(b1p)) * 50);
    ctx.scale(clamp(b1p, 0.7, 1.05), clamp(b1p, 0.7, 1.05));
    ctx.globalAlpha = b1a;
    ctx.fillStyle = EMERALD;
    rr(ctx, -680, -85, 680, 170, 36);
    ctx.fill();
    drawArabicText(ctx, 'السلام عليكم، أريد تطبيقاً لمشروعي!', -340, 0, 36, WHITE, 'center', 1);
    ctx.restore();
  }

  // Incoming team reply bubble
  const b2p = easeOutBack((lt - 2.65) / 0.5);
  const b2a = clamp((lt - 2.65) / 0.25);
  if (b2a > 0) {
    ctx.save();
    ctx.translate(bx + 50, by + 440 + (1 - clamp(b2p)) * 50);
    ctx.scale(clamp(b2p, 0.7, 1.05), clamp(b2p, 0.7, 1.05));
    ctx.globalAlpha = b2a;
    ctx.fillStyle = WHITE;
    rr(ctx, 0, -105, 720, 210, 36);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = GOLD;
    ctx.stroke();
    drawArabicText(ctx, 'وعليكم السلام! فريقنا جاهز', 360, -28, 36, INK, 'center', 1);
    drawArabicText(ctx, 'لتنفيذ تطبيقك فوراً ✓✓', 360, 38, 36, EMERALD, 'center', 1);
    ctx.restore();
  }
}

function drawScene6(ctx: SKRSContext2D, lt: number) {
  ctx.fillStyle = EMERALD;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(255,196,0,0.22)';
  ctx.lineWidth = 5;
  ctx.setLineDash([18, 16]);
  ctx.beginPath(); ctx.arc(W / 2, 740, 360, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);

  const cy = 740;
  const rp = easeOutCubic(lt / 1.4);

  // Outer emerald medallion + growing gold ring stroke
  ctx.save();
  ctx.translate(W / 2, cy);
  ctx.fillStyle = EMERALD_DARK;
  ctx.beginPath(); ctx.arc(0, 0, 215, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(0, 0, 215, -Math.PI / 2, -Math.PI / 2 + rp * Math.PI * 2);
  ctx.stroke();

  // Crimson symmetrical arcs
  const ap = easeOutCubic((lt - 0.35) / 1.0);
  if (ap > 0) {
    ctx.globalAlpha = ap;
    ctx.strokeStyle = RED;
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.save();
    ctx.rotate((1 - ap) * -1.4);
    ctx.beginPath(); ctx.arc(0, 0, 148, Math.PI, Math.PI * 1.5); ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.rotate((1 - ap) * 1.4);
    ctx.beginPath(); ctx.arc(0, 0, 148, 0, Math.PI * 0.5); ctx.stroke();
    ctx.restore();
  }

  // Gold crescent & star assembly
  const cp = easeOutBack((lt - 0.75) / 0.75);
  if (lt > 0.75) {
    ctx.save();
    ctx.scale(clamp(cp, 0.2, 1.1), clamp(cp, 0.2, 1.1));
    ctx.globalAlpha = clamp((lt - 0.75) / 0.35);
    drawCrescentStar(ctx, 0, 18, 118, GOLD);
    ctx.restore();
  }
  ctx.restore();

  const np = easeOutCubic((lt - 1.9) / 0.7);
  ctx.save();
  ctx.translate(0, (1 - np) * 45);
  drawArabicText(ctx, 'شركة موريتانيا للتطبيقات', W / 2, 1135, 64, WHITE, 'center', np);
  ctx.restore();

  const lp = easeOutCubic((lt - 2.35) / 0.65);
  if (lp > 0) {
    const lw = 520 * lp;
    ctx.fillStyle = GOLD;
    rr(ctx, W / 2 - lw / 2, 1215, lw, 12, 6);
    ctx.fill();
  }

  const tp = easeOutBack((lt - 2.75) / 0.7);
  const ta = clamp((lt - 2.75) / 0.35);
  ctx.save();
  ctx.translate(0, (1 - clamp(tp)) * 45);
  drawArabicText(ctx, 'تطبيقك يبدأ هنا', W / 2, 1320, 62, GOLD, 'center', ta);
  ctx.restore();
}

function drawFrame(ctx: SKRSContext2D, t: number) {
  let active = 0;
  for (let i = 0; i < 6; i++) {
    if (t >= CUTS[i]) active = i;
  }

  if (active === 0) drawScene1(ctx, t);
  else if (active === 1) drawScene2(ctx, t - 6.5);
  else if (active === 2) drawScene3(ctx, t - 13.0);
  else if (active === 3) drawScene4(ctx, t - 19.5);
  else if (active === 4) drawScene5(ctx, t - 26.0);
  else drawScene6(ctx, t - 32.5);

  // Floating magical vector sparkles
  for (let i = 0; i < 14; i++) {
    const px = ((10 + ((i * 29) % 80)) / 100) * W;
    const py = ((12 + ((i * 37) % 76)) / 100) * H;
    const phase = i * 0.7;
    const speed = 1.4 + (i % 4) * 0.35;
    const wave = (Math.sin(t * speed + phase) + 1) * 0.5;
    drawStar4(
      ctx,
      px,
      py,
      14 + wave * 18,
      t * 0.8 + phase,
      i % 2 === 0 ? WHITE : GOLD,
      0.16 + wave * 0.5
    );
  }

  // Sliding geometric wipe curtains across scene transitions
  for (let i = 1; i < 6; i++) {
    const dist = t - CUTS[i];
    if (Math.abs(dist) < 0.36) {
      const wp = (dist + 0.36) / 0.72;
      const offsetX = (1.3 - easeInOut(wp) * 2.6) * W;
      ctx.save();
      ctx.translate(offsetX, 0);
      ctx.transform(1, 0, -0.2, 1, 180, 0);
      ctx.fillStyle = RED;
      ctx.fillRect(0, 0, W * 0.24, H);
      ctx.fillStyle = GOLD;
      ctx.fillRect(W * 0.24, 0, W * 0.34, H);
      ctx.fillStyle = EMERALD;
      ctx.fillRect(W * 0.58, 0, W * 0.55, H);
      ctx.restore();
    }
  }
}

// Pure-Node 48kHz Stereo Synth Audio Track matching all 40s transitions & pops
function addNote(
  L: Float32Array,
  R: Float32Array,
  atSec: number,
  freq: number,
  durSec: number,
  vol: number,
  pan = 0
) {
  const start = Math.floor(atSec * SAMPLE_RATE);
  const len = Math.floor(durSec * SAMPLE_RATE);
  const end = Math.min(L.length, start + len);
  const gL = Math.cos(((pan + 1) * Math.PI) / 4) * 1.414 * 0.7;
  const gR = Math.sin(((pan + 1) * Math.PI) / 4) * 1.414 * 0.7;
  for (let i = start; i < end; i++) {
    const t = (i - start) / SAMPLE_RATE;
    const env = Math.min(1, t / 0.008) * Math.exp(-t * (4.2 / Math.max(0.15, durSec)));
    const s =
      Math.sin(2 * Math.PI * freq * t) * 0.78 +
      Math.sin(2 * Math.PI * freq * 2 * t) * 0.16 * Math.exp(-t * 5);
    L[i] += s * vol * env * gL;
    R[i] += s * vol * env * gR;
  }
}

function addKick(L: Float32Array, R: Float32Array, atSec: number, vol = 0.22) {
  const start = Math.floor(atSec * SAMPLE_RATE);
  const len = Math.floor(0.26 * SAMPLE_RATE);
  const end = Math.min(L.length, start + len);
  let phase = 0;
  for (let i = start; i < end; i++) {
    const t = (i - start) / SAMPLE_RATE;
    const f = 112 * Math.pow(46 / 112, Math.pow(t / 0.26, 0.5));
    phase += (2 * Math.PI * f) / SAMPLE_RATE;
    const env = Math.min(1, t / 0.005) * Math.exp(-t * 14);
    const val = Math.sin(phase) * vol * env;
    L[i] += val;
    R[i] += val;
  }
}

function addWhooshSfx(
  L: Float32Array,
  R: Float32Array,
  atSec: number,
  durSec = 0.38,
  vol = 0.14
) {
  const start = Math.floor(atSec * SAMPLE_RATE);
  const len = Math.floor(durSec * SAMPLE_RATE);
  const end = Math.min(L.length, start + len);
  let lp = 0;
  let hp = 0;
  let prev = 0;
  let seed = Math.floor(atSec * 7919) + 17;
  for (let i = start; i < end; i++) {
    const p = (i - start) / len;
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const noise = (seed / 4294967295) * 2 - 1;
    const cutoff = 0.04 + Math.sin(p * Math.PI) * 0.34;
    lp = lp + cutoff * (noise - lp);
    hp = 0.94 * (hp + lp - prev);
    prev = lp;
    const val = hp * Math.sin(p * Math.PI) * vol;
    L[i] += val;
    R[i] += val;
  }
}

function buildVectorAudioWav(outPath: string) {
  const len = Math.floor(TOTAL_SEC * SAMPLE_RATE);
  const L = new Float32Array(len);
  const R = new Float32Array(len);

  // Upbeat tech-marimba + warm Mauritanian Hijaz groove 0..39.5s
  const scale = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33];
  for (let t = 0; t < 38.5; t += 0.25) {
    const step = Math.round(t / 0.25);
    if (step % 2 === 0) addKick(L, R, t, t >= 32.5 ? 0.14 : 0.2);
    const note = scale[(step * 3 + Math.floor(step / 8)) % scale.length];
    addNote(L, R, t, note, 0.26, 0.12, step % 2 === 0 ? -0.25 : 0.25);
  }

  // Exact scene transition whooshes
  [6.32, 12.82, 19.32, 25.82, 32.32].forEach((at) => addWhooshSfx(L, R, at));

  // Scene 1: 4 card ascending pops
  [1.15, 1.87, 2.59, 3.31].forEach((at, i) =>
    addNote(L, R, at, 440 + i * 110, 0.24, 0.22)
  );
  // Scene 2: tap click + card open
  addNote(L, R, 9.9, 780, 0.22, 0.24);
  addNote(L, R, 10.25, 1046.5, 0.35, 0.22);
  // Scene 3: send press + checkmark chime
  addNote(L, R, 16.85, 660, 0.22, 0.22);
  addNote(L, R, 17.1, 987.77, 0.45, 0.25);
  // Scene 4: 4 progress step pings
  [21.6, 23.0, 24.4].forEach((at, i) =>
    addNote(L, R, at, 523.25 + i * 140, 0.25, 0.22)
  );
  // Scene 5: WhatsApp sent + reply chimes
  addNote(L, R, 26.85, 620, 0.25, 0.24);
  addNote(L, R, 28.65, 880, 0.32, 0.26);
  // Scene 6: Golden logo resolve chord
  [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) =>
    addNote(L, R, 32.5 + idx * 0.08, f, 2.8, 0.2, idx % 2 === 0 ? -0.2 : 0.2)
  );

  const dataSize = len * 4;
  const buf = Buffer.allocUnsafe(44 + dataSize);
  buf.write('RIFF', 0, 4, 'ascii');
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8, 4, 'ascii');
  buf.write('fmt ', 12, 4, 'ascii');
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SAMPLE_RATE, 24);
  buf.writeUInt32LE(SAMPLE_RATE * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36, 4, 'ascii');
  buf.writeUInt32LE(dataSize, 40);

  let pos = 44;
  for (let i = 0; i < len; i++) {
    const l = Math.tanh(L[i] * 1.15) * 0.9;
    const r = Math.tanh(R[i] * 1.15) * 0.9;
    buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(l * 32767))), pos);
    buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(r * 32767))), pos + 2);
    pos += 4;
  }
  fs.writeFileSync(outPath, buf);
}

let vectorPromise: Promise<string> | null = null;

export async function getOrCreateVectorPromoMp4(
  rootDir: string
): Promise<string> {
  const dataDir = path.join(rootDir, 'data');
  const outMp4 = path.join(dataDir, 'mauritania-apps-vector-40s.mp4');
  if (fs.existsSync(outMp4) && fs.statSync(outMp4).size > 200_000) {
    return outMp4;
  }
  if (vectorPromise) return vectorPromise;

  vectorPromise = (async () => {
    ensureFonts();
    if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, {recursive: true});

    const tmpWav = path.join(os.tmpdir(), `vector-audio-${Date.now()}.wav`);
    const tmpMp4 = path.join(dataDir, `vector-tmp-${Date.now()}.mp4`);
    buildVectorAudioWav(tmpWav);

    const canvas = createCanvas(W, H);
    const ctx = canvas.getContext('2d');

    await new Promise<void>((resolve, reject) => {
      const ff = spawn('ffmpeg', [
        '-y',
        '-f',
        'rawvideo',
        '-pix_fmt',
        'rgba',
        '-s',
        `${W}x${H}`,
        '-r',
        String(FPS),
        '-i',
        'pipe:0',
        '-i',
        tmpWav,
        '-t',
        TOTAL_SEC.toFixed(1),
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-crf',
        '20',
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'aac',
        '-b:a',
        '192k',
        '-ar',
        '48000',
        '-movflags',
        '+faststart',
        tmpMp4,
      ]);

      let stderr = '';
      ff.stderr.on('data', (d: Buffer) => {
        stderr += d.toString('utf8');
      });

      ff.on('error', reject);
      ff.on('close', (code) => {
        if (code === 0) resolve();
        else reject(new Error(`ffmpeg exited ${code}: ${stderr.slice(-500)}`));
      });

      let frame = 0;
      const writeNext = () => {
        while (frame < TOTAL_FRAMES) {
          drawFrame(ctx, frame / FPS);
          const rgba = Buffer.from(canvas.data());
          frame++;
          if (!ff.stdin.write(rgba)) {
            ff.stdin.once('drain', writeNext);
            return;
          }
        }
        ff.stdin.end();
      };
      writeNext();
    });

    try {
      fs.renameSync(tmpMp4, outMp4);
    } finally {
      try {
        if (fs.existsSync(tmpWav)) fs.unlinkSync(tmpWav);
      } catch {
        // ignore
      }
      try {
        if (fs.existsSync(tmpMp4)) fs.unlinkSync(tmpMp4);
      } catch {
        // ignore
      }
    }
    return outMp4;
  })();

  try {
    return await vectorPromise;
  } finally {
    vectorPromise = null;
  }
}
