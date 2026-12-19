/**
 * Auto-Customize Uploaded Design renderer & color analyzer for Marriage Memories.
 * Analyzes any user-uploaded design/template image directly in the browser to
 * extract its dimensions, brightness, and dominant accent color, then composites
 * readable, dynamic couple names, photo slot, calendar, and event details on top.
 */

import type { CustomCalendarMarker, CustomFontStyle, CustomPhotoShape } from './marriageCustomRenderer.ts';

export type UploadScrimMode = 'none' | 'bottom' | 'center' | 'full';
export type UploadLayoutPreset = 'bottom-classic' | 'center-overlay' | 'split-cal' | 'top-photo';

export interface AnalyzedDesignTheme {
  width: number;
  height: number;
  isDark: boolean;
  dominantHex: string;
  accentHex: string;
  recommendedTextColor: string;
  recommendedTitleColor: string;
  recommendedScrimColor: string;
}

export interface UploadDesignOptions {
  designImage: string;
  designWidth: number;
  designHeight: number;
  scrimMode: UploadScrimMode;
  scrimColor: string;
  scrimOpacity: number; // 0 to 0.85
  brightness: number; // 0.6 to 1.4
  blur: number; // 0 to 12
  // Auto-extracted & editable colors
  fontStyle: CustomFontStyle;
  titleColor: string;
  nameColor: string;
  accentColor: string;
  textColor: string;
  // Photo overlay
  showPhoto: boolean;
  couplePhoto: string;
  photoShape: CustomPhotoShape;
  photoX: number; // 0..100 %
  photoY: number; // 0..100 %
  photoSize: number; // 18..65 % of min dimension
  photoBorderWidth: number;
  photoBorderColor: string;
  photoZoom: number;
  photoOffsetX: number;
  photoOffsetY: number;
  // Text overlays
  showHeadline: boolean;
  headline: string;
  headlineY: number; // 0..100 %
  headlineSize: number;
  showNames: boolean;
  name1: string;
  name2: string;
  namesY: number; // 0..100 %
  namesSize: number;
  showSubtitle: boolean;
  subtitle: string;
  showMessage: boolean;
  message: string;
  showVenue: boolean;
  venue: string;
  eventTime: string;
  // Calendar overlay
  showCalendar: boolean;
  weddingDate: string;
  calendarX: number; // 0..100 %
  calendarY: number; // 0..100 %
  calendarScale: number; // 0.6..1.4
  calendarMarker: CustomCalendarMarker;
}

export const DEFAULT_UPLOAD_DESIGN: UploadDesignOptions = {
  designImage: '',
  designWidth: 1000,
  designHeight: 1400,
  scrimMode: 'bottom',
  scrimColor: '#000000',
  scrimOpacity: 0.35,
  brightness: 1,
  blur: 0,
  fontStyle: 'romantic',
  titleColor: '#FFFFFF',
  nameColor: '#FFFFFF',
  accentColor: '#E11D48',
  textColor: '#F5F5F4',
  showPhoto: false,
  couplePhoto: '',
  photoShape: 'circle',
  photoX: 50,
  photoY: 36,
  photoSize: 36,
  photoBorderWidth: 6,
  photoBorderColor: '#FFFFFF',
  photoZoom: 1,
  photoOffsetX: 0,
  photoOffsetY: 0,
  showHeadline: true,
  headline: 'Happy Anniversary',
  headlineY: 64,
  headlineSize: 54,
  showNames: true,
  name1: 'Tanvir',
  name2: 'Fariha',
  namesY: 73,
  namesSize: 64,
  showSubtitle: true,
  subtitle: 'FOREVER TOGETHER',
  showMessage: false,
  message: 'Wishing you a lifetime of love and happiness together.',
  showVenue: false,
  venue: 'Rose Garden Hall, Dhaka',
  eventTime: '7:30 PM',
  showCalendar: true,
  weddingDate: '2026-04-04',
  calendarX: 50,
  calendarY: 86,
  calendarScale: 0.9,
  calendarMarker: 'red-heart',
};

