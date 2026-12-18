import { CardData } from '../types';
import { Theme } from '../themes';

interface PosterOptions {
  source: HTMLCanvasElement;
  card: CardData;
  theme: Theme;
  date?: Date;
}

const SERIF = '"Cormorant Garamond", "Baskerville", "Palatino Linotype", Georgia, "Songti SC", "STSong", "SimSun", serif';

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  const paragraphs = text.split(/\r?\n/);
  for (const paragraph of paragraphs) {
    if (!paragraph.trim()) {
      if (lines.length > 0) lines.push('');
      continue;
    }
    let line = '';
    for (const char of Array.from(paragraph)) {
      const candidate = line + char;
      if (line && ctx.measureText(candidate).width > maxWidth) {
        lines.push(line);
        line = char;
      } else {
        line = candidate;
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

function drawCorner(ctx: CanvasRenderingContext2D, x: number, y: number, sx: number, sy: number, color: string): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y + sy * 34);
  ctx.lineTo(x, y);
  ctx.lineTo(x + sx * 34, y);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x + sx * 11, y + sy * 11, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export async function downloadPoster({ source, card, theme, date = new Date() }: PosterOptions): Promise<void> {
  const W = 1200;
  const H = 1500;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('无法创建海报画布');

  const accent = theme.cssVars['--accent'];
  const accentSoft = theme.cssVars['--accent-soft'];
  const accentRgb = theme.cssVars['--accent-rgb'];
  const bgDeep = theme.cssVars['--bg-deep'];

  // Base
  ctx.fillStyle = bgDeep;
  ctx.fillRect(0, 0, W, H);

  // Scene snapshot: blurred ambient backdrop + crisp cover crop
  const sw = source.width;
  const sh = source.height;
  const scale = Math.max(W / sw, H / sh);
  const dw = sw * scale;
  const dh = sh * scale;
  const dx = (W - dw) / 2;
  const verticalCrop = dh - H;
  const dy = verticalCrop > 0 ? -verticalCrop * (dh > H * 1.25 ? 0.32 : 0.5) : 0;

  ctx.save();
  ctx.filter = 'blur(28px) brightness(0.5) saturate(1.1)';
  ctx.drawImage(source, dx - 40, dy - 40, dw + 80, dh + 80);
  ctx.restore();

  ctx.drawImage(source, dx, dy, dw, dh);

  // Top & bottom cinematic gradients so typography stays legible
  const topGrad = ctx.createLinearGradient(0, 0, 0, 420);
  topGrad.addColorStop(0, 'rgba(1, 5, 3, 0.86)');
  topGrad.addColorStop(1, 'rgba(1, 5, 3, 0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, W, 420);

  const bottomGrad = ctx.createLinearGradient(0, 700, 0, H);
  bottomGrad.addColorStop(0, 'rgba(1, 5, 3, 0)');
  bottomGrad.addColorStop(0.36, 'rgba(1, 5, 3, 0.7)');
  bottomGrad.addColorStop(0.68, 'rgba(1, 5, 3, 0.93)');
  bottomGrad.addColorStop(1, 'rgba(1, 5, 3, 0.985)');
  ctx.fillStyle = bottomGrad;
  ctx.fillRect(0, 700, W, H - 700);

  const vignette = ctx.createRadialGradient(W / 2, H * 0.4, H * 0.22, W / 2, H * 0.48, H * 0.72);
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(0, 0, 0, 0.52)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);

  // Double gold frame + corner details
  ctx.strokeStyle = `rgba(${accentRgb}, 0.62)`;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(34, 34, W - 68, H - 68);
  ctx.strokeStyle = `rgba(${accentRgb}, 0.26)`;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(48, 48, W - 96, H - 96);

  drawCorner(ctx, 48, 48, 1, 1, accent);
  drawCorner(ctx, W - 48, 48, -1, 1, accent);
  drawCorner(ctx, 48, H - 48, 1, -1, accent);
  drawCorner(ctx, W - 48, H - 48, -1, -1, accent);

  const year = date.getFullYear();
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const dateLabel = `${year}.${pad2(date.getMonth() + 1)}.${pad2(date.getDate())}`;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // Header
  ctx.save();
  (ctx as unknown as { letterSpacing?: string }).letterSpacing = '9px';
  ctx.font = `500 19px ${SERIF}`;
  ctx.fillStyle = `rgba(${accentRgb}, 0.9)`;
  ctx.fillText(`THE STARRY CHRISTMAS  ·  ${year}`, W / 2 + 4, 112);
  ctx.restore();

  ctx.font = `400 26px ${SERIF}`;
  ctx.fillStyle = `rgba(${accentRgb}, 0.85)`;
  ctx.fillText('✦', W / 2, 76);

  // Main title
  const titleGradient = ctx.createLinearGradient(180, 0, W - 180, 0);
  titleGradient.addColorStop(0, accentSoft);
  titleGradient.addColorStop(0.36, accent);
  titleGradient.addColorStop(0.56, '#fff8e8');
  titleGradient.addColorStop(0.8, accentSoft);
  titleGradient.addColorStop(1, accent);

  ctx.save();
  ctx.font = `italic 500 104px ${SERIF}`;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = titleGradient;
  ctx.fillText('Merry Christmas', W / 2, 1124);
  ctx.restore();

  // Chinese greeting
  ctx.save();
  (ctx as unknown as { letterSpacing?: string }).letterSpacing = '10px';
  ctx.font = `500 26px ${SERIF}`;
  ctx.fillStyle = accentSoft;
  ctx.fillText('圣 诞 快 乐', W / 2 + 5, 1178);
  ctx.restore();

  // Recipient
  ctx.font = `500 32px ${SERIF}`;
  ctx.fillStyle = 'rgba(255, 250, 240, 0.95)';
  ctx.fillText(`致  ${card.recipient || '亲爱的你'}`, W / 2, 1232);

  // Message
  ctx.fillStyle = 'rgba(255, 250, 240, 0.82)';
  let messageFontSize = 26;
  let messageLineHeight = 40;
  let maxMessageWidth = 860;
  ctx.font = `400 ${messageFontSize}px ${SERIF}`;
  let lines = wrapText(ctx, card.message || '愿今夜的星光，落在你的眉间与心上。', maxMessageWidth);

  if (lines.length > 3) {
    messageFontSize = 22;
    messageLineHeight = 34;
    maxMessageWidth = 920;
    ctx.font = `400 ${messageFontSize}px ${SERIF}`;
    lines = wrapText(ctx, card.message || '', maxMessageWidth);
  }
  const limitedLines = lines.slice(0, 4);
  let y = 1282;
  for (const line of limitedLines) {
    ctx.fillText(line, W / 2, y);
    y += messageLineHeight;
  }

  // Divider + signature
  const dividerY = Math.min(H - 102, y + 10);
  ctx.strokeStyle = `rgba(${accentRgb}, 0.45)`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 70, dividerY);
  ctx.lineTo(W / 2 - 14, dividerY);
  ctx.moveTo(W / 2 + 14, dividerY);
  ctx.lineTo(W / 2 + 70, dividerY);
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.font = `400 14px ${SERIF}`;
  ctx.fillText('✦', W / 2, dividerY + 5);

  ctx.fillStyle = `rgba(${accentRgb}, 0.9)`;
  ctx.font = `400 24px ${SERIF}`;
  ctx.fillText(`——  ${card.sender || '一位想念你的人'}   ·   ${dateLabel}`, W / 2, Math.min(H - 58, dividerY + 46));

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result);
      else reject(new Error('海报导出失败'));
    }, 'image/png');
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `starry-christmas-${year}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2500);
}
