// ทุกการพิมพ์ในระบบใช้ TH Sarabun PSK ที่ฝังไว้ใน public/fonts (ไม่พึ่งฟอนต์ในเครื่อง)
// เปลี่ยนเฉพาะชนิดฟอนต์ ขนาดตัวอักษรยังเป็นของแต่ละแบบฟอร์ม
import { applyBindingMargins, bindingMarginsOn } from '@/utils/bindingMargin';
const FAMILY = 'DMSCPrintPSK';
const STYLE_ID = 'dmsc-print-font';
// หน้าต่างพิมพ์บางอันคัดลอก style จากหน้าหลักไปด้วย จึงต้องใช้ id คนละตัว

type Weight = 'Regular' | 'Bold';

// เก็บไฟล์ฟอนต์ไว้ในหน่วยความจำตั้งแต่เปิดเว็บ หน้าต่างพิมพ์จะได้ใช้ได้ทันที ไม่ต้องรอดาวน์โหลดใหม่
const embedded: Partial<Record<Weight, string>> = {};
const url = (weight: Weight) =>
  embedded[weight] ?? `${window.location.origin}/fonts/THSarabunPSK-${weight}.ttf`;

const preload = async (weight: Weight) => {
  const res = await fetch(url(weight));
  if (!res.ok) throw new Error(`โหลดฟอนต์ไม่สำเร็จ: ${weight}`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  embedded[weight] = `data:font/ttf;base64,${btoa(binary)}`;
};

const buildCss = (printOnly: boolean) => {
  const faces = `
@font-face { font-family: '${FAMILY}'; font-weight: 100 500; font-display: block; src: url('${url('Regular')}') format('truetype'); }
@font-face { font-family: '${FAMILY}'; font-weight: 600 900; font-display: block; src: url('${url('Bold')}') format('truetype'); }`;
  // :not(#_) เพิ่มน้ำหนัก selector ให้ชนะกฎฟอนต์เดิมของแต่ละแบบฟอร์ม
  const rule = `html:not(#_), html:not(#_) *, html:not(#_) *::before, html:not(#_) *::after { font-family: '${FAMILY}', sans-serif !important; }`;
  return printOnly ? `${faces}\n@media print { ${rule} }` : `${faces}\n${rule}`;
};

const loadFonts = (doc: Document) =>
  Promise.all([
    doc.fonts.load(`16px ${FAMILY}`, 'กA1'),
    doc.fonts.load(`bold 16px ${FAMILY}`, 'กA1'),
  ]).catch(() => undefined);

const inject = (doc: Document, printOnly: boolean) => {
  const id = printOnly ? STYLE_ID : `${STYLE_ID}-popup`;
  if (doc.getElementById(id)) return;
  const style = doc.createElement('style');
  style.id = id;
  style.textContent = buildCss(printOnly);
  (doc.head || doc.documentElement).appendChild(style);
  if (doc.fonts) void loadFonts(doc);
};

// บนมือถือ/แท็บเล็ต เหตุการณ์ afterprint อาจมาก่อนพิมพ์เสร็จ จึงปิดหน้าต่างเองเฉพาะบนคอมพิวเตอร์
const isMobile = () =>
  /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
  (/Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

// หน้าต่างพิมพ์ที่เปิดใหม่ไม่ได้รับ CSS จากหน้าหลัก จึงต้องใส่ฟอนต์ให้เอง
const preparePopup = (win: Window) => {
  // จำค่าตอนเปิดหน้าต่าง เผื่อผู้ใช้เปลี่ยนเมนูก่อนกล่องพิมพ์ขึ้น
  const binding = bindingMarginsOn();
  let bound = false;
  const doc = win.document;
  const nativeClose = doc.close.bind(doc);
  const nativePrint = win.print.bind(win);
  const nativeWinClose = win.close.bind(win);
  let waiting = false;
  let closeRequested = false;

  doc.close = () => {
    nativeClose();
    inject(win.document, false);
  };

  // รอฟอนต์โหลดเสร็จก่อนสั่งพิมพ์ (ไม่เกิน 5 วินาที)
  win.print = () => {
    inject(win.document, false);
    if (waiting) return;
    waiting = true;
    const timeout = new Promise((resolve) => setTimeout(resolve, 5000));
    void Promise.race([loadFonts(win.document), timeout]).then(() => {
      waiting = false;
      // พิมพ์เสร็จหรือกดยกเลิก ให้ปิดหน้าต่างเอง จะได้ไม่ค้างไว้ให้ไล่ปิด
      // (ต้องผูกตรงนี้ เพราะ document.write จะล้าง listener ที่ผูกไว้ก่อนหน้า)
      if (!isMobile()) {
        win.addEventListener('afterprint', () => setTimeout(nativeWinClose, 200), { once: true });
      }
      if (binding && !bound) { applyBindingMargins(win.document); bound = true; }
      nativePrint();
      if (closeRequested) nativeWinClose();
    });
  };

  // บางหน้าสั่ง close() ต่อจาก print() ทันที ต้องรอให้พิมพ์ก่อน
  win.close = () => {
    if (waiting) closeRequested = true;
    else nativeWinClose();
  };
};

export const installPrintFont = () => {
  inject(document, true);
  Promise.all([preload('Regular'), preload('Bold')])
    .then(() => {
      const style = document.getElementById(STYLE_ID);
      if (style) style.textContent = buildCss(true);
    })
    .catch((error) => console.error(error));

  const nativeOpen = window.open.bind(window);
  window.open = (url?: string | URL, target?: string, features?: string) => {
    const win = nativeOpen(url, target, features);
    if (win && !url) preparePopup(win);
    return win;
  };
};
