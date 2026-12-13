import { parseHighlightedText, type TextSegment } from '../data/quotes';

export type AspectRatioOption = '9:16' | '1:1';
export type CanvasFontOption = 'Noto Nastaliq Urdu' | 'Noto Sans Urdu';

export interface PostRenderConfig {
  quoteText: string;
  aspectRatio: AspectRatioOption;
  watermarkText: string;
  watermarkOpacity: number; // 0 to 15 (%)
  fontSize: number; // 38 to 82
  fontFamily: CanvasFontOption;
  logoSize: number; // 90 to 260
  customLogoImage: HTMLImageElement | null;
}

export function getCanvasDimensions(aspectRatio: AspectRatioOption): {
  width: number;
  height: number;
} {
  if (aspectRatio === '9:16') {
    return { width: 1080, height: 1920 };
  }
  return { width: 1080, height: 1080 };
}

/**
 * Renders the Top Center Brand Logo ("Malik"):
 * - Uses uploaded custom golden logo image if available.
 * - Otherwise renders a luxurious metallic 3D cursive "Malik" text logo
 *   with 5-stop gold gradient, embossed extrusion, and deep 3D drop shadows.
 */
function drawTopBrandLogo(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  logoSize: number,
  customLogoImage: HTMLImageElement | null
): void {
  const centerX = width / 2;
  const centerY = height * 0.18;

  if (customLogoImage && customLogoImage.complete && customLogoImage.naturalWidth > 0) {
    const aspect = customLogoImage.naturalWidth / customLogoImage.naturalHeight;
    let drawW = logoSize * 1.65;
    let drawH = drawW / aspect;
    const maxAllowedH = height * 0.22;
    if (drawH > maxAllowedH) {
      drawH = maxAllowedH;
      drawW = drawH * aspect;
    }

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    ctx.drawImage(
      customLogoImage,
      centerX - drawW / 2,
      centerY - drawH / 2,
      drawW,
      drawH
    );
    ctx.restore();
    return;
  }

  // Default Built-in Luxurious 3D Metallic Gold Cursive "Malik" Text Logo
  ctx.save();
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const scriptFontSize = Math.round(logoSize);
  ctx.font = `italic 700 ${scriptFontSize}px "Great Vibes", "Playfair Display", cursive`;

  const brandName = 'Malik';
  const metrics = ctx.measureText(brandName);
  const textW = Math.max(metrics.width, scriptFontSize * 2);

  // 1. Deep 3D ambient drop shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = '#1E1302';
  ctx.fillText(brandName, centerX, centerY + 6);
  ctx.restore();

  // 2. Multi-layered 3D embossed bronze/gold extrusion
  const extrusionSteps = 6;
  const extrusionColors = [
    '#2B1B03',
    '#3E2705',
    '#523507',
    '#6B460B',
    '#825711',
    '#9A6918',
  ];
  for (let i = extrusionSteps; i >= 1; i--) {
    const offsetX = i * 0.9;
    const offsetY = i * 1.25;
    ctx.fillStyle = extrusionColors[extrusionSteps - i] ?? '#523507';
    ctx.fillText(brandName, centerX + offsetX, centerY + offsetY);
  }

  // 3. Luxurious 5-stop metallic gold linear gradient face
  const grad = ctx.createLinearGradient(
    centerX - textW * 0.45,
    centerY - scriptFontSize * 0.55,
    centerX + textW * 0.45,
    centerY + scriptFontSize * 0.55
  );
  grad.addColorStop(0.0, '#BF953F');
  grad.addColorStop(0.25, '#FCF6BA');
  grad.addColorStop(0.5, '#B38728');
  grad.addColorStop(0.75, '#FBF5B7');
  grad.addColorStop(1.0, '#AA771C');

  ctx.fillStyle = grad;
  ctx.fillText(brandName, centerX, centerY);

  // 4. Subtle specular bevel highlight edge
  ctx.lineWidth = Math.max(1, scriptFontSize * 0.012);
  ctx.strokeStyle = 'rgba(255, 250, 220, 0.42)';
  ctx.strokeText(brandName, centerX, centerY);

  ctx.restore();
}

/**
 * Renders subtle angled (-15 deg) "ملک رائٹس" watermark behind lower-middle quote
 */
function drawAngledWatermark(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  watermarkText: string,
  opacityPercent: number,
  fontFamily: CanvasFontOption
): void {
  if (opacityPercent <= 0 || !watermarkText.trim()) return;

  ctx.save();
  const centerX = width / 2;
  const centerY = height === 1920 ? height * 0.56 : height * 0.57;

  ctx.translate(centerX, centerY);
  ctx.rotate((-15 * Math.PI) / 180);

  ctx.globalAlpha = Math.min(Math.max(opacityPercent / 100, 0), 0.25);
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';

  const wmSize = fontFamily === 'Noto Nastaliq Urdu' ? 148 : 162;
  ctx.font = `700 ${wmSize}px "${fontFamily}", "Noto Sans Urdu", serif`;
  ctx.fillText(watermarkText, 0, 0);

  ctx.restore();
}

type WordCluster = TextSegment[];

function buildParagraphClusters(paragraph: string): WordCluster[] {
  const segments = parseHighlightedText(paragraph);
  const clusters: WordCluster[] = [];
  let currentCluster: WordCluster = [];

  for (const seg of segments) {
    const pieces = seg.text.split(/(\s+)/);
    for (const piece of pieces) {
      if (!piece) continue;
      if (/^\s+$/.test(piece)) {
        if (currentCluster.length > 0) {
          clusters.push(currentCluster);
          currentCluster = [];
        }
      } else {
        currentCluster.push({ text: piece, isGold: seg.isGold });
      }
    }
  }

  if (currentCluster.length > 0) {
    clusters.push(currentCluster);
  }

  return clusters;
}

