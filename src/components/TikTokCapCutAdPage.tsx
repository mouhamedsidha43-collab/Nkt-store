import {useCallback, useEffect, useRef, useState} from 'react';
import {
  ArrowRight,
  Captions,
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
import {BANKILY_NUMBER, PUBLIC_STORE_URL} from '../data/storeData';
import {
  createTikTokTechnoAudioEngine,
  type TikTokAudioEngine,
} from '../utils/tiktokTechnoAudio';
import {exportCanvasVideo} from '../utils/videoExporter';

const SCENE1_NOTEBOOK_SRC =
  '/src/assets/images/tiktok_scene1_notebook_1796778445423.jpg';
const SCENE2_THINKING_SRC =
  '/src/assets/images/tiktok_scene2_thinking_1796778445283.jpg';
const SCENE4_MEETING_SRC =
  '/src/assets/images/tiktok_scene4_meeting_1796778445919.jpg';
const SCENE4_DESIGN_CODE_SRC =
  '/src/assets/images/tiktok_scene4_design_code_1796778446781.jpg';
const SCENE4_TESTING_SRC =
  '/src/assets/images/tiktok_scene4_testing_1796778447545.jpg';
const SCENE5_HAPPY_OWNER_SRC =
  '/src/assets/images/tiktok_scene5_happy_owner_1796778447232.jpg';

const TOTAL_DURATION_MS = 30000;
const CANVAS_W = 1080;
const CANVAS_H = 1920;

interface TikTokChapter {
  id: number;
  startSec: number;
  endSec: number;
  title: string;
  spokenText: string;
  visualSummary: string;
}

const TIKTOK_CHAPTERS: TikTokChapter[] = [
  {
    id: 1,
    startSec: 0,
    endSec: 3,
    title: '01. الخطاف (بدون شعار)',
    spokenText: 'عندك مشروع، وعندك فكرة... بس ما عندك تطبيق؟',
    visualSummary: 'صاحب محل في نواكشوط يكتب الطلبات في دفتر ورقي مليء بالشطب.',
  },
  {
    id: 2,
    startSec: 3,
    endSec: 8,
    title: '02. الفكرة والأيقونات العائمة',
    spokenText: 'متجر؟ حجوزات؟ توصيل؟ تعليم؟ أي فكرة في بالك...',
    visualSummary: 'شاب يفكر مع فقاعات أفكار مضيئة: متجر، حجز، توصيل، تعليم، مطعم.',
  },
  {
    id: 3,
    startSec: 8,
    endSec: 12,
    title: '03. الحل — Light Burst + Whoosh',
    spokenText: 'شركة موريتانيا للتطبيقات... نحوّل فكرتك إلى تطبيق حقيقي!',
    visualSummary: 'انفجار ضوء بنفسجي-أزرق مع زوم سريع وظهور الشعار بخط Cairo عريض.',
  },
  {
    id: 4,
    startSec: 12,
    endSec: 22,
    title: '04. رحلة الصنع (4 لقطات × 2.5 ث)',
    spokenText:
      'نسمع فكرتك، نصمم، نبرمج، ونختبر... ونتابعك خطوة بخطوة حتى النهاية!',
    visualSummary: 'اجتماع الفريق ← تصميم الواجهة ← البرمجة ← الاختبار على الهاتف.',
  },
  {
    id: 5,
    startSec: 22,
    endSec: 27,
    title: '05. النتيجة وإشعارات الطلبات',
    spokenText: 'وتطلع بتطبيقك جاهز، شغال، وباسمك!',
    visualSummary: 'صاحب المحل نفسه مبتسماً يستلم طلبات الزبائن مباشرة من التطبيق.',
  },
  {
    id: 6,
    startSec: 27,
    endSec: 30,
    title: '06. الدعوة للتواصل',
    spokenText: 'شركة موريتانيا للتطبيقات... فكرتك، تطبيقنا! تواصل معنا الآن!',
    visualSummary: 'خلفية بنفسجية-زرقاء مع الشعار و«كلمنا الآن 📲» ورقم الواتساب.',
  },
];

const TIKTOK_CAPTION_TEXT = `أي تطبيق في بالك، نصنعه! من الفكرة إلى التصميم والبرمجة والإطلاق مع شركة موريتانيا للتطبيقات 🚀📲
كلمنا الآن عبر الواتساب: ${BANKILY_NUMBER}
#موريتانيا #نواكشوط #تطبيقات #برمجة`;

interface TikTokCapCutAdPageProps {
  onBackToStore: () => void;
  onGoToOrder: () => void;
  onSwitchToFootballAd: () => void;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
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
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  zoom: number = 1,
  panX: number = 0,
  panY: number = 0
) {
  if (!img || !img.naturalWidth || !img.naturalHeight) return;
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = CANVAS_W / CANVAS_H;
  let drawW = CANVAS_W;
  let drawH = CANVAS_H;
  if (imgRatio > boxRatio) {
    drawH = CANVAS_H * zoom;
    drawW = drawH * imgRatio;
  } else {
    drawW = CANVAS_W * zoom;
    drawH = drawW / imgRatio;
  }
  const dx = (CANVAS_W - drawW) / 2 + panX;
  const dy = (CANVAS_H - drawH) / 2 + panY;
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

function drawPurpleBlueBase(ctx: CanvasRenderingContext2D) {
  const grad = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
  grad.addColorStop(0, '#4C1D95');
  grad.addColorStop(0.45, '#7B2FF7');
  grad.addColorStop(1, '#2563EB');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
}

function drawCompanyLogoMark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number
) {
  ctx.save();
  drawRoundedRect(ctx, x, y, size, size, size * 0.24);
  const grad = ctx.createLinearGradient(x, y, x + size, y + size);
  grad.addColorStop(0, '#7B2FF7');
  grad.addColorStop(1, '#2563EB');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 4;
  ctx.stroke();

  const pad = size * 0.22;
  drawRoundedRect(
    ctx,
    x + pad,
    y + pad,
    size - pad * 2,
    size - pad * 2,
    size * 0.14
  );
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(4, size * 0.055);
  ctx.stroke();

  // App spark dot inside frame
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMauritaniaMiniFlag(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 10);
  ctx.clip();
  ctx.fillStyle = '#D01C1F';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#006233';
  ctx.fillRect(x, y + h * 0.18, w, h * 0.64);
  const cx = x + w / 2;
  const sy = y + h * 0.34;
  const rOut = h * 0.125;
  const rIn = rOut * 0.44;
  ctx.fillStyle = '#FFC400';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? rOut : rIn;
    const px = cx + Math.cos(a) * rad;
    const py = sy + Math.sin(a) * rad;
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
}

function drawAutoCaption(
  ctx: CanvasRenderingContext2D,
  text: string,
  elapsedMs: number,
  sceneStartMs: number
) {
  const prog = easeOutCubic((elapsedMs - sceneStartMs) / 260);
  const words = text.split(' ');
  const mid = Math.ceil(words.length / 2);
  const line1 = words.length > 6 ? words.slice(0, mid).join(' ') : text;
  const line2 = words.length > 6 ? words.slice(mid).join(' ') : '';

  const boxH = line2 ? 156 : 96;
  const boxY = CANVAS_H - 310 - (line2 ? 32 : 0) + (1 - prog) * 18;

  ctx.save();
  ctx.globalAlpha = prog;
  drawRoundedRect(ctx, 58, boxY, CANVAS_W - 116, boxH, 24);
  ctx.fillStyle = 'rgba(11, 13, 28, 0.84)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(123, 47, 247, 0.78)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 38px Cairo, Tajawal, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  if (line2) {
    ctx.fillText(line1, CANVAS_W / 2, boxY + 52);
    ctx.fillStyle = '#E0E7FF';
    ctx.fillText(line2, CANVAS_W / 2, boxY + 106);
  } else {
    ctx.fillText(line1, CANVAS_W / 2, boxY + boxH / 2);
  }
  ctx.restore();
}

