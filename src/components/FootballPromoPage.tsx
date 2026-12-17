import {useCallback, useEffect, useRef, useState} from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  ExternalLink,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {CompanyLogo} from './CompanyLogo';
import {PUBLIC_STORE_URL} from '../data/storeData';
import {createPromoAudioEngine, type PromoAudioEngine} from '../utils/promoAudio';
import {exportCanvasVideo} from '../utils/videoExporter';

const TUNNEL_IMAGE_SRC =
  '/src/assets/images/football_tunnel_kickoff_1796773867176.jpg';
const STRIKER_IMAGE_SRC =
  '/src/assets/images/football_striker_action_1796773866835.jpg';
const TROPHY_IMAGE_SRC =
  '/src/assets/images/football_trophy_victory_1796773867233.jpg';

const TOTAL_DURATION_MS = 40000;
const CANVAS_WIDTH = 1080;
const CANVAS_HEIGHT = 1920;

interface PromoChapter {
  id: number;
  startSec: number;
  endSec: number;
  title: string;
  subtitle: string;
  transitionLabel: string;
}

const PROMO_CHAPTERS: PromoChapter[] = [
  {
    id: 1,
    startSec: 0,
    endSec: 6,
    title: '01. ضربة البداية — الدخول للملعب',
    subtitle: 'تقديم الهوية الوطنية وأزرار التطبيق الأربعة الرئيسية.',
    transitionLabel: 'انتقال شعاع الاستاد المائل',
  },
  {
    id: 2,
    startSec: 6,
    endSec: 14,
    title: '02. تشكيلة الـ 30 تطبيق جاهز',
    subtitle: 'استعراض التصنيفات والبحث والأسعار الجاهزة بنظام خطة الملعب.',
    transitionLabel: 'انتقال حركة كاميرا سريعة',
  },
  {
    id: 3,
    startSec: 14,
    endSec: 21,
    title: '03. معاينة الشاشات الأربع من الداخل',
    subtitle: 'جولة داخل أي تطبيق قبل الطلب مع التخصيص باسم محلك وشعارك.',
    transitionLabel: 'انتقال زوم سينمائي داخل الهاتف',
  },
  {
    id: 4,
    startSec: 21,
    endSec: 28,
    title: '04. اطلب فكرتك والحاسبة الفورية',
    subtitle: 'كتابة فكرتك الخاصة واحتساب التكلفة ومدة التنفيذ والطلب عبر الواتساب.',
    transitionLabel: 'انتقال وميض لوحة النتائج',
  },
  {
    id: 5,
    startSec: 28,
    endSec: 34.5,
    title: '05. تتبع طلبك برقم NKC وحسابي',
    subtitle: 'متابعة مراحل التنفيذ خطوة بخطوة مع حفظ الطلبات والتثبيت على الهاتف.',
    transitionLabel: 'انتقال قصاصات الذهب الاحتفالية',
  },
  {
    id: 6,
    startSec: 34.5,
    endSec: 40,
    title: '06. النهائي الذهبي — اطلب تطبيقك الآن',
    subtitle: 'مشهد التتويج بالكأس ودعوة مباشرة للدخول إلى متجر التطبيقات.',
    transitionLabel: 'ختام البطولة',
  },
];

interface FootballPromoPageProps {
  onBackToStore: () => void;
  onGoToOrder: () => void;
}

function clamp01(val: number): number {
  return Math.max(0, Math.min(1, val));
}

function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

function easeOutBack(t: number): number {
  const c = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

function easeInOutCubic(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function segmentProgress(
  elapsedMs: number,
  startMs: number,
  durationMs: number
): number {
  return easeOutCubic((elapsedMs - startMs) / durationMs);
}

function loadOptionalImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  w: number,
  h: number,
  zoom: number = 1,
  panX: number = 0,
  panY: number = 0
) {
  if (!img || !img.naturalWidth || !img.naturalHeight) return;
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = w / h;
  let drawW = w;
  let drawH = h;
  if (imgRatio > boxRatio) {
    drawH = h * zoom;
    drawW = drawH * imgRatio;
  } else {
    drawW = w * zoom;
    drawH = drawW / imgRatio;
  }
  const dx = x + (w - drawW) / 2 + panX;
  const dy = y + (h - drawH) / 2 + panY;
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

function drawMauritaniaFlag(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, Math.max(8, h * 0.18));
  ctx.clip();

  ctx.fillStyle = '#D01C1F';
  ctx.fillRect(x, y, w, h);

  ctx.fillStyle = '#006233';
  ctx.fillRect(x, y + h * 0.18, w, h * 0.64);

  const cx = x + w / 2;
  const starY = y + h * 0.34;
  const outerR = h * 0.125;
  const innerR = outerR * 0.44;
  ctx.fillStyle = '#FFC400';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? outerR : innerR;
    const px = cx + Math.cos(angle) * rad;
    const py = starY + Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, y + h * 0.45, h * 0.25, 0.15 * Math.PI, 0.85 * Math.PI, false);
  ctx.arc(cx, y + h * 0.36, h * 0.27, 0.82 * Math.PI, 0.18 * Math.PI, true);
  ctx.closePath();
  ctx.fill();

  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, Math.max(8, h * 0.18));
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

function drawCompanyCrest(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number
) {
  ctx.save();
  drawRoundedRect(ctx, x, y, size, size, size * 0.24);
  const grad = ctx.createLinearGradient(x, y, x + size, y + size);
  grad.addColorStop(0, '#004A26');
  grad.addColorStop(0.55, '#006233');
  grad.addColorStop(1, '#088C57');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 196, 0, 0.72)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Stylized pitch/app emblem inside crest
  const pad = size * 0.22;
  ctx.strokeStyle = '#FFC400';
  ctx.lineWidth = Math.max(3, size * 0.055);
  drawRoundedRect(
    ctx,
    x + pad,
    y + pad,
    size - pad * 2,
    size - pad * 2,
    size * 0.12
  );
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStadiumPitchOverlay(
  ctx: CanvasRenderingContext2D,
  alpha: number = 0.14
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;

  // Outer pitch boundary
  ctx.strokeRect(54, 150, CANVAS_WIDTH - 108, CANVAS_HEIGHT - 300);

  // Midfield line
  ctx.beginPath();
  ctx.moveTo(54, CANVAS_HEIGHT / 2);
  ctx.lineTo(CANVAS_WIDTH - 54, CANVAS_HEIGHT / 2);
  ctx.stroke();

  // Center circle
  ctx.beginPath();
  ctx.arc(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, 190, 0, Math.PI * 2);
  ctx.stroke();

  // Top penalty box
  ctx.strokeRect(240, 150, CANVAS_WIDTH - 480, 250);
  // Bottom penalty box
  ctx.strokeRect(240, CANVAS_HEIGHT - 400, CANVAS_WIDTH - 480, 250);
  ctx.restore();
}