function measureCluster(ctx: CanvasRenderingContext2D, cluster: WordCluster): number {
  const plain = cluster.map((c) => c.text).join('');
  return ctx.measureText(plain).width;
}

function wrapTwoToneLines(
  ctx: CanvasRenderingContext2D,
  quoteText: string,
  maxWidth: number
): TextSegment[][] {
  const paragraphs = quoteText.replace(/\r\n/g, '\n').split('\n');
  const wrappedLines: TextSegment[][] = [];
  const spaceWidth = ctx.measureText(' ').width;

  for (const paragraph of paragraphs) {
    const trimmed = paragraph.trim();
    if (!trimmed) {
      wrappedLines.push([]);
      continue;
    }

    const clusters = buildParagraphClusters(trimmed);
    let currentLineClusters: WordCluster[] = [];
    let currentLineWidth = 0;

    for (const cluster of clusters) {
      const clusterW = measureCluster(ctx, cluster);
      const addedWidth =
        currentLineClusters.length > 0 ? spaceWidth + clusterW : clusterW;

      if (currentLineClusters.length > 0 && currentLineWidth + addedWidth > maxWidth) {
        wrappedLines.push(mergeLineClusters(currentLineClusters));
        currentLineClusters = [cluster];
        currentLineWidth = clusterW;
      } else {
        currentLineClusters.push(cluster);
        currentLineWidth += addedWidth;
      }
    }

    if (currentLineClusters.length > 0) {
      wrappedLines.push(mergeLineClusters(currentLineClusters));
    }
  }

  return wrappedLines;
}

function mergeLineClusters(clusters: WordCluster[]): TextSegment[] {
  const rawRuns: TextSegment[] = [];

  clusters.forEach((cluster, idx) => {
    if (idx > 0) {
      // Match space color with surrounding gold if both sides are gold, else neutral
      const prevGold = clusters[idx - 1][clusters[idx - 1].length - 1]?.isGold ?? false;
      const nextGold = cluster[0]?.isGold ?? false;
      rawRuns.push({ text: ' ', isGold: prevGold && nextGold });
    }
    for (const part of cluster) {
      rawRuns.push(part);
    }
  });

  // Merge adjacent runs sharing the exact same color so Urdu ligatures & spacing stay native
  const merged: TextSegment[] = [];
  for (const run of rawRuns) {
    const last = merged[merged.length - 1];
    if (last && last.isGold === run.isGold) {
      last.text += run.text;
    } else {
      merged.push({ ...run });
    }
  }

  return merged;
}

function drawTwoToneQuote(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  quoteText: string,
  fontSize: number,
  fontFamily: CanvasFontOption
): void {
  const safeText = quoteText.trim() || 'اپنا *خوبصورت قول* یہاں تحریر کریں...';

  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${fontSize}px "${fontFamily}", "Noto Sans Urdu", sans-serif`;

  const maxTextWidth = width * 0.80;
  const lines = wrapTwoToneLines(ctx, safeText, maxTextWidth);

  const lineHeightMultiplier = fontFamily === 'Noto Nastaliq Urdu' ? 2.15 : 1.68;
  const lineHeight = fontSize * lineHeightMultiplier;
  const totalHeight = lines.length * lineHeight;

  // Centered in middle / lower-middle area comfortably below Top Center Logo (18%)
  const visualCenterY = height === 1920 ? height * 0.54 : height * 0.56;
  const startY = visualCenterY - totalHeight / 2 + lineHeight / 2;

  ctx.shadowColor = 'rgba(0, 0, 0, 0.92)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 3;

  lines.forEach((runs, lineIndex) => {
    if (runs.length === 0) return;

    const lineY = startY + lineIndex * lineHeight;
    const totalLineWidth = runs.reduce(
      (sum, run) => sum + ctx.measureText(run.text).width,
      0
    );

    // Start from the right edge of the centered line and move leftward in RTL order
    let cursorX = width / 2 + totalLineWidth / 2;

    for (const run of runs) {
      ctx.fillStyle = run.isGold ? '#F5B041' : '#FFFFFF';
      ctx.fillText(run.text, cursorX, lineY);
      cursorX -= ctx.measureText(run.text).width;
    }
  });

  ctx.restore();
}

function drawBottomHandle(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): void {
  ctx.save();
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 24px "JetBrains Mono", system-ui, sans-serif';

  const handleY = height === 1920 ? height - 115 : height - 62;
  ctx.fillText('@malik.writes', width / 2, handleY);
  ctx.restore();
}

export function renderPostToCanvas(
  canvas: HTMLCanvasElement,
  config: PostRenderConfig
): void {
  const { width, height } = getCanvasDimensions(config.aspectRatio);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // 1. Solid deep black (#000000) background
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);

  // 2. Subtle angled (-15°) "ملک رائٹس" watermark behind lower-middle quote
  drawAngledWatermark(
    ctx,
    width,
    height,
    config.watermarkText,
    config.watermarkOpacity,
    config.fontFamily
  );

  // 3. Top Center Golden 3D "Malik" Logo (or uploaded custom PNG)
  drawTopBrandLogo(ctx, width, height, config.logoSize, config.customLogoImage);

  // 4. Centered Two-Tone Gold & White Urdu Quote
  drawTwoToneQuote(
    ctx,
    width,
    height,
    config.quoteText,
    config.fontSize,
    config.fontFamily
  );

  // 5. Bottom Center @malik.writes Handle in #94a3b8
  drawBottomHandle(ctx, width, height);
}
