/**
 * Locked-design canvas renderers for all 9 Marriage Memories frames.
 * Every frame preserves its exact layout, borders, motifs, and color aesthetic
 * while dynamically rendering user-editable text, dates/calendars, and photos.
 */

export type MarriageFrameId =
  | 'butterfly-calendar'
  | 'resin-rose-gold'
  | 'minimal-photo-calendar'
  | 'editorial-collage'
  | 'embroidery-hoop'
  | 'love-story-timeline'
  | 'resin-gold-white'
  | 'resin-peach-pastel'
  | 'blue-hydrangea-invite';

export interface MarriageFrameMeta {
  id: MarriageFrameId;
  title: string;
  subtitle: string;
  width: number;
  height: number;
  swatchBg: string;
  swatchAccent: string;
  supportsCollage?: boolean;
  supportsTimeline?: boolean;
  supportsHashtag?: boolean;
  supportsInvite?: boolean;
  supportsMessage?: boolean;
}

export const MARRIAGE_FRAMES: MarriageFrameMeta[] = [
  {
    id: 'butterfly-calendar',
    title: '1. Butterfly Calendar',
    subtitle: 'ক্যালেন্ডার, প্রজাপতি ও লাভবার্ড অ্যানিভার্সারি',
    width: 1000,
    height: 1450,
    swatchBg: '#FFFFFF',
    swatchAccent: '#E11D48',
  },
  {
    id: 'resin-rose-gold',
    title: '2. Rose & Gold Resin',
    subtitle: 'গোলাপের পাপড়ি ও গোল্ড ফয়েল প্লেট',
    width: 1200,
    height: 1200,
    swatchBg: '#FFFBF7',
    swatchAccent: '#881337',
    supportsMessage: true,
  },
  {
    id: 'minimal-photo-calendar',
    title: '3. Minimal Photo Calendar',
    subtitle: 'ওয়ার্ম ব্লেন্ড ফটো ও ক্যালেন্ডার',
    width: 1000,
    height: 1450,
    swatchBg: '#A69581',
    swatchAccent: '#F9A8D4',
  },
  {
    id: 'editorial-collage',
    title: '4. Wedding Collage Poster',
    subtitle: 'হিরো ফটো, ৪টি মেমোরি কোলাজ ও ক্যালেন্ডার',
    width: 1000,
    height: 1450,
    swatchBg: '#2C1810',
    swatchAccent: '#DC2626',
    supportsCollage: true,
    supportsMessage: true,
  },
  {
    id: 'embroidery-hoop',
    title: '5. Floral Hoop Frame',
    subtitle: 'গোল্ডেন হুপ, রিবন ও ফুলেল ক্যালেন্ডার',
    width: 1100,
    height: 1350,
    swatchBg: '#F1F5F9',
    swatchAccent: '#BE123C',
  },
  {
    id: 'love-story-timeline',
    title: '6. Our Love Story',
    subtitle: '৩ ধাপের লাভ স্টোরি টাইমলাইন ফ্রেম',
    width: 1000,
    height: 1420,
    swatchBg: '#FFFFFF',
    swatchAccent: '#DC2626',
    supportsTimeline: true,
  },
  {
    id: 'resin-gold-white',
    title: '7. White Gold Resin',
    subtitle: 'আইভরি গোল্ড রেজিন ও হ্যাশট্যাগ প্লেট',
    width: 1200,
    height: 1200,
    swatchBg: '#FAF6EE',
    swatchAccent: '#C9A24B',
    supportsHashtag: true,
  },
  {
    id: 'resin-peach-pastel',
    title: '8. Peach Pastel Resin',
    subtitle: 'পিচ প্যাস্টেল ফ্লোরাল ও হ্যাশট্যাগ প্লেট',
    width: 1200,
    height: 1200,
    swatchBg: '#FAD3C1',
    swatchAccent: '#D9A760',
    supportsHashtag: true,
  },
  {
    id: 'blue-hydrangea-invite',
    title: '9. Blue Floral Invite',
    subtitle: 'ব্লু হাইড্রেঞ্জা ওয়ালিমা / বিয়ের কার্ড',
    width: 1000,
    height: 1420,
    swatchBg: '#F4F9FD',
    swatchAccent: '#5B8EC9',
    supportsInvite: true,
  },
];

export interface MarriageFrameData {
  name1: string;
  name2: string;
  weddingDate: string; // YYYY-MM-DD
  headline: string;
  subtitle: string;
  message: string;
  hashtag: string;
  // Love story timeline (Frame 6)
  milestone1Label: string;
  milestone1Date: string;
  milestone2Label: string;
  milestone2Date: string;
  milestone3Label: string;
  milestone3Date: string;
  // Invite details (Frame 9)
  blessingArabic: string;
  blessingTranslation: string;
  parentsLine: string;
  inviteLine: string;
  programmeTitle: string;
  eventTime: string;
  venue: string;
  contact: string;
  // Photos & transforms
  couplePhoto: string;
  photoZoom: number;
  photoOffsetX: number;
  photoOffsetY: number;
  collagePhotos: string[]; // up to 4 for Frame 4
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const WEEKDAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAY_CAPS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const WEEKDAY_LETTER = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function parseDateParts(isoDate: string): { year: number; month: number; day: number; weekday: number } {
  const parsed = isoDate ? new Date(`${isoDate}T00:00:00`) : new Date();
  const safe = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  return {
    year: safe.getFullYear(),
    month: safe.getMonth(),
    day: safe.getDate(),
    weekday: safe.getDay(),
  };
}

function getCalendarWeeks(year: number, month: number): Array<Array<number | null>> {
  const firstDay = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();
  const weeks: Array<Array<number | null>> = [];
  let current: Array<number | null> = Array(firstDay).fill(null);

  for (let d = 1; d <= totalDays; d += 1) {
    current.push(d);
    if (current.length === 7) {
      weeks.push(current);
      current = [];
    }
  }
  if (current.length > 0) {
    while (current.length < 7) current.push(null);
    weeks.push(current);
  }
  return weeks;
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

function drawHeartPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  const topY = cy - size * 0.25;
  ctx.beginPath();
  ctx.moveTo(cx, cy + size * 0.52);
  ctx.bezierCurveTo(cx - size * 0.85, cy + size * 0.05, cx - size * 0.72, topY - size * 0.55, cx, topY);
  ctx.bezierCurveTo(cx + size * 0.72, topY - size * 0.55, cx + size * 0.85, cy + size * 0.05, cx, cy + size * 0.52);
  ctx.closePath();
}

function drawFilledHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) {
  ctx.save();
  drawHeartPath(ctx, cx, cy, size);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawOutlineHeart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string,
  lineWidth = 2.5
) {
  ctx.save();
  drawHeartPath(ctx, cx, cy, size);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
  ctx.restore();
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let line = words[0];
  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${line} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxW) {
      line = candidate;
    } else {
      lines.push(line);
      line = words[i];
    }
  }
  lines.push(line);
  return lines;
}

function buildScallopedPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  lobes: number,
  amp: number
) {
  ctx.beginPath();
  const steps = 240;
  for (let i = 0; i <= steps; i += 1) {
    const angle = (i / steps) * Math.PI * 2;
    const wave =
      Math.sin(angle * lobes) * amp +
      Math.cos(angle * (lobes - 3) + 0.7) * (amp * 0.35);
    const r = radius + wave;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawButterfly(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  rot: number,
  color: string,
  alpha = 0.75
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;

  // Left wings
  ctx.beginPath();
  ctx.ellipse(-12, -8, 12, 8, -0.45, 0, Math.PI * 2);
  ctx.ellipse(-9, 6, 8, 6, 0.35, 0, Math.PI * 2);
  ctx.fill();

  // Right wings
  ctx.beginPath();
  ctx.ellipse(12, -8, 12, 8, 0.45, 0, Math.PI * 2);
  ctx.ellipse(9, 6, 8, 6, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Subtle wing outlines
  ctx.globalAlpha = Math.min(1, alpha + 0.15);
  ctx.beginPath();
  ctx.ellipse(-12, -8, 12, 8, -0.45, 0, Math.PI * 2);
  ctx.ellipse(12, -8, 12, 8, 0.45, 0, Math.PI * 2);
  ctx.stroke();

  // Body
  ctx.beginPath();
  ctx.ellipse(0, 0, 2, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHoldingHandsHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Outer line heart behind hands
  ctx.strokeStyle = '#3F3F46';
  ctx.lineWidth = 3.2;
  drawHeartPath(ctx, 0, -24, 96);
  ctx.stroke();

  // Inner glowing red heart
  const grad = ctx.createRadialGradient(-8, -36, 4, 0, -24, 54);
  grad.addColorStop(0, '#FF6B6B');
  grad.addColorStop(0.55, '#E11D48');
  grad.addColorStop(1, '#9F1239');
  drawFilledHeart(ctx, 0, -24, 62, '#E11D48');
  ctx.save();
  drawHeartPath(ctx, 0, -24, 62);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();

  // Stylized holding hands line art beneath heart
  ctx.strokeStyle = '#52525B';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  // Left wrist & palm
  ctx.moveTo(-112, -10);
  ctx.quadraticCurveTo(-96, 38, -58, 56);
  ctx.quadraticCurveTo(-36, 66, -18, 52);
  ctx.quadraticCurveTo(-4, 42, -12, 28);
  ctx.quadraticCurveTo(-24, 18, -38, 30);
  ctx.stroke();

  ctx.beginPath();
  // Left fingers curling around
  ctx.moveTo(-72, 18);
  ctx.quadraticCurveTo(-56, 8, -42, 26);
  ctx.moveTo(-64, 34);
  ctx.quadraticCurveTo(-48, 28, -32, 42);
  ctx.moveTo(-54, 48);
  ctx.quadraticCurveTo(-36, 44, -22, 56);
  ctx.stroke();

  // Right wrist & palm
  ctx.beginPath();
  ctx.moveTo(112, -10);
  ctx.quadraticCurveTo(96, 38, 58, 56);
  ctx.quadraticCurveTo(36, 66, 18, 52);
  ctx.quadraticCurveTo(4, 42, 12, 28);
  ctx.quadraticCurveTo(24, 18, 38, 30);
  ctx.stroke();

  ctx.beginPath();
  // Right fingers meeting left
  ctx.moveTo(72, 18);
  ctx.quadraticCurveTo(56, 8, 42, 26);
  ctx.moveTo(64, 34);
  ctx.quadraticCurveTo(48, 28, 32, 42);
  ctx.moveTo(54, 48);
  ctx.quadraticCurveTo(36, 44, 22, 56);
  ctx.stroke();

  ctx.restore();
}

function drawLovebirdPair(ctx: CanvasRenderingContext2D, x: number, y: number, flip = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);

  // Branch & leaves
  ctx.strokeStyle = '#1C1917';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-72, 26);
  ctx.quadraticCurveTo(0, 6, 76, 18);
  ctx.stroke();

  ctx.fillStyle = '#292524';
  const leaves = [
    [-46, 22, -0.5], [-20, 32, 0.6], [18, 26, -0.4], [48, 24, 0.5],
  ];
  for (const [lx, ly, lr] of leaves) {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(lr);
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Left bird silhouette
  ctx.beginPath();
  ctx.ellipse(-20, -18, 16, 24, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-10, -40, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-2, -41);
  ctx.lineTo(8, -38);
  ctx.lineTo(-2, -35);
  ctx.fill();

  // Right bird silhouette
  ctx.beginPath();
  ctx.ellipse(22, -16, 15, 22, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(12, -38, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(4, -39);
  ctx.lineTo(-6, -36);
  ctx.lineTo(4, -33);
  ctx.fill();

  // Floating red hearts above birds
  drawFilledHeart(ctx, 2, -66, 22, '#E11D48');
  drawFilledHeart(ctx, -20, -82, 12, '#E11D48');
  drawFilledHeart(ctx, 24, -84, 14, '#EF4444');
  drawFilledHeart(ctx, 4, -98, 9, '#F43F5E');

  ctx.restore();
}

function drawPlaceholderCouple(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color = '#9CA3AF'
) {
  ctx.save();
  ctx.fillStyle = `${color}22`;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `${color}66`;
  ctx.setLineDash([8, 6]);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 26px "Noto Sans Bengali", Arial, sans-serif';
  ctx.fillText('কাপল ছবি আপলোড করুন', cx, cy - 12);
  ctx.font = '20px Arial, sans-serif';
  ctx.fillText('Upload Couple Photo', cx, cy + 22);
  ctx.restore();
}

function drawFlowerCluster(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  petalColors: string[],
  centerColor: string,
  leafColor: string,
  seed: number,
  count = 5
) {
  const rand = seededRandom(seed);
  ctx.save();
  // Leaves underneath
  for (let i = 0; i < count * 2; i += 1) {
    const a = rand() * Math.PI * 2;
    const dist = radius * (0.45 + rand() * 0.55);
    const lx = cx + Math.cos(a) * dist;
    const ly = cy + Math.sin(a) * dist;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(a);
    ctx.fillStyle = leafColor;
    ctx.globalAlpha = 0.68 + rand() * 0.25;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 0.28, radius * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Blossoms
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2 + rand() * 0.6;
    const dist = i === 0 ? 0 : radius * (0.35 + rand() * 0.45);
    const fx = cx + Math.cos(a) * dist;
    const fy = cy + Math.sin(a) * dist;
    const flowerR = radius * (0.24 + rand() * 0.14);
    const petals = 6 + Math.floor(rand() * 3);
    const color = petalColors[i % petalColors.length];

    ctx.save();
    ctx.translate(fx, fy);
    ctx.globalAlpha = 0.88;
    ctx.fillStyle = color;
    for (let p = 0; p < petals; p += 1) {
      const pa = (p / petals) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(
        Math.cos(pa) * flowerR * 0.55,
        Math.sin(pa) * flowerR * 0.55,
        flowerR * 0.52,
        flowerR * 0.3,
        pa,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.fillStyle = centerColor;
    ctx.beginPath();
    ctx.arc(0, 0, flowerR * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawGoldFoilFlakes(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  seed: number,
  count = 65
) {
  const rand = seededRandom(seed);
  ctx.save();
  const golds = ['#D4AF37', '#E8C96A', '#B8892E', '#F5DF98'];
  for (let i = 0; i < count; i += 1) {
    const angle = rand() * Math.PI * 2;
    const r = radius * (0.76 + rand() * 0.2);
    const fx = cx + Math.cos(angle) * r;
    const fy = cy + Math.sin(angle) * r;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(rand() * Math.PI);
    ctx.fillStyle = golds[i % golds.length];
    ctx.globalAlpha = 0.55 + rand() * 0.4;
    ctx.beginPath();
    const w = 6 + rand() * 14;
    const h = 4 + rand() * 10;
    ctx.moveTo(-w, 0);
    ctx.lineTo(-w * 0.2, -h);
    ctx.lineTo(w, -h * 0.3);
    ctx.lineTo(w * 0.4, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawRosePetalsEdge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  seed: number
) {
  const rand = seededRandom(seed);
  const colors = ['#580C1F', '#6B0F26', '#3D0716', '#7F1D32'];
  ctx.save();
  // Clusters concentrated on left and right inner edges like reference Frame 2
  const angles = [
    Math.PI * 0.72, Math.PI * 0.82, Math.PI * 0.92, Math.PI * 1.0, Math.PI * 1.1, Math.PI * 1.22,
    Math.PI * -0.18, Math.PI * -0.06, Math.PI * 0.05, Math.PI * 0.16, Math.PI * 0.28,
  ];
  for (let i = 0; i < angles.length * 4; i += 1) {
    const baseAngle = angles[i % angles.length] + (rand() - 0.5) * 0.22;
    const dist = radius * (0.76 + rand() * 0.18);
    const px = cx + Math.cos(baseAngle) * dist;
    const py = cy + Math.sin(baseAngle) * dist;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rand() * Math.PI * 2);
    ctx.fillStyle = colors[i % colors.length];
    ctx.globalAlpha = 0.78 + rand() * 0.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14 + rand() * 20, 9 + rand() * 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawCalendarGrid(
  ctx: CanvasRenderingContext2D,
  options: {
    x: number;
    y: number;
    width: number;
    rowHeight: number;
    year: number;
    month: number;
    highlightDay: number;
    headerColor: string;
    sundayColor?: string;
    dayColor: string;
    weekdayLabels: string[];
    weekdayFont: string;
    dayFont: string;
    markerStyle: 'filled-red' | 'filled-pink' | 'outline-dark' | 'small-red';
    showRule?: boolean;
    ruleColor?: string;
  }
) {
  const {
    x, y, width, rowHeight, year, month, highlightDay,
    headerColor, sundayColor, dayColor, weekdayLabels,
    weekdayFont, dayFont, markerStyle, showRule, ruleColor,
  } = options;

  const colW = width / 7;
  const weeks = getCalendarWeeks(year, month);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Weekday headers
  ctx.font = weekdayFont;
  weekdayLabels.forEach((lbl, idx) => {
    ctx.fillStyle = idx === 0 && sundayColor ? sundayColor : headerColor;
    ctx.fillText(lbl, x + colW * idx + colW / 2, y);
  });

  if (showRule) {
    ctx.strokeStyle = ruleColor || headerColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 8, y + rowHeight * 0.45);
    ctx.lineTo(x + width - 8, y + rowHeight * 0.45);
    ctx.stroke();
  }

  let curY = y + rowHeight * 1.05;
  weeks.forEach((week) => {
    week.forEach((d, idx) => {
      if (d === null) return;
      const cx = x + colW * idx + colW / 2;

      if (d === highlightDay) {
        if (markerStyle === 'filled-red') {
          drawFilledHeart(ctx, cx, curY + 2, rowHeight * 0.92, '#E11D48');
          ctx.fillStyle = '#FFFFFF';
        } else if (markerStyle === 'filled-pink') {
          drawFilledHeart(ctx, cx, curY + 2, rowHeight * 0.95, '#F472B6');
          ctx.fillStyle = '#FFFFFF';
        } else if (markerStyle === 'small-red') {
          drawFilledHeart(ctx, cx, curY + 2, rowHeight * 0.72, '#DC2626');
          ctx.fillStyle = '#FFFFFF';
        } else {
          drawOutlineHeart(ctx, cx, curY + 2, rowHeight * 0.88, dayColor, 2.4);
          ctx.fillStyle = dayColor;
        }
      } else {
        ctx.fillStyle = idx === 0 && sundayColor ? sundayColor : dayColor;
      }

      ctx.font = dayFont;
      ctx.fillText(String(d), cx, curY + 2);
    });
    curY += rowHeight;
  });
}

// -----------------------------------------------------------------------------
// Frame 1: Butterfly Calendar
// -----------------------------------------------------------------------------
async function renderButterflyCalendar(ctx: CanvasRenderingContext2D, data: MarriageFrameData, w: number, h: number) {
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);

  const dp = parseDateParts(data.weddingDate);

  // Top-left Calendar
  ctx.textAlign = 'center';
  ctx.fillStyle = '#18181B';
  ctx.font = '700 44px "Dancing Script", Georgia, serif';
  ctx.fillText(`${MONTH_NAMES[dp.month]} ${dp.year}`, 290, 128);

  drawCalendarGrid(ctx, {
    x: 68,
    y: 196,
    width: 444,
    rowHeight: 54,
    year: dp.year,
    month: dp.month,
    highlightDay: dp.day,
    headerColor: '#18181B',
    dayColor: '#18181B',
    weekdayLabels: WEEKDAY_SHORT,
    weekdayFont: '600 18px Inter, Arial, sans-serif',
    dayFont: '700 28px Inter, Arial, sans-serif',
    markerStyle: 'filled-red',
  });

  // Top-right Holding Hands Heart illustration
  drawHoldingHandsHeart(ctx, 775, 220, 1.35);

  // Center feathered couple photo with butterfly aura
  const photo = await loadImg(data.couplePhoto);
  const cx = w / 2;
  const cy = 795;

  // Soft watercolor blue/grey splash backdrop
  const aura = ctx.createRadialGradient(cx, cy, 120, cx, cy, 380);
  aura.addColorStop(0, 'rgba(191, 219, 254, 0.55)');
  aura.addColorStop(0.65, 'rgba(203, 213, 225, 0.25)');
  aura.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, 380, 0, Math.PI * 2);
  ctx.fill();

  if (photo) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, 300, 320, 0, 0, Math.PI * 2);
    ctx.clip();
    drawCoverPhoto(ctx, photo, cx - 310, cy - 330, 620, 660, data.photoZoom, data.photoOffsetX, data.photoOffsetY);
    ctx.restore();

    // Soft white feathered vignette ring
    const feather = ctx.createRadialGradient(cx, cy, 210, cx, cy, 322);
    feather.addColorStop(0, 'rgba(255,255,255,0)');
    feather.addColorStop(0.72, 'rgba(255,255,255,0.45)');
    feather.addColorStop(1, 'rgba(255,255,255,1)');
    ctx.fillStyle = feather;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 330, 340, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    drawPlaceholderCouple(ctx, cx, cy, 240, '#64748B');
  }

  // Scattered delicate butterflies
  const butterflies: Array<[number, number, number, number, string]> = [
    [160, 560, 1.15, -0.4, '#94A3B8'],
    [255, 515, 0.85, 0.3, '#64748B'],
    [350, 480, 1.35, -0.25, '#475569'],
    [525, 495, 1.2, 0.5, '#64748B'],
    [765, 520, 1.1, 0.35, '#94A3B8'],
    [860, 635, 0.95, -0.5, '#64748B'],
    [130, 740, 0.9, 0.6, '#64748B'],
    [855, 865, 1.1, 0.2, '#475569'],
    [185, 920, 1.0, -0.35, '#64748B'],
  ];
  for (const [bx, by, bs, br, bc] of butterflies) {
    drawButterfly(ctx, bx, by, bs, br, bc, 0.72);
  }

  // Bottom Headline & Names
  ctx.textAlign = 'center';
  ctx.fillStyle = '#18181B';
  ctx.font = '700 80px "Great Vibes", "Dancing Script", Georgia, serif';
  ctx.fillText(data.headline.trim() || 'Happy anniversary', cx, 1210);

  // Names with ribbon heart
  const name1 = data.name1.trim() || 'Ajay';
  const name2 = data.name2.trim() || 'Ritu';
  ctx.font = '700 66px "Dancing Script", "Noto Sans Bengali", Georgia, serif';
  ctx.fillStyle = '#18181B';
  const n1W = ctx.measureText(name1).width;
  const n2W = ctx.measureText(name2).width;
  const gap = 110;
  const totalW = n1W + gap + n2W;
  const startX = cx - totalW / 2;

  ctx.textAlign = 'left';
  ctx.fillText(name1, startX, 1320);
  const heartX = startX + n1W + gap / 2;
  drawFilledHeart(ctx, heartX, 1316, 68, '#EC4899');
  // Gold ribbon bow accent on heart
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(heartX - 30, 1311, 60, 8);
  ctx.fillRect(heartX - 4, 1296, 8, 44);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#18181B';
  ctx.fillText(name2, startX + n1W + gap, 1320);

  // Subtle underline under names
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(startX, 1358);
  ctx.lineTo(startX + n1W, 1358);
  ctx.moveTo(startX + n1W + gap, 1358);
  ctx.lineTo(startX + totalW, 1358);
  ctx.stroke();

  // Bottom Corner Lovebirds
  drawLovebirdPair(ctx, 118, 1365, 1);
  drawLovebirdPair(ctx, w - 118, 1365, -1);
}

// -----------------------------------------------------------------------------
// Frame 2: Scalloped Rose & Gold Resin Plaque
// -----------------------------------------------------------------------------
async function renderResinRoseGold(ctx: CanvasRenderingContext2D, data: MarriageFrameData, w: number, h: number) {
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);

  const cx = w / 2;
  const cy = h / 2;
  const r = 535;
  const dp = parseDateParts(data.weddingDate);

  // Drop shadow & scalloped plate
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.12)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  buildScallopedPath(ctx, cx, cy, r, 14, 24);
  const bgGrad = ctx.createRadialGradient(cx, cy, 80, cx, cy, r);
  bgGrad.addColorStop(0, '#FFFFFF');
  bgGrad.addColorStop(0.85, '#FDF9F3');
  bgGrad.addColorStop(1, '#F3EBDC');
  ctx.fillStyle = bgGrad;
  ctx.fill();
  ctx.restore();

  // Clip inside scalloped plate for petals, foil, and photo
  ctx.save();
  buildScallopedPath(ctx, cx, cy, r, 14, 24);
  ctx.clip();

  // Gold foil flakes & burgundy rose petals
  drawGoldFoilFlakes(ctx, cx, cy, r, 202, 85);
  drawRosePetalsEdge(ctx, cx, cy, r, 303);

  // Couple photo on right side
  const photo = await loadImg(data.couplePhoto);
  if (photo) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(575, 290, 440, 620, 200);
    ctx.clip();
    drawCoverPhoto(ctx, photo, 560, 280, 470, 640, data.photoZoom, data.photoOffsetX, data.photoOffsetY);
    ctx.restore();
  } else {
    drawPlaceholderCouple(ctx, 785, 595, 165, '#881337');
  }

  // Top names
  const name1 = data.name1.trim() || 'Gurtej Singh';
  const name2 = data.name2.trim() || 'Manjot Kaur';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1C1917';
  ctx.font = '700 54px "Dancing Script", "Noto Sans Bengali", Georgia, serif';
  ctx.fillText(`${name1}      ${name2}`, cx, 232);
  const n1W = ctx.measureText(name1).width;
  const n2W = ctx.measureText(name2).width;
  const heartOffsetX = cx + (n1W - n2W) / 2;
  drawFilledHeart(ctx, heartOffsetX, 224, 48, '#DC2626');

  // Left-side Calendar
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1C1917';
  ctx.font = '700 42px Inter, Georgia, serif';
  ctx.fillText(MONTH_NAMES[dp.month], 188, 430);
  ctx.textAlign = 'right';
  ctx.fillText(String(dp.year), 548, 430);

  drawCalendarGrid(ctx, {
    x: 185,
    y: 486,
    width: 368,
    rowHeight: 50,
    year: dp.year,
    month: dp.month,
    highlightDay: dp.day,
    headerColor: '#292524',
    sundayColor: '#DC2626',
    dayColor: '#1C1917',
    weekdayLabels: WEEKDAY_SHORT,
    weekdayFont: '600 17px Inter, Arial, sans-serif',
    dayFont: '600 26px Inter, Georgia, serif',
    markerStyle: 'filled-red',
  });

  // Left lower dedication note
  if (data.message.trim()) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#292524';
    ctx.font = 'italic 24px "Dancing Script", "Noto Sans Bengali", Georgia, serif';
    const lines = wrapText(ctx, data.message.trim(), 385);
    lines.slice(0, 4).forEach((line, idx) => {
      ctx.fillText(line, 370, 810 + idx * 32);
    });
  }

  // Bottom tagline
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1C1917';
  ctx.font = '700 62px "Great Vibes", "Dancing Script", Georgia, serif';
  ctx.fillText(data.headline.trim() || 'Happily ever after', cx, 995);

  ctx.restore();

  // Metallic gold scalloped rim outline
  ctx.save();
  buildScallopedPath(ctx, cx, cy, r, 14, 24);
  const rimGrad = ctx.createLinearGradient(0, 0, w, h);
  rimGrad.addColorStop(0, '#B8860B');
  rimGrad.addColorStop(0.5, '#F5DF98');
  rimGrad.addColorStop(1, '#9A6F18');
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = 12;
  ctx.stroke();
  ctx.restore();
}

// -----------------------------------------------------------------------------
// Frame 3: Minimal Photo & Calendar Overlay
// -----------------------------------------------------------------------------
async function renderMinimalPhotoCalendar(ctx: CanvasRenderingContext2D, data: MarriageFrameData, w: number, h: number) {
  // Warm taupe/khaki gradient background
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#9E8D7B');
  bg.addColorStop(0.55, '#B0A08D');
  bg.addColorStop(1, '#826342');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const dp = parseDateParts(data.weddingDate);

  // Upper half full-width couple photo
  const photo = await loadImg(data.couplePhoto);
  if (photo) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, 740);
    ctx.clip();
    drawCoverPhoto(ctx, photo, 0, 0, w, 740, data.photoZoom, data.photoOffsetX, data.photoOffsetY);
    ctx.restore();

    // Soft bottom blend into taupe
    const fade = ctx.createLinearGradient(0, 560, 0, 745);
    fade.addColorStop(0, 'rgba(176,160,141,0)');
    fade.addColorStop(1, 'rgba(176,160,141,1)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 560, w, 190);
  } else {
    drawPlaceholderCouple(ctx, w / 2, 360, 210, '#FFFFFF');
  }

  // Month & Year
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '500 58px "Playfair Display", Georgia, serif';
  ctx.fillText(`${MONTH_NAMES[dp.month].toUpperCase()} ${dp.year}`, w / 2, 792);

  drawCalendarGrid(ctx, {
    x: 90,
    y: 865,
    width: w - 180,
    rowHeight: 74,
    year: dp.year,
    month: dp.month,
    highlightDay: dp.day,
    headerColor: '#FFFFFF',
    dayColor: '#FFFFFF',
    weekdayLabels: WEEKDAY_LETTER,
    weekdayFont: '600 32px Inter, Arial, sans-serif',
    dayFont: '500 36px "Playfair Display", Georgia, serif',
    markerStyle: 'filled-pink',
    showRule: true,
    ruleColor: 'rgba(255,255,255,0.85)',
  });

  // Bottom names & subtitle
  const name1 = data.name1.trim() || 'Drake';
  const name2 = data.name2.trim() || 'Nicole';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '500 84px "Great Vibes", "Dancing Script", "Noto Sans Bengali", serif';
  ctx.fillText(`${name1} & ${name2}`, w / 2, 1300);

  ctx.font = '500 36px "Playfair Display", Georgia, serif';
  ctx.fillStyle = '#FFF7ED';
  ctx.fillText((data.subtitle.trim() || 'MARRIED').split('').join(' '), w / 2, 1372);
}

// -----------------------------------------------------------------------------
// Frame 4: Editorial Wedding Collage Poster
// -----------------------------------------------------------------------------
async function renderEditorialCollage(ctx: CanvasRenderingContext2D, data: MarriageFrameData, w: number, h: number) {
  ctx.fillStyle = '#1C1410';
  ctx.fillRect(0, 0, w, h);

  const dp = parseDateParts(data.weddingDate);

  // Full-bleed hero photo
  const hero = await loadImg(data.couplePhoto);
  if (hero) {
    drawCoverPhoto(ctx, hero, 0, 0, w, h, data.photoZoom, data.photoOffsetX, data.photoOffsetY);
  } else {
    const fallback = ctx.createLinearGradient(0, 0, w, h);
    fallback.addColorStop(0, '#451A1A');
    fallback.addColorStop(1, '#1C1410');
    ctx.fillStyle = fallback;
    ctx.fillRect(0, 0, w, h);
    drawPlaceholderCouple(ctx, 360, 560, 190, '#FDE68A');
  }

  // Bottom dark gradient vignette for crisp text readability
  const vign = ctx.createLinearGradient(0, h * 0.6, 0, h);
  vign.addColorStop(0, 'rgba(15,10,8,0)');
  vign.addColorStop(0.5, 'rgba(15,10,8,0.68)');
  vign.addColorStop(1, 'rgba(15,10,8,0.92)');
  ctx.fillStyle = vign;
  ctx.fillRect(0, h * 0.6, w, h * 0.4);

  // Right-side column of 4 stacked memory collage photos
  const cardW = 248;
  const cardH = 212;
  const cardX = w - cardW - 36;
  const startY = 48;
  const gap = 22;

  for (let i = 0; i < 4; i += 1) {
    const cy = startY + i * (cardH + gap);
    const src = data.collagePhotos[i];
    const img = src ? await loadImg(src) : null;

    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(cardX - 6, cy - 6, cardW + 12, cardH + 12, 14);
    ctx.fill();

    ctx.beginPath();
    ctx.roundRect(cardX, cy, cardW, cardH, 10);
    ctx.clip();
    if (img) {
      drawCoverPhoto(ctx, img, cardX, cy, cardW, cardH, 1, 0, 0);
    } else {
      ctx.fillStyle = '#E7E5E4';
      ctx.fillRect(cardX, cy, cardW, cardH);
      ctx.fillStyle = '#78716C';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '600 18px "Noto Sans Bengali", Arial, sans-serif';
      ctx.fillText(`কোলাজ ছবি ${i + 1}`, cardX + cardW / 2, cy + cardH / 2);
    }
    ctx.restore();
  }

  // Bottom-left Calendar
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 40px "Playfair Display", Georgia, serif';
  ctx.fillText(MONTH_NAMES[dp.month], 40, 1095);
  ctx.textAlign = 'right';
  ctx.fillText(String(dp.year), 520, 1095);

  drawCalendarGrid(ctx, {
    x: 34,
    y: 1148,
    width: 492,
    rowHeight: 50,
    year: dp.year,
    month: dp.month,
    highlightDay: dp.day,
    headerColor: '#E5E7EB',
    sundayColor: '#EF4444',
    dayColor: '#FFFFFF',
    weekdayLabels: WEEKDAY_CAPS,
    weekdayFont: '700 16px Inter, Arial, sans-serif',
    dayFont: '600 26px Inter, Arial, sans-serif',
    markerStyle: 'filled-red',
  });

  // Bottom-right "Happy Wedding" & Wish Paragraph
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 84px "Playfair Display", Georgia, serif';
  ctx.fillText(data.headline.trim() || 'Happy', 565, 1118);
  ctx.font = '700 72px "Playfair Display", Georgia, serif';
  ctx.fillText(data.subtitle.trim() || 'Wedding', 565, 1192);

  const wish =
    data.message.trim() ||
    'Wishing you joy, love and happiness on your wedding day and a lifetime of togetherness.';
  ctx.font = '500 20px "Noto Sans Bengali", Georgia, serif';
  ctx.fillStyle = '#F5F5F4';
  const wishLines = wrapText(ctx, wish, 390);
  wishLines.slice(0, 5).forEach((line, idx) => {
    ctx.fillText(line, 565, 1255 + idx * 30);
  });
  drawFilledHeart(ctx, 895, 1255 + Math.min(wishLines.length - 1, 4) * 30, 18, '#EF4444');
}

// -----------------------------------------------------------------------------
// Frame 5: Floral Embroidery Hoop Calendar
// -----------------------------------------------------------------------------
async function renderEmbroideryHoop(ctx: CanvasRenderingContext2D, data: MarriageFrameData, w: number, h: number) {
  ctx.fillStyle = '#EEF2F6';
  ctx.fillRect(0, 0, w, h);

  const cx = w / 2;
  const cy = h / 2 + 40;
  const r = 485;
  const dp = parseDateParts(data.weddingDate);

  // Satin red bow at top of hoop
  ctx.save();
  ctx.translate(cx, cy - r - 24);
  ctx.fillStyle = '#B91C1C';
  // Left loop
  ctx.beginPath();
  ctx.ellipse(-68, -10, 68, 38, -0.25, 0, Math.PI * 2);
  ctx.fill();
  // Right loop
  ctx.beginPath();
  ctx.ellipse(68, -10, 68, 38, 0.25, 0, Math.PI * 2);
  ctx.fill();
  // Knot
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.roundRect(-22, -28, 44, 46, 12);
  ctx.fill();
  ctx.restore();

  // Outer braided gold/wooden hoop ring
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.16)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();

  // Subtle linen texture lines
  ctx.strokeStyle = 'rgba(148,163,184,0.08)';
  ctx.lineWidth = 1;
  for (let i = cy - r; i < cy + r; i += 8) {
    ctx.beginPath();
    ctx.moveTo(cx - r, i);
    ctx.lineTo(cx + r, i);
    ctx.stroke();
  }

  // Top floral bouquet inside hoop
  drawFlowerCluster(
    ctx,
    cx,
    cy - 310,
    130,
    ['#F9A8D4', '#FEF08A', '#FFFFFF', '#FBCFE8'],
    '#CA8A04',
    '#166534',
    505,
    6
  );

  // Names
  const name1 = data.name1.trim() || 'Sharmin';
  const name2 = data.name2.trim() || 'Sayan';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1E293B';
  ctx.font = '700 68px "Great Vibes", "Dancing Script", "Noto Sans Bengali", serif';
  ctx.fillText(`${name1}     ${name2}`, cx, cy - 135);
  const n1W = ctx.measureText(name1).width;
  const n2W = ctx.measureText(name2).width;
  drawFilledHeart(ctx, cx + (n1W - n2W) / 2, cy - 144, 42, '#DC2626');

  // Left side couple photo inside hoop
  const photo = await loadImg(data.couplePhoto);
  if (photo) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(cx - 420, cy - 55, 360, 440, 170);
    ctx.clip();
    drawCoverPhoto(ctx, photo, cx - 425, cy - 60, 370, 450, data.photoZoom, data.photoOffsetX, data.photoOffsetY);
    ctx.restore();
    ctx.strokeStyle = '#C9A24B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(cx - 420, cy - 55, 360, 440, 170);
    ctx.stroke();
  } else {
    drawPlaceholderCouple(ctx, cx - 235, cy + 160, 145, '#64748B');
  }

  // Right side Calendar inside hoop
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1E293B';
  ctx.font = '700 50px "Dancing Script", Georgia, serif';
  ctx.fillText(MONTH_NAMES[dp.month], cx + 55, cy + 10);
  ctx.textAlign = 'right';
  ctx.font = '600 36px "Playfair Display", Georgia, serif';
  ctx.fillText(String(dp.year), cx + 410, cy + 10);

  drawCalendarGrid(ctx, {
    x: cx + 45,
    y: cy + 68,
    width: 375,
    rowHeight: 50,
    year: dp.year,
    month: dp.month,
    highlightDay: dp.day,
    headerColor: '#475569',
    dayColor: '#1E293B',
    weekdayLabels: WEEKDAY_LETTER,
    weekdayFont: '600 18px Inter, Arial, sans-serif',
    dayFont: '600 24px "Playfair Display", Georgia, serif',
    markerStyle: 'small-red',
  });

  ctx.restore();

  // Golden braided hoop border
  ctx.save();
  ctx.strokeStyle = '#B08943';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#E5C57B';
  ctx.lineWidth = 5;
  ctx.setLineDash([12, 10]);
  ctx.stroke();
  ctx.restore();
}

// -----------------------------------------------------------------------------
// Frame 6: Our Love Story Timeline
// -----------------------------------------------------------------------------
async function renderLoveStoryTimeline(ctx: CanvasRenderingContext2D, data: MarriageFrameData, w: number, h: number) {
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);

  // Subtle black outer print frame margin
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 26;
  ctx.strokeRect(13, 13, w - 26, h - 26);

  // Upper 62% feathered photo
  const photo = await loadImg(data.couplePhoto);
  if (photo) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(26, 26, w - 52, 920);
    ctx.clip();
    drawCoverPhoto(ctx, photo, 26, 26, w - 52, 920, data.photoZoom, data.photoOffsetX, data.photoOffsetY);
    ctx.restore();

    const fade = ctx.createLinearGradient(0, 690, 0, 950);
    fade.addColorStop(0, 'rgba(255,255,255,0)');
    fade.addColorStop(1, 'rgba(255,255,255,1)');
    ctx.fillStyle = fade;
    ctx.fillRect(26, 690, w - 52, 262);
  } else {
    drawPlaceholderCouple(ctx, w / 2, 460, 210, '#64748B');
  }

  // Title & Couple Names
  ctx.textAlign = 'center';
  ctx.fillStyle = '#57534E';
  ctx.font = '600 28px Inter, Arial, sans-serif';
  ctx.fillText((data.subtitle.trim() || 'OUR LOVE STORY').toUpperCase(), w / 2, 955);

  const name1 = data.name1.trim() || 'Ranvijay';
  const name2 = data.name2.trim() || 'Chandini';
  ctx.fillStyle = '#18181B';
  ctx.font = '700 72px "Great Vibes", "Dancing Script", "Noto Sans Bengali", serif';
  ctx.fillText(`${name1}     ${name2}`, w / 2, 1038);
  const n1W = ctx.measureText(name1).width;
  const n2W = ctx.measureText(name2).width;
  drawFilledHeart(ctx, w / 2 + (n1W - n2W) / 2, 1028, 46, '#DC2626');

  // Horizontal red timeline bar
  const lineY = 1205;
  ctx.strokeStyle = '#DC2626';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(96, lineY);
  ctx.lineTo(w - 96, lineY);
  ctx.stroke();

  // Three milestones
  const milestones = [
    { x: 205, label: data.milestone1Label || 'First Meeting', date: data.milestone1Date || '', icon: '☕' },
    { x: 500, label: data.milestone2Label || 'Engagement', date: data.milestone2Date || '', icon: '💍' },
    { x: 795, label: data.milestone3Label || 'Marriage', date: data.milestone3Date || '', icon: '♥' },
  ];

  milestones.forEach((m) => {
    // Decorative badge above dot
    ctx.fillStyle = '#FFF1F2';
    ctx.strokeStyle = '#FDA4AF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(m.x, lineY - 58, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#BE123C';
    ctx.font = '28px Arial, sans-serif';
    ctx.fillText(m.icon, m.x, lineY - 56);

    // Heart dot on line
    drawFilledHeart(ctx, m.x, lineY, 24, '#DC2626');

    // Label & date
    ctx.fillStyle = '#18181B';
    ctx.font = '700 32px "Dancing Script", "Noto Sans Bengali", Georgia, serif';
    ctx.fillText(m.label, m.x, lineY + 54);
    ctx.fillStyle = '#57534E';
    ctx.font = '500 20px Inter, Arial, sans-serif';
    ctx.fillText(m.date, m.x, lineY + 90);
  });
}

