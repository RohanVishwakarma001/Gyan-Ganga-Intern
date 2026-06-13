import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

/* Pixel-shaped branded PDFs with pdf-lib (no headless Chromium needed).
   Returns a Buffer; callers upload it via the storage service. */

const PURPLE = rgb(0.43, 0.16, 0.85);
const BLUE = rgb(0.15, 0.39, 0.92);
const INK = rgb(0.12, 0.16, 0.25);
const GREY = rgb(0.45, 0.5, 0.6);

function wrap(text, font, size, maxWidth) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (font.widthOfTextAtSize(test, size) > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

async function baseDoc() {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595, 842]); // A4
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const { width, height } = page.getSize();

  // header band
  page.drawRectangle({ x: 0, y: height - 110, width, height: 110, color: PURPLE });
  page.drawText('GYAN GANGA', { x: 48, y: height - 60, size: 26, font: bold, color: rgb(1, 1, 1) });
  page.drawText('Internship & Career Platform', {
    x: 48,
    y: height - 84,
    size: 11,
    font,
    color: rgb(0.86, 0.9, 1),
  });
  // footer accent
  page.drawRectangle({ x: 0, y: 0, width, height: 8, color: BLUE });
  return { doc, page, font, bold, width, height };
}

export async function buildOfferLetter({ name, planName, durationMonths, quota, date, refId }) {
  const { doc, page, font, bold, width, height } = await baseDoc();
  let y = height - 160;
  const left = 48;
  const maxW = width - 96;

  page.drawText('OFFER OF INTERNSHIP', { x: left, y, size: 20, font: bold, color: INK });
  y -= 14;
  page.drawText(`Ref: ${refId}   ·   ${date}`, { x: left, y: y - 6, size: 10, font, color: GREY });
  y -= 44;

  const body = [
    `Dear ${name},`,
    '',
    `We are delighted to offer you a position in the GYAN GANGA ${planName} internship program. ` +
      `This is a ${durationMonths}-month, project-based internship during which you may apply to and work ` +
      `on up to ${quota} curated project${quota > 1 ? 's' : ''} from our catalogue.`,
    '',
    'Your enrolment is confirmed and your payment has been verified. You now have full access to the ' +
      'project catalogue, the application pipeline, and our Resume & LinkedIn optimization tools.',
    '',
    'We look forward to your contributions and to issuing your verifiable completion certificate at the ' +
      'end of a successful internship.',
    '',
    'Warm regards,',
    'Team GYAN GANGA',
  ];

  for (const para of body) {
    if (para === '') {
      y -= 12;
      continue;
    }
    for (const line of wrap(para, font, 12, maxW)) {
      page.drawText(line, { x: left, y, size: 12, font, color: INK });
      y -= 18;
    }
  }

  return Buffer.from(await doc.save());
}

export async function buildCertificate({ name, projectTitle, durationMonths, date, certId, verifyUrl }) {
  const { doc, page, font, bold, width, height } = await baseDoc();
  const center = (text, y, size, f, color) => {
    const w = f.widthOfTextAtSize(text, size);
    page.drawText(text, { x: (width - w) / 2, y, size, font: f, color });
  };

  // decorative border
  page.drawRectangle({
    x: 32,
    y: 32,
    width: width - 64,
    height: height - 150,
    borderColor: PURPLE,
    borderWidth: 2,
  });

  let y = height - 220;
  center('CERTIFICATE OF COMPLETION', y, 24, bold, INK);
  y -= 50;
  center('This certifies that', y, 12, font, GREY);
  y -= 40;
  center(name, y, 30, bold, PURPLE);
  y -= 46;
  center('has successfully completed the GYAN GANGA internship program', y, 12, font, INK);
  y -= 22;
  if (projectTitle) {
    center(`on the project "${projectTitle}"`, y, 12, font, INK);
    y -= 22;
  }
  center(`(${durationMonths}-month track) — issued ${date}.`, y, 12, font, INK);

  y -= 70;
  center(`Certificate ID: ${certId}`, y, 10, font, GREY);
  y -= 16;
  center(`Verify authenticity at ${verifyUrl}`, y, 10, font, BLUE);

  return Buffer.from(await doc.save());
}