function drawBubbleIconVector(
  ctx: CanvasRenderingContext2D,
  kind: 'shop' | 'calendar' | 'delivery' | 'edu' | 'food',
  cx: number,
  cy: number
) {
  ctx.save();
  ctx.strokeStyle = '#FFFFFF';
  ctx.fillStyle = '#FFFFFF';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (kind === 'shop') {
    ctx.strokeRect(cx - 18, cy - 8, 36, 26);
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy - 8);
    ctx.lineTo(cx - 14, cy - 20);
    ctx.lineTo(cx + 14, cy - 20);
    ctx.lineTo(cx + 22, cy - 8);
    ctx.closePath();
    ctx.stroke();
  } else if (kind === 'calendar') {
    drawRoundedRect(ctx, cx - 18, cy - 15, 36, 32, 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 18, cy - 4);
    ctx.lineTo(cx + 18, cy - 4);
    ctx.moveTo(cx - 9, cy - 21);
    ctx.lineTo(cx - 9, cy - 12);
    ctx.moveTo(cx + 9, cy - 21);
    ctx.lineTo(cx + 9, cy - 12);
    ctx.stroke();
  } else if (kind === 'delivery') {
    ctx.strokeRect(cx - 22, cy - 12, 26, 20);
    ctx.beginPath();
    ctx.moveTo(cx + 4, cy - 6);
    ctx.lineTo(cx + 16, cy - 6);
    ctx.lineTo(cx + 22, cy + 2);
    ctx.lineTo(cx + 22, cy + 8);
    ctx.lineTo(cx + 4, cy + 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx - 12, cy + 13, 5, 0, Math.PI * 2);
    ctx.arc(cx + 13, cy + 13, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'edu') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 18);
    ctx.lineTo(cx + 24, cy - 6);
    ctx.lineTo(cx, cy + 6);
    ctx.lineTo(cx - 24, cy - 6);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy + 1);
    ctx.lineTo(cx - 14, cy + 15);
    ctx.quadraticCurveTo(cx, cy + 22, cx + 14, cy + 15);
    ctx.lineTo(cx + 14, cy + 1);
    ctx.stroke();
  } else {
    // Restaurant cloche/dome
    ctx.beginPath();
    ctx.arc(cx, cy + 6, 20, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy + 8);
    ctx.lineTo(cx + 24, cy + 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy - 16, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawScene1Hook(
  ctx: CanvasRenderingContext2D,
  elapsedMs: number,
  notebookImg: HTMLImageElement | null
) {
  drawPurpleBlueBase(ctx);
  const t = clamp01(elapsedMs / 3000);
  // Subtle handheld shake representing frustration (no logo!)
  const shakeX = Math.sin(elapsedMs * 0.025) * 6;
  const shakeY = Math.cos(elapsedMs * 0.021) * 4;
  drawCoverImage(ctx, notebookImg, 1.04 + t * 0.06, shakeX, shakeY);

  // Purple + Blue atmospheric lighting overlay
  const grad = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
  grad.addColorStop(0, 'rgba(123, 47, 247, 0.34)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.2)');
  grad.addColorStop(1, 'rgba(37, 99, 235, 0.65)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Big bold hook title at top-safe zone
  const titleP = easeOutBack(clamp01(elapsedMs / 480));
  ctx.save();
  ctx.globalAlpha = clamp01(titleP);
  ctx.translate(CANVAS_W / 2, 220);
  ctx.scale(0.9 + titleP * 0.1, 0.9 + titleP * 0.1);
  drawRoundedRect(ctx, -400, -70, 800, 140, 28);
  ctx.fillStyle = 'rgba(15, 16, 36, 0.78)';
  ctx.fill();
  ctx.strokeStyle = '#7B2FF7';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 54px Cairo, Tajawal, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('دفتر الطلبات ما عاد يكفي!', 0, 0);
  ctx.restore();
}

function drawScene2Ideas(
  ctx: CanvasRenderingContext2D,
  elapsedMs: number,
  thinkingImg: HTMLImageElement | null
) {
  const localMs = elapsedMs - 3000;
  const localT = clamp01(localMs / 5000);
  drawPurpleBlueBase(ctx);
  drawCoverImage(ctx, thinkingImg, 1.02 + localT * 0.06, 0, 40);

  const scrim = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  scrim.addColorStop(0, 'rgba(76, 29, 149, 0.58)');
  scrim.addColorStop(0.5, 'rgba(37, 99, 235, 0.12)');
  scrim.addColorStop(1, 'rgba(15, 23, 42, 0.78)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // 5 Glowing Floating Idea Bubbles above head
  const bubbles: Array<{
    label: string;
    kind: 'shop' | 'calendar' | 'delivery' | 'edu' | 'food';
    x: number;
    y: number;
    delay: number;
  }> = [
    {label: 'متجر', kind: 'shop', x: 210, y: 310, delay: 150},
    {label: 'حجز مواعيد', kind: 'calendar', x: 540, y: 210, delay: 650},
    {label: 'توصيل', kind: 'delivery', x: 870, y: 310, delay: 1150},
    {label: 'تعليم', kind: 'edu', x: 295, y: 525, delay: 1700},
    {label: 'مطعم', kind: 'food', x: 785, y: 525, delay: 2250},
  ];

  bubbles.forEach((b, idx) => {
    const p = easeOutBack(clamp01((localMs - b.delay) / 520));
    if (p <= 0) return;
    const bob = Math.sin(localMs * 0.005 + idx * 1.3) * 12;

    ctx.save();
    ctx.globalAlpha = clamp01(p);
    ctx.translate(b.x, b.y + bob);
    ctx.scale(p, p);

    // Outer glow aura
    const aura = ctx.createRadialGradient(0, 0, 20, 0, 0, 128);
    aura.addColorStop(0, 'rgba(123, 47, 247, 0.75)');
    aura.addColorStop(0.6, 'rgba(37, 99, 235, 0.35)');
    aura.addColorStop(1, 'rgba(37, 99, 235, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 128, 0, Math.PI * 2);
    ctx.fill();

    // Thought bubble container
    drawRoundedRect(ctx, -112, -74, 224, 148, 36);
    const bGrad = ctx.createLinearGradient(-112, -74, 112, 74);
    bGrad.addColorStop(0, '#7B2FF7');
    bGrad.addColorStop(1, '#2563EB');
    ctx.fillStyle = bGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 3;
    ctx.stroke();

    drawBubbleIconVector(ctx, b.kind, 0, -18);

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 30px Cairo, Tajawal, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(b.label, 0, 42);
    ctx.restore();
  });
}

function drawScene3LightBurstLogo(
  ctx: CanvasRenderingContext2D,
  elapsedMs: number
) {
  const localMs = elapsedMs - 8000;
  const localT = clamp01(localMs / 4000);

  drawPurpleBlueBase(ctx);

  // CapCut Light Burst rotating sun-rays
  ctx.save();
  ctx.translate(CANVAS_W / 2, CANVAS_H * 0.44);
  ctx.rotate(localT * 0.45);
  const rayCount = 16;
  for (let i = 0; i < rayCount; i++) {
    ctx.rotate((Math.PI * 2) / rayCount);
    const rayGrad = ctx.createLinearGradient(0, 0, 0, -1100);
    rayGrad.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
    rayGrad.addColorStop(0.4, 'rgba(123, 47, 247, 0.26)');
    rayGrad.addColorStop(1, 'rgba(37, 99, 235, 0)');
    ctx.fillStyle = rayGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-95, -1100);
    ctx.lineTo(95, -1100);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Initial Light Burst Flash at 8.0s
  const burstFade = clamp01(1 - localMs / 750);
  if (burstFade > 0) {
    ctx.save();
    ctx.globalAlpha = burstFade * 0.9;
    const flash = ctx.createRadialGradient(
      CANVAS_W / 2,
      CANVAS_H * 0.44,
      20,
      CANVAS_W / 2,
      CANVAS_H * 0.44,
      800 * (1 - burstFade * 0.5)
    );
    flash.addColorStop(0, '#FFFFFF');
    flash.addColorStop(0.45, '#C084FC');
    flash.addColorStop(1, 'rgba(37, 99, 235, 0)');
    ctx.fillStyle = flash;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.restore();
  }

  // Fast Zoom-In Logo & Bold Brand Name
  const zoomP = easeOutBack(clamp01(localMs / 680));
  ctx.save();
  ctx.translate(CANVAS_W / 2, CANVAS_H * 0.43);
  ctx.scale(0.35 + zoomP * 0.65, 0.35 + zoomP * 0.65);

  drawCompanyLogoMark(ctx, -180, -240, 175);
  drawMauritaniaMiniFlag(ctx, 25, -220, 200, 130);

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 66px Cairo, Tajawal, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('شركة موريتانيا للتطبيقات', 0, 50);

  ctx.font = '800 42px Tajawal, Cairo, sans-serif';
  ctx.fillStyle = '#FDE047';
  ctx.fillText('«أي تطبيق في بالك، نصنعه»', 0, 150);
  ctx.restore();
}

function drawScene4FourSteps(
  ctx: CanvasRenderingContext2D,
  elapsedMs: number,
  imgs: {
    meeting: HTMLImageElement | null;
    designCode: HTMLImageElement | null;
    testing: HTMLImageElement | null;
  }
) {
  const localMs = elapsedMs - 12000; // 12s -> 22s (10 seconds = 4 shots × 2.5s)
  const stepIdx = Math.min(3, Math.floor(localMs / 2500));
  const shotElapsed = localMs - stepIdx * 2500;
  const shotT = clamp01(shotElapsed / 2500);

  drawPurpleBlueBase(ctx);

  if (stepIdx === 0) {
    drawCoverImage(ctx, imgs.meeting, 1.03 + shotT * 0.08, 0, 0);
  } else if (stepIdx === 1) {
    // Designer UI monitor half
    drawCoverImage(ctx, imgs.designCode, 1.15 + shotT * 0.08, 95, -20);
  } else if (stepIdx === 2) {
    // Programmer coding half
    drawCoverImage(ctx, imgs.designCode, 1.2 + shotT * 0.1, -110, 20);
  } else {
    // Real phone testing
    drawCoverImage(ctx, imgs.testing, 1.04 + shotT * 0.08, 0, 0);
  }

  // Cohesive Purple-Blue tint
  const scrim = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  scrim.addColorStop(0, 'rgba(30, 27, 75, 0.84)');
  scrim.addColorStop(0.28, 'rgba(123, 47, 247, 0.18)');
  scrim.addColorStop(0.74, 'rgba(37, 99, 235, 0.24)');
  scrim.addColorStop(1, 'rgba(15, 23, 42, 0.88)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Animated 4-step journey bar: "فكرة ← تصميم ← برمجة ← إطلاق"
  const steps = ['فكرة', 'تصميم', 'برمجة', 'إطلاق'];
  ctx.save();
  drawRoundedRect(ctx, 48, 128, CANVAS_W - 96, 176, 30);
  ctx.fillStyle = 'rgba(11, 13, 28, 0.86)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(123, 47, 247, 0.85)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#C4B5FD';
  ctx.font = '700 28px Tajawal, Cairo, sans-serif';
  ctx.fillText('رحلة صنع تطبيقك معنا — خطوة بخطوة', CANVAS_W / 2, 172);

  const cellW = 212;
  const startX = CANVAS_W - 82 - cellW;
  steps.forEach((label, i) => {
    const bx = startX - i * 238;
    const isCurrent = i === stepIdx;
    const isPassed = i < stepIdx;
    drawRoundedRect(ctx, bx, 208, cellW, 68, 20);
    if (isCurrent) {
      const sg = ctx.createLinearGradient(bx, 208, bx + cellW, 276);
      sg.addColorStop(0, '#7B2FF7');
      sg.addColorStop(1, '#2563EB');
      ctx.fillStyle = sg;
    } else if (isPassed) {
      ctx.fillStyle = 'rgba(37, 99, 235, 0.42)';
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    }
    ctx.fill();
    if (isCurrent) {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 30px Cairo, Tajawal, sans-serif';
    ctx.fillText(label, bx + cellW / 2, 243);

    if (i < steps.length - 1) {
      ctx.fillStyle = isPassed || isCurrent ? '#FDE047' : '#94A3B8';
      ctx.font = '800 28px Cairo, sans-serif';
      ctx.fillText('←', bx - 13, 243);
    }
  });
  ctx.restore();

  // Shot subtitle label at mid-top
  const shotTitles = [
    '1. جلسة فهم الفكرة وتخطيط الشاشات',
    '2. تصميم واجهة احترافية سهلة الاستخدام',
    '3. برمجة سريعة وآمنة بأحدث التقنيات',
    '4. اختبار شامل على هواتف حقيقية',
  ];
  const cardP = easeOutCubic(shotElapsed / 320);
  ctx.save();
  ctx.globalAlpha = cardP;
  drawRoundedRect(ctx, 110, 340, CANVAS_W - 220, 74, 20);
  ctx.fillStyle = 'rgba(123, 47, 247, 0.85)';
  ctx.fill();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 30px Cairo, Tajawal, sans-serif';
  ctx.fillText(shotTitles[stepIdx], CANVAS_W / 2, 378);
  ctx.restore();
}

function drawScene5ResultHappy(
  ctx: CanvasRenderingContext2D,
  elapsedMs: number,
  happyImg: HTMLImageElement | null
) {
  const localMs = elapsedMs - 22000;
  const localT = clamp01(localMs / 5000);

  drawPurpleBlueBase(ctx);
  drawCoverImage(ctx, happyImg, 1.03 + localT * 0.06, 0, -20);

  const scrim = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  scrim.addColorStop(0, 'rgba(15, 23, 42, 0.65)');
  scrim.addColorStop(0.45, 'rgba(15, 23, 42, 0.05)');
  scrim.addColorStop(1, 'rgba(15, 23, 42, 0.85)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Incoming order alert banners popping up!
  const alerts = [
    {
      title: 'طلب جديد #NKC-1048',
      sub: 'توصيل لباب المنزل · تفرغ زينة',
      price: '15,000 أوقية',
      delay: 450,
    },
    {
      title: 'طلب مؤكد من زبون دائم',
      sub: 'تم إرسال الطلب عبر تطبيق محلك',
      price: '8,500 أوقية',
      delay: 1650,
    },
    {
      title: 'إشعار فوري — طلب جديد',
      sub: 'محلك يعمل 24 ساعة باستقلالية كاملة',
      price: '22,000 أوقية',
      delay: 2850,
    },
  ];

  alerts.forEach((al, idx) => {
    const p = easeOutBack(clamp01((localMs - al.delay) / 520));
    if (p <= 0) return;
    const ay = 160 + idx * 144;
    const ax = 68;
    const aw = CANVAS_W - 136;

    ctx.save();
    ctx.globalAlpha = clamp01(p);
    ctx.translate(CANVAS_W / 2, ay + 60);
    ctx.scale(0.88 + p * 0.12, 0.88 + p * 0.12);
    ctx.translate(-CANVAS_W / 2, -(ay + 60));

    drawRoundedRect(ctx, ax, ay, aw, 120, 26);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.fill();
    ctx.strokeStyle = '#7B2FF7';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Accent square indicator
    drawRoundedRect(ctx, ax + aw - 92, ay + 24, 68, 68, 18);
    const ig = ctx.createLinearGradient(ax + aw - 92, ay + 24, ax + aw - 24, ay + 92);
    ig.addColorStop(0, '#7B2FF7');
    ig.addColorStop(1, '#2563EB');
    ctx.fillStyle = ig;
    ctx.fill();

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 32px Cairo, sans-serif';
    ctx.fillText('✓', ax + aw - 58, ay + 59);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#0F172A';
    ctx.font = '800 31px Cairo, Tajawal, sans-serif';
    ctx.fillText(al.title, ax + aw - 114, ay + 42);

    ctx.fillStyle = '#475569';
    ctx.font = '600 23px Tajawal, Cairo, sans-serif';
    ctx.fillText(al.sub, ax + aw - 114, ay + 84);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#7B2FF7';
    ctx.font = '900 29px Cairo, sans-serif';
    ctx.fillText(al.price, ax + 28, ay + 60);
    ctx.restore();
  });
}

function drawScene6Cta(ctx: CanvasRenderingContext2D, elapsedMs: number) {
  const localMs = elapsedMs - 27000;
  drawPurpleBlueBase(ctx);

  // Dynamic glowing concentric waves behind center logo
  ctx.save();
  const aura = ctx.createRadialGradient(
    CANVAS_W / 2,
    560,
    40,
    CANVAS_W / 2,
    560,
    620
  );
  aura.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
  aura.addColorStop(0.5, 'rgba(123, 47, 247, 0.35)');
  aura.addColorStop(1, 'rgba(37, 99, 235, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.restore();

  const logoP = easeOutBack(clamp01(localMs / 500));
  ctx.save();
  ctx.globalAlpha = clamp01(logoP);
  ctx.translate(CANVAS_W / 2, 410);
  ctx.scale(0.8 + logoP * 0.2, 0.8 + logoP * 0.2);
  drawCompanyLogoMark(ctx, -185, -100, 175);
  drawMauritaniaMiniFlag(ctx, 20, -80, 195, 128);
  ctx.restore();

  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 60px Cairo, Tajawal, sans-serif';
  ctx.fillText('شركة موريتانيا للتطبيقات', CANVAS_W / 2, 625);

  ctx.fillStyle = '#E0E7FF';
  ctx.font = '800 38px Tajawal, Cairo, sans-serif';
  ctx.fillText('فكرتك، تطبيقنا!', CANVAS_W / 2, 708);
  ctx.restore();

  // Persistent Big "كلمنا الآن 📲" + WhatsApp number box
  const pulse = 1 + Math.sin(localMs * 0.01) * 0.03;
  ctx.save();
  ctx.translate(CANVAS_W / 2, 980);
  ctx.scale(pulse, pulse);

  drawRoundedRect(ctx, -410, -145, 820, 290, 42);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#7B2FF7';
  ctx.font = '900 64px Cairo, Tajawal, sans-serif';
  ctx.fillText('كلمنا الآن 📲', 0, -60);

  ctx.direction = 'ltr';
  ctx.fillStyle = '#0F172A';
  ctx.font = '900 72px Cairo, sans-serif';
  ctx.fillText(`+222 ${BANKILY_NUMBER}`, 0, 52);
  ctx.restore();

  // Social accounts & hashtags strip
  ctx.save();
  drawRoundedRect(ctx, 84, 1210, CANVAS_W - 168, 180, 28);
  ctx.fillStyle = 'rgba(11, 13, 28, 0.52)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 32px Tajawal, Cairo, sans-serif';
  ctx.fillText(
    'تيك توك · فيسبوك · إنستقرام · واتساب مباشر',
    CANVAS_W / 2,
    1272
  );
  ctx.fillStyle = '#FDE047';
  ctx.font = '700 28px Cairo, sans-serif';
  ctx.fillText('#موريتانيا   #نواكشوط   #تطبيقات   #برمجة', CANVAS_W / 2, 1335);
  ctx.restore();
}

function drawCutTransition(ctx: CanvasRenderingContext2D, elapsedMs: number) {
  const cuts = [3000, 8000, 12000, 14500, 17000, 19500, 22000, 27000];
  for (const c of cuts) {
    const diff = elapsedMs - c;
    if (Math.abs(diff) > 220) continue;
    const t = clamp01((diff + 220) / 440);
    const alpha = Math.sin(t * Math.PI);

    ctx.save();
    ctx.globalAlpha = alpha * (c === 8000 ? 0.92 : 0.72);
    const g = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
    g.addColorStop(0, '#7B2FF7');
    g.addColorStop(0.5, c === 8000 ? '#FFFFFF' : '#60A5FA');
    g.addColorStop(1, '#2563EB');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.restore();
  }
}

function drawTopProgressBar(ctx: CanvasRenderingContext2D, elapsedMs: number) {
  const prog = clamp01(elapsedMs / TOTAL_DURATION_MS);
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.fillRect(0, 0, CANVAS_W, 10);
  const grad = ctx.createLinearGradient(0, 0, CANVAS_W, 0);
  grad.addColorStop(0, '#7B2FF7');
  grad.addColorStop(1, '#2563EB');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_W * prog, 10);
  ctx.restore();
}

export function TikTokCapCutAdPage({
  onBackToStore,
  onGoToOrder,
  onSwitchToFootballAd,
}: TikTokCapCutAdPageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<TikTokAudioEngine | null>(null);
  const imgsRef = useRef<{
    notebook: HTMLImageElement | null;
    thinking: HTMLImageElement | null;
    meeting: HTMLImageElement | null;
    designCode: HTMLImageElement | null;
    testing: HTMLImageElement | null;
    happyOwner: HTMLImageElement | null;
  }>({
    notebook: null,
    thinking: null,
    meeting: null,
    designCode: null,
    testing: null,
    happyOwner: null,
  });

  const [assetsReady, setAssetsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [captionsEnabled, setCaptionsEnabled] = useState(true);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCaption, setCopiedCaption] = useState(false);

  const elapsedRef = useRef(0);
  const isPlayingRef = useRef(true);
  const captionsRef = useRef(true);
  const lastRafRef = useRef<number | null>(null);

  captionsRef.current = captionsEnabled;

  const shareUrl =
    typeof window !== 'undefined' &&
    window.location.origin &&
    !window.location.origin.includes('ais-dev-')
      ? `${window.location.origin}/tiktok`
      : `${PUBLIC_STORE_URL}/tiktok`;

  useEffect(() => {
    let alive = true;
    void Promise.all([
      loadOptionalImage(SCENE1_NOTEBOOK_SRC),
      loadOptionalImage(SCENE2_THINKING_SRC),
      loadOptionalImage(SCENE4_MEETING_SRC),
      loadOptionalImage(SCENE4_DESIGN_CODE_SRC),
      loadOptionalImage(SCENE4_TESTING_SRC),
      loadOptionalImage(SCENE5_HAPPY_OWNER_SRC),
    ]).then(([notebook, thinking, meeting, designCode, testing, happyOwner]) => {
      if (!alive) return;
      imgsRef.current = {
        notebook,
        thinking,
        meeting,
        designCode,
        testing,
        happyOwner,
      };
      setAssetsReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    audioRef.current = createTikTokTechnoAudioEngine();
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

    const clamped = Math.max(0, Math.min(TOTAL_DURATION_MS, ms));
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    let spoken = '';
    let sceneStartMs = 0;

    if (clamped < 3000) {
      drawScene1Hook(ctx, clamped, imgsRef.current.notebook);
      spoken = TIKTOK_CHAPTERS[0].spokenText;
      sceneStartMs = 0;
    } else if (clamped < 8000) {
      drawScene2Ideas(ctx, clamped, imgsRef.current.thinking);
      spoken = TIKTOK_CHAPTERS[1].spokenText;
      sceneStartMs = 3000;
    } else if (clamped < 12000) {
      drawScene3LightBurstLogo(ctx, clamped);
      spoken = TIKTOK_CHAPTERS[2].spokenText;
      sceneStartMs = 8000;
    } else if (clamped < 22000) {
      drawScene4FourSteps(ctx, clamped, {
        meeting: imgsRef.current.meeting,
        designCode: imgsRef.current.designCode,
        testing: imgsRef.current.testing,
      });
      spoken = TIKTOK_CHAPTERS[3].spokenText;
      sceneStartMs = 12000;
    } else if (clamped < 27000) {
      drawScene5ResultHappy(ctx, clamped, imgsRef.current.happyOwner);
      spoken = TIKTOK_CHAPTERS[4].spokenText;
      sceneStartMs = 22000;
    } else {
      drawScene6Cta(ctx, clamped);
      spoken = TIKTOK_CHAPTERS[5].spokenText;
      sceneStartMs = 27000;
    }

    if (captionsRef.current && spoken) {
      drawAutoCaption(ctx, spoken, clamped, sceneStartMs);
    }

    drawCutTransition(ctx, clamped);
    drawTopProgressBar(ctx, clamped);
  }, []);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    let raf = 0;
    const tick = (now: number) => {
      if (lastRafRef.current !== null && isPlayingRef.current) {
        const dt = Math.min(80, now - lastRafRef.current);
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
      lastRafRef.current = now;
      renderFrame(elapsedRef.current);
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [renderFrame, isMuted, assetsReady]);

  const handleTogglePlay = () => {
    const next = !isPlaying;
    setIsPlaying(next);
    if (next) {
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
    const next = !isMuted;
    setIsMuted(next);
    audioRef.current?.setMuted(next);
    if (!next && isPlaying) {
      audioRef.current?.start(elapsedRef.current / 1000);
    }
  };

  const handleSeek = (sec: number) => {
    const ms = sec * 1000;
    elapsedRef.current = ms;
    setElapsedMs(ms);
    renderFrame(ms);
    if (isPlaying && !isMuted) {
      audioRef.current?.start(sec);
    }
  };

  const handleCopyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(TIKTOK_CAPTION_TEXT);
      setCopiedCaption(true);
      setTimeout(() => setCopiedCaption(false), 2500);
    } catch {
      setCopiedCaption(true);
      setTimeout(() => setCopiedCaption(false), 2500);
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
        filenameBase: 'mauritania-apps-tiktok-30s',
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
    TIKTOK_CHAPTERS.find(
      (c) => currentSec >= c.startSec && currentSec < c.endSec
    ) || TIKTOK_CHAPTERS[TIKTOK_CHAPTERS.length - 1];

  return (
    <div className="min-h-screen bg-[#0B0D1C] text-white">
      <header className="border-b border-white/10 bg-[#0B0D1C]/90 backdrop-blur-md">
        <div
          aria-hidden="true"
          className="h-[3px] w-full bg-gradient-to-l from-[#2563EB] via-[#7B2FF7] to-[#2563EB]"
        />
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={onBackToStore}
            className="flex cursor-pointer items-center gap-2.5 font-display text-base font-extrabold text-white transition-colors hover:text-[#A78BFA] whitespace-nowrap shrink-0 sm:text-lg"
          >
            <CompanyLogo size="sm" />
            <span>شركة موريتانيا للتطبيقات</span>
          </button>

          <nav
            aria-label="التنقل السريع"
            className="hidden items-center gap-6 text-sm font-medium text-slate-300 md:flex"
          >
            <button
              type="button"
              onClick={() => handleSeek(0)}
              className="cursor-pointer py-1 transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              الخطاف
            </button>
            <button
              type="button"
              onClick={() => handleSeek(8)}
              className="cursor-pointer py-1 transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              ظهور الشعار
            </button>
            <button
              type="button"
              onClick={() => handleSeek(12)}
              className="cursor-pointer py-1 transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              رحلة الصنع
            </button>
            <button
              type="button"
              onClick={onSwitchToFootballAd}
              className="cursor-pointer py-1 transition-colors hover:text-[#FFC400] whitespace-nowrap shrink-0"
            >
              إعلان كرة القدم (40ث)
            </button>
          </nav>

          <button
            type="button"
            onClick={onGoToOrder}
            className="inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-lg bg-gradient-to-l from-[#7B2FF7] to-[#2563EB] px-4 py-2 font-display text-xs font-extrabold text-white transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 sm:text-sm"
          >
            اطلب تطبيقك
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          {/* 9:16 Vertical TikTok Player Stage */}
          <div className="flex flex-col items-center lg:col-span-5">
            <div className="w-full max-w-[380px] overflow-hidden rounded-[32px] border border-[#7B2FF7]/40 bg-[#070812] shadow-[0_24px_64px_rgba(123,47,247,0.28)]">
              <div className="relative aspect-[9/16] w-full bg-[#070812]">
                <canvas
                  ref={canvasRef}
                  width={CANVAS_W}
                  height={CANVAS_H}
                  className="h-full w-full object-contain"
                />
                {exporting && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 px-6 text-center backdrop-blur-sm">
                    <p className="font-display text-lg font-extrabold text-[#A78BFA]">
                      جاري حفظ فيديو تيك توك... {exportProgress}%
                    </p>
                    <p className="mt-2 text-xs text-slate-300">
                      يتم تسجيل الـ 30 ثانية كاملة مع إيقاع 115 BPM ومؤثر Whoosh
                    </p>
                  </div>
                )}
              </div>

              {/* Player Controls */}
              <div className="border-t border-white/10 bg-[#111428] px-4 py-3.5">
                <div className="mb-2.5 flex items-center justify-between text-xs font-semibold text-slate-300 tabular-nums">
                  <span>{activeChapter.title}</span>
                  <span>
                    {Math.min(30, Math.floor(currentSec))}s / 30s
                  </span>
                </div>

                <input
                  type="range"
                  min={0}
                  max={TOTAL_DURATION_MS}
                  step={100}
                  value={elapsedMs}
                  aria-label="الخط الزمني للإعلان"
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    elapsedRef.current = next;
                    setElapsedMs(next);
                    renderFrame(next);
                    if (isPlaying && !isMuted) {
                      audioRef.current?.start(next / 1000);
                    }
                  }}
                  className="mb-3.5 h-1.5 w-full cursor-pointer accent-[#7B2FF7]"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleTogglePlay}
                      disabled={exporting}
                      aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
                      className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-gradient-to-l from-[#7B2FF7] to-[#2563EB] px-4 py-2 font-display text-xs font-extrabold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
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
                      aria-label="إعادة التشغيل"
                      className="inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-slate-200 transition-colors hover:bg-white/10 disabled:opacity-50"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCaptionsEnabled((v) => !v)}
                      aria-label="تبديل الترجمة التلقائية"
                      className={`inline-flex min-h-[40px] cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors ${
                        captionsEnabled
                          ? 'border-[#7B2FF7] bg-[#7B2FF7]/25 text-white'
                          : 'border-white/15 bg-white/5 text-slate-400'
                      }`}
                    >
                      <Captions className="h-4 w-4" aria-hidden="true" />
                      <span>الترجمة</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleToggleMute}
                      aria-label={isMuted ? 'تشغيل الصوت' : 'كتم الصوت'}
                      className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10"
                    >
                      {isMuted ? (
                        <VolumeX className="h-4 w-4 text-red-400" aria-hidden="true" />
                      ) : (
                        <Volume2 className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Director Breakdown & Export Controls */}
          <div className="flex flex-col justify-between gap-6 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#A78BFA]">
                <span>إعلان تيك توك 9:16</span>
                <span aria-hidden="true">·</span>
                <span>30 ثانية</span>
                <span aria-hidden="true">·</span>
                <span>موسيقى تكنو 115 BPM</span>
                <span aria-hidden="true">·</span>
                <span>ترجمة تلقائية مدمجة</span>
              </div>

              <h1 className="mt-3 font-display text-3xl font-extrabold leading-[1.28] text-white sm:text-4xl">
                شركة موريتانيا للتطبيقات: «أي تطبيق في بالك، نصنعه»
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
                إعلان عمودي كامل مطابق للسيناريو: يبدأ بالخطاف في نواكشوط دون
                شعار، يمر عبر الأفكار العائمة وانفجار الضوء البنفسجي-الأزرق،
                يعرض اللقطات الأربع لرحلة الصنع، ثم النتيجة والدعوة للتواصل.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => void handleExportVideo()}
                  disabled={exporting}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg bg-gradient-to-l from-[#7B2FF7] to-[#2563EB] px-5 py-2.5 font-display text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {exporting
                      ? `جاري التحميل (${exportProgress}%)`
                      : 'تحميل الفيديو الجاهز للنشر (30ث)'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopyShareUrl()}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-5 py-2.5 font-display text-sm font-bold text-white transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
                      <span className="text-[#A78BFA]">تم نسخ الرابط</span>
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
                  onClick={() => void handleCopyCaption()}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 font-display text-sm font-bold text-slate-200 transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
                >
                  {copiedCaption ? (
                    <>
                      <Check className="h-4 w-4 text-[#60A5FA]" aria-hidden="true" />
                      <span className="text-[#60A5FA]">تم نسخ الوصف والهاشتاقات</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      <span>نسخ وصف تيك توك</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onBackToStore}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/15 px-4 py-2.5 font-display text-sm font-bold text-slate-200 transition-colors hover:border-[#7B2FF7] hover:text-white whitespace-nowrap shrink-0"
                >
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  <span>المتجر</span>
                </button>
              </div>

              {/* 6 Scenes Storyboard Grid */}
              <div className="mt-8 border-t border-white/10 pt-6">
                <h2 className="mb-4 font-display text-base font-bold text-white">
                  المشاهد الست والترجمة المنطوقة (اضغط للانتقال لأي مشهد)
                </h2>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {TIKTOK_CHAPTERS.map((chapter) => {
                    const isActive = activeChapter.id === chapter.id;
                    return (
                      <button
                        key={chapter.id}
                        type="button"
                        onClick={() => handleSeek(chapter.startSec)}
                        className={`flex cursor-pointer flex-col items-start gap-1 rounded-xl border p-3.5 text-right transition-colors ${
                          isActive
                            ? 'border-[#7B2FF7] bg-[#1A1438]'
                            : 'border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span
                            className={`font-display text-sm font-bold ${
                              isActive ? 'text-[#C4B5FD]' : 'text-white'
                            }`}
                          >
                            {chapter.title}
                          </span>
                          <span className="text-xs font-semibold text-slate-400 tabular-nums shrink-0">
                            {chapter.startSec}s–{chapter.endSec}s
                          </span>
                        </div>
                        <p className="text-xs font-medium text-blue-200">
                          «{chapter.spokenText}»
                        </p>
                        <p className="text-[11px] leading-relaxed text-slate-400">
                          {chapter.visualSummary}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Direct Link Box */}
            <div className="flex flex-col gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-400">
                  رابط إعلان تيك توك المباشر
                </p>
                <p
                  dir="ltr"
                  className="truncate text-sm font-semibold text-[#C4B5FD]"
                >
                  {shareUrl}
                </p>
              </div>
              <a
                href={shareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-white/15 px-4 py-2 text-xs font-bold text-white transition-colors hover:border-[#7B2FF7] hover:text-[#C4B5FD] whitespace-nowrap shrink-0"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>فتح الرابط</span>
              </a>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