// -----------------------------------------------------------------------------
// Frame 7: White & Gold Foil Resin Calendar
// -----------------------------------------------------------------------------
async function renderResinGoldWhite(ctx: CanvasRenderingContext2D, data: MarriageFrameData, w: number, h: number) {
  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(0, 0, w, h);

  const cx = w / 2;
  const cy = h / 2;
  const r = 525;
  const dp = parseDateParts(data.weddingDate);

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.1)';
  ctx.shadowBlur = 22;
  buildScallopedPath(ctx, cx, cy, r, 16, 20);
  ctx.fillStyle = '#FAF6EE';
  ctx.fill();
  ctx.restore();

  ctx.save();
  buildScallopedPath(ctx, cx, cy, r, 16, 20);
  ctx.clip();

  // Gold foil on left side
  drawGoldFoilFlakes(ctx, cx, cy, r, 707, 70);

  // Top tagline
  ctx.textAlign = 'center';
  ctx.fillStyle = '#292524';
  ctx.font = '700 62px "Great Vibes", "Dancing Script", Georgia, serif';
  ctx.fillText(data.headline.trim() || 'The beginning of forever', cx, 232);

  // Left-side couple photo
  const photo = await loadImg(data.couplePhoto);
  if (photo) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(150, 355, 390, 505, 165);
    ctx.clip();
    drawCoverPhoto(ctx, photo, 145, 350, 400, 515, data.photoZoom, data.photoOffsetX, data.photoOffsetY);
    ctx.restore();
  } else {
    drawPlaceholderCouple(ctx, 345, 600, 155, '#9A6F18');
  }

  // Cheerful daisy flowers along bottom-left corner of photo
  drawFlowerCluster(ctx, 210, 810, 95, ['#EF4444', '#FFFFFF', '#FDE047'], '#92400E', '#15803D', 717, 4);

  // Right-side Calendar
  ctx.textAlign = 'center';
  ctx.fillStyle = '#292524';
  ctx.font = '700 54px "Dancing Script", Georgia, serif';
  ctx.fillText(`${MONTH_NAMES[dp.month]} ${dp.year}`, 775, 425);

  drawCalendarGrid(ctx, {
    x: 565,
    y: 495,
    width: 420,
    rowHeight: 54,
    year: dp.year,
    month: dp.month,
    highlightDay: dp.day,
    headerColor: '#292524',
    dayColor: '#292524',
    weekdayLabels: WEEKDAY_LETTER,
    weekdayFont: '700 20px Inter, Arial, sans-serif',
    dayFont: '600 25px Inter, Arial, sans-serif',
    markerStyle: 'outline-dark',
  });

  // Hashtag
  const hash = data.hashtag.trim() || `#${(data.name1.trim() || 'Love').replace(/\s+/g, '')}And${(data.name2.trim() || 'Forever').replace(/\s+/g, '')}`;
  ctx.fillStyle = '#292524';
  ctx.font = '700 58px "Dancing Script", "Noto Sans Bengali", Georgia, serif';
  ctx.fillText(hash, 775, 868);

  // Bottom tagline
  ctx.font = '700 54px "Great Vibes", "Dancing Script", Georgia, serif';
  ctx.fillText(data.subtitle.trim() || 'Together & Forever', cx, 1005);

  ctx.restore();

  // Soft gold rim
  ctx.save();
  buildScallopedPath(ctx, cx, cy, r, 16, 20);
  ctx.strokeStyle = '#DFC47B';
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.restore();
}

