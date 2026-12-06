import sharp from 'sharp';
import { PDFDocument } from 'pdf-lib';
import { Document, Packer, Paragraph, ImageRun, AlignmentType } from 'docx';
import PptxGenJS from 'pptxgenjs';
import path from 'path';

export const MAX_FILE_SIZE = 69 * 1024 * 1024; // 69 MB

export const ALLOWED = new Set([
  'pdf', 'png', 'jpeg', 'jpg', 'word', 'docx', 'webp', 'gif', 'pptx', 'ppt',
]);

export function baseName(name) {
  return path.parse(name || 'image').name.replace(/[^\w\- ]+/g, '_') || 'image';
}

async function toPng(buffer) {
  return sharp(buffer, { animated: false }).rotate().png().toBuffer();
}

export async function convertImage(buffer, format) {
  const img = sharp(buffer, { animated: false }).rotate();

  switch (format) {
    case 'png':
      return { data: await img.png().toBuffer(), ext: 'png', mime: 'image/png' };

    case 'jpeg':
    case 'jpg':
      return {
        data: await img.flatten({ background: '#ffffff' }).jpeg({ quality: 92 }).toBuffer(),
        ext: 'jpg',
        mime: 'image/jpeg',
      };

    case 'webp':
      return { data: await img.webp({ quality: 90 }).toBuffer(), ext: 'webp', mime: 'image/webp' };

    case 'gif':
      return { data: await img.gif().toBuffer(), ext: 'gif', mime: 'image/gif' };

    case 'pdf': {
      const png = await toPng(buffer);
      const meta = await sharp(png).metadata();
      const pdf = await PDFDocument.create();
      const embedded = await pdf.embedPng(png);
      const page = pdf.addPage([meta.width, meta.height]);
      page.drawImage(embedded, { x: 0, y: 0, width: meta.width, height: meta.height });
      return { data: Buffer.from(await pdf.save()), ext: 'pdf', mime: 'application/pdf' };
    }

    case 'word':
    case 'docx': {
      const png = await toPng(buffer);
      const meta = await sharp(png).metadata();
      const maxWidth = 600;
      const scale = meta.width > maxWidth ? maxWidth / meta.width : 1;
      const doc = new Document({
        sections: [{
          properties: {},
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new ImageRun({
                  type: 'png',
                  data: png,
                  transformation: {
                    width: Math.round(meta.width * scale),
                    height: Math.round(meta.height * scale),
                  },
                }),
              ],
            }),
          ],
        }],
      });
      return {
        data: await Packer.toBuffer(doc),
        ext: 'docx',
        mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      };
    }

    case 'pptx':
    case 'ppt': {
      // Legacy .ppt cannot be written by these libraries, so PPT returns a .pptx file.
      const png = await toPng(buffer);
      const meta = await sharp(png).metadata();
      const pptx = new PptxGenJS();
      pptx.layout = 'LAYOUT_16x9';
      const slide = pptx.addSlide();
      const slideW = 10;
      const slideH = 5.625;
      const ratio = meta.width / meta.height;
      let w = slideW - 0.5;
      let h = w / ratio;
      if (h > slideH - 0.5) {
        h = slideH - 0.5;
        w = h * ratio;
      }
      slide.addImage({
        data: 'image/png;base64,' + png.toString('base64'),
        x: (slideW - w) / 2,
        y: (slideH - h) / 2,
        w,
        h,
      });
      const out = await pptx.write({ outputType: 'nodebuffer' });
      return {
        data: out,
        ext: 'pptx',
        mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      };
    }

    default:
      throw new Error(`Unsupported format: ${format}`);
  }
}
