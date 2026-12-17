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
  createMotionAudioEngine,
  type MotionAudioEngine,
} from '../utils/motionAudio';
import {exportCanvasVideo} from '../utils/videoExporter';

const CANVAS_W = 1080;
const CANVAS_H = 1920;

type AdDurationMode = 30 | 15;

interface MotionChapter {
  id: number;
  startSec: number;
  endSec: number;
  title: string;
  voiceover: string;
  visualNote: string;
}

const CHAPTERS_30S: MotionChapter[] = [
  {
    id: 1,
    startSec: 0,
    endSec: 4,
    title: '01. الخطّاف — الهلال والانفجار الذهبي',
    voiceover: '«عندك فكرة؟ مشروع؟ حلم؟»',
    visualNote: 'شاشة سوداء، هلال ونجمة ذهبيان ينفجران لجزيئات تشكل هاتفاً.',
  },
  {
    id: 2,
    startSec: 4,
    endSec: 9,
    title: '02. المشكلة — تحطيم العوائق',
    voiceover: '«التطبيقات كانت صعبة وغالية وبطيئة...»',
    visualNote: 'تطاير وتحطم أيقونات التعقيد والتأخير والتكلفة واحدة تلو الأخرى.',
  },
  {
    id: 3,
    startSec: 9,
    endSec: 13,
    title: '03. الكشف عن الشعار والعلم',
    voiceover: '«لكن الحين… مع شركة موريتانيا للتطبيقات، الأمر مختلف!»',
    visualNote: 'ضربة طبل تفتح الخلفية الخضراء (#006233) مع انسياب العلم الموريتاني.',
  },
  {
    id: 4,
    startSec: 13,
    endSec: 22,
    title: '04. الخيارات الثلاثة (أخضر · أصفر · أحمر)',
    voiceover:
      '«اختر من 30 تطبيقاً جاهزاً، أو صمّم تطبيقك الخاص، وتابع طلبك لحظة بلحظة.»',
    visualNote: 'انزلاق 3 بطاقات سريعة: 30 أيقونة، قلم يرسم تطبيقاً، تتبع بعلامة ✓.',
  },
  {
    id: 5,
    startSec: 22,
    endSec: 26,
    title: '05. الثقة — فريق واتساب معك دائماً',
    voiceover: '«وفريقنا معك على واتساب… دائماً.»',
    visualNote: 'يد تمسك الهاتف مع نبض زر واتساب (#25A244) ورد فوري مباشر.',
  },
  {
    id: 6,
    startSec: 26,
    endSec: 30,
    title: '06. الخاتمة — الحلقة الذهبية والهلال',
    voiceover: '«شركة موريتانيا للتطبيقات… تطبيقك، بأيدٍ موريتانية.»',
    visualNote: 'الشعار وسط حلقة ذهبية (#FFC400) وهلال يشرق من الأسفل مع زر الطلب.',
  },
];

const CHAPTERS_15S: MotionChapter[] = [
  {
    id: 1,
    startSec: 0,
    endSec: 2.2,
    title: '01. فكرة؟ 💡',
    voiceover: '«فكرة؟»',
    visualNote: 'انفجار ذهبي يشكل هاتفاً على شاشة سوداء.',
  },
  {
    id: 2,
    startSec: 2.2,
    endSec: 5,
    title: '02. 30 تطبيقاً جاهزاً',
    voiceover: '«اختر من 30 تطبيقاً جاهزاً»',
    visualNote: 'الكشف الأخضر وشبكة الـ 30 أيقونة المتلألئة.',
  },
  {
    id: 3,
    startSec: 5,
    endSec: 8.2,
    title: '03. أو اطلب تصميمك الخاص',
    voiceover: '«أو اطلب تصميمك الخاص»',
    visualNote: 'البطاقة الصفراء والقلم يرسم واجهة تطبيق حي.',
  },
  {
    id: 4,
    startSec: 8.2,
    endSec: 11.2,
    title: '04. وتابع طلبك لحظة بلحظة',
    voiceover: '«وتابع طلبك لحظة بلحظة»',
    visualNote: 'البطاقة الحمراء وشريط التقدم ينتهي بعلامة ✓.',
  },
  {
    id: 5,
    startSec: 11.2,
    endSec: 15,
    title: '05. تطبيقك بأيدٍ موريتانية 🇲🇷',
    voiceover: '«شركة موريتانيا للتطبيقات.. تطبيقك بأيدٍ موريتانية»',
    visualNote: 'الخاتمة الذهبية وزر اطلب تطبيقك الآن.',
  },
];