// -----------------------------------------------------------------------------
// Frame 8: Peach Pastel Scalloped Resin Calendar
// -----------------------------------------------------------------------------
async function renderResinPeachPastel(ctx: CanvasRenderingContext2D, data: MarriageFrameData, w: number, h: number) {
  ctx.fillStyle = '#F3F4F6';
  ctx.fillRect(0, 0, w, h);

  const cx = w / 2;
  const cy = h / 2;
  const r = 525;
  const dp = parseDateParts(data.weddingDate);

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.1)';
  ctx.shadowBlur = 22;
  buildScallopedPath(ctx, cx, cy, r, 16, 18);
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#FBE2D5');
  bg.addColorStop(0.55, '#F8CDB9');
  bg.addColorStop(1, '#F3BCA2');
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.restore();

  ctx.save();
  buildScallopedPath(ctx, cx, cy, r, 16, 18);
  ctx.clip();

  // Delicate pastel daisies along top and left
  drawFlowerCluster(ctx, cx, 175, 110, ['#F9A8D4', '#FEF9C3', '#FFFFFF'], '#EAB308', '#84A94A', 808, 4);
  drawFlowerCluster(ctx, 185, 760, 105, ['#FBCFE8', '#FFFFFF', '#FEF08A'], '#D97706', '#84A94A', 818, 4);

  // Left-side couple photo
  const photo = await loadImg(data.couplePhoto);
  if (photo) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(145, 315, 390, 520, 165);
    ctx.clip();
    drawCoverPhoto(ctx, photo, 140, 310, 400, 530, data.photoZoom, data.photoOffsetX, data.photoOffsetY);
    ctx.restore();
  } else {
    drawPlaceholderCouple(ctx, 340, 575, 155, '#9A3412');
  }

  // Right-side Calendar
  ctx.textAlign = 'center';
  ctx.fillStyle = '#292524';
  ctx.font = '700 58px "Dancing Script", Georgia, serif';
  ctx.fillText(`${MONTH_NAMES[dp.month]} ${dp.year}`, 775, 390);

  drawCalendarGrid(ctx, {
    x: 565,
    y: 465,
    width: 420,
    rowHeight: 54,
    year: dp.year,
    month: dp.month,
    highlightDay: dp.day,
    headerColor: '#292524',
    dayColor: '#292524',
    weekdayLabels: WEEKDAY_LETTER,
    weekdayFont: '700 20px Inter, Arial, sans-serif',
    dayFont: '600 26px Inter, Arial, sans-serif',
    markerStyle: 'outline-dark',
  });

  // Hashtag
  const hash = data.hashtag.trim() || `#${(data.name1.trim() || 'Always').replace(/\s+/g, '')}${(data.name2.trim() || 'Forever').replace(/\s+/g, '')}`;
  ctx.fillStyle = '#292524';
  ctx.font = '700 58px "Dancing Script", "Noto Sans Bengali", Georgia, serif';
  ctx.fillText(hash, 775, 845);

  // Bottom tagline & tiny heart
  ctx.font = '700 54px "Great Vibes", "Dancing Script", Georgia, serif';
  ctx.fillText(data.subtitle.trim() || 'Always & Forever', cx + 45, 975);
  drawFilledHeart(ctx, cx + 45, 1030, 20, '#1C1917');

  ctx.restore();

  ctx.save();
  buildScallopedPath(ctx, cx, cy, r, 16, 18);
  ctx.strokeStyle = '#E0B96B';
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.restore();
}

