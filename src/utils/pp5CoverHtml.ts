// หน้าปก ปพ.5 ใช้ร่วมกันทั้งเมนู "หน้าปก ปพ.5" และศูนย์พิมพ์
import { EMBLEM } from '@/utils/emblem';

export interface PP5CoverInfo {
  documentName?: string;
  grade: string; year: string;
  total: number; male: number; female: number;
  teachers: string[];
  schoolName: string; subDistrict: string; district: string; province: string; area: string;
  academicHead: string; director: string; directorPosition?: string;
}

const esc = (v: unknown) => String(v ?? '').replace(/[&<>"]/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));
const DOTS = '.......................................';

export const pp5CoverHtml = (c: PP5CoverInfo): string => {
  const title = esc(c.documentName || 'แบบบันทึกผลการเรียนประจำรายวิชา (ปพ.5)').replace(/\s*(\(ปพ\.5\))/, '<br/>$1');
  const area = /^(สพ|สำนักงาน)/.test(c.area) ? c.area : `สพป.${c.area}`;
  const teachers = c.teachers.filter(Boolean);
  const sign = (name: string, role: string) =>
    `<div>ลงชื่อ<br/><span class="p5c-dots">${DOTS}</span><br/>( ${esc(name) || DOTS} )<br/>${esc(role)}</div>`;
  return `
  <div class="p5c">
    <div class="p5c-tag">ปพ.5</div>
    <img class="p5c-logo" src="${EMBLEM}" alt="" />
    <div class="p5c-title">${title}</div>
    <div class="p5c-level">ระดับประถมศึกษา</div>
    <div class="p5c-class">ชั้นประถมศึกษาปีที่ ${esc(c.grade.replace('ป.', ''))}<span></span>ปีการศึกษา ${esc(c.year)}</div>
    <table class="p5c-box"><tbody>
      <tr><td>จำนวนนักเรียน</td><td>${c.total} คน (ชาย ${c.male} คน หญิง ${c.female} คน)</td></tr>
      <tr><td>ครูประจำชั้น</td><td>${teachers.map(esc).join('<br/>') || DOTS}</td></tr>
    </tbody></table>
    <div class="p5c-school">โรงเรียน${esc(c.schoolName)}</div>
    <div class="p5c-addr">ตำบล${esc(c.subDistrict)} อำเภอ${esc(c.district)} จังหวัด${esc(c.province)}<br/>${esc(area)}</div>
    <div class="p5c-signs">${sign(c.academicHead, 'หัวหน้าฝ่ายวิชาการ')}${sign(c.director, c.directorPosition || 'ผู้อำนวยการโรงเรียน')}</div>
  </div>`;
};

export const PP5_COVER_CSS = `
  .p5c { position: relative; width: 100%; max-width: 170mm; height: 268mm; margin: 0 auto; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; border: 2px solid #000; padding: 11mm 7mm 13mm; color: #000; text-align: center; line-height: 1.15; }
  .p5c::before { content: ''; position: absolute; inset: 1mm; border: 1px solid #000; }
  .p5c-tag { align-self: flex-end; margin-right: 5mm; border: 1px solid #000; padding: 2mm 6mm; font-size: 20pt; font-weight: bold; }
  .p5c-logo { height: 34mm; margin: 3mm 0 6mm; }
  .p5c-title { font-size: 29pt; font-weight: bold; }
  .p5c-level { font-size: 24pt; font-weight: bold; margin-top: 2mm; }
  .p5c-class { width: 122mm; max-width: 100%; margin-top: 9mm; border-top: 1px solid #000; border-bottom: 1px solid #000; padding: 4mm 0; font-size: 23pt; font-weight: bold; }
  .p5c-class span { display: inline-block; width: 6mm; }
  .p5c .p5c-box { width: 140mm; max-width: 100%; margin-top: 6mm; border-collapse: collapse; table-layout: auto; font-size: 20pt; text-align: left; }
  .p5c .p5c-box td { border: 1px solid #000; border-width: 1px 0; padding: 4mm 5mm; height: 14mm; vertical-align: middle; background: #fff; }
  .p5c .p5c-box td:first-child { border-left-width: 1px; font-weight: bold; white-space: nowrap; }
  .p5c .p5c-box td:last-child { border-right-width: 1px; }
  .p5c-school { font-size: 25pt; font-weight: bold; margin-top: 8mm; }
  .p5c-addr { font-size: 20pt; }
  .p5c-signs { width: 100%; margin-top: auto; display: flex; justify-content: center; align-items: flex-start; font-size: 16pt; line-height: 1; }
  .p5c-signs > div { width: 50%; }
  .p5c-dots { display: inline-block; margin: 5mm 0 1mm; }
`;
