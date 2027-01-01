// ขอบเข้าเล่มของเอกสาร ปพ.5 / ปพ.6 ใช้กับทุกหน้าต่างพิมพ์ที่เปิดจากเมนูนี้
// แนวตั้ง: ซ้าย (สันเล่ม) 2.5 ซม. ขวา 1.5 ซม. / แนวนอน: สันเล่มอยู่ด้านบน 2 ซม.
const PORTRAIT = '10mm 15mm 10mm 25mm';
const LANDSCAPE = '20mm 10mm 10mm 10mm';

let enabled = false;
export const setBindingMargins = (on: boolean) => { enabled = on; };
export const bindingMarginsOn = () => enabled;

export const applyBindingMargins = (doc: Document) => {
  let hasPage = false;
  const visit = (rules: CSSRuleList) => {
    Array.from(rules).forEach((rule: any) => {
      if (rule.cssText.startsWith('@page')) {
        hasPage = true;
        rule.style.setProperty('margin', /landscape/i.test(rule.cssText) ? LANDSCAPE : PORTRAIT, 'important');
      } else if (rule.cssRules) {
        visit(rule.cssRules);
      }
    });
  };
  Array.from(doc.styleSheets).forEach(sheet => {
    try { visit(sheet.cssRules); } catch { /* stylesheet ข้ามโดเมน อ่านไม่ได้ */ }
  });
  // ขอบใน body ของแต่ละแบบฟอร์มจะบวกทับขอบกระดาษ จึงตัดออก
  const style = doc.createElement('style');
  style.textContent = '@media print { html body { margin: 0 !important; padding: 0 !important; } }'
    // แบบฟอร์มที่ไม่ได้กำหนดกระดาษไว้เลย ใช้แนวตั้ง
    + (hasPage ? '' : ` @page { size: A4 portrait; margin: ${PORTRAIT}; }`);
  (doc.head || doc.documentElement).appendChild(style);
};
