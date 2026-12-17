import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowRight,
  Captions,
  Check,
  Copy,
  Download,
  Loader2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  JOURNEY_VOICE_CUES,
  JourneyAudioMixer,
} from '../utils/journeyAudioMixer';
import {
  exportCanvasVideo,
  type VideoExportResult,
} from '../utils/videoExporter';

interface CustomerJourneyAdPageProps {
  onGoHome: () => void;
  onGoCustom: () => void;
}

const TOTAL_DURATION = 45.0;
const W = 1080;
const H = 1920;

interface SceneChapter {
  id: number;
  start: number;
  end: number;
  title: string;
  subtitle: string;
}

const CHAPTERS: SceneChapter[] = [
  {
    id: 0,
    start: 0,
    end: 4,
    title: 'رابط واحد',
    subtitle: 'واتساب إلى الواجهة',
  },
  {
    id: 1,
    start: 4,
    end: 10,
    title: '٣٠ تطبيقاً جاهزاً',
    subtitle: 'الأزرار الأربعة',
  },
  {
    id: 2,
    start: 10,
    end: 16,
    title: 'تصفح واطلب بضغطة',
    subtitle: 'معاينة الشاشات',
  },
  {
    id: 3,
    start: 16,
    end: 22,
    title: 'تتبع طلبك خطوة بخطوة',
    subtitle: 'رمز NKC-1048',
  },
  {
    id: 4,
    start: 22,
    end: 32,
    title: 'فكرة خاصة؟ السعر فوراً',
    subtitle: 'تسعير ذكي فوري',
  },
  {
    id: 5,
    start: 32,
    end: 38,
    title: 'فريقنا معك على واتساب',
    subtitle: 'دعم مباشر ٣٨١٢٠٠٩٥',
  },
  {
    id: 6,
    start: 38,
    end: 45,
    title: 'بأيدٍ موريتانية',
    subtitle: 'الختام الذهبي',
  },
];

function clamp(v: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, v));
}

function easeOutCubic(t: number): number {
  const x = clamp(t);
  return 1 - Math.pow(1 - x, 3);
}