// -----------------------------------------------------------------------------
// Frame 9: Blue Hydrangea Walima / Wedding Invite
// -----------------------------------------------------------------------------
async function renderBlueHydrangeaInvite(ctx: CanvasRenderingContext2D, data: MarriageFrameData, w: number, h: number) {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#FFFFFF');
  bg.addColorStop(0.5, '#F8FBFE');
  bg.addColorStop(1, '#EEF5FC');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const dp = parseDateParts(data.weddingDate);

  // Ice-blue hydrangea floral corners
  const blues = ['#93C5FD', '#BFDBFE', '#DBEAFE', '#E0F2FE'];
  drawFlowerCluster(ctx, 70, 80, 175, blues, '#64748B', '#86A789', 901, 7);
  drawFlowerCluster(ctx, w - 70, 60, 165, blues, '#64748B', '#86A789', 902, 7);
  drawFlowerCluster(ctx, 60, h - 75, 155, blues, '#64748B', '#86A789', 903, 6);
  drawFlowerCluster(ctx, w - 60, h - 75, 155, blues, '#64748B', '#86A789', 904, 6);

  // Top Blessing
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1E293B';
  ctx.font = '600 44px "Noto Sans Bengali", "Tiro Bangla", Georgia, serif';
  ctx.fillText(data.blessingArabic.trim() || 'بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ', w / 2, 138);

  if (data.blessingTranslation.trim()) {
    ctx.font = '600 15px Inter, Arial, sans-serif';
    ctx.fillStyle = '#475569';
    ctx.fillText(data.blessingTranslation.trim().toUpperCase(), w / 2, 176);
  }

  // Parents & Invitation lines
  ctx.fillStyle = '#1E293B';
  ctx.font = '700 28px "Playfair Display", Georgia, serif';
  ctx.fillText(data.parentsLine.trim() || 'MR. & MRS. PARENTS NAME', w / 2, 232);

  ctx.font = '500 23px "Playfair Display", "Noto Sans Bengali", Georgia, serif';
  ctx.fillStyle = '#334155';
  const inviteLines = wrapText(
    ctx,
    data.inviteLine.trim() || 'CORDIALLY INVITE YOU AT THE WALIMA CEREMONY OF THEIR BELOVED SON',
    700
  );
  inviteLines.slice(0, 2).forEach((l, idx) => {
    ctx.fillText(l, w / 2, 274 + idx * 32);
  });

  // Hero Couple Names
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 66px "Great Vibes", "Dancing Script", "Noto Sans Bengali", serif';
  const n1 = data.name1.trim() || 'Bilal Naveed';
  const n2 = data.name2.trim() || 'Asma Zahid';
  ctx.fillText(n1, w / 2 - 225, 396);
  ctx.fillText(n2, w / 2 + 225, 396);
  ctx.font = '600 20px "Playfair Display", Georgia, serif';
  ctx.fillStyle = '#475569';
  ctx.fillText('WITH', w / 2, 376);

  // Programme block
  ctx.fillStyle = '#1E293B';
  ctx.font = '700 24px "Playfair Display", Georgia, serif';
  ctx.fillText((data.programmeTitle.trim() || 'PROGRAMME IN-SHA-ALLAH').toUpperCase(), w / 2, 476);

  ctx.font = '500 28px "Playfair Display", Georgia, serif';
  ctx.fillText(MONTH_NAMES[dp.month].toUpperCase(), w / 2, 526);

  // Horizontal lines flanking date badge
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(270, 548);
  ctx.lineTo(435, 548);
  ctx.moveTo(270, 594);
  ctx.lineTo(435, 594);
  ctx.moveTo(565, 548);
  ctx.lineTo(730, 548);
  ctx.moveTo(565, 594);
  ctx.lineTo(730, 594);
  ctx.stroke();

  ctx.font = '600 25px "Playfair Display", Georgia, serif';
  ctx.fillText(WEEKDAY_LONG[dp.weekday].toUpperCase(), 352, 572);
  ctx.fillText(`AT ${data.eventTime.trim() || '1:30 PM'}`, 648, 572);

  ctx.font = '700 68px "Playfair Display", Georgia, serif';
  ctx.fillText(String(dp.day), w / 2, 572);
  ctx.font = '500 24px "Playfair Display", Georgia, serif';
  ctx.fillText(String(dp.year), w / 2, 622);

  // Venue & Contact
  ctx.font = '600 23px "Playfair Display", "Noto Sans Bengali", Georgia, serif';
  ctx.fillStyle = '#1E293B';
  ctx.fillText(`VENUE: ${data.venue.trim() || 'Grand Convention Hall, Dhaka'}`, w / 2, 678);
  if (data.contact.trim()) {
    ctx.font = '500 22px Inter, Arial, sans-serif';
    ctx.fillStyle = '#334155';
    ctx.fillText(`CONTACT: ${data.contact.trim()}`, w / 2, 718);
  }

  // Lower floral arch couple photo frame
  const archCx = w / 2;
  const archY = 820;
  const archW = 390;
  const archH = 490;

  // Delicate blue arch behind photo
  ctx.save();
  ctx.strokeStyle = '#93C5FD';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(archCx - archW / 2 - 22, archY + archH);
  ctx.lineTo(archCx - archW / 2 - 22, archY + archW / 2);
  ctx.arc(archCx, archY + archW / 2, archW / 2 + 22, Math.PI, 0, false);
  ctx.lineTo(archCx + archW / 2 + 22, archY + archH);
  ctx.stroke();
  ctx.restore();

  const photo = await loadImg(data.couplePhoto);
  if (photo) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(archCx - archW / 2, archY + archH);
    ctx.lineTo(archCx - archW / 2, archY + archW / 2);
    ctx.arc(archCx, archY + archW / 2, archW / 2, Math.PI, 0, false);
    ctx.lineTo(archCx + archW / 2, archY + archH);
    ctx.closePath();
    ctx.clip();
    drawCoverPhoto(ctx, photo, archCx - archW / 2, archY, archW, archH, data.photoZoom, data.photoOffsetX, data.photoOffsetY);
    ctx.restore();
  } else {
    drawPlaceholderCouple(ctx, archCx, archY + 250, 150, '#5B8EC9');
  }
}

