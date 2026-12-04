// Мини-генератор PDF без библиотек: каждый лист SVG растрируется в JPEG
// и кладётся на страницу A4 альбомной ориентации. Работает офлайн, ничего не отправляет.

const DPI = 170;
const PX_W = Math.round((297 / 25.4) * DPI), PX_H = Math.round((210 / 25.4) * DPI);

function loadSvg(svg) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const img = new Image();
    img.onload = () => { res(img); setTimeout(() => URL.revokeObjectURL(url), 1000); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('svg')); };
    img.src = url;
  });
}

// SVG-лист → байты JPEG
export async function sheetToJpeg(svg, w = PX_W, h = PX_H, q = 0.8) {
  const img = await loadSvg(svg.replace(/width="297mm" height="210mm"/, `width="${w}" height="${h}"`));
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, w, h);
  g.drawImage(img, 0, 0, w, h);
  const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', q));
  return { bytes: new Uint8Array(await blob.arrayBuffer()), w, h };
}

// Сборка PDF из JPEG-страниц
export function jpegsToPdf(pages, title = 'Документация') {
  const enc = new TextEncoder();
  const chunks = [];
  let len = 0;
  const offs = [];
  const put = d => { const b = typeof d === 'string' ? enc.encode(d) : d; chunks.push(b); len += b.length; };
  const obj = (n, body) => { offs[n] = len; put(`${n} 0 obj\n`); body(); put('\nendobj\n'); };
  const PW = 841.89, PH = 595.28; // A4 альбом, пункты
  const N = pages.length;
  // 1 — каталог, 2 — дерево страниц, 3 — инфо; далее по 3 объекта на страницу
  put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  obj(1, () => put('<< /Type /Catalog /Pages 2 0 R >>'));
  const kids = pages.map((_, i) => `${4 + i * 3} 0 R`).join(' ');
  obj(2, () => put(`<< /Type /Pages /Kids [${kids}] /Count ${N} >>`));
  const hex = [...title].map(c => c.charCodeAt(0).toString(16).padStart(4, '0')).join('');
  obj(3, () => put(`<< /Title <FEFF${hex}> /Producer (Kitchen 3D) >>`));
  pages.forEach((p, i) => {
    const pg = 4 + i * 3, ct = pg + 1, im = pg + 2;
    obj(pg, () => put(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im${i} ${im} 0 R >> >> /Contents ${ct} 0 R >>`));
    const stream = `q ${PW} 0 0 ${PH} 0 0 cm /Im${i} Do Q`;
    obj(ct, () => { put(`<< /Length ${stream.length} >>\nstream\n`); put(stream); put('\nendstream'); });
    obj(im, () => {
      put(`<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.bytes.length} >>\nstream\n`);
      put(p.bytes);
      put('\nendstream');
    });
  });
  const xref = len;
  const total = 4 + N * 3;
  let x = `xref\n0 ${total}\n0000000000 65535 f \n`;
  for (let i = 1; i < total; i++) x += `${String(offs[i]).padStart(10, '0')} 00000 n \n`;
  put(x);
  put(`trailer\n<< /Size ${total} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(chunks, { type: 'application/pdf' });
}

export async function sheetsToPdf(sheets, title, onProgress) {
  const pages = [];
  for (let i = 0; i < sheets.length; i++) {
    pages.push(await sheetToJpeg(sheets[i].svg));
    onProgress?.(i + 1, sheets.length);
  }
  return jpegsToPdf(pages, title);
}