function easeInOutQuad(t: number): number {
  const x = clamp(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

function easeOutBack(t: number): number {
  const x = clamp(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function roundRectPath(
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

function drawTapRipple(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  progress: number,
  color = '#FFC400'
) {
  if (progress <= 0 || progress >= 1) return;
  const p = easeOutCubic(progress);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = (1 - p) * 0.9;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(x, y, 18 + p * 84, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.globalAlpha = (1 - p) * 0.85;
  ctx.beginPath();
  ctx.arc(x, y, 14 * (1 - p * 0.4), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPhoneShell(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  pw: number,
  ph: number,
  scale: number,
  drawScreen: (sx: number, sy: number, sw: number, sh: number) => void
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  const x = -pw / 2;
  const y = -ph / 2;

  // Ambient drop shadow
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 65;
  ctx.shadowOffsetY = 30;
  roundRectPath(ctx, x, y, pw, ph, 78);
  ctx.fillStyle = '#091521';
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Gold-metallic outer bezel
  const bezelGrad = ctx.createLinearGradient(x, y, x + pw, y + ph);
  bezelGrad.addColorStop(0, '#FFE680');
  bezelGrad.addColorStop(0.28, '#FFC400');
  bezelGrad.addColorStop(0.65, '#8F6B12');
  bezelGrad.addColorStop(1, '#FFE680');
  ctx.lineWidth = 8;
  ctx.strokeStyle = bezelGrad;
  ctx.stroke();

  // Inner screen clip
  const pad = 18;
  const sx = x + pad;
  const sy = y + pad;
  const sw = pw - pad * 2;
  const sh = ph - pad * 2;

  ctx.save();
  roundRectPath(ctx, sx, sy, sw, sh, 62);
  ctx.clip();
  drawScreen(sx, sy, sw, sh);

  // Subtle screen glass reflection
  const glass = ctx.createLinearGradient(sx, sy, sx + sw, sy + sh * 0.6);
  glass.addColorStop(0, 'rgba(255,255,255,0.09)');
  glass.addColorStop(0.45, 'rgba(255,255,255,0.01)');
  glass.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glass;
  ctx.fillRect(sx, sy, sw, sh);
  ctx.restore();

  // Dynamic Island notch
  roundRectPath(ctx, -95, y + 32, 190, 44, 22);
  ctx.fillStyle = '#050B12';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(54, y + 54, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#12283A';
  ctx.fill();

  ctx.restore();
}

function drawCrescentStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color = '#FFC400'
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;

  // Crescent
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0.25 * Math.PI, 0.75 * Math.PI, true);
  ctx.arc(0, -radius * 0.28, radius * 0.92, 0.78 * Math.PI, 0.22 * Math.PI, false);
  ctx.closePath();
  ctx.fill();

  // Five-point star above crescent
  const sy = -radius * 0.42;
  const sr = radius * 0.34;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? sr : sr * 0.42;
    const px = Math.cos(angle) * r;
    const py = sy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawJourneyFrame(
  ctx: CanvasRenderingContext2D,
  t: number,
  showCaptions: boolean
) {
  // Base background: rich dark emerald -> midnight slate
  const bg = ctx.createLinearGradient(0, 0, W, H);
  if (t >= 38) {
    bg.addColorStop(0, '#004A26');
    bg.addColorStop(0.5, '#006233');
    bg.addColorStop(1, '#041C11');
  } else {
    bg.addColorStop(0, '#06150E');
    bg.addColorStop(0.45, '#0A2218');
    bg.addColorStop(1, '#07111C');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient gold radial light
  const glowY = 480 + Math.sin(t * 0.8) * 60;
  const rad = ctx.createRadialGradient(W / 2, glowY, 40, W / 2, glowY, 720);
  rad.addColorStop(0, 'rgba(255, 196, 0, 0.14)');
  rad.addColorStop(0.5, 'rgba(0, 128, 74, 0.08)');
  rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, W, H);

  // Subtle geometric grid lines
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
  ctx.lineWidth = 1.5;
  for (let gx = 90; gx < W; gx += 180) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  for (let gy = 120; gy < H; gy += 180) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }
  ctx.restore();

  // Top subtle brand header
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255, 196, 0, 0.9)';
  ctx.font = '700 26px "Cairo", "Tajawal", sans-serif';
  ctx.fillText('شركة موريتانيا للتطبيقات', W / 2, 92);
  ctx.restore();

  // Scene routing with smooth cross-zoom / whoosh motion
  if (t < 4.0) {
    renderScene1(ctx, t);
  } else if (t < 10.0) {
    const enter = easeOutCubic(clamp((t - 4.0) / 0.45));
    ctx.save();
    ctx.globalAlpha = enter;
    renderScene2(ctx, t);
    ctx.restore();
  } else if (t < 16.0) {
    const enter = easeOutCubic(clamp((t - 10.0) / 0.4));
    ctx.save();
    ctx.globalAlpha = enter;
    renderScene3(ctx, t);
    ctx.restore();
  } else if (t < 22.0) {
    const enter = easeOutCubic(clamp((t - 16.0) / 0.4));
    ctx.save();
    ctx.globalAlpha = enter;
    renderScene4(ctx, t);
    ctx.restore();
  } else if (t < 32.0) {
    const enter = easeOutCubic(clamp((t - 22.0) / 0.45));
    ctx.save();
    ctx.globalAlpha = enter;
    renderScene5(ctx, t);
    ctx.restore();
  } else if (t < 38.0) {
    const enter = easeOutCubic(clamp((t - 32.0) / 0.45));
    ctx.save();
    ctx.globalAlpha = enter;
    renderScene6(ctx, t);
    ctx.restore();
  } else {
    const enter = easeOutCubic(clamp((t - 38.0) / 0.5));
    ctx.save();
    ctx.globalAlpha = enter;
    renderScene7(ctx, t);
    ctx.restore();
  }

  // Smooth transition light streak around whoosh beats
  const cutTimes = [3.95, 9.95, 15.95, 21.95, 31.95, 37.95];
  for (const ct of cutTimes) {
    const dist = Math.abs(t - ct);
    if (dist < 0.18) {
      const alpha = (1 - dist / 0.18) * 0.28;
      ctx.save();
      ctx.fillStyle = `rgba(255, 212, 70, ${alpha})`;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  // Subtitles synced with the 7 voiceover cues
  if (showCaptions) {
    const activeCue = JOURNEY_VOICE_CUES.find(
      (c) => t >= c.targetStart - 0.1 && t <= c.maxEnd
    );
    if (activeCue) {
      const fadeIn = clamp((t - activeCue.targetStart + 0.1) / 0.25);
      const fadeOut = clamp((activeCue.maxEnd - t) / 0.25);
      ctx.save();
      ctx.globalAlpha = Math.min(fadeIn, fadeOut);
      roundRectPath(ctx, 70, H - 230, W - 140, 128, 28);
      ctx.fillStyle = 'rgba(5, 16, 12, 0.84)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255, 196, 0, 0.45)';
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 38px "Cairo", "Tajawal", sans-serif';
      ctx.direction = 'rtl';
      ctx.fillText(activeCue.text, W / 2, H - 166, W - 200);
      ctx.restore();
    }
  }

  // Crisp gold progress hairline at bottom
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fillRect(0, H - 10, W, 10);
  const progGrad = ctx.createLinearGradient(0, 0, W, 0);
  progGrad.addColorStop(0, '#00804A');
  progGrad.addColorStop(1, '#FFC400');
  ctx.fillStyle = progGrad;
  ctx.fillRect(0, H - 10, W * clamp(t / TOTAL_DURATION), 10);
  ctx.restore();
}

function renderScene1(ctx: CanvasRenderingContext2D, t: number) {
  const headlineY = 230 - easeOutCubic(clamp(t / 0.6)) * 20;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.direction = 'rtl';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 66px "Cairo", sans-serif';
  ctx.fillText('رابطٌ واحد…', W / 2, headlineY);
  ctx.fillStyle = '#FFC400';
  ctx.font = '800 54px "Cairo", sans-serif';
  ctx.fillText('وكل شيء بين يديك', W / 2, headlineY + 86);
  ctx.restore();

  const zoomBoost = t > 2.25 ? easeInOutQuad((t - 2.25) / 1.45) * 0.24 : 0;
  const scale = easeOutBack(clamp(t / 0.7)) * (0.96 + zoomBoost);

  drawPhoneShell(ctx, W / 2, 1020, 680, 1260, scale, (sx, sy, sw, sh) => {
    if (t < 2.6) {
      // WhatsApp Chat screen with crisp store link
      ctx.fillStyle = '#ECE5DD';
      ctx.fillRect(sx, sy, sw, sh);

      // WhatsApp header
      ctx.fillStyle = '#075E54';
      ctx.fillRect(sx, sy, sw, 175);
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'right';
      ctx.direction = 'rtl';
      ctx.font = '800 34px "Cairo", sans-serif';
      ctx.fillText('شركة موريتانيا للتطبيقات', sx + sw - 42, sy + 122);
      ctx.fillStyle = '#25D366';
      ctx.beginPath();
      ctx.arc(sx + 56, sy + 114, 24, 0, Math.PI * 2);
      ctx.fill();

      // Notification bubble dropping in at 0.35s
      const msgIn = easeOutBack(clamp((t - 0.35) / 0.45));
      if (msgIn > 0) {
        ctx.save();
        ctx.translate(sx + sw / 2, sy + 420);
        ctx.scale(msgIn, msgIn);
        roundRectPath(ctx, -sw * 0.43, -150, sw * 0.86, 300, 32);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.shadowColor = 'rgba(0,0,0,0.08)';
        ctx.shadowBlur = 18;

        ctx.textAlign = 'right';
        ctx.direction = 'rtl';
        ctx.fillStyle = '#0B2E1C';
        ctx.font = '800 32px "Cairo", sans-serif';
        ctx.fillText('مرحباً بك! تصفح واطلب تطبيقك الآن:', sw * 0.36, -65);

        // Clickable store link pill inside WhatsApp
        roundRectPath(ctx, -sw * 0.38, 10, sw * 0.76, 86, 20);
        ctx.fillStyle = '#E8F7EE';
        ctx.fill();
        ctx.strokeStyle = '#25A244';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#1E4FD8';
        ctx.font = '800 30px "Cairo", sans-serif';
        ctx.fillText('https://nkc-apps.mr', 0, 64);
        ctx.restore();
      }

      if (t >= 2.05 && t <= 2.65) {
        drawTapRipple(ctx, sx + sw * 0.5, sy + 475, (t - 2.05) / 0.55);
      }
    } else {
      // Morph into Store Home Screen
      const fade = easeOutCubic((t - 2.6) / 0.65);
      ctx.fillStyle = '#EEF2F4';
      ctx.fillRect(sx, sy, sw, sh);
      ctx.globalAlpha = fade;

      const heroGrad = ctx.createLinearGradient(sx, sy, sx + sw, sy + 420);
      heroGrad.addColorStop(0, '#006233');
      heroGrad.addColorStop(1, '#00804A');
      ctx.fillStyle = heroGrad;
      ctx.fillRect(sx, sy, sw, 420);

      drawCrescentStar(ctx, sx + sw / 2, sy + 185, 58, '#FFC400');
      ctx.textAlign = 'center';
      ctx.direction = 'rtl';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 40px "Cairo", sans-serif';
      ctx.fillText('شركة موريتانيا للتطبيقات', sx + sw / 2, sy + 305);
      ctx.fillStyle = '#FFE680';
      ctx.font = '700 26px "Cairo", sans-serif';
      ctx.fillText('أكثر من 30 تطبيقاً جاهزاً للأعمال', sx + sw / 2, sy + 356);
    }
  });
}

function renderScene2(ctx: CanvasRenderingContext2D, t: number) {
  const localT = t - 4.0;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.direction = 'rtl';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 60px "Cairo", sans-serif';
  ctx.fillText('اختر من بين', W / 2, 215);
  ctx.fillStyle = '#FFC400';
  ctx.font = '900 68px "Cairo", sans-serif';
  ctx.fillText('30 تطبيقاً جاهزاً', W / 2, 298);
  ctx.restore();

  drawPhoneShell(ctx, W / 2, 1020, 680, 1260, 0.98, (sx, sy, sw, sh) => {
    ctx.fillStyle = '#EEF2F4';
    ctx.fillRect(sx, sy, sw, sh);

    const headerGrad = ctx.createLinearGradient(sx, sy, sx + sw, sy + 310);
    headerGrad.addColorStop(0, '#006233');
    headerGrad.addColorStop(1, '#00804A');
    ctx.fillStyle = headerGrad;
    ctx.fillRect(sx, sy, sw, 310);

    drawCrescentStar(ctx, sx + sw / 2, sy + 140, 44, '#FFC400');
    ctx.textAlign = 'center';
    ctx.direction = 'rtl';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 34px "Cairo", sans-serif';
    ctx.fillText('الرئيسية — المتجر الرسمي', sx + sw / 2, sy + 235);

    // 4 Home buttons popping sequentially synced to 4.25s, 4.6s, 4.95s, 5.3s
    const buttons = [
      {title: 'تطبيقات جاهزة', sub: '30 نموذجاً', color: '#006233', popAt: 0.25},
      {title: 'اطلب تطبيقك', sub: 'فكرة مخصصة', color: '#1E4FD8', popAt: 0.6},
      {title: 'تتبع طلبك', sub: 'تحديث لحظي', color: '#C8161D', popAt: 0.95},
      {title: 'حسابي', sub: 'طلباتي السابقة', color: '#0B2E1C', popAt: 1.3},
    ];

    const colW = (sw - 96) / 2;
    const rowH = 220;

    buttons.forEach((btn, idx) => {
      const pop = easeOutBack(clamp((localT - btn.popAt) / 0.35));
      if (pop <= 0) return;

      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const bx = sx + 32 + (1 - col) * (colW + 32); // RTL grid: first on right
      const by = sy + 360 + row * (rowH + 30);

      const isActive = idx === 0 && localT > 3.35;
      ctx.save();
      ctx.translate(bx + colW / 2, by + rowH / 2);
      ctx.scale(pop * (isActive ? 1.05 : 1), pop * (isActive ? 1.05 : 1));

      roundRectPath(ctx, -colW / 2, -rowH / 2, colW, rowH, 28);
      ctx.fillStyle = isActive ? '#006233' : '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = isActive ? 5 : 2;
      ctx.strokeStyle = isActive ? '#FFC400' : '#DCE4E8';
      ctx.stroke();

      // Icon badge
      roundRectPath(ctx, -38, -76, 76, 76, 22);
      ctx.fillStyle = isActive ? '#FFC400' : btn.color;
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.direction = 'rtl';
      ctx.fillStyle = isActive ? '#FFFFFF' : '#0B2E1C';
      ctx.font = '800 30px "Cairo", sans-serif';
      ctx.fillText(btn.title, 0, 42);

      ctx.fillStyle = isActive ? '#FFE680' : '#587066';
      ctx.font = '700 22px "Cairo", sans-serif';
      ctx.fillText(btn.sub, 0, 82);
      ctx.restore();
    });

    // Ready apps preview drawer sliding up after tap at 7.45s (localT 3.45s)
    if (localT > 3.45) {
      const drawerP = easeOutCubic((localT - 3.45) / 0.65);
      const dy = sy + 885 + (1 - drawerP) * 320;
      roundRectPath(ctx, sx + 28, dy, sw - 56, 300, 28);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#FFC400';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.textAlign = 'right';
      ctx.direction = 'rtl';
      ctx.fillStyle = '#006233';
      ctx.font = '900 28px "Cairo", sans-serif';
      ctx.fillText('أبرز القطاعات الجاهزة اليوم:', sx + sw - 58, dy + 56);

      const tags = ['مطاعم وكافيهات', 'متاجر إلكترونية', 'عيادات ومدارس', 'توصيل وخدمات'];
      tags.forEach((tag, i) => {
        const tx = sx + 48 + (i % 2) * 282;
        const ty = dy + 92 + Math.floor(i / 2) * 86;
        roundRectPath(ctx, tx, ty, 260, 68, 16);
        ctx.fillStyle = '#F2F7F4';
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0B2E1C';
        ctx.font = '700 24px "Cairo", sans-serif';
        ctx.fillText(tag, tx + 130, ty + 43);
      });
    }

    if (localT >= 3.35 && localT <= 3.95) {
      drawTapRipple(ctx, sx + 32 + colW + 32 + colW / 2, sy + 360 + rowH / 2, (localT - 3.35) / 0.55);
    }
  });
}

function renderScene3(ctx: CanvasRenderingContext2D, t: number) {
  const localT = t - 10.0;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.direction = 'rtl';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 58px "Cairo", sans-serif';
  ctx.fillText('تصفح… اختر ما يناسبك', W / 2, 215);
  ctx.fillStyle = '#FFC400';
  ctx.font = '900 62px "Cairo", sans-serif';
  ctx.fillText('واطلبه بضغطة واحدة', W / 2, 298);
  ctx.restore();

  drawPhoneShell(ctx, W / 2, 1020, 680, 1260, 0.98, (sx, sy, sw, sh) => {
    ctx.fillStyle = '#EEF2F4';
    ctx.fillRect(sx, sy, sw, sh);

    if (localT < 3.5) {
      // Smooth swiping catalog showcase
      ctx.fillStyle = '#006233';
      ctx.fillRect(sx, sy, sw, 195);
      ctx.textAlign = 'center';
      ctx.direction = 'rtl';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 34px "Cairo", sans-serif';
      ctx.fillText('كتالوج التطبيقات الجاهزة', sx + sw / 2, sy + 135);

      const swipeShift =
        easeOutCubic(clamp((localT - 0.85) / 0.5)) * 460 +
        easeOutCubic(clamp((localT - 2.05) / 0.5)) * 460;

      const cards = [
        {name: 'تطبيق مطعم وكافيه', price: '85,000 أوقية', accent: '#C8161D', badge: 'الأكثر طلباً'},
        {name: 'متجر إلكتروني متكامل', price: '95,000 أوقية', accent: '#1E4FD8', badge: 'جاهز خلال 5 أيام'},
        {name: 'تطبيق توصيل وطلبات', price: '110,000 أوقية', accent: '#006233', badge: 'خرائط وتتبع'},
      ];

      cards.forEach((card, i) => {
        const cx = sx + 55 + i * 460 - swipeShift;
        const cy = sy + 270;
        const cw = 430;
        const ch = 640;

        roundRectPath(ctx, cx, cy, cw, ch, 34);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.strokeStyle = i === 1 ? '#FFC400' : '#DDE5E9';
        ctx.lineWidth = i === 1 ? 5 : 2;
        ctx.stroke();

        roundRectPath(ctx, cx + 28, cy + 32, cw - 56, 280, 24);
        ctx.fillStyle = card.accent;
        ctx.fill();

        ctx.textAlign = 'center';
        ctx.direction = 'rtl';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 32px "Cairo", sans-serif';
        ctx.fillText(card.badge, cx + cw / 2, cy + 185);

        ctx.fillStyle = '#0B2E1C';
        ctx.font = '900 32px "Cairo", sans-serif';
        ctx.fillText(card.name, cx + cw / 2, cy + 388);

        ctx.fillStyle = '#006233';
        ctx.font = '900 36px "Cairo", sans-serif';
        ctx.fillText(card.price, cx + cw / 2, cy + 455);

        roundRectPath(ctx, cx + 56, cy + 515, cw - 112, 82, 22);
        ctx.fillStyle = '#FFC400';
        ctx.fill();
        ctx.fillStyle = '#0B2E1C';
        ctx.font = '900 30px "Cairo", sans-serif';
        ctx.fillText('معاينة الشاشات', cx + cw / 2, cy + 566);
      });
    } else {
      // Selected App 4-Screen Live Preview + Tap "اطلب الآن"
      const enterDetail = easeOutCubic((localT - 3.5) / 0.4);
      ctx.globalAlpha = enterDetail;

      ctx.fillStyle = '#0A1628';
      ctx.fillRect(sx, sy, sw, 210);
      ctx.textAlign = 'center';
      ctx.direction = 'rtl';
      ctx.fillStyle = '#FFC400';
      ctx.font = '900 34px "Cairo", sans-serif';
      ctx.fillText('متجر نواكشوط الذكي — 4 شاشات حية', sx + sw / 2, sy + 142);

      // 4 mini preview screens
      for (let m = 0; m < 4; m++) {
        const mx = sx + 34 + (m % 2) * 296;
        const my = sy + 245 + Math.floor(m / 2) * 340;
        roundRectPath(ctx, mx, my, 276, 315, 24);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.strokeStyle = '#DCE4E8';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = m % 2 === 0 ? '#006233' : '#1E4FD8';
        roundRectPath(ctx, mx + 20, my + 24, 236, 130, 16);
        ctx.fill();

        const labels = ['الشاشة الرئيسية', 'تفاصيل المنتج', 'سلة المشتريات', 'تأكيد الطلب'];
        ctx.textAlign = 'center';
        ctx.direction = 'rtl';
        ctx.fillStyle = '#0B2E1C';
        ctx.font = '800 24px "Cairo", sans-serif';
        ctx.fillText(labels[m], mx + 138, my + 225);
        ctx.fillStyle = '#6A7E74';
        ctx.font = '700 20px "Cairo", sans-serif';
        ctx.fillText('جاهز للتعديل بهويتك', mx + 138, my + 265);
      }

      // Big Golden "اطلب الآن" CTA button
      const pulse = localT > 4.4 ? 0.96 : 1;
      ctx.save();
      ctx.translate(sx + sw / 2, sy + 1065);
      ctx.scale(pulse, pulse);
      roundRectPath(ctx, -240, -56, 480, 112, 32);
      ctx.fillStyle = '#FFC400';
      ctx.fill();
      ctx.fillStyle = '#0B2E1C';
      ctx.textAlign = 'center';
      ctx.direction = 'rtl';
      ctx.font = '900 38px "Cairo", sans-serif';
      ctx.fillText('اطلب الآن بضغطة واحدة', 0, 14);
      ctx.restore();

      if (localT >= 4.45 && localT <= 5.05) {
        drawTapRipple(ctx, sx + sw / 2, sy + 1065, (localT - 4.45) / 0.55);
      }
    }
  });
}

function renderScene4(ctx: CanvasRenderingContext2D, t: number) {
  const localT = t - 16.0;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.direction = 'rtl';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 58px "Cairo", sans-serif';
  ctx.fillText('وتابع طلبك خطوة بخطوة', W / 2, 215);
  ctx.fillStyle = '#FFC400';
  ctx.font = '900 64px "Cairo", sans-serif';
  ctx.fillText('حتى يصلك جاهزاً', W / 2, 298);
  ctx.restore();

  drawPhoneShell(ctx, W / 2, 1020, 680, 1260, 0.98, (sx, sy, sw, sh) => {
    ctx.fillStyle = '#0A1628';
    ctx.fillRect(sx, sy, sw, sh);

    ctx.textAlign = 'center';
    ctx.direction = 'rtl';
    ctx.fillStyle = '#FFE680';
    ctx.font = '800 28px "Cairo", sans-serif';
    ctx.fillText('تتبع مباشر لحالة الطلب', sx + sw / 2, sy + 145);

    // Tracking code card: NKC-1048
    roundRectPath(ctx, sx + 56, sy + 190, sw - 112, 145, 28);
    ctx.fillStyle = '#112540';
    ctx.fill();
    ctx.strokeStyle = '#FFC400';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 54px "Cairo", monospace';
    ctx.fillText('NKC-1048', sx + sw / 2, sy + 282);

    // Progress bar filling 0 -> 100% by localT = 4.6s (t=20.6s)
    const pct = clamp(localT / 4.5);
    const barX = sx + 56;
    const barY = sy + 390;
    const barW = sw - 112;

    roundRectPath(ctx, barX, barY, barW, 28, 14);
    ctx.fillStyle = '#1D3354';
    ctx.fill();
    roundRectPath(ctx, barX, barY, Math.max(28, barW * pct), 28, 14);
    ctx.fillStyle = '#FFC400';
    ctx.fill();

    // 4 Tracking Steps
    const steps = [
      {label: 'تم استلام طلبك بنجاح', threshold: 0.15},
      {label: 'تصميم الواجهات والهوية', threshold: 0.42},
      {label: 'البرمجة والربط الكامل', threshold: 0.72},
      {label: 'جاهز للتسليم والتشغيل', threshold: 0.98},
    ];

    steps.forEach((st, i) => {
      const done = pct >= st.threshold;
      const y = sy + 490 + i * 145;
      roundRectPath(ctx, sx + 56, y, sw - 112, 112, 24);
      ctx.fillStyle = done ? 'rgba(0, 128, 74, 0.28)' : 'rgba(255,255,255,0.06)';
      ctx.fill();
      ctx.strokeStyle = done ? '#25A244' : 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(sx + sw - 108, y + 56, 26, 0, Math.PI * 2);
      ctx.fillStyle = done ? '#FFC400' : '#243B5C';
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.fillStyle = done ? '#0B2E1C' : '#94A3B8';
      ctx.font = '900 28px "Cairo", sans-serif';
      ctx.fillText(done ? '✓' : `${i + 1}`, sx + sw - 108, y + 66);

      ctx.textAlign = 'right';
      ctx.direction = 'rtl';
      ctx.fillStyle = done ? '#FFFFFF' : '#94A3B8';
      ctx.font = '800 30px "Cairo", sans-serif';
      ctx.fillText(st.label, sx + sw - 155, y + 66);
    });

    // Golden shiny checkmark burst at 20.6s (localT >= 4.6)
    if (localT >= 4.55) {
      const pop = easeOutBack((localT - 4.55) / 0.45);
      ctx.save();
      ctx.translate(sx + sw / 2, sy + 1110);
      ctx.scale(pop, pop);
      ctx.beginPath();
      ctx.arc(0, 0, 56, 0, Math.PI * 2);
      ctx.fillStyle = '#FFC400';
      ctx.fill();
      ctx.fillStyle = '#0B2E1C';
      ctx.textAlign = 'center';
      ctx.font = '900 58px sans-serif';
      ctx.fillText('✓', 0, 20);
      ctx.restore();
    }
  });
}

function renderScene5(ctx: CanvasRenderingContext2D, t: number) {
  const localT = t - 22.0;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.direction = 'rtl';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 56px "Cairo", sans-serif';
  ctx.fillText('عندك فكرة خاصة؟ اكتبها بكلماتك', W / 2, 215);
  ctx.fillStyle = '#FFC400';
  ctx.font = '900 62px "Cairo", sans-serif';
  ctx.fillText('واعرف السعر والمدة فوراً', W / 2, 298);
  ctx.restore();

  drawPhoneShell(ctx, W / 2, 1020, 680, 1260, 0.98, (sx, sy, sw, sh) => {
    ctx.fillStyle = '#EEF2F4';
    ctx.fillRect(sx, sy, sw, sh);

    ctx.fillStyle = '#1E4FD8';
    ctx.fillRect(sx, sy, sw, 200);
    ctx.textAlign = 'center';
    ctx.direction = 'rtl';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 34px "Cairo", sans-serif';
    ctx.fillText('صمّم فكرتك الخاصة', sx + sw / 2, sy + 135);

    // Input box with live animated typing
    roundRectPath(ctx, sx + 44, sy + 245, sw - 88, 340, 28);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#1E4FD8';
    ctx.lineWidth = 3;
    ctx.stroke();

    const fullIdea =
      'أريد تطبيق توصيل لمطعمي في نواكشوط مع الدفع عبر بنكيلي وتتبع السائق...';
    const typedLen = Math.floor(
      clamp((localT - 0.8) / 3.4) * fullIdea.length
    );
    const typed = fullIdea.slice(0, typedLen) + (localT < 4.5 && Math.floor(t * 4) % 2 === 0 ? '|' : '');

    ctx.textAlign = 'right';
    ctx.direction = 'rtl';
    ctx.fillStyle = '#0B2E1C';
    ctx.font = '700 30px "Cairo", sans-serif';
    // Simple 2-line wrap
    const line1 = typed.slice(0, 38);
    const line2 = typed.slice(38);
    ctx.fillText(line1, sx + sw - 74, sy + 345);
    if (line2) {
      ctx.fillText(line2, sx + sw - 74, sy + 410);
    }

    // Calculate button
    roundRectPath(ctx, sx + 74, sy + 635, sw - 148, 102, 26);
    ctx.fillStyle = '#006233';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 34px "Cairo", sans-serif';
    ctx.fillText('احسب السعر والمدة فوراً', sx + sw / 2, sy + 698);

    if (localT >= 4.7 && localT <= 5.25) {
      drawTapRipple(ctx, sx + sw / 2, sy + 686, (localT - 4.7) / 0.5);
    }

    // Instant Price & Duration Reveal (localT >= 5.65 -> t=27.65s)
    if (localT >= 5.65) {
      const pop = easeOutBack((localT - 5.65) / 0.45);
      ctx.save();
      ctx.translate(sx + sw / 2, sy + 960);
      ctx.scale(pop, pop);

      roundRectPath(ctx, -270, -170, 540, 340, 32);
      ctx.fillStyle = '#0A1628';
      ctx.fill();
      ctx.strokeStyle = '#FFC400';
      ctx.lineWidth = 5;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.direction = 'rtl';
      ctx.fillStyle = '#FFE680';
      ctx.font = '800 28px "Cairo", sans-serif';
      ctx.fillText('التقدير الفوري لتطبيقك', 0, -96);

      ctx.fillStyle = '#FFC400';
      ctx.font = '900 58px "Cairo", sans-serif';
      ctx.fillText('150,000 أوقية', 0, -12);

      roundRectPath(ctx, -165, 42, 330, 74, 20);
      ctx.fillStyle = '#00804A';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 34px "Cairo", sans-serif';
      ctx.fillText('مدة التنفيذ: 14 يوماً', 0, 90);
      ctx.restore();
    }
  });
}

function renderScene6(ctx: CanvasRenderingContext2D, t: number) {
  const localT = t - 32.0;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.direction = 'rtl';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 58px "Cairo", sans-serif';
  ctx.fillText('وفريقنا معك على واتساب', W / 2, 215);
  ctx.fillStyle = '#25D366';
  ctx.font = '900 68px "Cairo", sans-serif';
  ctx.fillText('دائماً… خطوة بخطوة', W / 2, 298);
  ctx.restore();

  drawPhoneShell(ctx, W / 2, 1020, 680, 1260, 0.98, (sx, sy, sw, sh) => {
    ctx.fillStyle = '#ECE5DD';
    ctx.fillRect(sx, sy, sw, sh);

    ctx.fillStyle = '#075E54';
    ctx.fillRect(sx, sy, sw, 200);
    ctx.textAlign = 'right';
    ctx.direction = 'rtl';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 34px "Cairo", sans-serif';
    ctx.fillText('فريق شركة موريتانيا', sx + sw - 46, sy + 115);
    ctx.fillStyle = '#A7F3D0';
    ctx.font = '700 24px "Cairo", sans-serif';
    ctx.fillText('متصل الآن · 38120095', sx + sw - 46, sy + 162);

    const drawBubble = (
      y: number,
      text: string,
      isTeam: boolean,
      appearAt: number
    ) => {
      const p = easeOutBack(clamp((localT - appearAt) / 0.38));
      if (p <= 0) return;
      ctx.save();
      ctx.globalAlpha = clamp(p);
      const bw = sw - 120;
      const bx = isTeam ? sx + 40 : sx + 80;
      roundRectPath(ctx, bx, y, bw, 145, 26);
      ctx.fillStyle = isTeam ? '#FFFFFF' : '#DCF8C6';
      ctx.fill();
      ctx.textAlign = 'right';
      ctx.direction = 'rtl';
      ctx.fillStyle = '#0B2E1C';
      ctx.font = '800 29px "Cairo", sans-serif';
      ctx.fillText(text, bx + bw - 34, y + 84, bw - 68);
      ctx.restore();
    };

    drawBubble(sy + 260, 'مرحباً! هل يمكن تعديل ألوان الشعار؟', false, 0.3);
    drawBubble(sy + 445, 'بالتأكيد! نعدله فوراً قبل النشر ✓✓', true, 2.5);
    drawBubble(sy + 630, 'فريقنا معك حتى إطلاق التطبيق بالكامل!', true, 4.0);

    // Direct badge
    roundRectPath(ctx, sx + 80, sy + 920, sw - 160, 110, 28);
    ctx.fillStyle = '#25A244';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.direction = 'rtl';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 34px "Cairo", sans-serif';
    ctx.fillText('تواصل مباشر: 38120095', sx + sw / 2, sy + 987);
  });
}

function renderScene7(ctx: CanvasRenderingContext2D, t: number) {
  const localT = t - 38.0;

  // Radial emerald + gold burst after 40.9s hit
  const afterHit = localT >= 3.3;
  const burst = afterHit ? easeOutCubic((localT - 3.3) / 0.8) : 0;

  if (burst > 0) {
    const glow = ctx.createRadialGradient(W / 2, 740, 40, W / 2, 740, 680 * burst);
    glow.addColorStop(0, 'rgba(255, 196, 0, 0.42)');
    glow.addColorStop(0.5, 'rgba(0, 128, 74, 0.25)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
  }

  // Emblem ring & Mauritanian Crescent + Star
  const ringScale = easeOutBack(clamp(localT / 0.8));
  ctx.save();
  ctx.translate(W / 2, 710);
  ctx.scale(ringScale, ringScale);

  ctx.beginPath();
  ctx.arc(0, 0, 215, 0, Math.PI * 2);
  ctx.fillStyle = '#006233';
  ctx.fill();
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#FFC400';
  ctx.stroke();

  drawCrescentStar(ctx, 0, 20, 125, '#FFC400');
  ctx.restore();

  // Brand name & slogan appearing clearly after dramatic beat
  const textIn = easeOutCubic(clamp((localT - 1.2) / 0.7));
  ctx.save();
  ctx.globalAlpha = textIn;
  ctx.textAlign = 'center';
  ctx.direction = 'rtl';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 72px "Cairo", sans-serif';
  ctx.fillText('شركة موريتانيا للتطبيقات', W / 2, 1085);

  ctx.fillStyle = '#FFC400';
  ctx.font = '900 66px "Cairo", sans-serif';
  ctx.fillText('تطبيقك، بأيدٍ موريتانية', W / 2, 1195);

  // Clean bottom CTA card
  if (localT > 2.4) {
    const ctaIn = easeOutBack((localT - 2.4) / 0.55);
    ctx.save();
    ctx.translate(W / 2, 1410);
    ctx.scale(ctaIn, ctaIn);
    roundRectPath(ctx, -350, -68, 700, 136, 36);
    ctx.fillStyle = '#FFC400';
    ctx.fill();
    ctx.fillStyle = '#0B2E1C';
    ctx.font = '900 42px "Cairo", sans-serif';
    ctx.fillText('اطلب تطبيقك الآن · 38120095', 0, 15);
    ctx.restore();
  }
  ctx.restore();
}

export const CustomerJourneyAdPage: React.FC<CustomerJourneyAdPageProps> = ({
  onGoHome,
  onGoCustom,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mixerRef = useRef<JourneyAudioMixer | null>(null);
  const rafRef = useRef<number | null>(null);
  const playStartPerfRef = useRef<number>(0);
  const playStartOffsetRef = useRef<number>(0);

  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);
  const [voiceReady, setVoiceReady] = useState(false);
  const [voiceLoading, setVoiceLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportStage, setExportStage] = useState<'recording' | 'converting' | 'done'>('recording');
  const [readyDownload, setReadyDownload] = useState<VideoExportResult | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const shareUrl = useMemo(() => {
    if (typeof window === 'undefined') return 'https://nkc-apps.mr/journey';
    return `${window.location.origin}/journey`;
  }, []);

  const currentChapter = useMemo(() => {
    return (
      CHAPTERS.find((c) => currentTime >= c.start && currentTime < c.end) ??
      CHAPTERS[CHAPTERS.length - 1]
    );
  }, [currentTime]);

  const drawAt = useCallback(
    (timeSec: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      drawJourneyFrame(ctx, timeSec, showCaptions);
    },
    [showCaptions]
  );

  // Initialize audio mixer & preload Gemini voiceover WAV once
  useEffect(() => {
    const mixer = new JourneyAudioMixer();
    mixerRef.current = mixer;
    let active = true;

    void mixer.preloadVoiceover().then((ok) => {
      if (!active) return;
      setVoiceReady(ok);
      setVoiceLoading(false);
    });

    return () => {
      active = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      mixer.stopAll();
    };
  }, []);

  // Redraw when idle / scrubbing / toggling captions
  useEffect(() => {
    if (!isPlaying) {
      drawAt(currentTime);
    }
  }, [currentTime, isPlaying, drawAt]);

  // Real-time 60fps animation loop synced to playback time
  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    const tick = (now: number) => {
      const elapsed = (now - playStartPerfRef.current) / 1000;
      const nextT = playStartOffsetRef.current + elapsed;

      if (nextT >= TOTAL_DURATION) {
        setCurrentTime(TOTAL_DURATION);
        drawAt(TOTAL_DURATION);
        setIsPlaying(false);
        mixerRef.current?.stopAll();
        return;
      }

      setCurrentTime(nextT);
      drawAt(nextT);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isPlaying, drawAt]);

  const startPlaybackFrom = async (sec: number) => {
    const startSec = sec >= TOTAL_DURATION - 0.1 ? 0 : sec;
    if (mixerRef.current && !mixerRef.current.isVoiceoverReady()) {
      setVoiceLoading(true);
      const ok = await mixerRef.current.preloadVoiceover();
      setVoiceReady(ok);
      setVoiceLoading(false);
    }
    playStartOffsetRef.current = startSec;
    playStartPerfRef.current = performance.now();
    setCurrentTime(startSec);
    setIsPlaying(true);
    mixerRef.current?.startFrom(startSec);
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      mixerRef.current?.stopAll();
    } else {
      void startPlaybackFrom(currentTime);
    }
  };

  const handleSeek = (sec: number) => {
    const clamped = clamp(sec, 0, TOTAL_DURATION);
    setCurrentTime(clamped);
    drawAt(clamped);
    if (isPlaying) {
      playStartOffsetRef.current = clamped;
      playStartPerfRef.current = performance.now();
      mixerRef.current?.startFrom(clamped);
    }
  };

  const handleToggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    mixerRef.current?.setMuted(next);
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // ignore clipboard restriction
    }
  };

  // High-quality MP4 (H.264 + AAC) Video Export with fixed duration metadata
  const handleExportVideo = async () => {
    const canvas = canvasRef.current;
    const mixer = mixerRef.current;
    if (!canvas || !mixer || isExporting) return;

    setIsExporting(true);
    setExportProgress(0);
    setExportStage('recording');
    setReadyDownload(null);
    setIsPlaying(false);
    mixer.stopAll();

    if (!mixer.isVoiceoverReady()) {
      await mixer.preloadVoiceover();
      setVoiceReady(mixer.isVoiceoverReady());
    }

    try {
      const result = await exportCanvasVideo({
        canvas,
        durationSec: TOTAL_DURATION,
        filenameBase: 'mauritania-apps-customer-journey-45s',
        drawFrame: (t) => {
          setCurrentTime(t);
          drawAt(t);
        },
        onProgress: (pct) => {
          setExportProgress(pct);
        },
        onStageChange: (stage) => {
          setExportStage(stage);
        },
        prepareAudioStream: () => mixer.prepareForExport(),
        startAudio: () => {
          mixer.setMuted(isMuted);
          mixer.startFrom(0);
        },
        stopAudio: () => {
          mixer.stopAll();
        },
      });
      setReadyDownload(result);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#06120D] text-white selection:bg-[#FFC400] selection:text-[#0B2E1C]"
    >
      {/* Clean 3-zone top navigation bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#06120D]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm font-bold text-white transition hover:bg-white/10"
          >
            <ArrowRight className="h-4 w-4 text-[#FFC400]" />
            <span>العودة للمتجر</span>
          </button>

          <div className="text-center">
            <h1 className="text-sm font-extrabold text-white sm:text-base">
              إعلان رحلة العميل — 45 ثانية
            </h1>
            <p className="text-xs text-emerald-200/75">
              فيديو رأسي 9:16 بدقة 1080×1920 + مكساج صوتي كامل
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/10"
            >
              {copiedLink ? (
                <>
                  <Check className="h-4 w-4 text-[#FFC400]" />
                  <span>تم النسخ</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-[#FFC400]" />
                  <span className="hidden sm:inline">نسخ الرابط</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onGoCustom}
              className="rounded-xl bg-[#FFC400] px-3.5 py-2 text-xs font-black text-[#0B2E1C] transition hover:bg-[#FFE680]"
            >
              اطلب تطبيقك
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-8 lg:grid-cols-12">
        {/* Left column (in RTL: right/main visual stage): 9:16 Vertical Canvas */}
        <section className="flex flex-col items-center lg:col-span-5">
          <div className="relative w-full max-w-[380px] overflow-hidden rounded-[2rem] border-2 border-[#FFC400]/50 bg-black shadow-2xl shadow-emerald-950/60">
            <canvas
              ref={canvasRef}
              width={W}
              height={H}
              onClick={handleTogglePlay}
              className="aspect-[9/16] w-full cursor-pointer bg-[#06150E]"
            />

            {!isPlaying && !isExporting && (
              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label="تشغيل الفيديو"
                className="absolute inset-0 flex items-center justify-center bg-black/25 transition hover:bg-black/15"
              >
                <span className="flex h-20 w-20 items-center justify-center rounded-full bg-[#FFC400] text-[#0B2E1C] shadow-xl">
                  <Play className="mr-1 h-9 w-9 fill-current" />
                </span>
              </button>
            )}
          </div>

          {/* Primary transport controls */}
          <div className="mt-4 w-full max-w-[380px] rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <div className="flex items-center justify-between gap-2 text-xs font-bold tabular-nums text-emerald-100">
              <span>{currentTime.toFixed(1)} ث</span>
              <span className="text-[#FFC400]">{currentChapter.title}</span>
              <span>45.0 ث</span>
            </div>

            <input
              type="range"
              min={0}
              max={TOTAL_DURATION}
              step={0.1}
              value={currentTime}
              disabled={isExporting}
              onChange={(e) => handleSeek(Number(e.target.value))}
              aria-label="شريط وقت الفيديو"
              className="mt-2 h-2 w-full cursor-pointer accent-[#FFC400]"
            />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={handleTogglePlay}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#006233] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[#00804A] disabled:opacity-50"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-4 w-4" />
                      <span>إيقاف</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 fill-current" />
                      <span>تشغيل</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={isExporting}
                  onClick={() => handleSeek(0)}
                  aria-label="إعادة من البداية"
                  className="rounded-xl border border-white/15 bg-white/5 p-2 text-white transition hover:bg-white/10"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={handleToggleMute}
                  aria-label={isMuted ? 'إلغاء الكتم' : 'كتم الصوت'}
                  className="rounded-xl border border-white/15 bg-white/5 p-2 text-white transition hover:bg-white/10"
                >
                  {isMuted ? (
                    <VolumeX className="h-4 w-4 text-rose-400" />
                  ) : (
                    <Volume2 className="h-4 w-4 text-[#FFC400]" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setShowCaptions((v) => !v)}
                  aria-label="إظهار أو إخفاء الترجمة النصية"
                  className={`rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
                    showCaptions
                      ? 'border-[#FFC400] bg-[#FFC400]/15 text-[#FFC400]'
                      : 'border-white/15 bg-white/5 text-white/75'
                  }`}
                >
                  <Captions className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={isExporting}
                onClick={handleExportVideo}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFC400] px-3.5 py-2 text-xs font-black text-[#0B2E1C] transition hover:bg-[#FFE680] disabled:opacity-60"
              >
                {isExporting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span className="tabular-nums">
                      {exportStage === 'converting'
                        ? 'جارٍ تحويل MP4...'
                        : `جارٍ التسجيل ${exportProgress}%`}
                    </span>
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    <span>تصدير فيديو MP4</span>
                  </>
                )}
              </button>
            </div>

            {readyDownload && (
              <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-2 text-xs">
                <span className="font-bold text-emerald-100">
                  جاهز ({readyDownload.durationSec.toFixed(0)} ث ·{' '}
                  {readyDownload.format.toUpperCase()})
                </span>
                <a
                  href={readyDownload.downloadUrl}
                  download={readyDownload.filename}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-[#FFC400] px-3 py-1 font-black text-[#0B2E1C]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>حفظ الآن</span>
                </a>
              </div>
            )}

            <a
              href="/api/journey-video.mp4?download=1"
              download="mauritania-apps-journey-45s.mp4"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#FFC400]/45 bg-[#FFC400]/15 px-3.5 py-2.5 text-xs font-black text-[#FFC400] transition hover:bg-[#FFC400] hover:text-[#0B2E1C]"
            >
              <Download className="h-4 w-4" />
              <span>تنزيل نسخة MP4 الجاهزة فوراً (45 ث)</span>
            </a>
          </div>
        </section>

        {/* Details, Audio Spec & 7 Interactive Chapters */}
        <section className="flex flex-col gap-5 lg:col-span-7">
          <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-white">
                  هندسة الصوت والمشاهد — رحلة العميل
                </h2>
                <p className="mt-1 text-sm text-emerald-100/80">
                  تزامن دقيق بين التعليق الصوتي، خفض الموسيقى التلقائي، والمؤثرات الصوتية.
                </p>
              </div>
              <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-200">
                <Mic className="h-4 w-4 text-[#FFC400]" />
                <span>
                  {voiceLoading
                    ? 'جارٍ تحضير التعليق الصوتي...'
                    : voiceReady
                      ? 'التعليق الصوتي باللهجة البيضاء جاهز'
                      : 'وضع الموسيقى والمؤثرات جاهز'}
                </span>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-white/10 bg-black/25 p-3">
                <div className="text-xs text-white/60">التعليق الصوتي</div>
                <div className="mt-1 text-base font-black tabular-nums text-[#FFC400]">
                  -6 dB
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/25 p-3">
                <div className="text-xs text-white/60">الموسيقى / Duck</div>
                <div className="mt-1 text-base font-black tabular-nums text-emerald-300">
                  -22 / -28 dB
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/25 p-3">
                <div className="text-xs text-white/60">المؤثرات والـ Bass</div>
                <div className="mt-1 text-base font-black tabular-nums text-white">
                  -18 / -12 dB
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/25 p-3">
                <div className="text-xs text-white/60">ماستر السوشيال</div>
                <div className="mt-1 text-base font-black tabular-nums text-[#FFC400]">
                  -14 LUFS
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
            <h3 className="text-base font-black text-white">
              فصول الإعلان السبعة (اضغط للانتقال الفوري)
            </h3>
            <div className="mt-4 space-y-2.5">
              {CHAPTERS.map((chap, idx) => {
                const active = currentChapter.id === chap.id;
                const cue = JOURNEY_VOICE_CUES[idx];
                return (
                  <button
                    key={chap.id}
                    type="button"
                    disabled={isExporting}
                    onClick={() => handleSeek(chap.start)}
                    className={`flex w-full items-start justify-between gap-3 rounded-2xl border p-3.5 text-right transition ${
                      active
                        ? 'border-[#FFC400] bg-[#FFC400]/12'
                        : 'border-white/10 bg-black/20 hover:bg-white/5'
                    }`}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black text-white">
                          {chap.title}
                        </span>
                        <span className="text-xs font-bold text-[#FFC400]">
                          {chap.subtitle}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-emerald-100/85">
                        {cue?.text}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-extrabold tabular-nums text-white/75">
                      {chap.start}-{chap.end}ث
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