export const UPLOAD_LAYOUT_PRESETS: Array<{
  id: UploadLayoutPreset;
  label: string;
  patch: Partial<UploadDesignOptions>;
}> = [
  {
    id: 'bottom-classic',
    label: 'নিচে লেখা ও ক্যালেন্ডার',
    patch: {
      scrimMode: 'bottom',
      showPhoto: false,
      showHeadline: true,
      headlineY: 60,
      showNames: true,
      namesY: 69,
      showSubtitle: true,
      showCalendar: true,
      calendarX: 50,
      calendarY: 86,
      calendarScale: 0.85,
    },
  },
  {
    id: 'center-overlay',
    label: 'মাঝখানে সেন্টার কার্ড',
    patch: {
      scrimMode: 'center',
      showPhoto: false,
      showHeadline: true,
      headlineY: 34,
      showNames: true,
      namesY: 45,
      showSubtitle: true,
      showCalendar: true,
      calendarX: 50,
      calendarY: 66,
      calendarScale: 0.92,
    },
  },
  {
    id: 'top-photo',
    label: 'উপরে কাপল ছবি + নিচে তথ্য',
    patch: {
      scrimMode: 'center',
      showPhoto: true,
      photoShape: 'arch',
      photoX: 50,
      photoY: 31,
      photoSize: 38,
      showHeadline: true,
      headlineY: 58,
      showNames: true,
      namesY: 67,
      showSubtitle: true,
      showCalendar: true,
      calendarX: 50,
      calendarY: 84,
      calendarScale: 0.84,
    },
  },
  {
    id: 'split-cal',
    label: 'বামে ছবি + ডানে ক্যালেন্ডার',
    patch: {
      scrimMode: 'full',
      showPhoto: true,
      photoShape: 'rounded',
      photoX: 28,
      photoY: 54,
      photoSize: 36,
      showHeadline: true,
      headlineY: 20,
      showNames: true,
      namesY: 30,
      showSubtitle: false,
      showCalendar: true,
      calendarX: 72,
      calendarY: 58,
      calendarScale: 0.85,
    },
  },
];

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function toHex(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function getFontFamilies(style: CustomFontStyle) {
  switch (style) {
    case 'serif':
      return {
        title: '"Playfair Display", "Tiro Bangla", Georgia, serif',
        name: '"Playfair Display", "Tiro Bangla", Georgia, serif',
        body: '"Playfair Display", "Noto Sans Bengali", Georgia, serif',
      };
    case 'modern':
      return {
        title: 'Inter, "Hind Siliguri", Arial, sans-serif',
        name: 'Inter, "Hind Siliguri", Arial, sans-serif',
        body: 'Inter, "Noto Sans Bengali", Arial, sans-serif',
      };
    case 'bangla':
      return {
        title: '"Tiro Bangla", "Hind Siliguri", "Noto Sans Bengali", serif',
        name: '"Hind Siliguri", "Tiro Bangla", "Noto Sans Bengali", sans-serif',
        body: '"Noto Sans Bengali", "Hind Siliguri", Arial, sans-serif',
      };
    case 'romantic':
    default:
      return {
        title: '"Great Vibes", "Dancing Script", "Tiro Bangla", Georgia, serif',
        name: '"Dancing Script", "Great Vibes", "Hind Siliguri", Georgia, serif',
        body: '"Playfair Display", "Noto Sans Bengali", Georgia, serif',
      };
  }
}

/**
 * Samples the uploaded design image to determine optimal output size,
 * light/dark polarity, dominant background color, and vibrant accent color.
 */
export async function analyzeUploadedDesign(dataUrl: string): Promise<AnalyzedDesignTheme | null> {
  const img = await loadImg(dataUrl);
  if (!img) return null;

  // Normalize output canvas to crisp print resolution (max side 1400px) preserving aspect ratio
  const maxSide = 1400;
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const targetW = Math.max(720, Math.round((img.width * scale) / 2) * 2);
  const targetH = Math.max(720, Math.round((img.height * scale) / 2) * 2);

  // Sample on a small offscreen canvas
  const sample = document.createElement('canvas');
  sample.width = 64;
  sample.height = 64;
  const sctx = sample.getContext('2d');
  if (!sctx) {
    return {
      width: targetW,
      height: targetH,
      isDark: false,
      dominantHex: '#FFFFFF',
      accentHex: '#BE123C',
      recommendedTextColor: '#1C1917',
      recommendedTitleColor: '#881337',
      recommendedScrimColor: '#FFFFFF',
    };
  }

  sctx.drawImage(img, 0, 0, 64, 64);
  const pixels = sctx.getImageData(0, 0, 64, 64).data;

  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let lumSum = 0;
  let count = 0;
  let bestSat = -1;
  let accR = 190;
  let accG = 18;
  let accB = 60;

  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    const a = pixels[i + 3];
    if (a < 180) continue;

    rSum += r;
    gSum += g;
    bSum += b;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    lumSum += lum;
    count += 1;

    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;
    // Prefer vivid mid-brightness accents (not washed white or pure black)
    if (sat > bestSat && lum > 45 && lum < 215) {
      bestSat = sat;
      accR = r;
      accG = g;
      accB = b;
    }
  }

  const avgR = count ? rSum / count : 255;
  const avgG = count ? gSum / count : 255;
  const avgB = count ? bSum / count : 255;
  const avgLum = count ? lumSum / count : 255;
  const isDark = avgLum < 138;

  return {
    width: targetW,
    height: targetH,
    isDark,
    dominantHex: rgbToHex(avgR, avgG, avgB),
    accentHex: bestSat > 0.15 ? rgbToHex(accR, accG, accB) : isDark ? '#F59E0B' : '#BE123C',
    recommendedTextColor: isDark ? '#F8FAFC' : '#1E293B',
    recommendedTitleColor: isDark ? '#FEF3C7' : '#0F172A',
    recommendedScrimColor: isDark ? '#0F172A' : '#FFFFFF',
  };
}

function drawHeartPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  const topY = cy - size * 0.25;
  ctx.beginPath();
  ctx.moveTo(cx, cy + size * 0.52);
  ctx.bezierCurveTo(cx - size * 0.85, cy + size * 0.05, cx - size * 0.72, topY - size * 0.55, cx, topY);
  ctx.bezierCurveTo(cx + size * 0.72, topY - size * 0.55, cx + size * 0.85, cy + size * 0.05, cx, cy + size * 0.52);
  ctx.closePath();
}

function tracePhotoShape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  shape: CustomPhotoShape
) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.beginPath();
  switch (shape) {
    case 'circle':
      ctx.arc(cx, cy, Math.min(w, h) / 2, 0, Math.PI * 2);
      break;
    case 'oval':
      ctx.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2);
      break;
    case 'arch': {
      const r = Math.min(w / 2, h * 0.52);
      ctx.moveTo(x, y + h);
      ctx.lineTo(x, y + r);
      ctx.arc(cx, y + r, r, Math.PI, 0, false);
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
      break;
    }
    case 'heart': {
      drawHeartPath(ctx, cx, cy + Math.min(w, h) * 0.04, Math.min(w, h) * 0.96);
      break;
    }
    case 'square':
      ctx.rect(x, y, w, h);
      break;
    case 'rounded':
    default:
      ctx.roundRect(x, y, w, h, 24);
      break;
  }
}

function drawCoverPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  zoom = 1,
  offsetX = 0,
  offsetY = 0
) {
  const imgRatio = img.width / img.height;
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
  const dx = x + (w - drawW) / 2 + offsetX * 2.5;
  const dy = y + (h - drawH) / 2 + offsetY * 2.5;
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export async function renderUploadedDesign(
  canvas: HTMLCanvasElement,
  opt: UploadDesignOptions
): Promise<void> {
  const w = Math.max(600, opt.designWidth || 1000);
  const h = Math.max(600, opt.designHeight || 1400);
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
  } catch {
    // Fallback cleanly
  }

  const fonts = getFontFamilies(opt.fontStyle);
  const designImg = await loadImg(opt.designImage);

  // Base background image
  if (designImg) {
    ctx.save();
    ctx.filter = `brightness(${opt.brightness}) blur(${opt.blur}px)`;
    drawCoverPhoto(ctx, designImg, 0, 0, w, h, 1, 0, 0);
    ctx.restore();
  } else {
    // Clean guided placeholder before upload
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#F8F7F4');
    bg.addColorStop(1, '#E7E5E4');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#A8A29E';
    ctx.lineWidth = 4;
    ctx.setLineDash([16, 12]);
    ctx.strokeRect(48, 48, w - 96, h - 96);
    ctx.setLineDash([]);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#57534E';
    ctx.font = '600 32px "Noto Sans Bengali", Arial, sans-serif';
    ctx.fillText('যেকোনো ডিজাইন ইমেজ আপলোড করুন', w / 2, h / 2 - 20);
    ctx.font = '20px Inter, Arial, sans-serif';
    ctx.fillStyle = '#78716C';
    ctx.fillText('রঙ, সাইজ ও কনট্রাস্ট অটোমেটিক কাস্টমাইজ হবে', w / 2, h / 2 + 26);
    return;
  }

  // Readability scrim / tint overlay
  if (opt.scrimMode !== 'none' && opt.scrimOpacity > 0) {
    ctx.save();
    if (opt.scrimMode === 'full') {
      ctx.fillStyle = hexToRgba(opt.scrimColor, opt.scrimOpacity);
      ctx.fillRect(0, 0, w, h);
    } else if (opt.scrimMode === 'bottom') {
      const g = ctx.createLinearGradient(0, h * 0.42, 0, h);
      g.addColorStop(0, hexToRgba(opt.scrimColor, 0));
      g.addColorStop(0.55, hexToRgba(opt.scrimColor, opt.scrimOpacity * 0.85));
      g.addColorStop(1, hexToRgba(opt.scrimColor, Math.min(0.92, opt.scrimOpacity * 1.15)));
      ctx.fillStyle = g;
      ctx.fillRect(0, h * 0.42, w, h * 0.58);
    } else if (opt.scrimMode === 'center') {
      const padX = w * 0.08;
      const padY = h * 0.07;
      ctx.fillStyle = hexToRgba(opt.scrimColor, opt.scrimOpacity);
      ctx.beginPath();
      ctx.roundRect(padX, padY, w - padX * 2, h - padY * 2, 28);
      ctx.fill();
    }
    ctx.restore();
  }

  // Optional couple photo slot
  if (opt.showPhoto) {
    const coupleImg = await loadImg(opt.couplePhoto);
    const size = Math.min(w, h) * (opt.photoSize / 100);
    const pw = opt.photoShape === 'arch' ? size * 0.88 : size;
    const ph = opt.photoShape === 'arch' ? size * 1.06 : size;
    const px = (opt.photoX / 100) * w - pw / 2;
    const py = (opt.photoY / 100) * h - ph / 2;

    ctx.save();
    tracePhotoShape(ctx, px, py, pw, ph, opt.photoShape);
    ctx.clip();
    if (coupleImg) {
      drawCoverPhoto(ctx, coupleImg, px, py, pw, ph, opt.photoZoom, opt.photoOffsetX, opt.photoOffsetY);
    } else {
      ctx.fillStyle = hexToRgba(opt.accentColor, 0.2);
      ctx.fillRect(px, py, pw, ph);
      ctx.fillStyle = opt.textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '600 22px "Noto Sans Bengali", Arial, sans-serif';
      ctx.fillText('কাপল ছবি দিন', px + pw / 2, py + ph / 2);
    }
    ctx.restore();

    if (opt.photoBorderWidth > 0) {
      ctx.save();
      tracePhotoShape(ctx, px, py, pw, ph, opt.photoShape);
      ctx.strokeStyle = opt.photoBorderColor;
      ctx.lineWidth = opt.photoBorderWidth;
      ctx.stroke();
      ctx.restore();
    }
  }

  const textScale = Math.min(w, h) / 1000;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Soft shadow for readability on textured images
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.22)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 2;

  if (opt.showHeadline && opt.headline.trim()) {
    ctx.fillStyle = opt.titleColor;
    ctx.font = `700 ${Math.round(opt.headlineSize * textScale)}px ${fonts.title}`;
    ctx.fillText(opt.headline.trim(), w / 2, (opt.headlineY / 100) * h);
  }

  if (opt.showNames) {
    ctx.fillStyle = opt.nameColor;
    ctx.font = `700 ${Math.round(opt.namesSize * textScale)}px ${fonts.name}`;
    const label = `${opt.name1.trim() || 'Name 1'}  ♥  ${opt.name2.trim() || 'Name 2'}`;
    ctx.fillText(label, w / 2, (opt.namesY / 100) * h);
  }

  if (opt.showSubtitle && opt.subtitle.trim()) {
    ctx.fillStyle = opt.accentColor;
    ctx.font = `600 ${Math.round(24 * textScale)}px ${fonts.body}`;
    ctx.fillText(opt.subtitle.trim().toUpperCase(), w / 2, (opt.namesY / 100) * h + opt.namesSize * 0.68 * textScale);
  }

  if (opt.showMessage && opt.message.trim()) {
    ctx.fillStyle = opt.textColor;
    ctx.font = `italic ${Math.round(22 * textScale)}px ${fonts.body}`;
    ctx.fillText(opt.message.trim(), w / 2, h - 76 * textScale);
  }

  if (opt.showVenue && (opt.venue.trim() || opt.eventTime.trim())) {
    ctx.fillStyle = opt.textColor;
    ctx.font = `500 ${Math.round(20 * textScale)}px ${fonts.body}`;
    ctx.fillText([opt.venue.trim(), opt.eventTime.trim()].filter(Boolean).join(' · '), w / 2, h - 42 * textScale);
  }
  ctx.restore();

  // Dynamic Calendar Overlay
  if (opt.showCalendar) {
    const parsed = opt.weddingDate ? new Date(`${opt.weddingDate}T00:00:00`) : new Date();
    const safe = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
    const year = safe.getFullYear();
    const month = safe.getMonth();
    const day = safe.getDate();

    const calW = Math.min(w * 0.48, 430 * opt.calendarScale * textScale);
    const colW = calW / 7;
    const rowH = Math.max(24, calW * 0.105);
    const calX = (opt.calendarX / 100) * w - calW / 2;
    const calY = (opt.calendarY / 100) * h - rowH * 3;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 8;

    ctx.fillStyle = opt.titleColor;
    ctx.font = `700 ${Math.round(rowH * 0.72)}px ${fonts.title}`;
    ctx.fillText(`${MONTH_NAMES[month]} ${year}`, calX + calW / 2, calY);

    const headY = calY + rowH * 0.9;
    ctx.fillStyle = opt.accentColor;
    ctx.font = `600 ${Math.round(rowH * 0.36)}px ${fonts.body}`;
    WEEKDAYS.forEach((wd, i) => ctx.fillText(wd, calX + colW * i + colW / 2, headY));

    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    let row = 0;
    let col = firstDay;
    ctx.font = `600 ${Math.round(rowH * 0.48)}px ${fonts.body}`;

    for (let d = 1; d <= totalDays; d += 1) {
      const cx = calX + col * colW + colW / 2;
      const cy = headY + rowH * (1 + row);
      if (d === day) {
        if (opt.calendarMarker === 'circle') {
          ctx.fillStyle = opt.accentColor;
          ctx.beginPath();
          ctx.arc(cx, cy, rowH * 0.39, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
        } else if (opt.calendarMarker === 'outline-heart') {
          drawHeartPath(ctx, cx, cy, rowH * 0.88);
          ctx.strokeStyle = opt.accentColor;
          ctx.lineWidth = 2.4;
          ctx.stroke();
          ctx.fillStyle = opt.textColor;
        } else {
          ctx.fillStyle =
            opt.calendarMarker === 'pink-heart'
              ? '#EC4899'
              : opt.calendarMarker === 'gold-heart'
                ? '#D4AF37'
                : '#E11D48';
          drawHeartPath(ctx, cx, cy, rowH * 0.9);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
        }
      } else {
        ctx.fillStyle = opt.textColor;
      }
      ctx.fillText(String(d), cx, cy + 1);
      col += 1;
      if (col === 7) {
        col = 0;
        row += 1;
      }
    }
    ctx.restore();
  }
}
