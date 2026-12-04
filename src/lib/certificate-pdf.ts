// =============================================================================
// The certificate as a PDF (A4 landscape), drawn with pdf-lib and the
// standard PDF fonts, so nothing is downloaded or embedded.
// =============================================================================

import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { certificateWords, type CertificateText } from '@/lib/certificates';

const NAVY = rgb(0.039, 0.098, 0.161);
const GOLD = rgb(0.831, 0.686, 0.216);
const GREY = rgb(0.35, 0.38, 0.42);

// Letters the standard fonts lack, with a close Latin spelling.
const FALLBACK: Record<string, string> = { Ł: 'L', ł: 'l', Đ: 'D', đ: 'd', ı: 'i', Ħ: 'H', ħ: 'h', Ŧ: 'T', ŧ: 't', ' ': ' ', ' ': ' ' };

/** Keeps the text printable with a standard font: accents stay when the font has them. */
export function printable(font: PDFFont, text: string): string {
  const supported = new Set(font.getCharacterSet());
  let out = '';
  for (const ch of text) {
    if (supported.has(ch.codePointAt(0)!)) out += ch;
    else if (FALLBACK[ch]) out += FALLBACK[ch];
    else {
      const plain = ch.normalize('NFD').replace(/[̀-ͯ]/g, '');
      out += [...plain].every((c) => supported.has(c.codePointAt(0)!)) ? plain : '';
    }
  }
  return out.replace(/\s+/g, ' ').trim();
}

function centered(page: PDFPage, text: string, font: PDFFont, size: number, y: number, color = NAVY, maxWidth = 700) {
  let s = size;
  while (s > 10 && font.widthOfTextAtSize(text, s) > maxWidth) s -= 1;
  const w = font.widthOfTextAtSize(text, s);
  page.drawText(text, { x: (page.getWidth() - w) / 2, y, size: s, font, color });
  return s;
}

function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

export async function buildCertificatePdf(c: CertificateText, lang: 'en' | 'fr', verifyUrl: string): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([841.89, 595.28]);
  const [sans, sansBold, serifBold, serifItalic] = await Promise.all([
    doc.embedFont(StandardFonts.Helvetica),
    doc.embedFont(StandardFonts.HelveticaBold),
    doc.embedFont(StandardFonts.TimesRomanBold),
    doc.embedFont(StandardFonts.TimesRomanBoldItalic),
  ]);
  const w = certificateWords(c, lang);
  const W = page.getWidth();
  const H = page.getHeight();

  // Frame
  page.drawRectangle({ x: 22, y: 22, width: W - 44, height: H - 44, borderColor: NAVY, borderWidth: 2.5 });
  page.drawRectangle({ x: 32, y: 32, width: W - 64, height: H - 64, borderColor: GOLD, borderWidth: 0.8 });
  page.drawSvgPath('M 0 -8 L 8 0 L 0 8 L -8 0 Z', { x: W / 2, y: H - 66, color: GOLD });

  // Header
  centered(page, 'QUANTA FOUNDRY', sansBold, 15, H - 100, NAVY);
  if (w.subtitle) centered(page, printable(sansBold, w.subtitle.toUpperCase()), sansBold, 11, H - 118, GOLD);

  // Title, name, text
  centered(page, printable(serifBold, w.title), serifBold, 34, H - 175, NAVY);
  centered(page, printable(sans, w.intro), sans, 13, H - 220, GREY);
  const name = printable(serifItalic, c.name) || '—';
  centered(page, name, serifItalic, 38, H - 275, NAVY, 640);
  page.drawLine({ start: { x: W / 2 - 180, y: H - 290 }, end: { x: W / 2 + 180, y: H - 290 }, thickness: 0.8, color: GOLD });
  let y = H - 325;
  for (const line of wrap(printable(sans, w.body), sans, 14, 600)) {
    centered(page, line, sans, 14, y, NAVY);
    y -= 20;
  }
  if (w.awards) centered(page, printable(sansBold, w.awards), sansBold, 14, y - 8, GOLD);

  // Date and signature lines
  const footY = 118;
  page.drawLine({ start: { x: 110, y: footY }, end: { x: 330, y: footY }, thickness: 0.6, color: GREY });
  page.drawText(printable(sans, w.issued), { x: 110, y: footY - 16, size: 11, font: sans, color: NAVY });
  if (w.issuer) {
    page.drawLine({ start: { x: W - 330, y: footY }, end: { x: W - 110, y: footY }, thickness: 0.6, color: GREY });
    const issuer = printable(sans, w.issuer);
    let s = 11;
    while (s > 8 && sans.widthOfTextAtSize(issuer, s) > 220) s -= 0.5;
    page.drawText(issuer, { x: W - 110 - sans.widthOfTextAtSize(issuer, s), y: footY - 16, size: s, font: sans, color: NAVY });
  }

  // Verification
  centered(page, printable(sans, `${w.verify} ${verifyUrl.replace(/^https?:\/\//, '')}`), sans, 9, 58, GREY);
  centered(page, c.code, sansBold, 9, 46, GREY);

  doc.setTitle(`${w.title} · ${c.name}`);
  doc.setAuthor('Quanta Foundry');
  doc.setCreator('Quanta Foundry · Workspace Q');
  doc.setProducer('Quanta Foundry');
  doc.setCreationDate(c.issuedAt);
  return doc.save();
}
