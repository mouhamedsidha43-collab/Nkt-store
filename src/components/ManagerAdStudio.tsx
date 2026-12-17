import {useCallback, useEffect, useRef, useState} from 'react';
import {
  Check,
  Download,
  Film,
  Image as ImageIcon,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {exportCanvasVideo} from '../utils/videoExporter';

const SQUARE_BG_SRC = '/src/assets/images/ad_phones_square_1796309598756.jpg';
const VERTICAL_BG_SRC = '/src/assets/images/ad_phones_vertical_1796309596826.jpg';

const AD_PRICE_OPTIONS = [
  'ابتداءً من 110,000 أوقية',
  'ابتداءً من 50,000 أوقية',
] as const;

const VIDEO_DURATION_MS = 20000;

type VideoFormat = 'vertical' | 'square';

function clamp01(val: number): number {
  return Math.max(0, Math.min(1, val));
}

function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

function segmentProgress(elapsedMs: number, startMs: number, durationMs: number): number {
  return easeOutCubic((elapsedMs - startMs) / durationMs);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function drawRoundedRectPath(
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

function drawMauritaniaFlag(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.save();
  drawRoundedRectPath(ctx, x, y, w, h, Math.max(6, h * 0.16));
  ctx.clip();

  ctx.fillStyle = '#D01C1F';
  ctx.fillRect(x, y, w, h);

  ctx.fillStyle = '#006233';
  ctx.fillRect(x, y + h * 0.18, w, h * 0.64);

  const cx = x + w / 2;
  const starY = y + h * 0.34;
  const outerR = h * 0.12;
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
  drawRoundedRectPath(ctx, x, y, w, h, Math.max(6, h * 0.16));
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawCompanySquircleIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number
) {
  ctx.save();
  drawRoundedRectPath(ctx, x, y, size, size, size * 0.28);
  const grad = ctx.createLinearGradient(x, y, x + size, y + size);
  grad.addColorStop(0, '#006233');
  grad.addColorStop(1, '#047857');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = '#FFC400';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const pad = size * 0.24;
  drawRoundedRectPath(
    ctx,
    x + pad + size * 0.06,
    y + pad - size * 0.02,
    size - pad * 2 - size * 0.12,
    size - pad * 2 + size * 0.04,
    size * 0.12
  );
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  ctx.fillStyle = '#FFC400';
  ctx.beginPath();
  ctx.arc(x + size * 0.5, y + size * 0.5, size * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWhatsAppPhoneIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(2.5, r * 0.14);
  ctx.stroke();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(3, r * 0.2);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx + r * 0.12, cy - r * 0.12, r * 0.44, 0.58 * Math.PI, 1.42 * Math.PI);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(cx - r * 0.24, cy - r * 0.34, r * 0.14, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.26, cy + r * 0.24, r * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMixedDirectionCenteredRow(
  ctx: CanvasRenderingContext2D,
  segments: Array<{
    text: string;
    font: string;
    color: string;
    dir: 'rtl' | 'ltr';
  }>,
  centerX: number,
  baselineY: number,
  gap: number
) {
  const widths = segments.map((seg) => {
    ctx.font = seg.font;
    return ctx.measureText(seg.text).width;
  });
  const totalWidth =
    widths.reduce((a, b) => a + b, 0) + gap * Math.max(0, segments.length - 1);

  let rightEdge = centerX + totalWidth / 2;
  ctx.textBaseline = 'middle';
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const w = widths[i];
    ctx.save();
    ctx.font = seg.font;
    ctx.fillStyle = seg.color;
    ctx.direction = seg.dir;
    ctx.textAlign = 'center';
    ctx.fillText(seg.text, rightEdge - w / 2, baselineY);
    ctx.restore();
    rightEdge -= w + gap;
  }
}

function drawTopBrandHeader(
  ctx: CanvasRenderingContext2D,
  width: number,
  y: number,
  scale: number
) {
  const pillW = Math.round(620 * scale);
  const pillH = Math.round(76 * scale);
  const pillX = (width - pillW) / 2;

  ctx.save();
  drawRoundedRectPath(ctx, pillX, y, pillW, pillH, pillH / 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 196, 0, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  const iconSize = Math.round(52 * scale);
  const flagW = Math.round(66 * scale);
  const flagH = Math.round(44 * scale);

  drawCompanySquircleIcon(
    ctx,
    pillX + pillW - iconSize - 16 * scale,
    y + (pillH - iconSize) / 2,
    iconSize
  );
  drawMauritaniaFlag(
    ctx,
    pillX + 18 * scale,
    y + (pillH - flagH) / 2,
    flagW,
    flagH
  );

  ctx.save();
  ctx.font = `800 ${Math.round(31 * scale)}px "Cairo", "Tajawal", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('شركة موريتانيا للتطبيقات', width / 2 + 8 * scale, y + pillH / 2 + 1);
  ctx.restore();
}

function drawSquareAd(
  canvas: HTMLCanvasElement,
  bgImg: HTMLImageElement,
  priceText: string
) {
  const W = 1080;
  const H = 1080;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const baseGrad = ctx.createLinearGradient(0, 0, 0, H);
  baseGrad.addColorStop(0, '#072263');
  baseGrad.addColorStop(0.5, '#0F3794');
  baseGrad.addColorStop(1, '#08256A');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, W, H);

  const imgW = 940;
  const imgH = 940;
  const imgX = (W - imgW) / 2;
  const imgY = 66;
  ctx.save();
  ctx.drawImage(bgImg, imgX, imgY, imgW, imgH);
  ctx.restore();

  const topFade = ctx.createLinearGradient(0, 0, 0, 315);
  topFade.addColorStop(0, '#072263');
  topFade.addColorStop(0.74, 'rgba(7, 34, 99, 0.96)');
  topFade.addColorStop(1, 'rgba(7, 34, 99, 0)');
  ctx.fillStyle = topFade;
  ctx.fillRect(0, 0, W, 315);

  const bottomFade = ctx.createLinearGradient(0, 725, 0, H);
  bottomFade.addColorStop(0, 'rgba(8, 37, 106, 0)');
  bottomFade.addColorStop(0.28, 'rgba(8, 37, 106, 0.96)');
  bottomFade.addColorStop(1, '#061D56');
  ctx.fillStyle = bottomFade;
  ctx.fillRect(0, 725, W, H - 725);

  drawTopBrandHeader(ctx, W, 28, 0.92);

  ctx.save();
  ctx.font = '900 56px "Cairo", "Tajawal", sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 16;
  ctx.fillText('تطبيقك الجاهز في 7 أيام', W / 2, 146);
  ctx.restore();

  ctx.save();
  ctx.font = '700 29px "Tajawal", "Cairo", sans-serif';
  ctx.fillStyle = '#FDE68A';
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('30 تطبيق جاهز + تصميم حسب الطلب', W / 2, 206);
  ctx.restore();

  ctx.save();
  drawRoundedRectPath(ctx, 290, 782, 500, 56, 28);
  ctx.fillStyle = 'rgba(255, 196, 0, 0.16)';
  ctx.fill();
  ctx.strokeStyle = '#FFC400';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.font = '900 32px "Cairo", "Tajawal", sans-serif';
  ctx.fillStyle = '#FFC400';
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(priceText, W / 2, 811);
  ctx.restore();

  const btnY = 858;
  const btnH = 58;
  const btnW = 285;
  const gap = 26;
  const rightBtnX = W / 2 + gap / 2;
  const leftBtnX = W / 2 - gap / 2 - btnW;

  ctx.save();
  drawRoundedRectPath(ctx, rightBtnX, btnY, btnW, btnH, 18);
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = 'rgba(0,0,0,0.22)';
  ctx.shadowBlur = 12;
  ctx.fill();
  ctx.font = '800 26px "Cairo", "Tajawal", sans-serif';
  ctx.fillStyle = '#0B2E7A';
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowBlur = 0;
  ctx.fillText('تطبيقات جاهزة', rightBtnX + btnW / 2, btnY + btnH / 2 + 1);
  ctx.restore();

  ctx.save();
  drawRoundedRectPath(ctx, leftBtnX, btnY, btnW, btnH, 18);
  const goldGrad = ctx.createLinearGradient(leftBtnX, btnY, leftBtnX + btnW, btnY + btnH);
  goldGrad.addColorStop(0, '#FDE047');
  goldGrad.addColorStop(1, '#F59E0B');
  ctx.fillStyle = goldGrad;
  ctx.shadowColor = 'rgba(245,158,11,0.35)';
  ctx.shadowBlur = 14;
  ctx.fill();
  ctx.font = '900 26px "Cairo", "Tajawal", sans-serif';
  ctx.fillStyle = '#09152B';
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowBlur = 0;
  ctx.fillText('اطلب تطبيقك', leftBtnX + btnW / 2, btnY + btnH / 2 + 1);
  ctx.restore();

  const waW = 790;
  const waH = 82;
  const waX = (W - waW) / 2;
  const waY = 936;
  ctx.save();
  drawRoundedRectPath(ctx, waX, waY, waW, waH, 24);
  const waGrad = ctx.createLinearGradient(waX, waY, waX + waW, waY + waH);
  waGrad.addColorStop(0, '#16A34A');
  waGrad.addColorStop(1, '#15803D');
  ctx.fillStyle = waGrad;
  ctx.shadowColor = 'rgba(22, 163, 74, 0.45)';
  ctx.shadowBlur = 20;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  drawWhatsAppPhoneIcon(ctx, waX + waW - 56, waY + waH / 2, 23);
  drawMixedDirectionCenteredRow(
    ctx,
    [
      {
        text: 'تواصل واتساب:',
        font: '800 32px "Cairo", "Tajawal", sans-serif',
        color: '#FFFFFF',
        dir: 'rtl',
      },
      {
        text: '+22238120095',
        font: '900 34px "Cairo", sans-serif',
        color: '#FEF08A',
        dir: 'ltr',
      },
    ],
    W / 2 - 22,
    waY + waH / 2 + 1,
    14
  );
}

function drawVerticalAd(
  canvas: HTMLCanvasElement,
  bgImg: HTMLImageElement,
  priceText: string
) {
  const W = 1080;
  const H = 1920;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const baseGrad = ctx.createLinearGradient(0, 0, 0, H);
  baseGrad.addColorStop(0, '#072263');
  baseGrad.addColorStop(0.5, '#0F3794');
  baseGrad.addColorStop(1, '#061D56');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, W, H);

  ctx.drawImage(bgImg, 0, 0, W, H);

  const topFade = ctx.createLinearGradient(0, 0, 0, 580);
  topFade.addColorStop(0, 'rgba(6, 28, 86, 0.92)');
  topFade.addColorStop(0.75, 'rgba(8, 34, 100, 0.78)');
  topFade.addColorStop(1, 'rgba(8, 34, 100, 0)');
  ctx.fillStyle = topFade;
  ctx.fillRect(0, 0, W, 580);

  const bottomFade = ctx.createLinearGradient(0, 1280, 0, H);
  bottomFade.addColorStop(0, 'rgba(7, 30, 92, 0)');
  bottomFade.addColorStop(0.25, 'rgba(7, 30, 92, 0.88)');
  bottomFade.addColorStop(1, 'rgba(5, 22, 70, 0.98)');
  ctx.fillStyle = bottomFade;
  ctx.fillRect(0, 1280, W, H - 1280);

  drawTopBrandHeader(ctx, W, 92, 1.06);

  ctx.save();
  ctx.font = '900 72px "Cairo", "Tajawal", sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 18;
  ctx.fillText('تطبيقك الجاهز في 7 أيام', W / 2, 272);
  ctx.restore();

  ctx.save();
  ctx.font = '700 37px "Tajawal", "Cairo", sans-serif';
  ctx.fillStyle = '#FDE68A';
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('30 تطبيق جاهز + تصميم حسب الطلب', W / 2, 372);
  ctx.restore();

  ctx.save();
  const lineGrad = ctx.createLinearGradient(290, 445, 790, 445);
  lineGrad.addColorStop(0, 'rgba(255, 196, 0, 0)');
  lineGrad.addColorStop(0.5, 'rgba(255, 196, 0, 0.85)');
  lineGrad.addColorStop(1, 'rgba(255, 196, 0, 0)');
  ctx.strokeStyle = lineGrad;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(290, 445);
  ctx.lineTo(790, 445);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  drawRoundedRectPath(ctx, 215, 1348, 650, 82, 41);
  ctx.fillStyle = 'rgba(255, 196, 0, 0.16)';
  ctx.fill();
  ctx.strokeStyle = '#FFC400';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.font = '900 44px "Cairo", "Tajawal", sans-serif';
  ctx.fillStyle = '#FFC400';
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(priceText, W / 2, 1391);
  ctx.restore();

  const btnY = 1476;
  const btnH = 82;
  const btnW = 365;
  const gap = 30;
  const rightBtnX = W / 2 + gap / 2;
  const leftBtnX = W / 2 - gap / 2 - btnW;

  ctx.save();
  drawRoundedRectPath(ctx, rightBtnX, btnY, btnW, btnH, 24);
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = 'rgba(0,0,0,0.24)';
  ctx.shadowBlur = 16;
  ctx.fill();
  ctx.font = '800 33px "Cairo", "Tajawal", sans-serif';
  ctx.fillStyle = '#0B2E7A';
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowBlur = 0;
  ctx.fillText('تطبيقات جاهزة', rightBtnX + btnW / 2, btnY + btnH / 2 + 1);
  ctx.restore();

  ctx.save();
  drawRoundedRectPath(ctx, leftBtnX, btnY, btnW, btnH, 24);
  const goldGrad = ctx.createLinearGradient(leftBtnX, btnY, leftBtnX + btnW, btnY + btnH);
  goldGrad.addColorStop(0, '#FDE047');
  goldGrad.addColorStop(1, '#F59E0B');
  ctx.fillStyle = goldGrad;
  ctx.shadowColor = 'rgba(245,158,11,0.38)';
  ctx.shadowBlur = 18;
  ctx.fill();
  ctx.font = '900 33px "Cairo", "Tajawal", sans-serif';
  ctx.fillStyle = '#09152B';
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowBlur = 0;
  ctx.fillText('اطلب تطبيقك', leftBtnX + btnW / 2, btnY + btnH / 2 + 1);
  ctx.restore();

  const waW = 860;
  const waH = 114;
  const waX = (W - waW) / 2;
  const waY = 1606;
  ctx.save();
  drawRoundedRectPath(ctx, waX, waY, waW, waH, 32);
  const waGrad = ctx.createLinearGradient(waX, waY, waX + waW, waY + waH);
  waGrad.addColorStop(0, '#16A34A');
  waGrad.addColorStop(1, '#15803D');
  ctx.fillStyle = waGrad;
  ctx.shadowColor = 'rgba(22, 163, 74, 0.5)';
  ctx.shadowBlur = 24;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();

  drawWhatsAppPhoneIcon(ctx, waX + waW - 68, waY + waH / 2, 30);
  drawMixedDirectionCenteredRow(
    ctx,
    [
      {
        text: 'تواصل واتساب:',
        font: '800 38px "Cairo", "Tajawal", sans-serif',
        color: '#FFFFFF',
        dir: 'rtl',
      },
      {
        text: '+22238120095',
        font: '900 41px "Cairo", sans-serif',
        color: '#FEF08A',
        dir: 'ltr',
      },
    ],
    W / 2 - 26,
    waY + waH / 2 + 2,
    16
  );

  ctx.save();
  ctx.font = '700 24px "Tajawal", "Cairo", sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('نواكشوط · موريتانيا — تصميم وتنفيذ سريع ومضمون', W / 2, 1790);
  ctx.restore();
}

function drawAnimatedPromoFrame(
  canvas: HTMLCanvasElement,
  bgImg: HTMLImageElement,
  priceText: string,
  format: VideoFormat,
  elapsedMs: number
) {
  const isVertical = format === 'vertical';
  const W = 1080;
  const H = isVertical ? 1920 : 1080;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const t = Math.max(0, Math.min(VIDEO_DURATION_MS, elapsedMs));

  // Royal blue animated studio backdrop
  const baseGrad = ctx.createLinearGradient(0, 0, 0, H);
  baseGrad.addColorStop(0, '#061D56');
  baseGrad.addColorStop(0.5, '#0F3794');
  baseGrad.addColorStop(1, '#072263');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, W, H);

  // Ambient drifting golden glow behind phones
  const glowY = isVertical
    ? H * 0.48 + Math.sin(t / 1200) * 28
    : H * 0.5 + Math.sin(t / 1200) * 18;
  const radGlow = ctx.createRadialGradient(
    W / 2,
    glowY,
    40,
    W / 2,
    glowY,
    isVertical ? 540 : 440
  );
  radGlow.addColorStop(0, 'rgba(255, 196, 0, 0.22)');
  radGlow.addColorStop(0.55, 'rgba(37, 99, 235, 0.16)');
  radGlow.addColorStop(1, 'rgba(7, 34, 99, 0)');
  ctx.fillStyle = radGlow;
  ctx.fillRect(0, 0, W, H);

  // Scene 1 (0-3.5s): Intro Hook before full phones slide in
  const introFade =
    t < 3200
      ? segmentProgress(t, 200, 700)
      : 1 - segmentProgress(t, 3200, 900);

  // Phones appear cleanly from 2.8s onward with cinematic gentle zoom + float
  const phonesReveal = segmentProgress(t, 2800, 1400);
  if (phonesReveal > 0.01) {
    const floatY = Math.sin((t - 2800) / 900) * (isVertical ? 14 : 10);
    const zoom = 1.07 - 0.07 * phonesReveal + Math.sin(t / 2800) * 0.012;
    ctx.save();
    ctx.globalAlpha = phonesReveal;
    ctx.translate(W / 2, H / 2 + floatY);
    ctx.scale(zoom, zoom);
    if (isVertical) {
      ctx.drawImage(bgImg, -W / 2, -H / 2, W, H);
    } else {
      const size = 940;
      ctx.drawImage(bgImg, -size / 2, -size / 2 + 12, size, size);
    }
    ctx.restore();
  }

  // Soft top/bottom royal-blue scrims for crisp contrast
  const topFade = ctx.createLinearGradient(0, 0, 0, isVertical ? 580 : 320);
  topFade.addColorStop(0, 'rgba(6, 28, 86, 0.94)');
  topFade.addColorStop(0.75, 'rgba(8, 34, 100, 0.78)');
  topFade.addColorStop(1, 'rgba(8, 34, 100, 0)');
  ctx.fillStyle = topFade;
  ctx.fillRect(0, 0, W, isVertical ? 580 : 320);

  const bottomFadeStart = isVertical ? 1260 : 715;
  const bottomFade = ctx.createLinearGradient(0, bottomFadeStart, 0, H);
  bottomFade.addColorStop(0, 'rgba(7, 30, 92, 0)');
  bottomFade.addColorStop(0.28, 'rgba(7, 30, 92, 0.9)');
  bottomFade.addColorStop(1, 'rgba(5, 22, 70, 0.99)');
  ctx.fillStyle = bottomFade;
  ctx.fillRect(0, bottomFadeStart, W, H - bottomFadeStart);

  // Header brand badge slides down cleanly in 0..1s
  const brandIn = segmentProgress(t, 100, 850);
  if (brandIn > 0.01) {
    ctx.save();
    ctx.globalAlpha = brandIn;
    ctx.translate(0, (1 - brandIn) * -36);
    drawTopBrandHeader(ctx, W, isVertical ? 92 : 28, isVertical ? 1.06 : 0.92);
    ctx.restore();
  }

  // Scene 1 Center Intro Overlay (0.3s -> 3.8s)
  if (introFade > 0.01) {
    ctx.save();
    ctx.globalAlpha = clamp01(introFade);
    const centerY = isVertical ? 880 : 520;
    ctx.font = `900 ${isVertical ? 64 : 52}px "Cairo", "Tajawal", sans-serif`;
    ctx.fillStyle = '#FFFFFF';
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('تطبيق احترافي لمشروعك؟', W / 2, centerY - 38);

    ctx.font = `700 ${isVertical ? 36 : 30}px "Tajawal", "Cairo", sans-serif`;
    ctx.fillStyle = '#FDE68A';
    ctx.fillText('مطاعم · تاكسي · صالونات · متاجر', W / 2, centerY + 34);
    ctx.restore();
  }

  // Scene 2 Headline (4.5s onward): "تطبيقك الجاهز في 7 أيام"
  const headlineIn = segmentProgress(t, 4500, 950);
  if (headlineIn > 0.01) {
    ctx.save();
    ctx.globalAlpha = headlineIn;
    const scale = 0.92 + 0.08 * headlineIn;
    const yPos = isVertical ? 272 : 146;
    ctx.translate(W / 2, yPos);
    ctx.scale(scale, scale);
    ctx.font = `900 ${isVertical ? 72 : 56}px "Cairo", "Tajawal", sans-serif`;
    ctx.fillStyle = '#FFFFFF';
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
    ctx.shadowBlur = 18;
    ctx.fillText('تطبيقك الجاهز في 7 أيام', 0, 0);
    ctx.restore();
  }

  // Scene 3 Subheadline (7.8s onward): "30 تطبيق جاهز + تصميم حسب الطلب"
  const subIn = segmentProgress(t, 7800, 900);
  if (subIn > 0.01) {
    ctx.save();
    ctx.globalAlpha = subIn;
    ctx.translate(0, (1 - subIn) * 20);
    ctx.font = `700 ${isVertical ? 37 : 29}px "Tajawal", "Cairo", sans-serif`;
    ctx.fillStyle = '#FDE68A';
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      '30 تطبيق جاهز + تصميم حسب الطلب',
      W / 2,
      isVertical ? 372 : 206
    );
    ctx.restore();
  }

  // Price Pill Reveal (10.5s onward)
  const priceIn = segmentProgress(t, 10500, 900);
  if (priceIn > 0.01) {
    const pulse = t > 11500 ? 1 + Math.sin((t - 11500) / 450) * 0.025 : 1;
    ctx.save();
    ctx.globalAlpha = priceIn;
    const cy = isVertical ? 1391 : 810;
    ctx.translate(W / 2, cy);
    ctx.scale(priceIn * pulse, priceIn * pulse);

    const bw = isVertical ? 650 : 500;
    const bh = isVertical ? 82 : 56;
    drawRoundedRectPath(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2);
    ctx.fillStyle = 'rgba(255, 196, 0, 0.18)';
    ctx.fill();
    ctx.strokeStyle = '#FFC400';
    ctx.lineWidth = isVertical ? 3 : 2.5;
    ctx.stroke();

    ctx.font = `900 ${isVertical ? 44 : 32}px "Cairo", "Tajawal", sans-serif`;
    ctx.fillStyle = '#FFC400';
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(priceText, 0, 2);
    ctx.restore();
  }

  // Dual Buttons Reveal (13.0s onward)
  const btnsIn = segmentProgress(t, 13000, 850);
  if (btnsIn > 0.01) {
    ctx.save();
    ctx.globalAlpha = btnsIn;
    ctx.translate(0, (1 - btnsIn) * 32);

    const btnY = isVertical ? 1476 : 858;
    const btnH = isVertical ? 82 : 58;
    const btnW = isVertical ? 365 : 285;
    const gap = isVertical ? 30 : 26;
    const rightBtnX = W / 2 + gap / 2;
    const leftBtnX = W / 2 - gap / 2 - btnW;
    const radius = isVertical ? 24 : 18;
    const btnFont = `900 ${isVertical ? 33 : 26}px "Cairo", "Tajawal", sans-serif`;

    drawRoundedRectPath(ctx, rightBtnX, btnY, btnW, btnH, radius);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.font = btnFont;
    ctx.fillStyle = '#0B2E7A';
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('تطبيقات جاهزة', rightBtnX + btnW / 2, btnY + btnH / 2 + 1);

    drawRoundedRectPath(ctx, leftBtnX, btnY, btnW, btnH, radius);
    const goldGrad = ctx.createLinearGradient(
      leftBtnX,
      btnY,
      leftBtnX + btnW,
      btnY + btnH
    );
    goldGrad.addColorStop(0, '#FDE047');
    goldGrad.addColorStop(1, '#F59E0B');
    ctx.fillStyle = goldGrad;
    ctx.fill();
    ctx.font = btnFont;
    ctx.fillStyle = '#09152B';
    ctx.fillText('اطلب تطبيقك', leftBtnX + btnW / 2, btnY + btnH / 2 + 1);
    ctx.restore();
  }

  // WhatsApp CTA Final Conversion Lockup (15.0s -> 20.0s)
  const waIn = segmentProgress(t, 15000, 900);
  if (waIn > 0.01) {
    const waPulse = t > 16200 ? 1 + Math.sin((t - 16200) / 360) * 0.022 : 1;
    const waW = isVertical ? 860 : 790;
    const waH = isVertical ? 114 : 82;
    const waCenterY = (isVertical ? 1606 : 936) + waH / 2;

    ctx.save();
    ctx.globalAlpha = waIn;
    ctx.translate(W / 2, waCenterY);
    ctx.scale((0.92 + 0.08 * waIn) * waPulse, (0.92 + 0.08 * waIn) * waPulse);

    drawRoundedRectPath(ctx, -waW / 2, -waH / 2, waW, waH, isVertical ? 32 : 24);
    const waGrad = ctx.createLinearGradient(-waW / 2, -waH / 2, waW / 2, waH / 2);
    waGrad.addColorStop(0, '#16A34A');
    waGrad.addColorStop(1, '#15803D');
    ctx.fillStyle = waGrad;
    ctx.shadowColor = 'rgba(22, 163, 74, 0.55)';
    ctx.shadowBlur = 24;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
    ctx.lineWidth = isVertical ? 2.5 : 2;
    ctx.stroke();
    ctx.shadowBlur = 0;

    drawWhatsAppPhoneIcon(
      ctx,
      waW / 2 - (isVertical ? 68 : 56),
      0,
      isVertical ? 30 : 23
    );
    drawMixedDirectionCenteredRow(
      ctx,
      [
        {
          text: 'تواصل واتساب:',
          font: `800 ${isVertical ? 38 : 32}px "Cairo", "Tajawal", sans-serif`,
          color: '#FFFFFF',
          dir: 'rtl',
        },
        {
          text: '+22238120095',
          font: `900 ${isVertical ? 41 : 34}px "Cairo", sans-serif`,
          color: '#FEF08A',
          dir: 'ltr',
        },
      ],
      isVertical ? -26 : -22,
      2,
      isVertical ? 16 : 14
    );
    ctx.restore();
  }

  if (isVertical && t > 16500) {
    const tagIn = segmentProgress(t, 16500, 800);
    ctx.save();
    ctx.globalAlpha = tagIn * 0.78;
    ctx.font = '700 24px "Tajawal", "Cairo", sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('نواكشوط · موريتانيا — تصميم وتنفيذ سريع ومضمون', W / 2, 1790);
    ctx.restore();
  }
}

export function ManagerAdStudio() {
  const squareCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const verticalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const sqImgRef = useRef<HTMLImageElement | null>(null);
  const vertImgRef = useRef<HTMLImageElement | null>(null);

  const [priceLabel, setPriceLabel] = useState<string>(AD_PRICE_OPTIONS[0]);
  const [rendering, setRendering] = useState(true);
  const [error, setError] = useState('');
  const [downloadedType, setDownloadedType] = useState<
    'square' | 'vertical' | 'video' | null
  >(null);

  // 20-second animated promo video player/exporter state
  const [videoFormat, setVideoFormat] = useState<VideoFormat>('vertical');
  const [videoTimeMs, setVideoTimeMs] = useState<number>(17500);
  const [isPlayingVideo, setIsPlayingVideo] = useState(false);
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [videoError, setVideoError] = useState('');

  const rafRef = useRef<number | null>(null);
  const videoTimeRef = useRef<number>(17500);

  const drawCurrentVideoFrame = useCallback(
    (ms: number) => {
      const canvas = videoCanvasRef.current;
      const img =
        videoFormat === 'vertical' ? vertImgRef.current : sqImgRef.current;
      if (!canvas || !img) return;
      drawAnimatedPromoFrame(canvas, img, priceLabel, videoFormat, ms);
    },
    [priceLabel, videoFormat]
  );

  const renderAds = useCallback(async () => {
    setRendering(true);
    setError('');
    try {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
      const [sqImg, vertImg] = await Promise.all([
        loadImage(SQUARE_BG_SRC),
        loadImage(VERTICAL_BG_SRC),
      ]);
      sqImgRef.current = sqImg;
      vertImgRef.current = vertImg;

      if (squareCanvasRef.current) {
        drawSquareAd(squareCanvasRef.current, sqImg, priceLabel);
      }
      if (verticalCanvasRef.current) {
        drawVerticalAd(verticalCanvasRef.current, vertImg, priceLabel);
      }
      if (videoCanvasRef.current) {
        drawAnimatedPromoFrame(
          videoCanvasRef.current,
          videoFormat === 'vertical' ? vertImg : sqImg,
          priceLabel,
          videoFormat,
          videoTimeRef.current
        );
      }
    } catch {
      setError('تعذر تحميل صور الهواتف لتركيب الإعلان. أعد المحاولة.');
    } finally {
      setRendering(false);
    }
  }, [priceLabel, videoFormat]);

  useEffect(() => {
    void renderAds();
  }, [renderAds]);

  useEffect(() => {
    videoTimeRef.current = videoTimeMs;
    drawCurrentVideoFrame(videoTimeMs);
  }, [videoTimeMs, drawCurrentVideoFrame]);

  useEffect(() => {
    if (!isPlayingVideo || isRecordingVideo) return;
    let lastTs: number | null = null;
    const tick = (now: number) => {
      if (lastTs === null) lastTs = now;
      const dt = now - lastTs;
      lastTs = now;
      const next = videoTimeRef.current + dt;
      if (next >= VIDEO_DURATION_MS) {
        videoTimeRef.current = 0;
        setVideoTimeMs(0);
      } else {
        videoTimeRef.current = next;
        setVideoTimeMs(next);
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isPlayingVideo, isRecordingVideo]);

  const handleTogglePlay = () => {
    if (isRecordingVideo) return;
    if (!isPlayingVideo && videoTimeRef.current >= VIDEO_DURATION_MS - 300) {
      videoTimeRef.current = 0;
      setVideoTimeMs(0);
    }
    setIsPlayingVideo((prev) => !prev);
  };

  const handleRestartVideo = () => {
    if (isRecordingVideo) return;
    videoTimeRef.current = 0;
    setVideoTimeMs(0);
    setIsPlayingVideo(true);
  };

  const handleRecordAndDownloadVideo = async () => {
    const canvas = videoCanvasRef.current;
    const img =
      videoFormat === 'vertical' ? vertImgRef.current : sqImgRef.current;
    if (!canvas || !img) return;

    setVideoError('');
    if (
      typeof window === 'undefined' ||
      typeof MediaRecorder === 'undefined' ||
      typeof canvas.captureStream !== 'function'
    ) {
      setVideoError(
        'متصفحك الحالي لا يدعم تصدير الفيديو المباشر. يمكنك تشغيل العرض وتصوير الشاشة أو التحميل من كروم/إيدج.'
      );
      return;
    }

    setIsPlayingVideo(false);
    setIsRecordingVideo(true);
    setRecordingSec(0);
    videoTimeRef.current = 0;
    setVideoTimeMs(0);

    try {
      await exportCanvasVideo({
        canvas,
        durationSec: VIDEO_DURATION_MS / 1000,
        filenameBase:
          videoFormat === 'vertical'
            ? 'mauritania-apps-video-20s-1080x1920'
            : 'mauritania-apps-video-20s-1080x1080',
        drawFrame: (tSec) => {
          const ms = tSec * 1000;
          videoTimeRef.current = ms;
          setVideoTimeMs(ms);
          setRecordingSec(Math.min(20, Math.floor(tSec)));
          drawAnimatedPromoFrame(canvas, img, priceLabel, videoFormat, ms);
        },
        onProgress: (_pct, tSec) => {
          setRecordingSec(Math.min(20, Math.floor(tSec)));
        },
      });
      setDownloadedType('video');
      setTimeout(() => {
        setDownloadedType((prev) => (prev === 'video' ? null : prev));
      }, 3000);
    } catch {
      setVideoError(
        'تعذر تصدير الفيديو على هذا الجهاز. جرب متصفح كروم على الهاتف أو الحاسوب.'
      );
    } finally {
      setIsRecordingVideo(false);
    }
  };

  const handleDownload = (
    kind: 'square' | 'vertical',
    canvas: HTMLCanvasElement | null,
    filename: string
  ) => {
    if (!canvas) return;
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        setDownloadedType(kind);
        setTimeout(() => {
          setDownloadedType((prev) => (prev === kind ? null : prev));
        }, 2400);
      },
      'image/png',
      1.0
    );
  };

  const currentSec = Math.min(20, Math.floor(videoTimeMs / 1000));

  return (
    <div className="mt-6 space-y-6">
      <div className="rounded-2xl border border-[#DCE4F0] bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8]">
              <Sparkles className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
              <span>تصاميم وفيديو إعلاني جاهز للنشر — للمدير فقط</span>
            </p>
            <h2 className="mt-1 font-display text-lg font-extrabold text-[#09152B] sm:text-xl">
              إعلانات شركة موريتانيا للتطبيقات (صور 1080×1080 و 1080×1920 + فيديو 20 ثانية)
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              مصممة بألوان الأزرق الملكي والأبيض والذهبي بدون أخطاء إملائية، جاهزة لفيسبوك وواتساب وتيك توك.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {AD_PRICE_OPTIONS.map((opt) => {
              const active = priceLabel === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={isRecordingVideo}
                  onClick={() => setPriceLabel(opt)}
                  className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-bold transition-colors disabled:opacity-50 ${
                    active
                      ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                      : 'border-[#DCE4F0] bg-[#F8FAFC] text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {opt}
                </button>
              );
            })}

            <button
              type="button"
              disabled={isRecordingVideo}
              onClick={() => void renderAds()}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#DCE4F0] bg-white px-3 py-2 text-xs font-bold text-[#09152B] hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${rendering ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>إعادة رسم</span>
            </button>
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-4 text-sm font-semibold text-red-600">
            {error}
          </p>
        )}
      </div>

      {/* Interactive 20-Second Animated Promo Video Studio */}
      <article className="rounded-2xl border border-[#DCE4F0] bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]">
              <Film className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-display text-base font-extrabold text-[#09152B]">
                نسخة الفيديو الإعلاني المتحرك (20 ثانية)
              </h3>
              <p className="text-xs text-slate-500">
                فيديو جاهز للنشر على تيك توك، ريلز فيسبوك، وحالات واتساب مع حفظ مباشر بصيغة WebM
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isRecordingVideo}
              onClick={() => setVideoFormat('vertical')}
              className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                videoFormat === 'vertical'
                  ? 'border-[#047857] bg-[#047857] text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              عمودي 1080×1920
            </button>
            <button
              type="button"
              disabled={isRecordingVideo}
              onClick={() => setVideoFormat('square')}
              className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                videoFormat === 'square'
                  ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              مربع 1080×1080
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 items-center gap-6 lg:grid-cols-2">
          <div className="mx-auto w-full max-w-[330px] overflow-hidden rounded-2xl border border-slate-200 bg-[#061D56] shadow-md">
            <canvas
              ref={videoCanvasRef}
              className="block h-auto w-full"
              aria-label="معاينة الفيديو الإعلاني المتحرك لشركة موريتانيا للتطبيقات"
            />
          </div>

          <div className="space-y-4">
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span>مراحل الفيديو (4 مشاهد متسلسلة)</span>
                <span dir="ltr" className="font-mono text-[#1D4ED8] tabular-nums">
                  00:{String(currentSec).padStart(2, '0')} / 00:20
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={VIDEO_DURATION_MS}
                step={100}
                disabled={isRecordingVideo}
                value={Math.round(videoTimeMs)}
                onChange={(e) => {
                  setIsPlayingVideo(false);
                  setVideoTimeMs(Number(e.target.value));
                }}
                aria-label="شريط وقت الفيديو"
                className="w-full cursor-pointer accent-[#1D4ED8]"
              />
              <ul className="space-y-1 text-xs text-slate-600">
                <li>0–4 ثانية: شعار شركة موريتانيا للتطبيقات مع العلم + سؤال افتتاحي</li>
                <li>4–10 ثانية: ظهور الهواتف الثلاثة (مطعم، تاكسي، صالون) + تطبيقك في 7 أيام</li>
                <li>10–15 ثانية: عرض 30 تطبيق جاهز + بروز السعر بالذهبي</li>
                <li>15–20 ثانية: أزرار الإجراء + زر التواصل الأخضر (+22238120095)</li>
              </ul>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={rendering || isRecordingVideo}
                onClick={handleTogglePlay}
                className="inline-flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#1D4ED8] bg-[#EFF6FF] px-4 py-2.5 font-display text-sm font-bold text-[#1D4ED8] transition-colors hover:bg-[#DBEAFE] disabled:opacity-50"
              >
                {isPlayingVideo ? (
                  <>
                    <Pause className="h-4 w-4" aria-hidden="true" />
                    <span>إيقاف مؤقت</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>تشغيل معاينة الفيديو</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={rendering || isRecordingVideo}
                onClick={handleRestartVideo}
                aria-label="إعادة التشغيل من البداية"
                className="inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>من البداية</span>
              </button>
            </div>

            <button
              type="button"
              disabled={rendering || isRecordingVideo}
              onClick={handleRecordAndDownloadVideo}
              className="inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#D97706] via-[#B45309] to-[#92400E] px-5 py-3 font-display text-sm font-extrabold text-white shadow-sm transition-opacity hover:opacity-95 disabled:opacity-70"
            >
              {isRecordingVideo ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span className="tabular-nums">
                    جاري تسجيل وحفظ الفيديو ({recordingSec} / 20 ثانية)...
                  </span>
                </>
              ) : downloadedType === 'video' ? (
                <>
                  <Check className="h-4 w-4 text-[#FEF08A]" aria-hidden="true" />
                  <span>تم تنزيل الفيديو (20 ثانية) على جهازك</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>تسجيل وتحميل الفيديو الكامل (20 ثانية)</span>
                </>
              )}
            </button>

            {videoError && (
              <p role="alert" className="text-xs font-semibold text-red-600">
                {videoError}
              </p>
            )}
          </div>
        </div>
      </article>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Square 1080x1080 Ad */}
        <article className="flex flex-col justify-between rounded-2xl border border-[#DCE4F0] bg-white p-5 shadow-2xs">
          <div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1D4ED8]">
                  <ImageIcon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-display text-sm font-extrabold text-[#09152B]">
                    النسخة المربعة (1080×1080)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    مناسبة لمنشورات فيسبوك وإنستغرام وواتساب
                  </p>
                </div>
              </div>
              <span
                dir="ltr"
                className="font-mono text-xs font-bold text-[#1D4ED8] tabular-nums"
              >
                1080×1080
              </span>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-[#072263] shadow-sm">
              <canvas
                ref={squareCanvasRef}
                className="block h-auto w-full"
                aria-label="إعلان شركة موريتانيا للتطبيقات المربع 1080x1080"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={rendering}
            onClick={() =>
              handleDownload(
                'square',
                squareCanvasRef.current,
                'mauritania-apps-ad-1080x1080.png'
              )
            }
            className="mt-4 inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#1D4ED8] to-[#0F2C6B] px-5 py-3 font-display text-sm font-bold text-white transition-opacity hover:opacity-95 disabled:opacity-60"
          >
            {downloadedType === 'square' ? (
              <>
                <Check className="h-4 w-4 text-[#FDE047]" aria-hidden="true" />
                <span>تم تحميل النسخة المربعة بنجاح</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>تحميل الإعلان المربع (1080×1080 PNG)</span>
              </>
            )}
          </button>
        </article>

        {/* Vertical 1080x1920 Ad */}
        <article className="flex flex-col justify-between rounded-2xl border border-[#DCE4F0] bg-white p-5 shadow-2xs">
          <div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#047857]">
                  <ImageIcon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-display text-sm font-extrabold text-[#09152B]">
                    النسخة العمودية (1080×1920)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    مناسبة لتيك توك وحالات واتساب والستوري
                  </p>
                </div>
              </div>
              <span
                dir="ltr"
                className="font-mono text-xs font-bold text-[#047857] tabular-nums"
              >
                1080×1920
              </span>
            </div>

            <div className="mx-auto max-w-[340px] overflow-hidden rounded-2xl border border-slate-200 bg-[#072263] shadow-sm">
              <canvas
                ref={verticalCanvasRef}
                className="block h-auto w-full"
                aria-label="إعلان شركة موريتانيا للتطبيقات العمودي 1080x1920"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={rendering}
            onClick={() =>
              handleDownload(
                'vertical',
                verticalCanvasRef.current,
                'mauritania-apps-ad-1080x1920.png'
              )
            }
            className="mt-4 inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#047857] to-[#006233] px-5 py-3 font-display text-sm font-bold text-white transition-opacity hover:opacity-95 disabled:opacity-60"
          >
            {downloadedType === 'vertical' ? (
              <>
                <Check className="h-4 w-4 text-[#FDE047]" aria-hidden="true" />
                <span>تم تحميل النسخة العمودية بنجاح</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>تحميل الإعلان العمودي (1080×1920 PNG)</span>
              </>
            )}
          </button>
        </article>
      </div>
    </div>
  );
}
