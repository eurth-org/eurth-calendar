/**
 * The printable year, drawn on a canvas.
 *
 * The PDF writer sets text in Helvetica, which has Western European letters and no others. A
 * calendar with names in another script (or with macrons) is drawn here instead, page by page,
 * with the device's own fonts, and each page goes into the PDF as a picture.
 *
 * Browser only: this is the one part of the printable year that needs a canvas.
 */
import type { Shape, VectorPage } from '../maker/pdf';

const FONT = 'system-ui, Arial, sans-serif';
const grey = (value: number): string => {
  const level = Math.round(Math.min(1, Math.max(0, value)) * 255);
  return `rgb(${level} ${level} ${level})`;
};
const fontOf = (size: number, bold: boolean): string => `${bold ? '700' : '400'} ${size}px ${FONT}`;

let measurer: CanvasRenderingContext2D | null = null;

/** How wide a text is in the device's own font, in points: what printYear needs to lay a page out for the canvas. */
export function measureText(text: string, size: number, bold = false): number {
  measurer ??= document.createElement('canvas').getContext('2d');
  if (measurer === null) return text.length * size * 0.55;
  measurer.font = fontOf(size, bold);
  return measurer.measureText(text).width;
}

function draw(context: CanvasRenderingContext2D, shape: Shape): void {
  switch (shape.kind) {
    case 'text':
      context.font = fontOf(shape.size, shape.bold ?? false);
      context.fillStyle = grey(shape.grey ?? 0);
      context.textAlign = shape.align ?? 'left';
      context.textBaseline = 'alphabetic';
      context.fillText(shape.text, shape.x, shape.y);
      return;
    case 'line':
      context.strokeStyle = grey(shape.grey ?? 0);
      context.lineWidth = shape.width;
      context.beginPath();
      context.moveTo(shape.x1, shape.y1);
      context.lineTo(shape.x2, shape.y2);
      context.stroke();
      return;
    case 'rect':
      if (shape.fill !== undefined) {
        context.fillStyle = grey(shape.fill);
        context.fillRect(shape.x, shape.y, shape.width, shape.height);
      }
      if (shape.stroke !== undefined) {
        context.strokeStyle = grey(shape.stroke);
        context.lineWidth = shape.strokeWidth ?? 0.5;
        context.strokeRect(shape.x, shape.y, shape.width, shape.height);
      }
      return;
    case 'circle':
      context.beginPath();
      context.arc(shape.x, shape.y, shape.radius, 0, 2 * Math.PI);
      if (shape.fill !== undefined) {
        context.fillStyle = grey(shape.fill);
        context.fill();
      }
      if (shape.stroke !== undefined) {
        context.strokeStyle = grey(shape.stroke);
        context.lineWidth = shape.strokeWidth ?? 0.5;
        context.stroke();
      }
      return;
    case 'moon': {
      context.lineWidth = Math.max(0.3, shape.radius / 6);
      context.strokeStyle = grey(0);
      context.beginPath();
      context.arc(shape.x, shape.y, shape.radius, 0, 2 * Math.PI);
      context.fillStyle = grey(shape.phase === 'new' ? 0 : 1);
      context.fill();
      context.stroke();
      if (shape.phase === 'first-quarter' || shape.phase === 'last-quarter') {
        // The dark half: on the left at the first quarter.
        context.beginPath();
        context.arc(shape.x, shape.y, shape.radius, Math.PI / 2, (3 * Math.PI) / 2, shape.phase === 'last-quarter');
        context.closePath();
        context.fillStyle = grey(0);
        context.fill();
      }
    }
  }
}

/**
 * A page of shapes as a JPEG, at a number of pixels to the point (2.5 is 180 dots to the inch:
 * sharp in print, and a few hundred kilobytes a page).
 */
export async function pageToJpeg(page: VectorPage, scale = 2.5): Promise<{ jpeg: Uint8Array; pixelWidth: number; pixelHeight: number }> {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(page.width * scale);
  canvas.height = Math.round(page.height * scale);
  const context = canvas.getContext('2d');
  if (context === null) throw new Error('This browser cannot draw the page.');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.scale(canvas.width / page.width, canvas.height / page.height);
  for (const shape of page.shapes) draw(context, shape);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
  if (blob === null) throw new Error('This browser cannot make the picture.');
  return { jpeg: new Uint8Array(await blob.arrayBuffer()), pixelWidth: canvas.width, pixelHeight: canvas.height };
}
