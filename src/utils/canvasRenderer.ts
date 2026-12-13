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
  showGoldFrame?: boolean;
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
 * Draws a spaced-out uppercase string centered at (centerX, y) for cross-browser kerning consistency.
 */
function drawSpacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  letterSpacing: number
): number {
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((sum, w) => sum + w, 0) +
    Math.max(0, chars.length - 1) * letterSpacing;

  let cursorX = centerX - totalWidth / 2;
  ctx.textAlign = 'left';

  chars.forEach((ch, idx) => {
    ctx.fillText(ch, cursorX, y);
    cursorX += widths[idx] + letterSpacing;
  });

  return totalWidth;
}

/**
 * Draws a symmetrical delicate ornamental swirl flanking the WRITES subtitle.
 */
function drawOrnamentalSwirl(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  y: number,
  direction: -1 | 1,
  scale: number,
  strokeStyle: string | CanvasGradient
): void {
  ctx.save();
  ctx.strokeStyle = strokeStyle;
  ctx.fillStyle = strokeStyle;
  ctx.lineCap = 'round';

  // Primary sweeping horizontal flourish curve
  ctx.lineWidth = Math.max(1.2, 1.8 * scale);
  ctx.beginPath();
  ctx.moveTo(anchorX, y);
  ctx.bezierCurveTo(
    anchorX + direction * 18 * scale,
    y - 9 * scale,
    anchorX + direction * 36 * scale,
    y + 8 * scale,
    anchorX + direction * 54 * scale,
    y - 2 * scale
  );
  ctx.stroke();

  // Inner curled terminal loop
  ctx.lineWidth = Math.max(1, 1.3 * scale);
  ctx.beginPath();
  ctx.moveTo(anchorX + direction * 54 * scale, y - 2 * scale);
  ctx.bezierCurveTo(
    anchorX + direction * 63 * scale,
    y - 7 * scale,
    anchorX + direction * 61 * scale,
    y - 16 * scale,
    anchorX + direction * 52 * scale,
    y - 13 * scale
  );
  ctx.stroke();

  // Tiny diamond accent near the inner start of the swirl
  const dotX = anchorX + direction * 6 * scale;
  const dotR = 2.1 * scale;
  ctx.beginPath();
  ctx.moveTo(dotX, y - dotR);
  ctx.lineTo(dotX + dotR, y);
  ctx.lineTo(dotX, y + dotR);
  ctx.lineTo(dotX - dotR, y);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/**
 * Draws the detailed 3D Metallic Gold Calligraphy Fountain Pen Nib pointing downward,
 * complete with sculpted collar bands, faceted 3D gold wings, breather hole,
 * central ink slit, engraved side filigree curves, and connecting golden flourish.
 */
function drawFountainPenNib(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  nibTipY: number,
  nibHeight: number
): void {
  const nibTopY = nibTipY - nibHeight;
  const collarBottomY = nibTopY + nibHeight * 0.14;
  const shoulderY = nibTopY + nibHeight * 0.43;
  const nibHalfW = nibHeight * 0.34;
  const collarHalfW = nibHalfW * 0.62;
  const breatherY = nibTopY + nibHeight * 0.51;
  const breatherR = Math.max(3, nibHeight * 0.056);

  ctx.save();

  // 1. Deep 3D ambient drop shadow under the entire nib silhouette
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.92)';
  ctx.shadowBlur = Math.max(12, nibHeight * 0.22);
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = Math.max(5, nibHeight * 0.07);
  ctx.fillStyle = '#1E1302';

  ctx.beginPath();
  ctx.moveTo(centerX - collarHalfW, collarBottomY);
  ctx.bezierCurveTo(
    centerX - nibHalfW * 0.92,
    nibTopY + nibHeight * 0.26,
    centerX - nibHalfW,
    shoulderY,
    centerX - nibHalfW * 0.86,
    nibTopY + nibHeight * 0.56
  );
  ctx.bezierCurveTo(
    centerX - nibHalfW * 0.58,
    nibTopY + nibHeight * 0.76,
    centerX - nibHalfW * 0.18,
    nibTopY + nibHeight * 0.9,
    centerX,
    nibTipY
  );
  ctx.bezierCurveTo(
    centerX + nibHalfW * 0.18,
    nibTopY + nibHeight * 0.9,
    centerX + nibHalfW * 0.58,
    nibTopY + nibHeight * 0.76,
    centerX + nibHalfW * 0.86,
    nibTopY + nibHeight * 0.56
  );
  ctx.bezierCurveTo(
    centerX + nibHalfW,
    shoulderY,
    centerX + nibHalfW * 0.92,
    nibTopY + nibHeight * 0.26,
    centerX + collarHalfW,
    collarBottomY
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 2. Left 3D Facet (bright sunlit gold bevel)
  const leftGrad = ctx.createLinearGradient(
    centerX - nibHalfW,
    nibTopY,
    centerX,
    nibTipY
  );
  leftGrad.addColorStop(0.0, '#FCF6BA');
  leftGrad.addColorStop(0.35, '#E4BE5E');
  leftGrad.addColorStop(0.75, '#BF953F');
  leftGrad.addColorStop(1.0, '#FCF6BA');

  ctx.fillStyle = leftGrad;
  ctx.beginPath();
  ctx.moveTo(centerX, collarBottomY);
  ctx.lineTo(centerX - collarHalfW, collarBottomY);
  ctx.bezierCurveTo(
    centerX - nibHalfW * 0.92,
    nibTopY + nibHeight * 0.26,
    centerX - nibHalfW,
    shoulderY,
    centerX - nibHalfW * 0.86,
    nibTopY + nibHeight * 0.56
  );
  ctx.bezierCurveTo(
    centerX - nibHalfW * 0.58,
    nibTopY + nibHeight * 0.76,
    centerX - nibHalfW * 0.18,
    nibTopY + nibHeight * 0.9,
    centerX,
    nibTipY
  );
  ctx.closePath();
  ctx.fill();

  // 3. Right 3D Facet (rich shaded metallic bronze-gold)
  const rightGrad = ctx.createLinearGradient(
    centerX,
    nibTopY,
    centerX + nibHalfW,
    nibTipY
  );
  rightGrad.addColorStop(0.0, '#BF953F');
  rightGrad.addColorStop(0.32, '#B38728');
  rightGrad.addColorStop(0.68, '#8E6212');
  rightGrad.addColorStop(1.0, '#AA771C');

  ctx.fillStyle = rightGrad;
  ctx.beginPath();
  ctx.moveTo(centerX, collarBottomY);
  ctx.lineTo(centerX + collarHalfW, collarBottomY);
  ctx.bezierCurveTo(
    centerX + nibHalfW * 0.92,
    nibTopY + nibHeight * 0.26,
    centerX + nibHalfW,
    shoulderY,
    centerX + nibHalfW * 0.86,
    nibTopY + nibHeight * 0.56
  );
  ctx.bezierCurveTo(
    centerX + nibHalfW * 0.58,
    nibTopY + nibHeight * 0.76,
    centerX + nibHalfW * 0.18,
    nibTopY + nibHeight * 0.9,
    centerX,
    nibTipY
  );
  ctx.closePath();
  ctx.fill();

  // 4. Outer metallic specular bevel rim around nib wings
  const rimGrad = ctx.createLinearGradient(
    centerX - nibHalfW,
    nibTopY,
    centerX + nibHalfW,
    nibTipY
  );
  rimGrad.addColorStop(0.0, '#FCF6BA');
  rimGrad.addColorStop(0.5, '#BF953F');
  rimGrad.addColorStop(1.0, '#FCF6BA');

  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = Math.max(1.2, nibHeight * 0.014);
  ctx.beginPath();
  ctx.moveTo(centerX - collarHalfW, collarBottomY);
  ctx.bezierCurveTo(
    centerX - nibHalfW * 0.92,
    nibTopY + nibHeight * 0.26,
    centerX - nibHalfW,
    shoulderY,
    centerX - nibHalfW * 0.86,
    nibTopY + nibHeight * 0.56
  );
  ctx.bezierCurveTo(
    centerX - nibHalfW * 0.58,
    nibTopY + nibHeight * 0.76,
    centerX - nibHalfW * 0.18,
    nibTopY + nibHeight * 0.9,
    centerX,
    nibTipY
  );
  ctx.bezierCurveTo(
    centerX + nibHalfW * 0.18,
    nibTopY + nibHeight * 0.9,
    centerX + nibHalfW * 0.58,
    nibTopY + nibHeight * 0.76,
    centerX + nibHalfW * 0.86,
    nibTopY + nibHeight * 0.56
  );
  ctx.bezierCurveTo(
    centerX + nibHalfW,
    shoulderY,
    centerX + nibHalfW * 0.92,
    nibTopY + nibHeight * 0.26,
    centerX + collarHalfW,
    collarBottomY
  );
  ctx.stroke();

  // 5. Sculpted metallic collar rings at the top of the nib
  const collarGrad = ctx.createLinearGradient(
    centerX - collarHalfW * 1.18,
    nibTopY,
    centerX + collarHalfW * 1.18,
    nibTopY
  );
  collarGrad.addColorStop(0.0, '#AA771C');
  collarGrad.addColorStop(0.28, '#FCF6BA');
  collarGrad.addColorStop(0.52, '#BF953F');
  collarGrad.addColorStop(0.76, '#FBF5B7');
  collarGrad.addColorStop(1.0, '#8A5D10');

  const bandHeight = nibHeight * 0.065;
  ctx.fillStyle = collarGrad;
  ctx.beginPath();
  ctx.roundRect(
    centerX - collarHalfW * 1.12,
    nibTopY + nibHeight * 0.075,
    collarHalfW * 2.24,
    bandHeight,
    bandHeight / 2
  );
  ctx.fill();

  ctx.beginPath();
  ctx.roundRect(
    centerX - collarHalfW * 0.96,
    nibTopY,
    collarHalfW * 1.92,
    bandHeight * 0.82,
    bandHeight / 2
  );
  ctx.fill();

  // 6. Delicate engraved filigree side curves inside both wings
  const drawWingEngraving = (dir: -1 | 1) => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(72, 46, 5, 0.72)';
    ctx.lineWidth = Math.max(1.1, nibHeight * 0.013);
    ctx.beginPath();
    ctx.moveTo(centerX + dir * collarHalfW * 0.55, collarBottomY + nibHeight * 0.05);
    ctx.bezierCurveTo(
      centerX + dir * nibHalfW * 0.72,
      nibTopY + nibHeight * 0.34,
      centerX + dir * nibHalfW * 0.74,
      nibTopY + nibHeight * 0.52,
      centerX + dir * nibHalfW * 0.34,
      nibTopY + nibHeight * 0.68
    );
    ctx.stroke();

    // Inner filigree curl
    ctx.lineWidth = Math.max(0.9, nibHeight * 0.01);
    ctx.beginPath();
    ctx.moveTo(centerX + dir * nibHalfW * 0.52, nibTopY + nibHeight * 0.41);
    ctx.bezierCurveTo(
      centerX + dir * nibHalfW * 0.66,
      nibTopY + nibHeight * 0.47,
      centerX + dir * nibHalfW * 0.54,
      nibTopY + nibHeight * 0.57,
      centerX + dir * nibHalfW * 0.36,
      nibTopY + nibHeight * 0.52
    );
    ctx.stroke();

    // Subtle specular highlight beside engraving
    ctx.strokeStyle = 'rgba(252, 246, 186, 0.45)';
    ctx.lineWidth = Math.max(0.8, nibHeight * 0.008);
    ctx.beginPath();
    ctx.moveTo(
      centerX + dir * collarHalfW * 0.52 - dir * 1.2,
      collarBottomY + nibHeight * 0.055
    );
    ctx.bezierCurveTo(
      centerX + dir * nibHalfW * 0.68 - dir * 1.2,
      nibTopY + nibHeight * 0.34,
      centerX + dir * nibHalfW * 0.7 - dir * 1.2,
      nibTopY + nibHeight * 0.52,
      centerX + dir * nibHalfW * 0.32 - dir * 1.2,
      nibTopY + nibHeight * 0.68
    );
    ctx.stroke();
    ctx.restore();
  };

  drawWingEngraving(-1);
  drawWingEngraving(1);

  // 7. Central ink slit running from breather hole to nib tip
  ctx.strokeStyle = '#070502';
  ctx.lineWidth = Math.max(1.5, nibHeight * 0.019);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(centerX, breatherY + breatherR * 0.75);
  ctx.lineTo(centerX, nibTipY - nibHeight * 0.03);
  ctx.stroke();

  // 8. Breather hole cutout with metallic inner rim
  ctx.fillStyle = '#050402';
  ctx.beginPath();
  ctx.arc(centerX, breatherY, breatherR, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#FCF6BA';
  ctx.lineWidth = Math.max(1, nibHeight * 0.012);
  ctx.beginPath();
  ctx.arc(centerX, breatherY, breatherR, 0, Math.PI * 2);
  ctx.stroke();

  // 9. Graceful golden flourish curve linking pen tip to "Malik"
  const flourishTopY = nibTipY + nibHeight * 0.03;
  const flourishBottomY = nibTipY + nibHeight * 0.17;
  const flourishGrad = ctx.createLinearGradient(
    centerX - nibHalfW * 1.1,
    flourishTopY,
    centerX + nibHalfW * 1.1,
    flourishBottomY
  );
  flourishGrad.addColorStop(0.0, '#BF953F');
  flourishGrad.addColorStop(0.5, '#FCF6BA');
  flourishGrad.addColorStop(1.0, '#AA771C');

  ctx.strokeStyle = flourishGrad;
  ctx.lineWidth = Math.max(1.4, nibHeight * 0.018);
  ctx.beginPath();
  ctx.moveTo(centerX, flourishTopY);
  ctx.bezierCurveTo(
    centerX - nibHalfW * 0.55,
    flourishTopY + nibHeight * 0.08,
    centerX + nibHalfW * 0.75,
    flourishTopY + nibHeight * 0.08,
    centerX + nibHalfW * 0.12,
    flourishBottomY
  );
  ctx.stroke();

  // Delicate secondary swoop from pen tip toward right
  ctx.lineWidth = Math.max(1, nibHeight * 0.012);
  ctx.beginPath();
  ctx.moveTo(centerX - nibHalfW * 0.95, flourishBottomY - nibHeight * 0.02);
  ctx.bezierCurveTo(
    centerX - nibHalfW * 0.35,
    flourishTopY + nibHeight * 0.02,
    centerX + nibHalfW * 0.35,
    flourishBottomY + nibHeight * 0.03,
    centerX + nibHalfW * 0.95,
    flourishBottomY - nibHeight * 0.03
  );
  ctx.stroke();

  ctx.restore();
}

/**
 * Renders the Top Center Brand Logo:
 * - Uses uploaded custom golden logo image if available.
 * - Otherwise renders the custom-drawn 3D Metallic Gold Calligraphy Fountain Pen Nib
 *   + "Malik WRITES" Emblem directly on the HTML5 Canvas.
 */
function drawTopBrandLogo(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  logoSize: number,
  customLogoImage: HTMLImageElement | null
): void {
  const centerX = width / 2;
  const centerY = height === 1920 ? height * 0.175 : height * 0.185;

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

  // Permanent Default Emblem: 3D Metallic Gold Fountain Pen Nib + "Malik WRITES"
  const effectiveLogoSize = height === 1080 ? Math.min(logoSize, 210) : logoSize;
  const scriptFontSize = Math.round(effectiveLogoSize * 0.72);
  const scale = effectiveLogoSize / 180;

  // Vertical layout anchored cleanly around centerY so it stays inside the gold frame
  const malikY = centerY + scriptFontSize * 0.36;
  const nibHeight = scriptFontSize * 0.92;
  const nibTipY = malikY - scriptFontSize * 0.45;
  const writesY = malikY + scriptFontSize * 0.47;

  // 1. Ornate 3D Metallic Gold Fountain Pen Nib + connecting flourish
  drawFountainPenNib(ctx, centerX, nibTipY, nibHeight);

  // 2. "Malik" in bold luxury 3D metallic gold cursive script
  ctx.save();
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `italic 700 ${scriptFontSize}px "Great Vibes", "Playfair Display", cursive`;

  const brandName = 'Malik';
  const metrics = ctx.measureText(brandName);
  const textW = Math.max(metrics.width, scriptFontSize * 2);

  // Deep 3D drop shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#1E1302';
  ctx.fillText(brandName, centerX, malikY + 5);
  ctx.restore();

  // Multi-layered 3D embossed bronze/gold extrusion
  const extrusionSteps = 5;
  const extrusionColors = ['#2B1B03', '#432A05', '#5C3C08', '#7A510E', '#966516'];
  for (let i = extrusionSteps; i >= 1; i--) {
    ctx.fillStyle = extrusionColors[extrusionSteps - i] ?? '#5C3C08';
    ctx.fillText(brandName, centerX + i * 0.85, malikY + i * 1.15);
  }

  // 5-stop metallic gold linear gradient face
  const malikGrad = ctx.createLinearGradient(
    centerX - textW * 0.45,
    malikY - scriptFontSize * 0.55,
    centerX + textW * 0.45,
    malikY + scriptFontSize * 0.55
  );
  malikGrad.addColorStop(0.0, '#BF953F');
  malikGrad.addColorStop(0.25, '#FCF6BA');
  malikGrad.addColorStop(0.5, '#B38728');
  malikGrad.addColorStop(0.75, '#FBF5B7');
  malikGrad.addColorStop(1.0, '#AA771C');

  ctx.fillStyle = malikGrad;
  ctx.fillText(brandName, centerX, malikY);

  // Subtle specular bevel highlight edge
  ctx.lineWidth = Math.max(0.9, scriptFontSize * 0.011);
  ctx.strokeStyle = 'rgba(255, 250, 220, 0.4)';
  ctx.strokeText(brandName, centerX, malikY);
  ctx.restore();

  // 3. "W R I T E S" in crisp spaced-out uppercase serif flanked by golden swirls
  ctx.save();
  ctx.direction = 'ltr';
  ctx.textBaseline = 'middle';

  const writesFontSize = Math.max(14, Math.round(scriptFontSize * 0.19));
  const writesSpacing = Math.round(writesFontSize * 0.48);
  ctx.font = `700 ${writesFontSize}px "Playfair Display", Georgia, serif`;

  const writesGrad = ctx.createLinearGradient(
    centerX - 110 * scale,
    writesY,
    centerX + 110 * scale,
    writesY
  );
  writesGrad.addColorStop(0.0, '#BF953F');
  writesGrad.addColorStop(0.32, '#FCF6BA');
  writesGrad.addColorStop(0.65, '#B38728');
  writesGrad.addColorStop(1.0, '#AA771C');

  ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = writesGrad;

  const writesTotalW = drawSpacedText(
    ctx,
    'WRITES',
    centerX,
    writesY,
    writesSpacing
  );

  const swirlGap = 14 * scale;
  drawOrnamentalSwirl(
    ctx,
    centerX - writesTotalW / 2 - swirlGap,
    writesY,
    -1,
    scale * 0.85,
    writesGrad
  );
  drawOrnamentalSwirl(
    ctx,
    centerX + writesTotalW / 2 + swirlGap,
    writesY,
    1,
    scale * 0.85,
    writesGrad
  );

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

  const handleY = height === 1920 ? height - 115 : height - 72;
  ctx.fillText('@malik.writes', width / 2, handleY);
  ctx.restore();
}

/**
 * Draws a sleek, minimalist metallic gold double-line border around the canvas:
 * - Outer crisp 2px border inset by 35px
 * - Secondary hair-thin 1px accent border at 50% opacity inset by 43px
 */
function drawGoldFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): void {
  ctx.save();

  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0.0, '#BF953F');
  grad.addColorStop(0.32, '#FCF6BA');
  grad.addColorStop(0.65, '#B38728');
  grad.addColorStop(1.0, '#AA771C');

  ctx.strokeStyle = grad;

  // Outer crisp 2px border inset by 35px
  const outerInset = 35;
  ctx.lineWidth = 2;
  ctx.globalAlpha = 1;
  ctx.strokeRect(
    outerInset,
    outerInset,
    width - outerInset * 2,
    height - outerInset * 2
  );

  // Inner ultra-thin 1px accent border at 50% opacity inset by 43px
  const innerInset = 43.5;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.5;
  ctx.strokeRect(
    innerInset,
    innerInset,
    width - innerInset * 2,
    height - innerInset * 2
  );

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

  // 3. Optional Luxury Thin Gold Double-Line Frame
  if (config.showGoldFrame !== false) {
    drawGoldFrame(ctx, width, height);
  }

  // 4. Top Center Golden 3D "Malik" Logo (or uploaded custom PNG)
  drawTopBrandLogo(ctx, width, height, config.logoSize, config.customLogoImage);

  // 5. Centered Two-Tone Gold & White Urdu Quote
  drawTwoToneQuote(
    ctx,
    width,
    height,
    config.quoteText,
    config.fontSize,
    config.fontFamily
  );

  // 6. Bottom Center @malik.writes Handle in #94a3b8
  drawBottomHandle(ctx, width, height);
}