interface MauritaniaMotionAdPageProps {
  onBackToStore: () => void;
  onGoToOrder: () => void;
  onSwitchToTikTok: () => void;
  onSwitchToFootball: () => void;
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

function easeInOutCubic(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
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

function drawGoldCrescentAndStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number = 1,
  glowBlur: number = 28
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.shadowColor = '#FFC400';
  ctx.shadowBlur = glowBlur;
  ctx.fillStyle = '#FFC400';

  // Five-pointed star
  const starY = -56;
  const rOut = 28;
  const rIn = 12;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? rOut : rIn;
    const px = Math.cos(angle) * rad;
    const py = starY + Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // Upward-opening crescent
  ctx.beginPath();
  ctx.arc(0, -10, 74, 0.14 * Math.PI, 0.86 * Math.PI, false);
  ctx.arc(0, -48, 82, 0.82 * Math.PI, 0.18 * Math.PI, true);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawAmbientCornerEmblem(
  ctx: CanvasRenderingContext2D,
  elapsedMs: number
) {
  const pulse = 18 + Math.sin(elapsedMs * 0.005) * 6;
  ctx.save();
  ctx.globalAlpha = 0.85;
  drawGoldCrescentAndStar(ctx, 118, 128, 0.42, pulse);
  ctx.restore();
}

function drawWavingMauritaniaFlag(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  timeMs: number
) {
  ctx.save();
  const strips = 26;
  const sw = w / strips;
  for (let i = 0; i < strips; i++) {
    const t = i / strips;
    const waveY = Math.sin(t * Math.PI * 2.5 - timeMs * 0.007) * 14 * t;
    const sx = x + i * sw;
    const sy = y + waveY;

    // Red top
    ctx.fillStyle = '#C8161D';
    ctx.fillRect(sx, sy, sw + 1, h * 0.18);
    // Green center
    ctx.fillStyle = '#006233';
    ctx.fillRect(sx, sy + h * 0.18, sw + 1, h * 0.64);
    // Red bottom
    ctx.fillStyle = '#C8161D';
    ctx.fillRect(sx, sy + h * 0.82, sw + 1, h * 0.18);
  }
  const midWave = Math.sin(0.5 * Math.PI * 2.5 - timeMs * 0.007) * 7;
  drawGoldCrescentAndStar(ctx, x + w * 0.5, y + h * 0.52 + midWave, h / 220, 22);
  ctx.restore();
}

function drawCompanySquircleBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number
) {
  ctx.save();
  const x = cx - size / 2;
  const y = cy - size / 2;
  drawRoundedRect(ctx, x, y, size, size, size * 0.25);
  const grad = ctx.createLinearGradient(x, y, x + size, y + size);
  grad.addColorStop(0, '#006233');
  grad.addColorStop(1, '#00804A');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.shadowColor = '#FFC400';
  ctx.shadowBlur = 24;
  ctx.strokeStyle = '#FFC400';
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.shadowBlur = 0;
  const pad = size * 0.22;
  drawRoundedRect(
    ctx,
    x + pad,
    y + pad,
    size - pad * 2,
    size - pad * 2,
    size * 0.12
  );
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(4, size * 0.055);
  ctx.stroke();

  ctx.fillStyle = '#FFC400';
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMotionCaption(
  ctx: CanvasRenderingContext2D,
  text: string,
  elapsedMs: number,
  startMs: number,
  lightMode: boolean = false
) {
  const p = easeOutCubic((elapsedMs - startMs) / 240);
  const boxY = CANVAS_H - 250 + (1 - p) * 20;
  ctx.save();
  ctx.globalAlpha = p;
  drawRoundedRect(ctx, 64, boxY, CANVAS_W - 128, 126, 26);
  ctx.fillStyle = lightMode
    ? 'rgba(11, 46, 28, 0.92)'
    : 'rgba(6, 20, 12, 0.86)';
  ctx.fill();
  ctx.strokeStyle = '#FFC400';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 34px Cairo, Tajawal, sans-serif';
  ctx.fillText(text, CANVAS_W / 2, boxY + 63);
  ctx.restore();
}

// SCENE 1: Black screen -> Golden crescent & star gleam -> explode into particles -> form smartphone
function drawScene1HookMotion(
  ctx: CanvasRenderingContext2D,
  localMs: number,
  durationMs: number
) {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  const t = clamp01(localMs / durationMs);
  const cx = CANVAS_W / 2;
  const cy = 760;

  if (t < 0.32) {
    // Glowing crescent & star gleaming before burst
    const gleamP = clamp01(t / 0.32);
    const scale = 0.8 + easeOutBack(gleamP) * 0.55;
    const blur = 24 + Math.sin(localMs * 0.02) * 14 + gleamP * 26;
    drawGoldCrescentAndStar(ctx, cx, cy, scale, blur);
  } else {
    // Particles explode outward (0.32..0.62) and converge into smartphone rectangle (0.62..1.0)
    const burstPhase = clamp01((t - 0.32) / 0.3);
    const formPhase = easeInOutCubic(clamp01((t - 0.52) / 0.36));

    const pw = 420;
    const ph = 780;
    const px = cx - pw / 2;
    const py = cy - ph / 2;

    const particleCount = 44;
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2;
      const burstR = 460 * Math.sin(burstPhase * Math.PI * 0.85);
      const bx = cx + Math.cos(angle) * burstR;
      const by = cy + Math.sin(angle) * burstR;

      // Target position along smartphone perimeter
      const perimT = i / particleCount;
      let tx = px;
      let ty = py;
      if (perimT < 0.25) {
        tx = px + (perimT / 0.25) * pw;
        ty = py;
      } else if (perimT < 0.5) {
        tx = px + pw;
        ty = py + ((perimT - 0.25) / 0.25) * ph;
      } else if (perimT < 0.75) {
        tx = px + pw - ((perimT - 0.5) / 0.25) * pw;
        ty = py + ph;
      } else {
        tx = px;
        ty = py + ph - ((perimT - 0.75) / 0.25) * ph;
      }

      const pxCur = bx + (tx - bx) * formPhase;
      const pyCur = by + (ty - by) * formPhase;

      ctx.save();
      ctx.shadowColor = '#FFC400';
      ctx.shadowBlur = 18;
      ctx.fillStyle = i % 3 === 0 ? '#FFE680' : '#FFC400';
      ctx.beginPath();
      ctx.arc(pxCur, pyCur, 7 * (1 - formPhase * 0.35), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Assembled glowing smartphone frame fading in
    if (formPhase > 0.2) {
      const phoneAlpha = clamp01((formPhase - 0.2) / 0.8);
      ctx.save();
      ctx.globalAlpha = phoneAlpha;
      drawRoundedRect(ctx, px, py, pw, ph, 52);
      ctx.fillStyle = '#07170F';
      ctx.fill();
      ctx.shadowColor = '#FFC400';
      ctx.shadowBlur = 30;
      ctx.strokeStyle = '#FFC400';
      ctx.lineWidth = 6;
      ctx.stroke();

      ctx.shadowBlur = 0;
      drawGoldCrescentAndStar(ctx, cx, cy - 30, 0.85, 22);
      ctx.restore();
    }
  }

  // On-screen headline: "فكرتك… تستاهل تطبيق."
  const headP = easeOutBack(clamp01((localMs - 550) / 550));
  ctx.save();
  ctx.globalAlpha = clamp01(headP);
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFC400';
  ctx.font = '900 66px Cairo, Tajawal, sans-serif';
  ctx.fillText('فكرتك… تستاهل تطبيق.', cx, 1320);
  ctx.restore();
}

// SCENE 2: Problem cards ("مبرمج غالي", "سنوات انتظار", "تعقيد") shattering cleanly
function drawScene2ProblemShatter(
  ctx: CanvasRenderingContext2D,
  localMs: number
) {
  ctx.fillStyle = '#EEF2F4';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawAmbientCornerEmblem(ctx, localMs);

  const cards = [
    {label: 'مبرمج غالي', shatterAt: 1350, y: 420},
    {label: 'سنوات انتظار', shatterAt: 2450, y: 710},
    {label: 'تعقيد', shatterAt: 3550, y: 1000},
  ];

  cards.forEach((card, idx) => {
    const enterP = easeOutBack(clamp01((localMs - idx * 350) / 420));
    if (enterP <= 0) return;

    const cw = 760;
    const ch = 200;
    const cx = CANVAS_W / 2;
    const cy = card.y;

    if (localMs < card.shatterAt) {
      ctx.save();
      ctx.globalAlpha = clamp01(enterP);
      ctx.translate(cx, cy);
      ctx.scale(enterP, enterP);
      drawRoundedRect(ctx, -cw / 2, -ch / 2, cw, ch, 30);
      const grad = ctx.createLinearGradient(-cw / 2, 0, cw / 2, 0);
      grad.addColorStop(0, '#9E1A1A');
      grad.addColorStop(1, '#C8161D');
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 54px Cairo, Tajawal, sans-serif';
      ctx.fillText(card.label, 0, 0);
      ctx.restore();
    } else {
      // Shatter into crisp flying geometric shards!
      const sp = clamp01((localMs - card.shatterAt) / 680);
      if (sp < 1) {
        const shards = 10;
        for (let s = 0; s < shards; s++) {
          const ang = (s / shards) * Math.PI * 2 + idx;
          const dist = sp * (240 + (s % 3) * 90);
          const sx = cx + Math.cos(ang) * dist;
          const sy = cy + Math.sin(ang) * dist + sp * sp * 180;
          ctx.save();
          ctx.globalAlpha = 1 - sp;
          ctx.translate(sx, sy);
          ctx.rotate(sp * (s % 2 === 0 ? 2.5 : -2.5));
          ctx.fillStyle = s % 2 === 0 ? '#C8161D' : '#9E1A1A';
          ctx.beginPath();
          ctx.moveTo(-26, -18);
          ctx.lineTo(28, -8);
          ctx.lineTo(10, 26);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
    }
  });

  // Final stamp: "✕ تعقيد  ✕ تأخير  ✕ تكلفة"
  const stampP = easeOutBack(clamp01((localMs - 3100) / 550));
  if (stampP > 0) {
    ctx.save();
    ctx.globalAlpha = clamp01(stampP);
    ctx.translate(CANVAS_W / 2, 1340);
    ctx.scale(0.85 + stampP * 0.15, 0.85 + stampP * 0.15);
    drawRoundedRect(ctx, -450, -82, 900, 164, 30);
    ctx.fillStyle = '#0B2E1C';
    ctx.fill();
    ctx.strokeStyle = '#C8161D';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 46px Cairo, Tajawal, sans-serif';
    ctx.fillText('✕ تعقيد    ✕ تأخير    ✕ تكلفة', 0, 0);
    ctx.restore();
  }
}

// SCENE 3: Drum hit -> Green background (#006233 -> #00804A) + Logo + waving Mauritanian flag
function drawScene3LogoReveal(ctx: CanvasRenderingContext2D, localMs: number) {
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  grad.addColorStop(0, '#006233');
  grad.addColorStop(1, '#00804A');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Drum shockwave pulse circle
  const ringP = clamp01(localMs / 850);
  if (ringP < 1) {
    ctx.save();
    ctx.globalAlpha = 1 - ringP;
    ctx.strokeStyle = '#FFC400';
    ctx.lineWidth = 10 * (1 - ringP);
    ctx.beginPath();
    ctx.arc(CANVAS_W / 2, 760, 100 + ringP * 700, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Flowing Mauritanian flag behind logo
  const flagP = easeOutCubic(clamp01((localMs - 150) / 700));
  ctx.save();
  ctx.globalAlpha = flagP * 0.92;
  drawWavingMauritaniaFlag(ctx, 110, 440, CANVAS_W - 220, 430, localMs);
  ctx.restore();

  // Logo reveal
  const logoP = easeOutBack(clamp01((localMs - 300) / 620));
  ctx.save();
  ctx.globalAlpha = clamp01(logoP);
  ctx.translate(CANVAS_W / 2, 1050);
  ctx.scale(0.65 + logoP * 0.35, 0.65 + logoP * 0.35);

  drawCompanySquircleBadge(ctx, 0, -110, 210);

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 62px Cairo, Tajawal, sans-serif';
  ctx.fillText('شركة موريتانيا للتطبيقات', 0, 75);

  ctx.fillStyle = '#FFE680';
  ctx.font = '800 38px Tajawal, Cairo, sans-serif';
  ctx.fillText('الأمر مختلف كلياً!', 0, 152);
  ctx.restore();
}

// SCENE 4A: Green Card — 30 sparkling ready app icons
function drawCardGreen30Icons(ctx: CanvasRenderingContext2D, cardMs: number) {
  ctx.fillStyle = '#EEF2F4';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawAmbientCornerEmblem(ctx, cardMs);

  const slideP = easeOutCubic(clamp01(cardMs / 380));
  const slideX = (1 - slideP) * CANVAS_W;

  ctx.save();
  ctx.translate(slideX, 0);

  drawRoundedRect(ctx, 64, 210, CANVAS_W - 128, 1340, 44);
  const g = ctx.createLinearGradient(64, 210, CANVAS_W - 64, 1550);
  g.addColorStop(0, '#006233');
  g.addColorStop(1, '#00804A');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = '#FFC400';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFE680';
  ctx.font = '800 34px Tajawal, Cairo, sans-serif';
  ctx.fillText('الخيار 1 · جاهز للانطلاق اليوم', CANVAS_W / 2, 315);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 58px Cairo, Tajawal, sans-serif';
  ctx.fillText('تطبيقات جاهزة (30 تطبيق)', CANVAS_W / 2, 400);

  // Sparkling 5 x 6 grid = 30 icons!
  const cols = 5;
  const cell = 132;
  const gap = 24;
  const gx = (CANVAS_W - (cols * cell + (cols - 1) * gap)) / 2;
  const gy = 485;

  const sampleIcons = [
    '🍔', '☕', '👕', '✨', '📱',
    '🎓', '🧸', '🚚', '🚕', '💈',
    '💅', '🩺', '💊', '🐟', '🥬',
    '🍰', '🥖', '📚', '🛋️', '🚿',
    '✈️', '🏨', '💍', '📷', '🧑‍🏫',
    '🚗', '🪙', '🤝', '🕌', '🎮',
  ];

  for (let i = 0; i < 30; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const ix = gx + col * (cell + gap);
    const iy = gy + row * (cell + gap);
    const pop = easeOutBack(clamp01((cardMs - (150 + i * 38)) / 360));
    const twinkle = Math.sin(cardMs * 0.01 + i * 0.9) > 0.72;

    if (pop <= 0) continue;
    ctx.save();
    ctx.globalAlpha = clamp01(pop);
    ctx.translate(ix + cell / 2, iy + cell / 2);
    ctx.scale(pop, pop);

    drawRoundedRect(ctx, -cell / 2, -cell / 2, cell, cell, 28);
    ctx.fillStyle = twinkle ? '#FFC400' : 'rgba(255, 255, 255, 0.94)';
    ctx.fill();
    if (twinkle) {
      ctx.shadowColor = '#FFC400';
      ctx.shadowBlur = 22;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    ctx.shadowBlur = 0;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '56px sans-serif';
    ctx.fillText(sampleIcons[i], 0, 4);
    ctx.restore();
  }

  ctx.restore();
}

// SCENE 4B: Yellow Card — Pen draws wireframe then morphs into live app
function drawCardYellowCustomPen(ctx: CanvasRenderingContext2D, cardMs: number) {
  ctx.fillStyle = '#EEF2F4';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawAmbientCornerEmblem(ctx, cardMs);

  const slideP = easeOutCubic(clamp01(cardMs / 380));
  const slideY = (1 - slideP) * 900;

  ctx.save();
  ctx.translate(0, slideY);

  drawRoundedRect(ctx, 64, 210, CANVAS_W - 128, 1340, 44);
  const g = ctx.createLinearGradient(64, 210, CANVAS_W - 64, 1550);
  g.addColorStop(0, '#FFC400');
  g.addColorStop(1, '#FFE680');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = '#0B2E1C';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0B2E1C';
  ctx.font = '800 34px Tajawal, Cairo, sans-serif';
  ctx.fillText('الخيار 2 · حسب فكرتك 100%', CANVAS_W / 2, 315);
  ctx.font = '900 58px Cairo, Tajawal, sans-serif';
  ctx.fillText('اطلب تطبيقك الخاص', CANVAS_W / 2, 400);

  // Center Phone Wireframe morphing to live UI
  const pw = 500;
  const ph = 860;
  const px = CANVAS_W / 2 - pw / 2;
  const py = 490;

  const drawProg = clamp01((cardMs - 250) / 1100);
  const liveMorph = easeInOutCubic(clamp01((cardMs - 1450) / 750));

  drawRoundedRect(ctx, px, py, pw, ph, 52);
  ctx.fillStyle = liveMorph > 0.2 ? '#FFFFFF' : 'rgba(255,255,255,0.45)';
  ctx.fill();
  ctx.strokeStyle = '#0B2E1C';
  ctx.lineWidth = 8;
  ctx.stroke();

  // Wireframe elements sketched progressively
  if (drawProg > 0.15) {
    drawRoundedRect(ctx, px + 36, py + 70, pw - 72, 180, 26);
    if (liveMorph > 0.3) {
      ctx.fillStyle = '#006233';
      ctx.fill();
      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 34px Cairo, sans-serif';
      ctx.fillText('تطبيق متجرك الخاص', CANVAS_W / 2, py + 165);
    } else {
      ctx.strokeStyle = '#0B2E1C';
      ctx.setLineDash([12, 10]);
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  for (let r = 0; r < 3; r++) {
    if (drawProg < 0.35 + r * 0.18) continue;
    const ry = py + 290 + r * 145;
    drawRoundedRect(ctx, px + 36, ry, pw - 72, 112, 22);
    if (liveMorph > 0.45) {
      ctx.fillStyle = '#EEF2F4';
      ctx.fill();
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#0B2E1C';
      ctx.font = '800 28px Cairo, sans-serif';
      ctx.fillText(
        r === 0 ? 'قائمة المنتجات والأسعار' : r === 1 ? 'سلة الطلب السريع' : 'توصيل لباب الزبون',
        px + pw - 64,
        ry + 62
      );
    } else {
      ctx.strokeStyle = '#0B2E1C';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  // Animated Pen Tip sketching while drawProg < 1
  if (drawProg < 1) {
    const penX = px + 100 + Math.sin(cardMs * 0.015) * 140 + 130;
    const penY = py + 180 + drawProg * 560;
    ctx.save();
    ctx.translate(penX, penY);
    ctx.rotate(-0.55);
    drawRoundedRect(ctx, -14, -120, 28, 120, 10);
    ctx.fillStyle = '#1E4FD8';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(14, 0);
    ctx.lineTo(0, 32);
    ctx.closePath();
    ctx.fillStyle = '#0B2E1C';
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

// SCENE 4C: Red Card — Tracking box + Progress bar -> ✓
function drawCardRedTracker(ctx: CanvasRenderingContext2D, cardMs: number) {
  ctx.fillStyle = '#EEF2F4';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawAmbientCornerEmblem(ctx, cardMs);

  const slideP = easeOutCubic(clamp01(cardMs / 380));
  const slideX = -(1 - slideP) * CANVAS_W;

  ctx.save();
  ctx.translate(slideX, 0);

  drawRoundedRect(ctx, 64, 210, CANVAS_W - 128, 1340, 44);
  const g = ctx.createLinearGradient(64, 210, CANVAS_W - 64, 1550);
  g.addColorStop(0, '#C8161D');
  g.addColorStop(1, '#9E1A1A');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = '#FFC400';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFE680';
  ctx.font = '800 34px Tajawal, Cairo, sans-serif';
  ctx.fillText('الخيار 3 · شفافية كاملة', CANVAS_W / 2, 315);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 58px Cairo, Tajawal, sans-serif';
  ctx.fillText('تتبع حالة طلبك', CANVAS_W / 2, 400);

  // Order Code Card inside
  drawRoundedRect(ctx, 130, 500, CANVAS_W - 260, 740, 34);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  ctx.direction = 'ltr';
  ctx.fillStyle = '#0B2E1C';
  ctx.font = '900 62px Cairo, sans-serif';
  ctx.fillText('NKC-1048', CANVAS_W / 2, 600);

  // Moving Box along Track Bar
  const barX = 190;
  const barW = CANVAS_W - 380;
  const barY = 770;
  const prog = easeInOutCubic(clamp01((cardMs - 300) / 1850));

  drawRoundedRect(ctx, barX, barY, barW, 28, 14);
  ctx.fillStyle = '#EEF2F4';
  ctx.fill();
  drawRoundedRect(ctx, barX, barY, barW * prog, 28, 14);
  ctx.fillStyle = '#006233';
  ctx.fill();

  // Moving Package Box
  const boxX = barX + barW * prog - 48;
  drawRoundedRect(ctx, boxX, barY - 108, 96, 86, 20);
  ctx.fillStyle = '#FFC400';
  ctx.fill();
  ctx.strokeStyle = '#0B2E1C';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#0B2E1C';
  ctx.fillRect(boxX + 38, barY - 108, 20, 40);

  // Big Checkmark ✓ appearing when prog >= 0.95
  if (prog >= 0.92) {
    const checkP = easeOutBack(clamp01((cardMs - 2050) / 380));
    ctx.save();
    ctx.translate(CANVAS_W / 2, 1020);
    ctx.scale(checkP, checkP);
    ctx.beginPath();
    ctx.arc(0, 0, 115, 0, Math.PI * 2);
    ctx.fillStyle = '#006233';
    ctx.fill();
    ctx.shadowColor = '#FFC400';
    ctx.shadowBlur = 24;
    ctx.strokeStyle = '#FFC400';
    ctx.lineWidth = 8;
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-45, 4);
    ctx.lineTo(-10, 40);
    ctx.lineTo(52, -36);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

// SCENE 5: Hand holding phone + pulsing WhatsApp green (#25A244) + instant reply
function drawScene5WhatsAppTrust(ctx: CanvasRenderingContext2D, localMs: number) {
  ctx.fillStyle = '#EEF2F4';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawAmbientCornerEmblem(ctx, localMs);

  const phoneP = easeOutBack(clamp01(localMs / 500));
  const cx = CANVAS_W / 2;

  ctx.save();
  ctx.translate(cx, 820 + (1 - phoneP) * 90);

  // Stylized Hand silhouette holding the phone
  drawRoundedRect(ctx, -290, 260, 580, 480, 90);
  ctx.fillStyle = '#C98A5B';
  ctx.fill();

  // Smartphone
  const pw = 540;
  const ph = 980;
  drawRoundedRect(ctx, -pw / 2, -ph / 2, pw, ph, 54);
  ctx.fillStyle = '#0B2E1C';
  ctx.fill();
  ctx.strokeStyle = '#006233';
  ctx.lineWidth = 8;
  ctx.stroke();

  // Screen inside phone
  drawRoundedRect(ctx, -pw / 2 + 24, -ph / 2 + 24, pw - 48, ph - 48, 38);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  // WhatsApp Header Bar
  drawRoundedRect(ctx, -pw / 2 + 24, -ph / 2 + 24, pw - 48, 120, 32);
  ctx.fillStyle = '#006233';
  ctx.fill();

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 32px Cairo, sans-serif';
  ctx.fillText('فريق شركة موريتانيا', 0, -ph / 2 + 88);

  // Pulsing Green WhatsApp Button (#25A244)
  const pulse = 1 + Math.sin(localMs * 0.012) * 0.08;
  ctx.save();
  ctx.translate(0, -140);
  ctx.scale(pulse, pulse);
  ctx.beginPath();
  ctx.arc(0, 0, 92, 0, Math.PI * 2);
  ctx.fillStyle = '#25A244';
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 36px Cairo, sans-serif';
  ctx.fillText('واتساب', 0, 4);
  ctx.restore();

  // Instant reply chat bubble popping in
  const msgP = easeOutBack(clamp01((localMs - 1400) / 500));
  if (msgP > 0) {
    ctx.save();
    ctx.globalAlpha = clamp01(msgP);
    ctx.translate(0, 120);
    ctx.scale(msgP, msgP);
    drawRoundedRect(ctx, -210, -85, 420, 170, 26);
    ctx.fillStyle = '#ECFDF5';
    ctx.fill();
    ctx.strokeStyle = '#25A244';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0B2E1C';
    ctx.font = '800 28px Cairo, sans-serif';
    ctx.fillText('أهلاً بك! تم استلام طلبك', 0, -24);
    ctx.fillStyle = '#006233';
    ctx.font = '700 24px Tajawal, sans-serif';
    ctx.fillText('وفريقنا يبدأ معك فوراً ✓', 0, 32);
    ctx.restore();
  }

  ctx.restore();
}

// SCENE 6: Finale — Centered Logo + Gold Ring (#FFC400) + Rising Crescent from bottom
function drawScene6Finale(ctx: CanvasRenderingContext2D, localMs: number) {
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  grad.addColorStop(0, '#004A26');
  grad.addColorStop(0.55, '#006233');
  grad.addColorStop(1, '#00804A');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Golden crescent rising/shining from the bottom
  const riseP = easeOutCubic(clamp01(localMs / 1000));
  ctx.save();
  ctx.globalAlpha = 0.28 + riseP * 0.42;
  drawGoldCrescentAndStar(
    ctx,
    CANVAS_W / 2,
    CANVAS_H - 180 + (1 - riseP) * 260,
    2.6,
    46
  );
  ctx.restore();

  // Centered Golden Light Ring (#FFC400) rotating around logo
  const cx = CANVAS_W / 2;
  const cy = 620;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(localMs * 0.0012);
  ctx.shadowColor = '#FFC400';
  ctx.shadowBlur = 32;
  ctx.strokeStyle = '#FFC400';
  ctx.lineWidth = 8;
  ctx.setLineDash([120, 35, 60, 35]);
  ctx.beginPath();
  ctx.arc(0, 0, 220, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  drawCompanySquircleBadge(ctx, cx, cy, 220);

  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 58px Cairo, Tajawal, sans-serif';
  ctx.fillText('شركة موريتانيا للتطبيقات', cx, 945);

  ctx.fillStyle = '#FFE680';
  ctx.font = '800 38px Tajawal, Cairo, sans-serif';
  ctx.fillText('تطبيقك، بأيدٍ موريتانية.', cx, 1025);
  ctx.restore();

  // Final CTA Box
  const ctaP = easeOutBack(clamp01((localMs - 550) / 550));
  const pulse = 1 + Math.sin(localMs * 0.009) * 0.028;
  ctx.save();
  ctx.globalAlpha = clamp01(ctaP);
  ctx.translate(cx, 1230);
  ctx.scale(pulse, pulse);
  drawRoundedRect(ctx, -390, -80, 780, 160, 36);
  const ctaGrad = ctx.createLinearGradient(-390, 0, 390, 0);
  ctaGrad.addColorStop(0, '#FFC400');
  ctaGrad.addColorStop(1, '#FFE680');
  ctx.fillStyle = ctaGrad;
  ctx.fill();

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0B2E1C';
  ctx.font = '900 48px Cairo, sans-serif';
  ctx.fillText('اطلب تطبيقك الآن', 0, 0);
  ctx.restore();

  // WhatsApp & Link
  ctx.save();
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 38px Cairo, sans-serif';
  ctx.fillText(`WhatsApp: +222 ${BANKILY_NUMBER}`, cx, 1410);
  ctx.fillStyle = '#D1FAE5';
  ctx.font = '600 22px Tajawal, sans-serif';
  ctx.fillText(PUBLIC_STORE_URL.replace(/^https?:\/\//, ''), cx, 1472);
  ctx.restore();
}

function drawWhipSlideWipe(
  ctx: CanvasRenderingContext2D,
  elapsedMs: number,
  boundaries: number[]
) {
  for (const b of boundaries) {
    const diff = elapsedMs - b;
    if (Math.abs(diff) > 190) continue;
    const t = clamp01((diff + 190) / 380);
    const sweepX = -CANVAS_W + easeInOutCubic(t) * (CANVAS_W * 2.4);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(sweepX, 0);
    ctx.lineTo(sweepX + 440, 0);
    ctx.lineTo(sweepX + 160, CANVAS_H);
    ctx.lineTo(sweepX - 280, CANVAS_H);
    ctx.closePath();
    const g = ctx.createLinearGradient(sweepX, 0, sweepX + 440, 0);
    g.addColorStop(0, 'rgba(0, 98, 51, 0)');
    g.addColorStop(0.5, '#FFC400');
    g.addColorStop(1, 'rgba(0, 128, 74, 0)');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  }
}

export function MauritaniaMotionAdPage({
  onBackToStore,
  onGoToOrder,
  onSwitchToTikTok,
  onSwitchToFootball,
}: MauritaniaMotionAdPageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<MotionAudioEngine | null>(null);

  const [durationMode, setDurationMode] = useState<AdDurationMode>(30);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [captionsEnabled, setCaptionsEnabled] = useState(true);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);

  const elapsedRef = useRef(0);
  const isPlayingRef = useRef(true);
  const captionsRef = useRef(true);
  const durationModeRef = useRef<AdDurationMode>(30);
  const lastRafRef = useRef<number | null>(null);

  captionsRef.current = captionsEnabled;
  durationModeRef.current = durationMode;

  const totalDurationMs = durationMode * 1000;
  const chapters = durationMode === 30 ? CHAPTERS_30S : CHAPTERS_15S;

  const shareUrl =
    typeof window !== 'undefined' &&
    window.location.origin &&
    !window.location.origin.includes('ais-dev-')
      ? `${window.location.origin}/motion`
      : `${PUBLIC_STORE_URL}/motion`;

  useEffect(() => {
    audioRef.current = createMotionAudioEngine();
    return () => {
      audioRef.current?.dispose();
      audioRef.current = null;
    };
  }, []);

  const renderFrame = useCallback((ms: number, mode: AdDurationMode) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const total = mode * 1000;
    const clamped = Math.max(0, Math.min(total, ms));
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    let caption = '';
    let capStart = 0;
    let lightCaption = false;

    if (mode === 30) {
      if (clamped < 4000) {
        drawScene1HookMotion(ctx, clamped, 4000);
        caption = 'عندك فكرة؟ مشروع؟ حلم؟';
        capStart = 0;
      } else if (clamped < 9000) {
        drawScene2ProblemShatter(ctx, clamped - 4000);
        caption = 'التطبيقات كانت صعبة وغالية وبطيئة...';
        capStart = 4000;
        lightCaption = true;
      } else if (clamped < 13000) {
        drawScene3LogoReveal(ctx, clamped - 9000);
        caption = 'لكن الحين… مع شركة موريتانيا للتطبيقات، الأمر مختلف!';
        capStart = 9000;
      } else if (clamped < 16000) {
        drawCardGreen30Icons(ctx, clamped - 13000);
        caption = 'اختر من بين 30 تطبيقاً جاهزاً… وابدأ اليوم!';
        capStart = 13000;
        lightCaption = true;
      } else if (clamped < 19000) {
        drawCardYellowCustomPen(ctx, clamped - 16000);
        caption = 'أو اطلب تصميم تطبيقك الخاص بالكامل!';
        capStart = 16000;
        lightCaption = true;
      } else if (clamped < 22000) {
        drawCardRedTracker(ctx, clamped - 19000);
        caption = 'وتابع طلبك خطوة بخطوة، لحظة بلحظة.';
        capStart = 19000;
        lightCaption = true;
      } else if (clamped < 26000) {
        drawScene5WhatsAppTrust(ctx, clamped - 22000);
        caption = 'وفريقنا معك على واتساب… دائماً.';
        capStart = 22000;
        lightCaption = true;
      } else {
        drawScene6Finale(ctx, clamped - 26000);
        caption = 'شركة موريتانيا للتطبيقات… تطبيقك، بأيدٍ موريتانية.';
        capStart = 26000;
      }

      drawWhipSlideWipe(ctx, clamped, [4000, 9000, 13000, 16000, 19000, 22000, 26000]);
    } else {
      // 15-Second Fast Reels/TikTok Cut
      if (clamped < 2200) {
        drawScene1HookMotion(ctx, clamped, 2200);
        caption = 'فكرة؟ 💡';
        capStart = 0;
      } else if (clamped < 5000) {
        drawCardGreen30Icons(ctx, clamped - 2200);
        caption = 'اختر من 30 تطبيقاً جاهزاً';
        capStart = 2200;
        lightCaption = true;
      } else if (clamped < 8200) {
        drawCardYellowCustomPen(ctx, clamped - 5000);
        caption = 'أو اطلب تصميمك الخاص';
        capStart = 5000;
        lightCaption = true;
      } else if (clamped < 11200) {
        drawCardRedTracker(ctx, clamped - 8200);
        caption = 'وتابع طلبك لحظة بلحظة';
        capStart = 8200;
        lightCaption = true;
      } else {
        drawScene6Finale(ctx, clamped - 11200);
        caption = 'شركة موريتانيا للتطبيقات.. تطبيقك بأيدٍ موريتانية 🇲🇷';
        capStart = 11200;
      }

      drawWhipSlideWipe(ctx, clamped, [2200, 5000, 8200, 11200]);
    }

    if (captionsRef.current && caption) {
      drawMotionCaption(ctx, caption, clamped, capStart, lightCaption);
    }

    // Bottom progress line
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(0, CANVAS_H - 12, CANVAS_W, 12);
    ctx.fillStyle = '#FFC400';
    ctx.fillRect(0, CANVAS_H - 12, CANVAS_W * (clamped / total), 12);
    ctx.restore();
  }, []);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    let raf = 0;
    const tick = (now: number) => {
      const mode = durationModeRef.current;
      const total = mode * 1000;
      if (lastRafRef.current !== null && isPlayingRef.current) {
        const dt = Math.min(80, now - lastRafRef.current);
        let next = elapsedRef.current + dt;
        if (next >= total) {
          next = 0;
          if (audioRef.current && !isMuted) {
            audioRef.current.start(0, mode);
          }
        }
        elapsedRef.current = next;
        setElapsedMs(next);
      }
      lastRafRef.current = now;
      renderFrame(elapsedRef.current, mode);
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [renderFrame, isMuted]);

  const handleSwitchMode = (mode: AdDurationMode) => {
    setDurationMode(mode);
    elapsedRef.current = 0;
    setElapsedMs(0);
    renderFrame(0, mode);
    if (isPlaying && !isMuted) {
      audioRef.current?.start(0, mode);
    }
  };

  const handleTogglePlay = () => {
    const next = !isPlaying;
    setIsPlaying(next);
    if (next) {
      if (!isMuted) {
        audioRef.current?.start(elapsedRef.current / 1000, durationMode);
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
      audioRef.current?.start(0, durationMode);
    }
  };

  const handleToggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    audioRef.current?.setMuted(next);
    if (!next && isPlaying) {
      audioRef.current?.start(elapsedRef.current / 1000, durationMode);
    }
  };

  const handleSeek = (sec: number) => {
    const ms = sec * 1000;
    elapsedRef.current = ms;
    setElapsedMs(ms);
    renderFrame(ms, durationMode);
    if (isPlaying && !isMuted) {
      audioRef.current?.start(sec, durationMode);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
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

    const mode = durationMode;
    try {
      await exportCanvasVideo({
        canvas,
        durationSec: mode,
        filenameBase: `mauritania-apps-motion-${mode}s`,
        drawFrame: (tSec) => {
          const ms = tSec * 1000;
          elapsedRef.current = ms;
          setElapsedMs(ms);
          renderFrame(ms, mode);
        },
        onProgress: (pct) => setExportProgress(pct),
        prepareAudioStream: async () => {
          audioRef.current?.setMuted(false);
          setIsMuted(false);
          audioRef.current?.start(0, mode);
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
    chapters.find((c) => currentSec >= c.startSec && currentSec < c.endSec) ||
    chapters[chapters.length - 1];

  return (
    <div className="min-h-screen bg-[#06180E] text-white">
      <header className="border-b border-white/10 bg-[#06180E]/92 backdrop-blur-md">
        <div
          aria-hidden="true"
          className="flex h-[3px] w-full overflow-hidden"
        >
          <span className="w-[15%] bg-[#C8161D]" />
          <span className="w-[30%] bg-[#006233]" />
          <span className="w-[10%] bg-[#FFC400]" />
          <span className="w-[30%] bg-[#006233]" />
          <span className="w-[15%] bg-[#C8161D]" />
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
            aria-label="نسخ الإعلانات"
            className="hidden items-center gap-6 text-sm font-medium text-slate-300 md:flex"
          >
            <button
              type="button"
              onClick={onSwitchToTikTok}
              className="cursor-pointer py-1 transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              تيك توك (بنفسجي-أزرق)
            </button>
            <button
              type="button"
              onClick={onSwitchToFootball}
              className="cursor-pointer py-1 transition-colors hover:text-[#FFC400] whitespace-nowrap shrink-0"
            >
              كرة القدم (40ث)
            </button>
            <button
              type="button"
              onClick={onBackToStore}
              className="cursor-pointer py-1 transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              المتجر الرئيسي
            </button>
          </nav>

          <button
            type="button"
            onClick={onGoToOrder}
            className="inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-lg bg-[#FFC400] px-4 py-2 font-display text-xs font-extrabold text-[#0B2E1C] transition-colors hover:bg-[#FFE680] whitespace-nowrap shrink-0 sm:text-sm"
          >
            اطلب تطبيقك الآن
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          {/* 9:16 Motion Graphics Stage */}
          <div className="flex flex-col items-center lg:col-span-5">
            <div className="w-full max-w-[380px] overflow-hidden rounded-[32px] border border-[#FFC400]/45 bg-black shadow-[0_24px_64px_rgba(0,0,0,0.65)]">
              <div className="relative aspect-[9/16] w-full bg-black">
                <canvas
                  ref={canvasRef}
                  width={CANVAS_W}
                  height={CANVAS_H}
                  className="h-full w-full object-contain"
                />
                {exporting && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 px-6 text-center backdrop-blur-sm">
                    <p className="font-display text-lg font-extrabold text-[#FFC400]">
                      جاري تجهيز فيديو الموشن جرافيك... {exportProgress}%
                    </p>
                    <p className="mt-2 text-xs text-slate-300">
                      {durationMode} ثانية مع إيقاع الطبل والبيانو ومؤثرات الووش والدينغ
                    </p>
                  </div>
                )}
              </div>

              {/* Player Controls */}
              <div className="border-t border-white/10 bg-[#0A2617] px-4 py-3.5">
                <div className="mb-2.5 flex items-center justify-between text-xs font-semibold text-slate-300 tabular-nums">
                  <span className="truncate">{activeChapter.title}</span>
                  <span className="shrink-0">
                    {Math.min(durationMode, Math.floor(currentSec))}s / {durationMode}s
                  </span>
                </div>

                <input
                  type="range"
                  min={0}
                  max={totalDurationMs}
                  step={100}
                  value={elapsedMs}
                  aria-label="التقدم الزمني للإعلان"
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    elapsedRef.current = next;
                    setElapsedMs(next);
                    renderFrame(next, durationMode);
                    if (isPlaying && !isMuted) {
                      audioRef.current?.start(next / 1000, durationMode);
                    }
                  }}
                  className="mb-3.5 h-1.5 w-full cursor-pointer accent-[#FFC400]"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleTogglePlay}
                      disabled={exporting}
                      aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
                      className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#FFC400] px-4 py-2 font-display text-xs font-extrabold text-[#0B2E1C] transition-colors hover:bg-[#FFE680] disabled:opacity-50"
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

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCaptionsEnabled((v) => !v)}
                      aria-label="تبديل النص الصوتي على الشاشة"
                      className={`inline-flex min-h-[40px] cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors ${
                        captionsEnabled
                          ? 'border-[#FFC400] bg-[#FFC400]/20 text-[#FFC400]'
                          : 'border-white/15 bg-white/5 text-slate-400'
                      }`}
                    >
                      <Captions className="h-4 w-4" aria-hidden="true" />
                      <span>النص</span>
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
                        <Volume2 className="h-4 w-4 text-[#FFC400]" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Director Breakdown & Duration Switcher (30s / 15s) */}
          <div className="flex flex-col justify-between gap-6 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#FFC400]">
                <span>موشن جرافيك بهوية موريتانية</span>
                <span aria-hidden="true">·</span>
                <span>طبل وبيانو بلمسة شرقية</span>
                <span aria-hidden="true">·</span>
                <span>خط Cairo / Tajawal عريض</span>
              </div>

              <h1 className="mt-3 font-display text-3xl font-extrabold leading-[1.28] text-white sm:text-4xl">
                شركة موريتانيا للتطبيقات — من فكرة في الرأس إلى تطبيق في الجيب
              </h1>

              {/* Interactive Version Selector: 30s Master vs 15s Reels Cut */}
              <div className="mt-5 inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 p-1">
                <button
                  type="button"
                  onClick={() => handleSwitchMode(30)}
                  className={`cursor-pointer rounded-lg px-4 py-2 font-display text-xs font-bold transition-colors whitespace-nowrap sm:text-sm ${
                    durationMode === 30
                      ? 'bg-[#006233] text-[#FFC400]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  النسخة الكاملة (30 ثانية)
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchMode(15)}
                  className={`cursor-pointer rounded-lg px-4 py-2 font-display text-xs font-bold transition-colors whitespace-nowrap sm:text-sm ${
                    durationMode === 15
                      ? 'bg-[#006233] text-[#FFC400]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  نسخة ريلز / تيك توك (15 ثانية)
                </button>
              </div>

              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
                مبني تماماً بألوان التطبيق الحقيقية (الأخضر #006233، الذهبي
                #FFC400، الأحمر #C8161D، الأزرق #1E4FD8، وأخضر واتساب #25A244)
                مع لمعان ذهبي للهلال والنجمة ومؤثرات «ووش» و«دينغ».
              </p>

              {/* Actions */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => void handleExportVideo()}
                  disabled={exporting}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#006233] px-5 py-2.5 font-display text-sm font-bold text-white transition-colors hover:bg-[#00804A] disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <Download className="h-4 w-4 text-[#FFC400]" aria-hidden="true" />
                  <span>
                    {exporting
                      ? `جاري التحميل (${exportProgress}%)`
                      : `تحميل الفيديو (${durationMode} ثانية)`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopyLink()}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-5 py-2.5 font-display text-sm font-bold text-white transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-4 w-4 text-[#FFC400]" aria-hidden="true" />
                      <span className="text-[#FFC400]">تم نسخ الرابط</span>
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
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/15 px-4 py-2.5 font-display text-sm font-bold text-slate-200 transition-colors hover:border-[#FFC400] hover:text-white whitespace-nowrap shrink-0"
                >
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  <span>فتح المتجر</span>
                </button>
              </div>

              {/* Scenes Director Timeline */}
              <div className="mt-8 border-t border-white/10 pt-6">
                <h2 className="mb-4 font-display text-base font-bold text-white">
                  مشاهد النسخة الحالية ({durationMode} ثانية — اضغط للمعاينة)
                </h2>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {chapters.map((chapter) => {
                    const isActive = activeChapter.id === chapter.id;
                    return (
                      <button
                        key={chapter.id}
                        type="button"
                        onClick={() => handleSeek(chapter.startSec)}
                        className={`flex cursor-pointer flex-col items-start gap-1 rounded-xl border p-3.5 text-right transition-colors ${
                          isActive
                            ? 'border-[#FFC400] bg-[#0B2E1C]'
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
                        <p className="text-xs font-medium text-emerald-200">
                          {chapter.voiceover}
                        </p>
                        <p className="text-[11px] leading-relaxed text-slate-400">
                          {chapter.visualNote}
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
                  رابط إعلان الموشن جرافيك المباشر
                </p>
                <p
                  dir="ltr"
                  className="truncate text-sm font-semibold text-[#FFC400]"
                >
                  {shareUrl}
                </p>
              </div>
              <a
                href={shareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-white/15 px-4 py-2 text-xs font-bold text-white transition-colors hover:border-[#FFC400] hover:text-[#FFC400] whitespace-nowrap shrink-0"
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
