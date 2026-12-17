import {GlobalFonts, createCanvas, type SKRSContext2D} from '@napi-rs/canvas';
import {spawn} from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

const W = 1080;
const H = 1920;
const FPS = 30;
const TOTAL_SEC = 30.0;
const TOTAL_FRAMES = Math.round(TOTAL_SEC * FPS);
const SAMPLE_RATE = 48000;

const EMERALD = '#006233';
const EMERALD_DARK = '#003D1F';
const OBSIDIAN = '#04170E';
const GOLD = '#FFC400';
const GOLD_SOFT = '#FFE066';
const RED = '#D01C1F';
const BLUE = '#1D4ED8';
const WHITE = '#FFFFFF';
const CANVAS_LIGHT = '#F5F8F6';
const INK = '#0A1D13';

// 5 kinetic scenes across 30s
const CUTS = [0, 5.5, 12.0, 18.5, 24.0, 30.0];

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
const easeInOutCubic = (t: number) => {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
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
  const w = radius * 0.88;
  ctx.arc(0, 0, w, 0, Math.PI, false);
  const s = radius * 0.52;
  const r2 = (w * w + s * s) / (2 * s);
  const cy2 = s - r2;
  const aLeft = Math.atan2(-cy2, -w);
  const aRight = Math.atan2(-cy2, w);
  ctx.arc(0, cy2, r2, aLeft, aRight, true);
  ctx.closePath();
  ctx.fill();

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

function drawTricolorRibbon(ctx: SKRSContext2D, y: number, h: number, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  ctx.fillStyle = RED;
  ctx.fillRect(0, y, W * 0.18, h);
  ctx.fillStyle = EMERALD;
  ctx.fillRect(W * 0.18, y, W * 0.27, h);
  ctx.fillStyle = GOLD;
  ctx.fillRect(W * 0.45, y, W * 0.1, h);
  ctx.fillStyle = EMERALD;
  ctx.fillRect(W * 0.55, y, W * 0.27, h);
  ctx.fillStyle = RED;
  ctx.fillRect(W * 0.82, y, W * 0.18, h);
  ctx.restore();
}

// Scene 1 (0..5.5s): Obsidian Emerald Kinetic Intro + Flag Emblem + Rising Store Phone
function drawScene1(ctx: SKRSContext2D, lt: number) {
  ctx.fillStyle = OBSIDIAN;
  ctx.fillRect(0, 0, W, H);

  // Architectural geometric arcs
  const ringP = easeOutCubic(lt / 1.2);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,196,0,0.18)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(W / 2, 1180, 480 * ringP, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(0,98,51,0.45)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(W / 2, 1180, 620 * ringP, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  drawTricolorRibbon(ctx, 0, 14, easeOutCubic(lt / 0.5));

  // Top emblem
  const badgeP = easeOutBack(lt / 0.7);
  ctx.save();
  ctx.translate(W / 2, 170);
  ctx.scale(badgeP, badgeP);
  ctx.fillStyle = EMERALD;
  rr(ctx, -64, -64, 128, 128, 32);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = GOLD;
  ctx.stroke();
  drawCrescentStar(ctx, 0, 10, 42, GOLD);
  ctx.restore();

  const hP = easeOutCubic((lt - 0.25) / 0.65);
  ctx.save();
  ctx.translate(0, (1 - hP) * -45);
  drawArabicText(ctx, 'مشروعك يستحق تطبيقاً باسمك', W / 2, 345, 58, GOLD, 'center', hP);
  drawArabicText(ctx, 'شركة موريتانيا للتطبيقات', W / 2, 438, 66, WHITE, 'center', hP);
  ctx.restore();

  // Rising Smartphone
  const phoneP = easeOutBack((lt - 0.55) / 0.9);
  const phoneAlpha = clamp((lt - 0.55) / 0.35);
  if (phoneAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = phoneAlpha;
    ctx.translate(W / 2, 1230 + (1 - phoneP) * 520);

    ctx.fillStyle = '#072215';
    rr(ctx, -370, -560, 740, 1150, 86);
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = GOLD;
    ctx.stroke();

    ctx.fillStyle = CANVAS_LIGHT;
    rr(ctx, -340, -530, 680, 1090, 66);
    ctx.fill();

    // Notch
    ctx.fillStyle = '#072215';
    rr(ctx, -90, -505, 180, 26, 13);
    ctx.fill();

    // Mini store header
    drawCrescentStar(ctx, 235, -420, 22, EMERALD);
    drawArabicText(ctx, 'المتجر الموريتاني الرسمي', -30, -420, 30, INK, 'center', 1);

    const cards = [
      {title: 'تطبيقات جاهزة', sub: '30 تطبيقاً للتشغيل الفوري', bg: EMERALD, fg: WHITE},
      {title: 'صمّم فكرتك الخاصة', sub: 'تسعير ومدة تسليم لحظية', bg: GOLD, fg: INK},
      {title: 'تتبع تنفيذ طلبك', sub: 'متابعة مباشرة خطوة بخطوة', bg: RED, fg: WHITE},
      {title: 'دعم واتساب مباشر', sub: 'فريقنا معك دائماً', bg: BLUE, fg: WHITE},
    ];

    cards.forEach((c, idx) => {
      const cp = easeOutBack((lt - (1.2 + idx * 0.55)) / 0.5);
      const ca = clamp((lt - (1.2 + idx * 0.55)) / 0.25);
      if (ca <= 0) return;
      const cy = -245 + idx * 212;
      ctx.save();
      ctx.translate(0, cy + (1 - clamp(cp)) * 40);
      ctx.scale(clamp(cp, 0.1, 1.06), clamp(cp, 0.1, 1.06));
      ctx.globalAlpha = ca;
      ctx.fillStyle = c.bg;
      rr(ctx, -292, -82, 584, 168, 36);
      ctx.fill();
      drawArabicText(ctx, c.title, 240, -20, 40, c.fg, 'right', 1);
      drawArabicText(ctx, c.sub, 240, 34, 24, c.fg, 'right', 0.88);
      ctx.restore();
    });

    ctx.restore();
  }
}

// Scene 2 (5.5..12.0s): Gold Canvas — 30 Ready Apps Grid Cascade + Tap & Spotlight
function drawScene2(ctx: SKRSContext2D, lt: number) {
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 0, W, H);

  drawTricolorRibbon(ctx, 0, 14, 1);

  const hp = easeOutCubic(lt / 0.6);
  drawArabicText(ctx, 'أكثر من 30 تطبيقاً جاهزاً', W / 2, 225, 64, INK, 'center', hp);
  drawArabicText(ctx, 'تعمل باسم محلك وشعارك في أيام', W / 2, 315, 38, EMERALD_DARK, 'center', hp);

  const tiles = [
    {label: 'متجر', color: EMERALD},
    {label: 'مطعم', color: RED},
    {label: 'صيدلية', color: '#047857'},
    {label: 'توصيل', color: BLUE},
    {label: 'عقار', color: '#7C2D12'},
    {label: 'سيارات', color: '#1E3A8A'},
    {label: 'عيادة', color: '#0F766E'},
    {label: 'مدرسة', color: '#6D28D9'},
    {label: 'فندق', color: '#991B1B'},
    {label: 'سفر', color: '#0369A1'},
    {label: 'ملابس', color: '#BE185D'},
    {label: 'صالون', color: '#4338CA'},
  ];

  const cols = 3;
  const tileW = 285;
  const tileH = 225;
  const gapX = 32;
  const gapY = 32;
  const startX = W / 2 - (cols * tileW + (cols - 1) * gapX) / 2;
  const startY = 440;

  const tapTime = 3.1;
  const selectedIndex = 1; // "مطعم"
  const expandP = easeOutBack((lt - (tapTime + 0.35)) / 0.65);

  tiles.forEach((tile, i) => {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const delay = 0.25 + i * 0.12;
    const p = easeOutBack((lt - delay) / 0.45);
    const alpha = clamp((lt - delay) / 0.2);
    if (alpha <= 0) return;

    const fadeOthers = i !== selectedIndex ? 1 - clamp(expandP) * 0.72 : 1;
    const x = startX + col * (tileW + gapX);
    const y = startY + row * (tileH + gapY);

    ctx.save();
    ctx.globalAlpha = alpha * fadeOthers;
    ctx.translate(x + tileW / 2, y + tileH / 2 + (1 - clamp(p)) * 70);
    ctx.scale(clamp(p, 0.2, 1.06), clamp(p, 0.2, 1.06));

    ctx.fillStyle = WHITE;
    rr(ctx, -tileW / 2, -tileH / 2, tileW, tileH, 38);
    ctx.fill();

    // Crisp vector icon badge inside tile
    ctx.fillStyle = tile.color;
    rr(ctx, -46, -72, 92, 92, 26);
    ctx.fill();
    drawCrescentStar(ctx, 0, -24, 24, GOLD_SOFT);

    drawArabicText(ctx, tile.label, 0, 62, 36, INK, 'center', 1);
    ctx.restore();
  });

  // Tap pulse ring
  if (lt > tapTime - 0.1 && lt < tapTime + 0.9) {
    const tp = clamp((lt - tapTime) / 0.7);
    const tx = startX + 1 * (tileW + gapX) + tileW / 2;
    const ty = startY + tileH / 2;
    ctx.save();
    ctx.strokeStyle = EMERALD_DARK;
    ctx.lineWidth = 8;
    ctx.globalAlpha = 1 - tp;
    ctx.beginPath();
    ctx.arc(tx, ty, 35 + tp * 140, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Spotlight Expanded App Card
  if (expandP > 0.02) {
    ctx.save();
    ctx.globalAlpha = clamp(expandP);
    ctx.translate(W / 2, 1595 + (1 - clamp(expandP)) * 90);
    ctx.fillStyle = OBSIDIAN;
    rr(ctx, -430, -140, 860, 280, 44);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = WHITE;
    ctx.stroke();

    ctx.fillStyle = RED;
    rr(ctx, 225, -80, 150, 160, 34);
    ctx.fill();
    drawCrescentStar(ctx, 300, 4, 42, GOLD);

    drawArabicText(ctx, 'تطبيق مطعم جاهز', 180, -35, 44, WHITE, 'right', 1);
    drawArabicText(ctx, 'قائمة طلبات + توصيل + إشعارات فورية', 180, 25, 28, GOLD_SOFT, 'right', 1);
    drawArabicText(ctx, 'التسليم خلال 3 أيام', 180, 80, 30, '#86EFAC', 'right', 1);
    ctx.restore();
  }
}

// Scene 3 (12.0..18.5s): Clean Light Surface — Custom Idea Instant Quote & Stamp
function drawScene3(ctx: SKRSContext2D, lt: number) {
  ctx.fillStyle = CANVAS_LIGHT;
  ctx.fillRect(0, 0, W, H);

  drawTricolorRibbon(ctx, 0, 14, 1);

  const hp = easeOutCubic(lt / 0.55);
  drawArabicText(ctx, 'عندك فكرة خاصة؟', W / 2, 220, 64, INK, 'center', hp);
  drawArabicText(ctx, 'اكتبها واعرف السعر والمدة فوراً', W / 2, 315, 42, EMERALD, 'center', hp);

  const cardP = easeOutBack((lt - 0.3) / 0.7);
  ctx.save();
  ctx.translate(W / 2, 1080 + (1 - clamp(cardP)) * 120);
  ctx.globalAlpha = clamp(cardP);

  // Main Clean Form Card
  ctx.fillStyle = WHITE;
  rr(ctx, -445, -590, 890, 1180, 52);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#D4E2DA';
  ctx.stroke();

  drawArabicText(ctx, 'فكرة تطبيقك', 385, -490, 36, EMERALD, 'right', 1);

  // Textarea simulation
  ctx.fillStyle = '#F8FAFC';
  rr(ctx, -385, -420, 770, 270, 28);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = EMERALD;
  ctx.stroke();

  const fullIdea = 'تطبيق متجر إلكتروني مع توصيل سريع ودفع بالواتساب';
  const charCount = Math.floor(clamp((lt - 0.8) / 2.0) * fullIdea.length);
  const shownIdea = fullIdea.slice(0, charCount);
  if (shownIdea.length > 0) {
    drawArabicText(ctx, shownIdea.slice(0, 28), 345, -320, 34, INK, 'right', 1);
    if (shownIdea.length > 28) {
      drawArabicText(ctx, shownIdea.slice(28), 345, -250, 34, INK, 'right', 1);
    }
  }

  // Instant Quote Output
  const quoteP = easeOutBack((lt - 3.0) / 0.65);
  if (quoteP > 0.01) {
    ctx.save();
    ctx.globalAlpha = clamp(quoteP);
    ctx.translate(0, (1 - clamp(quoteP)) * 45);

    ctx.fillStyle = '#ECFDF5';
    rr(ctx, -385, -90, 370, 250, 30);
    ctx.fill();
    drawArabicText(ctx, 'السعر المقدر', -200, -30, 28, EMERALD, 'center', 1);
    drawArabicText(ctx, '75,000 أوقية', -200, 48, 44, EMERALD_DARK, 'center', 1);

    ctx.fillStyle = '#FFFBEB';
    rr(ctx, 15, -90, 370, 250, 30);
    ctx.fill();
    drawArabicText(ctx, 'مدة التسليم', 200, -30, 28, '#92400E', 'center', 1);
    drawArabicText(ctx, '7 أيام فقط', 200, 48, 44, INK, 'center', 1);
    ctx.restore();
  }

  // Red Order Button + Stamp Check
  const btnP = easeOutBack((lt - 3.7) / 0.5);
  if (btnP > 0.01) {
    const press = lt > 4.6 && lt < 4.9 ? 0.94 : 1;
    ctx.save();
    ctx.scale(press, press);
    ctx.fillStyle = RED;
    rr(ctx, -385, 225, 770, 130, 34);
    ctx.fill();
    drawArabicText(ctx, 'اعتماد وإرسال الطلب الآن', 0, 290, 40, WHITE, 'center', 1);
    ctx.restore();
  }

  const checkP = easeOutBack((lt - 4.9) / 0.5);
  if (checkP > 0.01) {
    ctx.save();
    ctx.translate(0, 465);
    ctx.scale(clamp(checkP, 0.2, 1.08), clamp(checkP, 0.2, 1.08));
    ctx.fillStyle = EMERALD;
    rr(ctx, -290, -58, 580, 116, 58);
    ctx.fill();
    drawArabicText(ctx, 'تم تسجيل الطلب وحفظ رقم المتابعة ✓', 0, 0, 32, WHITE, 'center', 1);
    ctx.restore();
  }

  ctx.restore();
}

// Scene 4 (18.5..24.0s): Royal Emerald — White 1%->100% Install Bar + Live NKC Tracking + WhatsApp
function drawScene4(ctx: SKRSContext2D, lt: number) {
  ctx.fillStyle = EMERALD;
  ctx.fillRect(0, 0, W, H);

  drawTricolorRibbon(ctx, 0, 14, 1);

  const hp = easeOutCubic(lt / 0.55);
  drawArabicText(ctx, 'تثبيت فوري ومتابعة مباشرة', W / 2, 220, 62, WHITE, 'center', hp);
  drawArabicText(ctx, 'تطبيق كامل على هاتفك بدون متصفح', W / 2, 315, 38, GOLD, 'center', hp);

  // Card 1: White 1% -> 100% Progress Bar showcase
  const p1 = easeOutBack((lt - 0.35) / 0.6);
  const pct = Math.max(1, Math.min(100, Math.round(easeInOutCubic((lt - 0.5) / 2.5) * 99 + 1)));
  ctx.save();
  ctx.globalAlpha = clamp(p1);
  ctx.translate(W / 2, 650);

  ctx.fillStyle = EMERALD_DARK;
  rr(ctx, -445, -180, 890, 360, 44);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.stroke();

  drawArabicText(ctx, 'جاري تثبيت التطبيق على الهاتف', 385, -95, 36, WHITE, 'right', 1);
  drawArabicText(ctx, `${pct}%`, -385, -95, 52, GOLD, 'left', 1);

  // White Progress Track & Crisp White 1..100 Bar
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  rr(ctx, -385, -10, 770, 44, 22);
  ctx.fill();
  ctx.fillStyle = WHITE;
  rr(ctx, -379, -4, Math.max(32, (758 * pct) / 100), 32, 16);
  ctx.fill();

  drawArabicText(
    ctx,
    pct >= 100 ? 'تم تثبيت التطبيق الكامل بنجاح ✓' : '1%  —————  100%',
    0,
    98,
    30,
    pct >= 100 ? '#86EFAC' : 'rgba(255,255,255,0.8)',
    'center',
    1
  );
  ctx.restore();

  // Card 2: Live Order Tracking NKC-2026
  const p2 = easeOutBack((lt - 1.5) / 0.65);
  if (p2 > 0.01) {
    ctx.save();
    ctx.globalAlpha = clamp(p2);
    ctx.translate(W / 2, 1120 + (1 - clamp(p2)) * 60);
    ctx.fillStyle = WHITE;
    rr(ctx, -445, -180, 890, 360, 44);
    ctx.fill();

    drawArabicText(ctx, 'تتبع حالة الطلب · NKC-2026', 385, -100, 36, INK, 'right', 1);
    const steps = ['استلام', 'تصميم', 'اختبار', 'تسليم ✓'];
    const activeStep = Math.floor(clamp((lt - 1.8) / 2.4) * 3.99);
    steps.forEach((st, idx) => {
      const sx = 290 - idx * 195;
      const done = idx <= activeStep;
      ctx.fillStyle = done ? EMERALD : '#E2E8F0';
      rr(ctx, sx - 76, -20, 152, 92, 24);
      ctx.fill();
      drawArabicText(ctx, st, sx, 26, 28, done ? WHITE : '#475569', 'center', 1);
    });
    ctx.restore();
  }

  // Card 3: WhatsApp Instant Bubble
  const p3 = easeOutBack((lt - 3.1) / 0.65);
  if (p3 > 0.01) {
    ctx.save();
    ctx.globalAlpha = clamp(p3);
    ctx.translate(W / 2, 1550 + (1 - clamp(p3)) * 70);
    ctx.fillStyle = WHITE;
    rr(ctx, -445, -145, 890, 290, 44);
    ctx.fill();

    ctx.fillStyle = '#16A34A';
    rr(ctx, 255, -75, 130, 150, 32);
    ctx.fill();
    drawArabicText(ctx, 'WA', 320, 0, 40, WHITE, 'center', 1);

    drawArabicText(ctx, 'تواصل مباشر على واتساب', 215, -45, 36, INK, 'right', 1);
    drawArabicText(ctx, 'أهلاً بك! بدأ فريقنا في تجهيز تطبيقك الآن ✓', 215, 25, 29, '#047857', 'right', 1);
    ctx.restore();
  }
}

// Scene 5 (24.0..30.0s): Golden Sovereign Finale
function drawScene5(ctx: SKRSContext2D, lt: number) {
  ctx.fillStyle = OBSIDIAN;
  ctx.fillRect(0, 0, W, H);

  // Subtle emerald core glow
  const grad = ctx.createRadialGradient(W / 2, 820, 40, W / 2, 820, 680);
  grad.addColorStop(0, 'rgba(0,98,51,0.55)');
  grad.addColorStop(1, 'rgba(4,23,14,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  drawTricolorRibbon(ctx, 0, 16, 1);
  drawTricolorRibbon(ctx, H - 16, 16, 1);

  const logoP = easeOutBack(lt / 0.85);
  ctx.save();
  ctx.translate(W / 2, 740);
  ctx.scale(clamp(logoP, 0.2, 1.08), clamp(logoP, 0.2, 1.08));

  // Outer crest
  ctx.fillStyle = EMERALD;
  rr(ctx, -180, -180, 360, 360, 84);
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = GOLD;
  ctx.stroke();

  // Mauritanian red top strip
  ctx.fillStyle = RED;
  rr(ctx, -175, -175, 350, 56, 36);
  ctx.fill();
  ctx.fillStyle = GOLD;
  ctx.fillRect(-175, -124, 350, 8);

  drawCrescentStar(ctx, 0, 45, 96, GOLD);
  ctx.restore();

  const t1 = easeOutCubic((lt - 0.7) / 0.7);
  drawArabicText(ctx, 'شركة موريتانيا للتطبيقات', W / 2, 1080, 68, WHITE, 'center', t1);

  const t2 = easeOutCubic((lt - 1.3) / 0.7);
  drawArabicText(ctx, 'تطبيقك، بأيدٍ موريتانية', W / 2, 1185, 48, GOLD, 'center', t2);

  const t3 = easeOutBack((lt - 2.0) / 0.65);
  if (t3 > 0.01) {
    ctx.save();
    ctx.translate(W / 2, 1380);
    ctx.scale(clamp(t3, 0.2, 1.05), clamp(t3, 0.2, 1.05));
    ctx.fillStyle = GOLD;
    rr(ctx, -310, -68, 620, 136, 68);
    ctx.fill();
    drawArabicText(ctx, 'اطلب تطبيقك الآن', 0, 0, 46, OBSIDIAN, 'center', 1);
    ctx.restore();
  }

  const t4 = easeOutCubic((lt - 2.5) / 0.6);
  drawArabicText(ctx, '30 تطبيق جاهز · تنفيذ خاص · تسليم سريع', W / 2, 1570, 34, '#A7F3D0', 'center', t4);
}

function drawFrame(ctx: SKRSContext2D, t: number) {
  let scene = 0;
  for (let i = 0; i < CUTS.length - 1; i++) {
    if (t >= CUTS[i] && t < CUTS[i + 1]) {
      scene = i;
      break;
    }
  }
  const lt = t - CUTS[scene];

  ctx.save();
  if (scene === 0) drawScene1(ctx, lt);
  else if (scene === 1) drawScene2(ctx, lt);
  else if (scene === 2) drawScene3(ctx, lt);
  else if (scene === 3) drawScene4(ctx, lt);
  else drawScene5(ctx, lt);

  // Smooth diagonal emerald/gold wipe transitions
  if (scene > 0 && lt < 0.26) {
    const wp = 1 - easeOutCubic(lt / 0.26);
    ctx.fillStyle = scene % 2 === 1 ? EMERALD : GOLD;
    ctx.fillRect(0, 0, W, H * wp);
  }
  ctx.restore();
}

function addPluck(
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
  const gL = Math.cos(((pan + 1) * Math.PI) / 4) * 0.95;
  const gR = Math.sin(((pan + 1) * Math.PI) / 4) * 0.95;
  for (let i = start; i < end; i++) {
    const t = (i - start) / SAMPLE_RATE;
    const env = Math.min(1, t / 0.006) * Math.exp(-t * (4.0 / Math.max(0.18, durSec)));
    const s =
      Math.sin(2 * Math.PI * freq * t) * 0.68 +
      Math.sin(2 * Math.PI * freq * 2 * t) * 0.22 * Math.exp(-t * 6) +
      Math.sin(2 * Math.PI * freq * 3 * t) * 0.08 * Math.exp(-t * 9);
    L[i] += s * vol * env * gL;
    R[i] += s * vol * env * gR;
  }
}

function addBassHit(L: Float32Array, R: Float32Array, atSec: number, vol = 0.28) {
  const start = Math.floor(atSec * SAMPLE_RATE);
  const len = Math.floor(0.32 * SAMPLE_RATE);
  const end = Math.min(L.length, start + len);
  let phase = 0;
  for (let i = start; i < end; i++) {
    const t = (i - start) / SAMPLE_RATE;
    const f = 104 * Math.pow(44 / 104, Math.pow(t / 0.32, 0.55));
    phase += (2 * Math.PI * f) / SAMPLE_RATE;
    const env = Math.min(1, t / 0.004) * Math.exp(-t * 11);
    const val = Math.sin(phase) * vol * env;
    L[i] += val;
    R[i] += val;
  }
}

function addWhoosh(L: Float32Array, R: Float32Array, atSec: number, durSec = 0.36, vol = 0.16) {
  const start = Math.floor(atSec * SAMPLE_RATE);
  const len = Math.floor(durSec * SAMPLE_RATE);
  const end = Math.min(L.length, start + len);
  let lp = 0;
  let hp = 0;
  let prev = 0;
  let seed = Math.floor(atSec * 9137) + 31;
  for (let i = start; i < end; i++) {
    const p = (i - start) / len;
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const noise = (seed / 4294967295) * 2 - 1;
    const cutoff = 0.04 + Math.sin(p * Math.PI) * 0.36;
    lp = lp + cutoff * (noise - lp);
    hp = 0.94 * (hp + lp - prev);
    prev = lp;
    const val = hp * Math.sin(p * Math.PI) * vol;
    L[i] += val;
    R[i] += val;
  }
}

function buildSignatureAudioWav(outPath: string) {
  const len = Math.floor(TOTAL_SEC * SAMPLE_RATE);
  const L = new Float32Array(len);
  const R = new Float32Array(len);

  // Warm Hijaz-pentatonic Oud/Marimba motif + rhythmic groove
  const motif = [293.66, 369.99, 440.0, 523.25, 587.33, 440.0, 392.0, 329.63];
  for (let step = 0; step < 114; step++) {
    const t = step * 0.25;
    if (step % 2 === 0) {
      addBassHit(L, R, t, t >= 24.0 ? 0.18 : 0.25);
    }
    const freq = motif[step % motif.length];
    addPluck(L, R, t, freq, 0.34, 0.13, step % 2 === 0 ? -0.22 : 0.22);
  }

  // Scene transitions
  [5.35, 11.85, 18.35, 23.85].forEach((at) => addWhoosh(L, R, at));

  // Scene 1 card chimes
  [1.2, 1.75, 2.3, 2.85].forEach((at, i) =>
    addPluck(L, R, at, 440 + i * 110, 0.26, 0.18)
  );
  // Scene 2 tap + app open
  addPluck(L, R, 8.6, 880, 0.24, 0.24);
  addPluck(L, R, 8.95, 1174.66, 0.38, 0.22);
  // Scene 3 quote reveal & stamp
  addPluck(L, R, 15.0, 659.25, 0.28, 0.22);
  addPluck(L, R, 16.9, 987.77, 0.45, 0.24);
  // Scene 4 install complete 100% + WhatsApp chime
  addPluck(L, R, 21.4, 1046.5, 0.38, 0.25);
  addPluck(L, R, 22.0, 880.0, 0.32, 0.22);
  // Scene 5 royal golden chord resolve
  addBassHit(L, R, 24.0, 0.34);
  [293.66, 440.0, 587.33, 880.0, 1174.66].forEach((f, idx) =>
    addPluck(L, R, 24.0 + idx * 0.06, f, 4.2, 0.19, idx % 2 === 0 ? -0.18 : 0.18)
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
    const l = Math.tanh(L[i] * 1.12) * 0.9;
    const r = Math.tanh(R[i] * 1.12) * 0.9;
    buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(l * 32767))), pos);
    buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(r * 32767))), pos + 2);
    pos += 4;
  }
  fs.writeFileSync(outPath, buf);
}

let sigPromise: Promise<string> | null = null;

export async function getOrCreateSignaturePromoMp4(
  rootDir: string
): Promise<string> {
  const dataDir = path.join(rootDir, 'data');
  const outMp4 = path.join(dataDir, 'mauritania-apps-signature-30s.mp4');
  if (fs.existsSync(outMp4) && fs.statSync(outMp4).size > 200_000) {
    return outMp4;
  }
  if (sigPromise) return sigPromise;

  sigPromise = (async () => {
    ensureFonts();
    if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, {recursive: true});

    const tmpWav = path.join(os.tmpdir(), `signature-audio-${Date.now()}.wav`);
    const tmpMp4 = path.join(dataDir, `signature-tmp-${Date.now()}.mp4`);
    buildSignatureAudioWav(tmpWav);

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
        '19',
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
    return await sigPromise;
  } finally {
    sigPromise = null;
  }
}