export async function renderMarriageFrame(
  canvas: HTMLCanvasElement,
  frameId: MarriageFrameId,
  data: MarriageFrameData
): Promise<void> {
  const meta = MARRIAGE_FRAMES.find((f) => f.id === frameId) || MARRIAGE_FRAMES[0];
  canvas.width = meta.width;
  canvas.height = meta.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Ensure fonts are loaded before first draw
  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
  } catch {
    // Fallback cleanly if FontFaceSet unavailable
  }

  switch (frameId) {
    case 'butterfly-calendar':
      await renderButterflyCalendar(ctx, data, meta.width, meta.height);
      break;
    case 'resin-rose-gold':
      await renderResinRoseGold(ctx, data, meta.width, meta.height);
      break;
    case 'minimal-photo-calendar':
      await renderMinimalPhotoCalendar(ctx, data, meta.width, meta.height);
      break;
    case 'editorial-collage':
      await renderEditorialCollage(ctx, data, meta.width, meta.height);
      break;
    case 'embroidery-hoop':
      await renderEmbroideryHoop(ctx, data, meta.width, meta.height);
      break;
    case 'love-story-timeline':
      await renderLoveStoryTimeline(ctx, data, meta.width, meta.height);
      break;
    case 'resin-gold-white':
      await renderResinGoldWhite(ctx, data, meta.width, meta.height);
      break;
    case 'resin-peach-pastel':
      await renderResinPeachPastel(ctx, data, meta.width, meta.height);
      break;
    case 'blue-hydrangea-invite':
      await renderBlueHydrangeaInvite(ctx, data, meta.width, meta.height);
      break;
  }
}