function drawBroadcastHeader(
  ctx: CanvasRenderingContext2D,
  elapsedMs: number,
  chapterLabel: string
) {
  // Subtle Mauritanian tricolor top bar
  ctx.fillStyle = '#D01C1F';
  ctx.fillRect(0, 0, CANVAS_WIDTH * 0.15, 8);
  ctx.fillStyle = '#006233';
  ctx.fillRect(CANVAS_WIDTH * 0.15, 0, CANVAS_WIDTH * 0.3, 8);
  ctx.fillStyle = '#FFC400';
  ctx.fillRect(CANVAS_WIDTH * 0.45, 0, CANVAS_WIDTH * 0.1, 8);
  ctx.fillStyle = '#006233';
  ctx.fillRect(CANVAS_WIDTH * 0.55, 0, CANVAS_WIDTH * 0.3, 8);
  ctx.fillStyle = '#D01C1F';
  ctx.fillRect(CANVAS_WIDTH * 0.85, 0, CANVAS_WIDTH * 0.15, 8);

  // Match scoreboard strip at top
  ctx.save();
  drawRoundedRect(ctx, 52, 42, CANVAS_WIDTH - 104, 72, 16);
  ctx.fillStyle = 'rgba(7, 17, 12, 0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 196, 0, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const sec = Math.min(40, Math.floor(elapsedMs / 1000));
  const clockStr = `00:${String(sec).padStart(2, '0')} / 00:40`;

  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '800 26px Alexandria, sans-serif';
  ctx.fillStyle = '#FFC400';
  ctx.fillText(clockStr, 80, 79);

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.font = '700 25px Alexandria, sans-serif';
  ctx.fillStyle = '#F8FAFC';
  ctx.fillText(chapterLabel, CANVAS_WIDTH - 80, 79);
  ctx.restore();
}

function drawBroadcastFooter(ctx: CanvasRenderingContext2D, progress: number) {
  // Clean bottom stadium progress line
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fillRect(52, CANVAS_HEIGHT - 44, CANVAS_WIDTH - 104, 8);

  const grad = ctx.createLinearGradient(52, 0, CANVAS_WIDTH - 52, 0);
  grad.addColorStop(0, '#006233');
  grad.addColorStop(0.5, '#FFC400');
  grad.addColorStop(1, '#FACC15');
  ctx.fillStyle = grad;
  ctx.fillRect(52, CANVAS_HEIGHT - 44, (CANVAS_WIDTH - 104) * progress, 8);
  ctx.restore();
}

function drawScene1Kickoff(
  ctx: CanvasRenderingContext2D,
  elapsedMs: number,
  tunnelImg: HTMLImageElement | null
) {
  const localT = clamp01(elapsedMs / 6000);
  const bgZoom = 1.03 + localT * 0.1;

  // Deep dark obsidian-emerald base
  const baseGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  baseGrad.addColorStop(0, '#040C08');
  baseGrad.addColorStop(1, '#091F14');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  drawCoverImage(ctx, tunnelImg, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT, bgZoom, 0, -30);

  // Cinematic contrast scrim
  const scrim = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  scrim.addColorStop(0, 'rgba(4, 12, 8, 0.72)');
  scrim.addColorStop(0.45, 'rgba(4, 12, 8, 0.38)');
  scrim.addColorStop(0.75, 'rgba(4, 12, 8, 0.86)');
  scrim.addColorStop(1, 'rgba(4, 12, 8, 0.96)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Flag + Crest entrance
  const crestProg = segmentProgress(elapsedMs, 250, 750);
  ctx.save();
  ctx.globalAlpha = crestProg;
  ctx.translate(0, (1 - crestProg) * 32);
  drawCompanyCrest(ctx, CANVAS_WIDTH / 2 - 125, 190, 110);
  drawMauritaniaFlag(ctx, CANVAS_WIDTH / 2 + 15, 200, 138, 90);
  ctx.restore();

  // Bold athletic title
  const titleProg = easeOutBack(clamp01((elapsedMs - 650) / 700));
  ctx.save();
  ctx.globalAlpha = clamp01((elapsedMs - 650) / 400);
  ctx.translate(CANVAS_WIDTH / 2, 435);
  ctx.scale(0.88 + titleProg * 0.12, 0.88 + titleProg * 0.12);
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 66px Alexandria, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('تجارتك تستحق', 0, -44);
  ctx.fillStyle = '#FFC400';
  ctx.font = '800 78px Alexandria, sans-serif';
  ctx.fillText('ملعب الكبار', 0, 44);
  ctx.restore();

  const subProg = segmentProgress(elapsedMs, 1450, 650);
  ctx.save();
  ctx.globalAlpha = subProg;
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.font = '600 32px "Readex Pro", sans-serif';
  ctx.fillStyle = '#D1FAE5';
  ctx.fillText('شركة موريتانيا للتطبيقات — متجرك الرقمي الكامل', CANVAS_WIDTH / 2, 575);
  ctx.restore();

  // Four real Home Screen tactical cards appearing in formation
  const homeCards = [
    {
      title: 'تطبيقات جاهزة',
      sub: '30 تطبيقاً في كل المجالات',
      bg1: '#004A26',
      bg2: '#007A43',
      text: '#FFFFFF',
      subColor: '#FEF08A',
      border: 'rgba(255,196,0,0.55)',
      start: 2200,
    },
    {
      title: 'اطلب تطبيقك',
      sub: 'صمّم فكرتك واحسب السعر فوراً',
      bg1: '#FACC15',
      bg2: '#FFC400',
      text: '#0A1D13',
      subColor: '#422006',
      border: 'rgba(255,255,255,0.4)',
      start: 2650,
    },
    {
      title: 'تتبع حالة طلبك',
      sub: 'متابعة مباشرة برقم NKC',
      bg1: '#991B1B',
      bg2: '#D01C1F',
      text: '#FFFFFF',
      subColor: '#FEE2E2',
      border: 'rgba(255,196,0,0.45)',
      start: 3100,
    },
    {
      title: 'حسابي وطلباتي',
      sub: 'حفظ كل الطلبات برقم هاتفك +222',
      bg1: '#1E3A8A',
      bg2: '#1D4ED8',
      text: '#FFFFFF',
      subColor: '#DBEAFE',
      border: 'rgba(147,197,253,0.45)',
      start: 3550,
    },
  ];

  const cardW = 456;
  const cardH = 212;
  const gap = 28;
  const startX = (CANVAS_WIDTH - (cardW * 2 + gap)) / 2;
  const startY = 1090;

  homeCards.forEach((card, idx) => {
    const p = segmentProgress(elapsedMs, card.start, 620);
    if (p <= 0) return;
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = startX + col * (cardW + gap);
    const y = startY + row * (cardH + gap) + (1 - p) * 55;

    ctx.save();
    ctx.globalAlpha = p;
    drawRoundedRect(ctx, x, y, cardW, cardH, 28);
    const cg = ctx.createLinearGradient(x, y, x + cardW, y + cardH);
    cg.addColorStop(0, card.bg1);
    cg.addColorStop(1, card.bg2);
    ctx.fillStyle = cg;
    ctx.fill();
    ctx.strokeStyle = card.border;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = card.text;
    ctx.font = '800 36px Alexandria, sans-serif';
    ctx.fillText(card.title, x + cardW / 2, y + 84);

    ctx.fillStyle = card.subColor;
    ctx.font = '500 23px "Readex Pro", sans-serif';
    ctx.fillText(card.sub, x + cardW / 2, y + 144);
    ctx.restore();
  });

  drawBroadcastHeader(ctx, elapsedMs, 'الشوط 1 · الدخول للملعب');
}

function drawScene2Squad30(
  ctx: CanvasRenderingContext2D,
  elapsedMs: number,
  strikerImg: HTMLImageElement | null
) {
  const localMs = elapsedMs - 6000;
  const localT = clamp01(localMs / 8000);

  // Dark stadium grass gradient
  const pitchGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  pitchGrad.addColorStop(0, '#04140B');
  pitchGrad.addColorStop(0.55, '#072415');
  pitchGrad.addColorStop(1, '#04110A');
  ctx.fillStyle = pitchGrad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  ctx.save();
  ctx.globalAlpha = 0.28;
  drawCoverImage(
    ctx,
    strikerImg,
    0,
    0,
    CANVAS_WIDTH,
    CANVAS_HEIGHT,
    1.04 + localT * 0.08,
    0,
    -60
  );
  ctx.restore();

  drawStadiumPitchOverlay(ctx, 0.14);

  // Big jersey number "30" graphic in Canva sports style (crisp, purposeful)
  const headlineP = segmentProgress(localMs, 200, 650);
  ctx.save();
  ctx.globalAlpha = headlineP;
  ctx.translate(0, (1 - headlineP) * 28);

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFC400';
  ctx.font = '800 32px Alexandria, sans-serif';
  ctx.fillText('التشكيلة الكاملة · اختر مجالك', CANVAS_WIDTH / 2, 185);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 64px Alexandria, sans-serif';
  ctx.fillText('30 تطبيقاً جاهزاً', CANVAS_WIDTH / 2, 260);
  ctx.restore();

  // Category filter bar mirroring app categories
  const cats = [
    'الكل',
    'مطاعم وكافيهات',
    'متاجر ومبيعات',
    'نقل وتوصيل',
    'صحة وتعليم',
  ];
  const activeCatIdx = Math.min(
    cats.length - 1,
    Math.floor((localMs / 8000) * cats.length)
  );
  const barP = segmentProgress(localMs, 550, 500);
  ctx.save();
  ctx.globalAlpha = barP;
  const tabWidths = [110, 226, 206, 196, 196];
  let curX = CANVAS_WIDTH - 64;
  cats.forEach((label, i) => {
    const w = tabWidths[i];
    curX -= w;
    const isAct = i === activeCatIdx;
    drawRoundedRect(ctx, curX, 325, w, 58, 29);
    ctx.fillStyle = isAct ? '#FFC400' : 'rgba(255,255,255,0.1)';
    ctx.fill();
    ctx.strokeStyle = isAct ? '#FFC400' : 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isAct ? '#0A1D13' : '#F1F5F9';
    ctx.font = '700 22px Alexandria, sans-serif';
    ctx.fillText(label, curX + w / 2, 355);
    curX -= 12;
  });
  ctx.restore();

  // 12 representative ready apps in clean tactical squad grid (3 x 4)
  const squadApps = [
    {name: 'مطعم', price: '80,000 أوقية', color: '#DC2626', days: '9 أيام'},
    {name: 'كافيه', price: '60,000 أوقية', color: '#92400E', days: '8 أيام'},
    {name: 'بيع ملابس', price: '50,000 أوقية', color: '#DB2777', days: '7 أيام'},
    {name: 'بيع عطور', price: '50,000 أوقية', color: '#CA8A04', days: '7 أيام'},
    {name: 'بيع تلفونات', price: '55,000 أوقية', color: '#2563EB', days: '7 أيام'},
    {name: 'مدرسة', price: '130,000 أوقية', color: '#1E40AF', days: '14 يوم'},
    {name: 'توصيل', price: '150,000 أوقية', color: '#EA580C', days: '14 يوم'},
    {name: 'تاكسي', price: '140,000 أوقية', color: '#EAB308', days: '14 يوم'},
    {name: 'طبيب', price: '120,000 أوقية', color: '#0284C7', days: '12 يوم'},
    {name: 'صيدلية', price: '110,000 أوقية', color: '#16A34A', days: '12 يوم'},
    {name: 'صالون حلاقة', price: '60,000 أوقية', color: '#475569', days: '8 أيام'},
    {name: 'بيع سمك', price: '55,000 أوقية', color: '#0369A1', days: '7 أيام'},
  ];

  const cols = 3;
  const cw = 304;
  const ch = 264;
  const gx = 24;
  const gy = 24;
  const gridStartX = (CANVAS_WIDTH - (cw * cols + gx * 2)) / 2;
  const gridStartY = 425;

  squadApps.forEach((app, idx) => {
    const p = easeOutBack(clamp01((localMs - (750 + idx * 240)) / 520));
    if (p <= 0) return;
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const cx = gridStartX + col * (cw + gx);
    const cy = gridStartY + row * (ch + gy) + (1 - p) * 40;

    const highlighted = Math.floor(localT * 12) === idx;

    ctx.save();
    ctx.globalAlpha = clamp01(p);
    drawRoundedRect(ctx, cx, cy, cw, ch, 26);
    ctx.fillStyle = highlighted
      ? 'rgba(10, 38, 22, 0.96)'
      : 'rgba(10, 29, 19, 0.84)';
    ctx.fill();
    ctx.strokeStyle = highlighted ? '#FFC400' : 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = highlighted ? 3.5 : 2;
    ctx.stroke();

    // App squircle icon marker
    drawRoundedRect(ctx, cx + cw / 2 - 42, cy + 30, 84, 84, 22);
    ctx.fillStyle = app.color;
    ctx.fill();

    // Inner clean monogram
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 32px Alexandria, sans-serif';
    ctx.fillText(app.name.slice(0, 2), cx + cw / 2, cy + 74);

    // App name
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 30px Alexandria, sans-serif';
    ctx.fillText(app.name, cx + cw / 2, cy + 152);

    // Price & delivery time (unboxed clean metadata)
    ctx.fillStyle = '#FFC400';
    ctx.font = '700 23px "Readex Pro", sans-serif';
    ctx.fillText(app.price, cx + cw / 2, cy + 196);

    ctx.fillStyle = '#A7F3D0';
    ctx.font = '500 20px "Readex Pro", sans-serif';
    ctx.fillText(`التسليم: ${app.days}`, cx + cw / 2, cy + 232);
    ctx.restore();
  });

  // Search bar hint footer
  const searchP = segmentProgress(localMs, 3800, 600);
  ctx.save();
  ctx.globalAlpha = searchP;
  drawRoundedRect(ctx, 64, 1595, CANVAS_WIDTH - 128, 118, 24);
  ctx.fillStyle = 'rgba(0, 98, 51, 0.34)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 196, 0, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 30px Alexandria, sans-serif';
  ctx.fillText(
    'بحث فوري + 18 تخصصاً إضافياً جاهزاً للتخصيص باسم محلك',
    CANVAS_WIDTH / 2,
    1656
  );
  ctx.restore();

  drawBroadcastHeader(ctx, elapsedMs, 'الشوط 2 · 30 تطبيقاً جاهزاً');
}

function drawScene3InsideApp4Screens(
  ctx: CanvasRenderingContext2D,
  elapsedMs: number
) {
  const localMs = elapsedMs - 14000;
  const localT = clamp01(localMs / 7000);

  const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  bgGrad.addColorStop(0, '#07140E');
  bgGrad.addColorStop(0.5, '#0C2418');
  bgGrad.addColorStop(1, '#040C08');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  drawStadiumPitchOverlay(ctx, 0.08);

  const titleP = segmentProgress(localMs, 150, 600);
  ctx.save();
  ctx.globalAlpha = titleP;
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFC400';
  ctx.font = '800 32px Alexandria, sans-serif';
  ctx.fillText('معاينة حية من الداخل', CANVAS_WIDTH / 2, 182);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 58px Alexandria, sans-serif';
  ctx.fillText('4 شاشات حقيقية لكل تطبيق', CANVAS_WIDTH / 2, 255);
  ctx.restore();

  // Active inside-app screen index cycling 0 -> 1 -> 2 -> 3
  const activeScreen = Math.min(3, Math.floor(localT * 4));
  const screenTabs = [
    {
      label: '1. الرئيسية',
      header: 'مطعم النخبة — نواكشوط',
      banner: 'أشهى المشاوي والوجبات الساخنة',
      rows: [
        {t: 'مشاوي مشكلة فاخرة', p: '2,500 أوقية'},
        {t: 'بيتزا مارغريتا طازجة', p: '1,800 أوقية'},
        {t: 'برغر دجاج مقرمش', p: '1,200 أوقية'},
      ],
      cta: 'تصفح المنيو الكامل',
      accent: '#DC2626',
    },
    {
      label: '2. القائمة',
      header: 'قائمة الطعام والمشروبات',
      banner: 'أقسام منظمة مع صور وأسعار واضحة',
      rows: [
        {t: 'قسم المشويات والمطجن', p: '12 صنف'},
        {t: 'قسم البيتزا والسندويتش', p: '9 أصناف'},
        {t: 'العصائر الطبيعية والحلويات', p: '8 أصناف'},
      ],
      cta: 'أضف إلى السلة',
      accent: '#EA580C',
    },
    {
      label: '3. الطلب',
      header: 'سلة طلب الوجبة',
      banner: 'تأكيد وإرسال فوري لرقم محلك',
      rows: [
        {t: 'مشاوي مشكلة × 2', p: '5,000 أوقية'},
        {t: 'التوصيل لباب المنزل', p: '25 دقيقة'},
        {t: 'الدفع عند الاستلام أو بنكيلي', p: 'مؤكد'},
      ],
      cta: 'أرسل الطلب الآن',
      accent: '#006233',
    },
    {
      label: '4. التواصل',
      header: 'عنوان المحل وأوقات العمل',
      banner: 'تفرغ زينة — مفتوح يومياً 11ص إلى 12م',
      rows: [
        {t: 'الموقع المباشر', p: 'تفرغ زينة'},
        {t: 'الواتساب المباشر', p: 'متاح فوري'},
        {t: 'شعارك وألوانك واسمك', p: 'مخصص 100%'},
      ],
      cta: 'اطلب هذا التطبيق لمحلك',
      accent: '#1D4ED8',
    },
  ];

  // Top 4-tab indicator
  const tabsP = segmentProgress(localMs, 350, 500);
  ctx.save();
  ctx.globalAlpha = tabsP;
  const tabW = 228;
  const tabGap = 16;
  const tabStartX = (CANVAS_WIDTH - (tabW * 4 + tabGap * 3)) / 2;
  screenTabs.forEach((st, idx) => {
    const x = tabStartX + (3 - idx) * (tabW + tabGap);
    const isAct = idx === activeScreen;
    drawRoundedRect(ctx, x, 330, tabW, 60, 18);
    ctx.fillStyle = isAct ? '#FFC400' : 'rgba(255,255,255,0.08)';
    ctx.fill();
    ctx.strokeStyle = isAct ? '#FFC400' : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isAct ? '#0A1D13' : '#E2E8F0';
    ctx.font = '700 24px Alexandria, sans-serif';
    ctx.fillText(st.label, x + tabW / 2, 361);
  });
  ctx.restore();

  // Center Realistic Smartphone Mockup showing the active screen
  const phoneP = easeOutBack(clamp01(localMs / 700));
  const cur = screenTabs[activeScreen];
  const pw = 640;
  const px = (CANVAS_WIDTH - pw) / 2;
  const py = 435 + (1 - phoneP) * 45;
  const ph = 970;

  ctx.save();
  ctx.globalAlpha = clamp01(phoneP);
  // Outer iPhone titanium frame
  drawRoundedRect(ctx, px, py, pw, ph, 58);
  ctx.fillStyle = '#0F172A';
  ctx.fill();
  ctx.strokeStyle = '#FFC400';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Inner screen canvas
  drawRoundedRect(ctx, px + 20, py + 20, pw - 40, ph - 40, 44);
  ctx.fillStyle = '#F8FAFC';
  ctx.fill();

  // Dynamic Island
  drawRoundedRect(ctx, px + pw / 2 - 76, py + 38, 152, 34, 17);
  ctx.fillStyle = '#0A0F1A';
  ctx.fill();

  // Screen Banner inside phone
  drawRoundedRect(ctx, px + 44, py + 96, pw - 88, 210, 26);
  const banGrad = ctx.createLinearGradient(px + 44, py + 96, px + pw - 44, py + 306);
  banGrad.addColorStop(0, cur.accent);
  banGrad.addColorStop(1, '#0F172A');
  ctx.fillStyle = banGrad;
  ctx.fill();

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 34px Alexandria, sans-serif';
  ctx.fillText(cur.header, px + pw - 74, py + 168);

  ctx.fillStyle = '#FEF08A';
  ctx.font = '500 24px "Readex Pro", sans-serif';
  ctx.fillText(cur.banner, px + pw - 74, py + 235);

  // 3 live content rows inside phone
  cur.rows.forEach((row, rIdx) => {
    const ry = py + 335 + rIdx * 145;
    drawRoundedRect(ctx, px + 44, ry, pw - 88, 122, 22);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 27px Alexandria, sans-serif';
    ctx.fillText(row.t, px + pw - 76, ry + 56);

    ctx.textAlign = 'left';
    ctx.fillStyle = cur.accent;
    ctx.font = '800 25px Alexandria, sans-serif';
    ctx.fillText(row.p, px + 76, ry + 56);
  });

  // Phone inside CTA button
  drawRoundedRect(ctx, px + 44, py + 795, pw - 88, 102, 26);
  ctx.fillStyle = cur.accent;
  ctx.fill();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 30px Alexandria, sans-serif';
  ctx.fillText(cur.cta, px + pw / 2, py + 848);
  ctx.restore();

  // Key conversion points below phone
  const pointsP = segmentProgress(localMs, 1100, 650);
  ctx.save();
  ctx.globalAlpha = pointsP;
  const highlights = [
    'تغيير الاسم والشعار والألوان باسم محلك قبل التسليم',
    'يعمل بسرعة عالية على هواتف الأندرويد والآيفون',
    'تواصل فوري واستلام الطلبات مباشرة على الواتساب',
  ];
  highlights.forEach((txt, i) => {
    const y = 1480 + i * 78;
    drawRoundedRect(ctx, 74, y, CANVAS_WIDTH - 148, 62, 16);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fill();
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = i === 0 ? '#FFC400' : '#F8FAFC';
    ctx.font = '700 26px "Readex Pro", sans-serif';
    ctx.fillText(txt, CANVAS_WIDTH / 2, y + 32);
  });
  ctx.restore();

  drawBroadcastHeader(ctx, elapsedMs, 'الشوط 3 · الشاشات الأربع');
}

function drawScene4CustomCalculator(
  ctx: CanvasRenderingContext2D,
  elapsedMs: number
) {
  const localMs = elapsedMs - 21000;

  const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  bgGrad.addColorStop(0, '#07110C');
  bgGrad.addColorStop(0.5, '#0F2A1B');
  bgGrad.addColorStop(1, '#06110B');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawStadiumPitchOverlay(ctx, 0.09);

  const headP = segmentProgress(localMs, 150, 600);
  ctx.save();
  ctx.globalAlpha = headP;
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFC400';
  ctx.font = '800 32px Alexandria, sans-serif';
  ctx.fillText('عندك فكرة خاصة لمشروعك؟', CANVAS_WIDTH / 2, 185);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 58px Alexandria, sans-serif';
  ctx.fillText('اطلب تطبيقك واحسب السعر فوراً', CANVAS_WIDTH / 2, 260);
  ctx.restore();

  // Custom Idea Panel Card
  const cardP = segmentProgress(localMs, 400, 650);
  ctx.save();
  ctx.globalAlpha = cardP;
  drawRoundedRect(ctx, 64, 345, CANVAS_WIDTH - 128, 1340, 38);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#FFC400';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Header inside card
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#0A1D13';
  ctx.font = '800 38px Alexandria, sans-serif';
  ctx.fillText('اكتب فكرة تطبيقك وسنحسب تكلفتها:', CANVAS_WIDTH - 114, 430);

  // Typing simulation in idea box
  const sampleIdea =
    'تطبيق توصيل لمتجري في نواكشوط مع قائمة منتجات وتنبيه فوري للطلبات';
  const typeProgress = clamp01((localMs - 900) / 2200);
  const visibleChars = Math.floor(sampleIdea.length * typeProgress);
  const typedText = sampleIdea.slice(0, visibleChars);

  drawRoundedRect(ctx, 108, 490, CANVAS_WIDTH - 216, 250, 26);
  ctx.fillStyle = '#F2F4F7';
  ctx.fill();
  ctx.strokeStyle = '#006233';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#0A1D13';
  ctx.font = '600 32px "Readex Pro", sans-serif';
  const line1 = typedText.slice(0, 34);
  const line2 = typedText.slice(34);
  ctx.fillText(line1, CANVAS_WIDTH - 144, 575);
  if (line2) {
    ctx.fillText(line2, CANVAS_WIDTH - 144, 640);
  }

  // Instant Quote Output Box popping after typing
  const quoteP = easeOutBack(clamp01((localMs - 3000) / 700));
  if (quoteP > 0) {
    ctx.save();
    ctx.globalAlpha = clamp01(quoteP);
    drawRoundedRect(ctx, 108, 795, CANVAS_WIDTH - 216, 420, 30);
    const qGrad = ctx.createLinearGradient(108, 795, CANVAS_WIDTH - 108, 1215);
    qGrad.addColorStop(0, '#004A26');
    qGrad.addColorStop(1, '#006233');
    ctx.fillStyle = qGrad;
    ctx.fill();
    ctx.strokeStyle = '#FFC400';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#FEF08A';
    ctx.font = '700 28px Alexandria, sans-serif';
    ctx.fillText('التسعيرة الفورية لتطبيقك:', CANVAS_WIDTH - 150, 868);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 44px Alexandria, sans-serif';
    ctx.fillText('تطبيق توصيل ومتجر (متكامل)', CANVAS_WIDTH - 150, 946);

    ctx.fillStyle = '#FFC400';
    ctx.font = '800 54px Alexandria, sans-serif';
    ctx.fillText('150,000 أوقية قديمة', CANVAS_WIDTH - 150, 1042);

    ctx.fillStyle = '#D1FAE5';
    ctx.font = '600 30px "Readex Pro", sans-serif';
    ctx.fillText('مدة التنفيذ والتسليم: 14 يوم عمل', CANVAS_WIDTH - 150, 1136);
    ctx.restore();
  }

  // WhatsApp & Instant Submit button animation
  const btnP = segmentProgress(localMs, 4200, 600);
  const pulse = localMs > 5100 ? 1 + Math.sin((localMs - 5100) * 0.014) * 0.03 : 1;
  if (btnP > 0) {
    ctx.save();
    ctx.globalAlpha = btnP;
    ctx.translate(CANVAS_WIDTH / 2, 1345);
    ctx.scale(pulse, pulse);
    drawRoundedRect(ctx, -(CANVAS_WIDTH - 216) / 2, -68, CANVAS_WIDTH - 216, 136, 30);
    ctx.fillStyle = '#FFC400';
    ctx.fill();

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0A1D13';
    ctx.font = '800 40px Alexandria, sans-serif';
    ctx.fillText('أرسل الطلب الآن واحصل على رقم التتبع', 0, 0);
    ctx.restore();
  }

  // WhatsApp info strip
  const waP = segmentProgress(localMs, 4900, 600);
  ctx.save();
  ctx.globalAlpha = waP;
  drawRoundedRect(ctx, 108, 1465, CANVAS_WIDTH - 216, 165, 24);
  ctx.fillStyle = '#ECFDF5';
  ctx.fill();
  ctx.strokeStyle = '#A7F3D0';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#004A26';
  ctx.font = '800 31px Alexandria, sans-serif';
  ctx.fillText('الاتفاق والدفع عبر الواتساب المباشر: 38120095', CANVAS_WIDTH / 2, 1526);
  ctx.fillStyle = '#334155';
  ctx.font = '500 25px "Readex Pro", sans-serif';
  ctx.fillText('بعد الإرسال يظهر لك رقم طلبك فوراً لمتابعته حتى الاستلام', CANVAS_WIDTH / 2, 1582);
  ctx.restore();

  ctx.restore();
  drawBroadcastHeader(ctx, elapsedMs, 'الشوط 4 · الحاسبة الفورية');
}

function drawScene5TrackerAndAccount(
  ctx: CanvasRenderingContext2D,
  elapsedMs: number
) {
  const localMs = elapsedMs - 28000;

  const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  bgGrad.addColorStop(0, '#050E17');
  bgGrad.addColorStop(0.5, '#091E2C');
  bgGrad.addColorStop(1, '#040C08');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawStadiumPitchOverlay(ctx, 0.08);

  const headP = segmentProgress(localMs, 150, 550);
  ctx.save();
  ctx.globalAlpha = headP;
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFC400';
  ctx.font = '800 32px Alexandria, sans-serif';
  ctx.fillText('لوحة متابعة المباريات والطلبات', CANVAS_WIDTH / 2, 185);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 58px Alexandria, sans-serif';
  ctx.fillText('تابع طلبك برقم NKC', CANVAS_WIDTH / 2, 260);
  ctx.restore();

  // Order Code Scoreboard Card
  const boardP = segmentProgress(localMs, 400, 600);
  ctx.save();
  ctx.globalAlpha = boardP;
  drawRoundedRect(ctx, 64, 345, CANVAS_WIDTH - 128, 760, 34);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#FFC400';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Code header
  drawRoundedRect(ctx, 114, 395, CANVAS_WIDTH - 228, 130, 24);
  ctx.fillStyle = '#0A1D13';
  ctx.fill();

  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFC400';
  ctx.font = '800 58px Alexandria, sans-serif';
  ctx.fillText('NKC-1048', CANVAS_WIDTH / 2, 462);

  // 4 Progress steps lighting up
  const stepFraction = clamp01((localMs - 1100) / 3400);
  const steps = [
    '1. طلب جديد — تم استلام طلبك بنجاح',
    '2. تم التواصل — تأكيد التفاصيل والهوية',
    '3. قيد التنفيذ — تصميم وبرمجة تطبيقك',
    '4. مكتمل وجاهز — تسليم وتشغيل فوري',
  ];

  steps.forEach((label, idx) => {
    const threshold = idx / 4;
    const reached = stepFraction >= threshold;
    const y = 570 + idx * 124;

    drawRoundedRect(ctx, 114, y, CANVAS_WIDTH - 228, 96, 20);
    ctx.fillStyle = reached
      ? idx === 3
        ? '#ECFDF5'
        : '#F0FDF4'
      : '#F8FAFC';
    ctx.fill();
    ctx.strokeStyle = reached ? '#006233' : '#E2E8F0';
    ctx.lineWidth = reached ? 3 : 2;
    ctx.stroke();

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = reached ? '#004A26' : '#64748B';
    ctx.font = '700 29px Alexandria, sans-serif';
    ctx.fillText(label, CANVAS_WIDTH - 150, y + 48);

    ctx.textAlign = 'left';
    ctx.fillStyle = reached ? '#006233' : '#94A3B8';
    ctx.font = '800 28px Alexandria, sans-serif';
    ctx.fillText(reached ? 'مكتمل ✓' : 'قريباً', 150, y + 48);
  });
  ctx.restore();

  // Bottom 2 cards: Account (+222) + PWA Install
  const accP = segmentProgress(localMs, 2600, 650);
  ctx.save();
  ctx.globalAlpha = accP;
  drawRoundedRect(ctx, 64, 1155, CANVAS_WIDTH - 128, 250, 30);
  const accGrad = ctx.createLinearGradient(64, 1155, CANVAS_WIDTH - 64, 1405);
  accGrad.addColorStop(0, '#1E3A8A');
  accGrad.addColorStop(1, '#1D4ED8');
  ctx.fillStyle = accGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(147,197,253,0.5)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 38px Alexandria, sans-serif';
  ctx.fillText('حسابي وطلباتي برقم الهاتف +222', CANVAS_WIDTH - 114, 1236);
  ctx.fillStyle = '#DBEAFE';
  ctx.font = '500 27px "Readex Pro", sans-serif';
  ctx.fillText(
    'سجل بالاسم والرقم لحفظ كل طلباتك والعودة إليها في أي وقت',
    CANVAS_WIDTH - 114,
    1318
  );
  ctx.restore();

  const pwaP = segmentProgress(localMs, 3500, 650);
  ctx.save();
  ctx.globalAlpha = pwaP;
  drawRoundedRect(ctx, 64, 1445, CANVAS_WIDTH - 128, 225, 30);
  ctx.fillStyle = 'rgba(0, 98, 51, 0.28)';
  ctx.fill();
  ctx.strokeStyle = '#FFC400';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFC400';
  ctx.font = '800 36px Alexandria, sans-serif';
  ctx.fillText('تثبيت المتجر كتطبيق على هاتفك بضغطة واحدة', CANVAS_WIDTH - 114, 1525);
  ctx.fillStyle = '#F1F5F9';
  ctx.font = '500 26px "Readex Pro", sans-serif';
  ctx.fillText(
    'يعمل بسلاسة فائقة على الأندرويد والآيفون مباشرة من المتصفح',
    CANVAS_WIDTH - 114,
    1600
  );
  ctx.restore();

  drawBroadcastHeader(ctx, elapsedMs, 'الشوط 5 · تتبع NKC وحسابي');
}

function drawScene6TrophyFinale(
  ctx: CanvasRenderingContext2D,
  elapsedMs: number,
  trophyImg: HTMLImageElement | null
) {
  const localMs = elapsedMs - 34500;
  const localT = clamp01(localMs / 5500);

  const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  bgGrad.addColorStop(0, '#040C08');
  bgGrad.addColorStop(1, '#081D12');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  drawCoverImage(
    ctx,
    trophyImg,
    0,
    0,
    CANVAS_WIDTH,
    CANVAS_HEIGHT,
    1.02 + localT * 0.1,
    0,
    -40
  );

  const scrim = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  scrim.addColorStop(0, 'rgba(4, 12, 8, 0.78)');
  scrim.addColorStop(0.45, 'rgba(4, 12, 8, 0.42)');
  scrim.addColorStop(0.8, 'rgba(4, 12, 8, 0.92)');
  scrim.addColorStop(1, 'rgba(4, 12, 8, 0.97)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Subtle celebratory golden sparks
  ctx.save();
  for (let i = 0; i < 24; i++) {
    const px = ((i * 197 + localMs * 0.08) % (CANVAS_WIDTH - 80)) + 40;
    const py = ((i * 313 + localMs * 0.22) % (CANVAS_HEIGHT - 200)) + 100;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,196,0,0.65)' : 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(px, py, (i % 3) + 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const logoP = easeOutBack(clamp01(localMs / 700));
  ctx.save();
  ctx.globalAlpha = clamp01(logoP);
  drawCompanyCrest(ctx, CANVAS_WIDTH / 2 - 135, 195, 118);
  drawMauritaniaFlag(ctx, CANVAS_WIDTH / 2 + 15, 206, 146, 94);
  ctx.restore();

  const titleP = segmentProgress(localMs, 450, 700);
  ctx.save();
  ctx.globalAlpha = titleP;
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 58px Alexandria, sans-serif';
  ctx.fillText('شركة موريتانيا للتطبيقات', CANVAS_WIDTH / 2, 415);

  ctx.fillStyle = '#FFC400';
  ctx.font = '800 72px Alexandria, sans-serif';
  ctx.fillText('ارفع كأس مشروعك الآن', CANVAS_WIDTH / 2, 520);
  ctx.restore();

  // Complete feature summary bar
  const sumP = segmentProgress(localMs, 1100, 650);
  ctx.save();
  ctx.globalAlpha = sumP;
  drawRoundedRect(ctx, 64, 1200, CANVAS_WIDTH - 128, 160, 26);
  ctx.fillStyle = 'rgba(7, 17, 12, 0.85)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 196, 0, 0.5)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 30px Alexandria, sans-serif';
  ctx.fillText(
    '30 تطبيق جاهز  ·  تصميم فكرة خاصة  ·  تتبع NKC  ·  تثبيت مباشر',
    CANVAS_WIDTH / 2,
    1256
  );
  ctx.fillStyle = '#A7F3D0';
  ctx.font = '600 25px "Readex Pro", sans-serif';
  ctx.fillText(
    'واتساب المباشر: 38120095  ·  دفع وتأكيد مضمون',
    CANVAS_WIDTH / 2,
    1316
  );
  ctx.restore();

  // Grand Golden CTA Button
  const ctaP = easeOutBack(clamp01((localMs - 1700) / 700));
  const ctaScale = 1 + Math.sin(localMs * 0.008) * 0.025;
  if (ctaP > 0) {
    ctx.save();
    ctx.globalAlpha = clamp01(ctaP);
    ctx.translate(CANVAS_WIDTH / 2, 1515);
    ctx.scale(ctaScale, ctaScale);
    drawRoundedRect(ctx, -410, -82, 820, 164, 38);
    const ctaGrad = ctx.createLinearGradient(-410, -82, 410, 82);
    ctaGrad.addColorStop(0, '#FACC15');
    ctaGrad.addColorStop(0.5, '#FFC400');
    ctaGrad.addColorStop(1, '#F59E0B');
    ctx.fillStyle = ctaGrad;
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0A1D13';
    ctx.font = '800 50px Alexandria, sans-serif';
    ctx.fillText('اطلب تطبيقك الآن', 0, 0);
    ctx.restore();
  }

  // Store URL caption
  const urlP = segmentProgress(localMs, 2400, 600);
  ctx.save();
  ctx.globalAlpha = urlP;
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 23px "Readex Pro", sans-serif';
  ctx.fillText(
    PUBLIC_STORE_URL.replace(/^https?:\/\//, ''),
    CANVAS_WIDTH / 2,
    1715
  );
  ctx.restore();

  drawBroadcastHeader(ctx, elapsedMs, 'الشوط 6 · التتويج بالكأس');
}

function drawBroadcastTransition(
  ctx: CanvasRenderingContext2D,
  elapsedMs: number
) {
  const boundaries = [6000, 14000, 21000, 28000, 34500];
  for (let i = 0; i < boundaries.length; i++) {
    const b = boundaries[i];
    const diff = elapsedMs - b;
    if (Math.abs(diff) > 360) continue;
    const t = clamp01((diff + 360) / 720); // 0 -> 1 across transition
    const peak = Math.sin(t * Math.PI);

    if (i === 0 || i === 3) {
      // Diagonal Floodlight Slash Wipe (Emerald + Gold)
      const sweepX = -CANVAS_WIDTH + easeInOutCubic(t) * (CANVAS_WIDTH * 2.6);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(sweepX, 0);
      ctx.lineTo(sweepX + 540, 0);
      ctx.lineTo(sweepX + 180, CANVAS_HEIGHT);
      ctx.lineTo(sweepX - 360, CANVAS_HEIGHT);
      ctx.closePath();
      const grad = ctx.createLinearGradient(sweepX, 0, sweepX + 540, 0);
      grad.addColorStop(0, 'rgba(0, 98, 51, 0)');
      grad.addColorStop(0.35, 'rgba(0, 98, 51, 0.92)');
      grad.addColorStop(0.65, 'rgba(255, 196, 0, 0.96)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.restore();
    } else if (i === 1) {
      // Tactical Whip-Pan Motion Streaks
      ctx.save();
      ctx.globalAlpha = peak * 0.85;
      ctx.fillStyle = '#04140B';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      for (let s = 0; s < 14; s++) {
        const sy = s * 145 + 20;
        const sx = (1 - t) * CANVAS_WIDTH * 1.4 - s * 40;
        ctx.fillStyle = s % 2 === 0 ? '#FFC400' : '#006233';
        ctx.fillRect(sx, sy, 680, 14);
      }
      ctx.restore();
    } else {
      // Stadium Floodlight Flash + Golden Frame Morph
      ctx.save();
      ctx.globalAlpha = peak * 0.88;
      const rad = ctx.createRadialGradient(
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT / 2,
        40,
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT / 2,
        980
      );
      rad.addColorStop(0, '#FFFFFF');
      rad.addColorStop(0.45, '#FFC400');
      rad.addColorStop(1, 'rgba(0, 98, 51, 0)');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.restore();
    }
  }
}

export function FootballPromoPage({
  onBackToStore,
  onGoToOrder,
}: FootballPromoPageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<PromoAudioEngine | null>(null);
  const imagesRef = useRef<{
    tunnel: HTMLImageElement | null;
    striker: HTMLImageElement | null;
    trophy: HTMLImageElement | null;
  }>({tunnel: null, striker: null, trophy: null});

  const [imagesReady, setImagesReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);

  const elapsedRef = useRef(0);
  const isPlayingRef = useRef(true);
  const lastRafTimeRef = useRef<number | null>(null);

  const promoShareUrl =
    typeof window !== 'undefined' &&
    window.location.origin &&
    !window.location.origin.includes('ais-dev-')
      ? `${window.location.origin}/promo`
      : `${PUBLIC_STORE_URL}/promo`;

  useEffect(() => {
    let active = true;
    void Promise.all([
      loadOptionalImage(TUNNEL_IMAGE_SRC),
      loadOptionalImage(STRIKER_IMAGE_SRC),
      loadOptionalImage(TROPHY_IMAGE_SRC),
    ]).then(([tunnel, striker, trophy]) => {
      if (!active) return;
      imagesRef.current = {tunnel, striker, trophy};
      setImagesReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    audioRef.current = createPromoAudioEngine();
    return () => {
      audioRef.current?.dispose();
      audioRef.current = null;
    };
  }, []);

  const renderFrame = useCallback((ms: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const clampedMs = Math.max(0, Math.min(TOTAL_DURATION_MS, ms));
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    if (clampedMs < 6000) {
      drawScene1Kickoff(ctx, clampedMs, imagesRef.current.tunnel);
    } else if (clampedMs < 14000) {
      drawScene2Squad30(ctx, clampedMs, imagesRef.current.striker);
    } else if (clampedMs < 21000) {
      drawScene3InsideApp4Screens(ctx, clampedMs);
    } else if (clampedMs < 28000) {
      drawScene4CustomCalculator(ctx, clampedMs);
    } else if (clampedMs < 34500) {
      drawScene5TrackerAndAccount(ctx, clampedMs);
    } else {
      drawScene6TrophyFinale(ctx, clampedMs, imagesRef.current.trophy);
    }

    drawBroadcastTransition(ctx, clampedMs);
    drawBroadcastFooter(ctx, clampedMs / TOTAL_DURATION_MS);
  }, []);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    let rafId = 0;
    const tick = (now: number) => {
      if (lastRafTimeRef.current !== null && isPlayingRef.current) {
        const dt = Math.min(80, now - lastRafTimeRef.current);
        let next = elapsedRef.current + dt;
        if (next >= TOTAL_DURATION_MS) {
          next = 0;
          if (audioRef.current && !isMuted) {
            audioRef.current.start(0);
          }
        }
        elapsedRef.current = next;
        setElapsedMs(next);
      }
      lastRafTimeRef.current = now;
      renderFrame(elapsedRef.current);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [renderFrame, isMuted, imagesReady]);

  const handleTogglePlay = () => {
    const nextPlay = !isPlaying;
    setIsPlaying(nextPlay);
    if (nextPlay) {
      if (!isMuted) {
        audioRef.current?.start(elapsedRef.current / 1000);
      }
    } else {
      audioRef.current?.stop();
    }
  };

  const handleRestart = () => {
    elapsedRef.current = 0;
    setElapsedMs(0);
    setIsPlaying(true);
    if (!isMuted) {
      audioRef.current?.start(0);
    }
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    audioRef.current?.setMuted(nextMuted);
    if (!nextMuted && isPlaying) {
      audioRef.current?.start(elapsedRef.current / 1000);
    }
  };

  const handleSeekToChapter = (startSec: number) => {
    const targetMs = startSec * 1000;
    elapsedRef.current = targetMs;
    setElapsedMs(targetMs);
    renderFrame(targetMs);
    if (isPlaying && !isMuted) {
      audioRef.current?.start(startSec);
    }
  };

  const handleCopyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(promoShareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handleExportVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas || exporting || typeof MediaRecorder === 'undefined') return;

    setExporting(true);
    setExportProgress(0);
    setIsPlaying(false);
    audioRef.current?.stop();

    try {
      await exportCanvasVideo({
        canvas,
        durationSec: TOTAL_DURATION_MS / 1000,
        filenameBase: 'mauritania-apps-football-promo-40s',
        drawFrame: (tSec) => {
          const ms = tSec * 1000;
          elapsedRef.current = ms;
          setElapsedMs(ms);
          renderFrame(ms);
        },
        onProgress: (pct) => setExportProgress(pct),
        prepareAudioStream: async () => {
          audioRef.current?.setMuted(false);
          setIsMuted(false);
          audioRef.current?.start(0);
          return audioRef.current?.getStream() ?? null;
        },
        stopAudio: () => audioRef.current?.stop(),
      });
    } finally {
      setExporting(false);
      setExportProgress(0);
      audioRef.current?.stop();
    }
  };

  const currentSec = elapsedMs / 1000;
  const activeChapter =
    PROMO_CHAPTERS.find(
      (c) => currentSec >= c.startSec && currentSec < c.endSec
    ) || PROMO_CHAPTERS[PROMO_CHAPTERS.length - 1];

  return (
    <div className="min-h-screen bg-[#050E09] text-white">
      {/* Clean 3-Zone Top Bar */}
      <header className="border-b border-white/10 bg-[#050E09]/90 backdrop-blur-md">
        <div
          aria-hidden="true"
          className="flex h-[3px] w-full overflow-hidden"
        >
          <span className="w-[15%] bg-[#D01C1F]" />
          <span className="w-[30%] bg-[#006233]" />
          <span className="w-[10%] bg-[#FFC400]" />
          <span className="w-[30%] bg-[#006233]" />
          <span className="w-[15%] bg-[#D01C1F]" />
        </div>
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={onBackToStore}
            className="flex cursor-pointer items-center gap-2.5 font-display text-base font-extrabold text-white transition-colors hover:text-[#FFC400] whitespace-nowrap shrink-0 sm:text-lg"
          >
            <CompanyLogo size="sm" />
            <span>شركة موريتانيا للتطبيقات</span>
          </button>

          <nav
            aria-label="أقسام الإعلان"
            className="hidden items-center gap-6 text-sm font-medium text-slate-300 md:flex"
          >
            <button
              type="button"
              onClick={() => handleSeekToChapter(0)}
              className="cursor-pointer py-1 transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              البداية
            </button>
            <button
              type="button"
              onClick={() => handleSeekToChapter(6)}
              className="cursor-pointer py-1 transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              30 تطبيق
            </button>
            <button
              type="button"
              onClick={() => handleSeekToChapter(21)}
              className="cursor-pointer py-1 transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              الحاسبة
            </button>
            <button
              type="button"
              onClick={() => handleSeekToChapter(28)}
              className="cursor-pointer py-1 transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              تتبع NKC
            </button>
          </nav>

          <button
            type="button"
            onClick={onGoToOrder}
            className="inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-lg bg-[#FFC400] px-4 py-2 font-display text-xs font-extrabold text-[#0A1D13] transition-colors hover:bg-[#FACC15] whitespace-nowrap shrink-0 sm:text-sm"
          >
            اطلب تطبيقك الآن
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          {/* Left / Right Cinema Player Stage (9:16 Vertical Stadium Frame) */}
          <div className="flex flex-col items-center lg:col-span-5">
            <div className="w-full max-w-[380px] overflow-hidden rounded-[32px] border border-white/15 bg-[#030906] shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
              <div className="relative aspect-[9/16] w-full bg-[#040C08]">
                <canvas
                  ref={canvasRef}
                  width={CANVAS_WIDTH}
                  height={CANVAS_HEIGHT}
                  className="h-full w-full object-contain"
                />
                {exporting && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/75 px-6 text-center backdrop-blur-sm">
                    <p className="font-display text-lg font-extrabold text-[#FFC400]">
                      جاري تجهيز وحفظ الفيديو... {exportProgress}%
                    </p>
                    <p className="mt-2 text-xs text-slate-300">
                      يتم الآن تسجيل الـ 40 ثانية بالصوت والمؤثرات كاملة
                    </p>
                  </div>
                )}
              </div>

              {/* Video Player Controls */}
              <div className="border-t border-white/10 bg-[#08150E] px-4 py-3.5">
                <div className="mb-3 flex items-center justify-between text-xs font-semibold text-slate-300 tabular-nums">
                  <span>{activeChapter.title}</span>
                  <span>
                    {Math.min(40, Math.floor(currentSec))}s / 40s
                  </span>
                </div>

                <input
                  type="range"
                  min={0}
                  max={TOTAL_DURATION_MS}
                  step={100}
                  value={elapsedMs}
                  aria-label="التقدم الزمني للإعلان"
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    elapsedRef.current = next;
                    setElapsedMs(next);
                    renderFrame(next);
                    if (isPlaying && !isMuted) {
                      audioRef.current?.start(next / 1000);
                    }
                  }}
                  className="mb-3.5 h-1.5 w-full cursor-pointer accent-[#FFC400]"
                />

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleTogglePlay}
                      disabled={exporting}
                      aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
                      className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#FFC400] px-4 py-2 font-display text-xs font-extrabold text-[#0A1D13] transition-colors hover:bg-[#FACC15] disabled:opacity-50"
                    >
                      {isPlaying ? (
                        <>
                          <Pause className="h-4 w-4" aria-hidden="true" />
                          <span>إيقاف</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4" aria-hidden="true" />
                          <span>تشغيل</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleRestart}
                      disabled={exporting}
                      aria-label="إعادة من البداية"
                      className="inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-slate-200 transition-colors hover:bg-white/10 disabled:opacity-50"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleToggleMute}
                    aria-label={isMuted ? 'تشغيل الصوت' : 'كتم الصوت'}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10"
                  >
                    {isMuted ? (
                      <>
                        <VolumeX className="h-4 w-4 text-red-400" aria-hidden="true" />
                        <span>صامت</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-4 w-4 text-[#FFC400]" aria-hidden="true" />
                        <span>الصوت</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Director & Explanation Panel */}
          <div className="flex flex-col justify-between gap-6 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#FFC400]">
                <span>إعلان رياضي احترافي</span>
                <span aria-hidden="true">·</span>
                <span>40 ثانية كاملة</span>
                <span aria-hidden="true">·</span>
                <span>عمودي 9:16 للموبايل ومنصات التواصل</span>
              </div>

              <h1 className="mt-3 font-display text-3xl font-extrabold leading-[1.25] text-white sm:text-4xl">
                إعلان شركة موريتانيا للتطبيقات — أسلوب أبطال الملاعب
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
                عرض دعائي حركي بمدة 40 ثانية يشرح كل خطوة داخل التطبيق بوضوح:
                من الـ 30 تطبيقاً جاهزاً ومعاينة الشاشات الأربع من الداخل، إلى
                حاسبة الأفكار الفورية وتتبع الطلب برقم NKC وحفظ الحساب.
              </p>

              {/* Primary Actions Bar */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => void handleExportVideo()}
                  disabled={exporting}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#006233] px-5 py-2.5 font-display text-sm font-bold text-white transition-colors hover:bg-[#058259] disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <Download className="h-4 w-4 text-[#FFC400]" aria-hidden="true" />
                  <span>
                    {exporting
                      ? `جاري التحميل (${exportProgress}%)`
                      : 'تحميل الفيديو (40 ثانية)'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopyShareUrl()}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-5 py-2.5 font-display text-sm font-bold text-white transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-4 w-4 text-[#FFC400]" aria-hidden="true" />
                      <span className="text-[#FFC400]">تم نسخ رابط الإعلان</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      <span>نسخ رابط الإعلان</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onBackToStore}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/15 px-5 py-2.5 font-display text-sm font-bold text-slate-200 transition-colors hover:border-[#FFC400]/50 hover:text-white whitespace-nowrap shrink-0"
                >
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  <span>فتح المتجر</span>
                </button>
              </div>

              {/* 6-Chapter Match Timeline (Interactive Seek) */}
              <div className="mt-8 border-t border-white/10 pt-6">
                <h2 className="mb-4 font-display text-base font-bold text-white">
                  مراحل الإعلان الست (اضغط على أي مرحلة للانتقال إليها)
                </h2>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {PROMO_CHAPTERS.map((chapter) => {
                    const isActive = activeChapter.id === chapter.id;
                    return (
                      <button
                        key={chapter.id}
                        type="button"
                        onClick={() => handleSeekToChapter(chapter.startSec)}
                        className={`flex cursor-pointer flex-col items-start gap-1 rounded-xl border p-3.5 text-right transition-colors ${
                          isActive
                            ? 'border-[#FFC400] bg-[#0B2517]'
                            : 'border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span
                            className={`font-display text-sm font-bold ${
                              isActive ? 'text-[#FFC400]' : 'text-white'
                            }`}
                          >
                            {chapter.title}
                          </span>
                          <span className="text-xs font-semibold text-slate-400 tabular-nums shrink-0">
                            {chapter.startSec}s–{chapter.endSec}s
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed text-slate-300">
                          {chapter.subtitle}
                        </p>
                        <span className="mt-0.5 text-[11px] font-medium text-emerald-300">
                          {chapter.transitionLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Clean Share Link Box */}
            <div className="flex flex-col gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-400">
                  الرابط المباشر للإعلان
                </p>
                <p
                  dir="ltr"
                  className="truncate text-sm font-semibold text-[#FFC400]"
                >
                  {promoShareUrl}
                </p>
              </div>
              <a
                href={promoShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-white/15 px-4 py-2 text-xs font-bold text-white transition-colors hover:border-[#FFC400] hover:text-[#FFC400] whitespace-nowrap shrink-0"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>فتح في نافذة مستقلة</span>
              </a>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
