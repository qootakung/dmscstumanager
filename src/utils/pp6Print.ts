import type { PP6Student, PP6Assessment } from '@/utils/pp6Report';
import { EMBLEM } from '@/utils/emblem';

export interface PP6Header {
  schoolName: string; subDistrict: string; district: string; province: string; area: string;
  grade: string; year: string; teacher: string; teacher2: string; director: string; directorPosition: string;
}

const esc = (v: unknown) => String(v ?? '').replace(/[&<>"]/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));

const DOTS = '.......................................';

const sign = (role: string, name: string, position = '') => `
  <div class="sg">ลงชื่อ${DOTS}${role}<br/>( ${esc(name) || DOTS} )${position ? `<br/>${esc(position)}` : ''}</div>`;

const assessmentTable = (title: string, a: PP6Assessment) => `
  <table class="t"><thead><tr><th>${title}</th><th style="width:110px">ผลการประเมิน</th></tr></thead><tbody>
  ${a.items.map((x, i) => `<tr><td>${i + 1}. ${esc(x.name)}</td><td class="num">${x.label}</td></tr>`).join('')}
  <tr><th>สรุปผลการประเมิน</th><th>${a.summary}</th></tr></tbody></table>`;

const NOTES = [
  'ดูแลการเจริญเติบโตของผู้เรียน เช่น น้ำหนัก ส่วนสูง เทียบกับเกณฑ์มาตรฐานของเด็กไทยตามอายุ หากผิดปกติควรหาทางแก้ไข และหากมีโรคประจำตัวควรปรึกษาแพทย์และแจ้งครูประจำชั้น',
  'ดูแลการไปโรงเรียนให้สม่ำเสมอ หากนักเรียนหยุดเรียนติดต่อกันเกิน 3 วัน ควรรีบแจ้งโรงเรียนและสังเกตพฤติกรรมอย่างต่อเนื่อง',
  'ตรวจระดับผลการเรียนทุกกลุ่มสาระ: 4 ดีเยี่ยม (80-100), 3.5 ดีมาก (75-79), 3 ดี (70-74), 2.5 ค่อนข้างดี (65-69), 2 ปานกลาง (60-64), 1.5 พอใช้ (55-59), 1 ผ่านเกณฑ์ขั้นต่ำ (50-54), 0 ต่ำกว่าเกณฑ์ (0-49)',
  'คุณลักษณะอันพึงประสงค์ และการอ่าน คิดวิเคราะห์ และเขียน ตัดสินเป็น 4 ระดับ คือ ดีเยี่ยม ดี ผ่าน และไม่ผ่าน',
  'กิจกรรมพัฒนาผู้เรียนต้องเข้าร่วมไม่น้อยกว่าร้อยละ 80 และผ่านการทำกิจกรรม หากไม่ผ่านต้องซ่อมเสริม',
];

export const PP6_CSS = `
  body { padding: 0; font-size: 15pt; line-height: 1.15; }
  .page { break-after: page; page-break-after: always; padding-top: 2mm; }
  .page:last-child { break-after: auto; page-break-after: auto; }
  .t { margin-top: 8px; }
  .t td, .t th { padding: 1px 6px; }
  .tight { font-size: 13.5pt; line-height: 1.05; }
  .tight .t { margin-top: 5px; }
  .tight .row { margin-top: 10px; }
  .tight .sg { line-height: 1.35; }
  .tight .comment { min-height: 42px; }
  .tight .line { height: 20px; }
  .row { display: flex; justify-content: space-between; gap: 12px; margin-top: 26px; }
  .sg { flex: 1; text-align: center; line-height: 1.6; }
  .line { border-bottom: 1px dotted #000; height: 26px; }
  .cover { text-align: center; line-height: 1.9; padding-top: 4mm; }
  .emblem { display: block; height: 28mm; margin: 0 auto 4mm; }
  .comment { white-space: pre-wrap; border: 1px solid #000; min-height: 70px; padding: 4px 8px; margin-top: 4px; }
`;

export const buildPP6Html = (h: PP6Header, students: PP6Student[], comments: Record<string, string>): string => {
  const gradeNo = h.grade.replace('ป.', '');
  const cls = `ชั้นประถมศึกษาปีที่ ${gradeNo} ปีการศึกษา ${esc(h.year)}`;
  return students.map(s => {
    const who = `ชื่อนักเรียน : ${esc(s.name)}&nbsp;&nbsp; เลขประจำตัว : ${esc(s.studentId)}&nbsp;&nbsp; เลขที่ : ${s.no}`;
    const head = (t: string) => `<div class="center"><div class="title">${t}</div>
      <div>โรงเรียน${esc(h.schoolName)} ${cls}</div><div>${who}</div></div>`;
    const subjectRows = (cat: string) => s.subjects.filter(x => x.category === cat).map(x => `
      <tr><td>${esc(x.code)}</td><td>${esc(x.name)}</td><td class="num">${x.credit}</td><td class="num">100</td>
      <td class="num">${x.score === null ? '-' : Math.round(x.score)}</td><td class="num">${x.result}</td></tr>`).join('');
    const summary: [string, string][] = [
      ['จำนวนหน่วยกิต (ที่เรียน / ที่ได้)', `${s.creditTotal} / ${s.creditEarned}`],
      ['ระดับผลการเรียนเฉลี่ย', s.gpa === null ? '-' : s.gpa.toFixed(2)],
      ['เวลาเรียน (ร้อยละ)', s.attendancePercent === null ? '-' : s.attendancePercent.toFixed(1)],
      ['คุณลักษณะอันพึงประสงค์', s.traits.summary],
      ['การอ่าน คิดวิเคราะห์ และเขียน', s.reading.summary],
      ['กิจกรรมพัฒนาผู้เรียน', s.activities.summary],
      ['สอบได้ลำดับที่', s.rank === null ? '-' : String(s.rank)],
      ['สรุปผลการประเมิน', s.decision],
    ];
    return `
    <section class="page cover">
      <div style="text-align:right">ปพ.6</div>
      <img class="emblem" src="${EMBLEM}" alt="" />
      <div class="title">รายงานผลการพัฒนาคุณภาพผู้เรียนรายบุคคล</div>
      <div class="subtitle">ระดับประถมศึกษา</div>
      <div class="title">โรงเรียน${esc(h.schoolName)}</div>
      <div>ตำบล${esc(h.subDistrict)} อำเภอ${esc(h.district)} จังหวัด${esc(h.province)}</div>
      <div>สำนักงานเขตพื้นที่การศึกษาประถมศึกษา${esc(h.area)}</div>
      <div class="subtitle">${cls}</div>
      <div>${who}</div>
      <div style="margin-top:18mm">${sign('ครูประจำชั้น', h.teacher)}</div>
      ${h.teacher2 ? `<div style="margin-top:6mm">${sign('ครูประจำชั้น', h.teacher2)}</div>` : ''}
      <div style="margin-top:12mm">${sign('', h.director, h.directorPosition)}</div>
    </section>
    <section class="page">
      <div class="center title">คำชี้แจง</div>
      <p>รายงานผลการพัฒนาคุณภาพผู้เรียนรายบุคคล (ปพ.6) ใช้สื่อสารระหว่างสถานศึกษากับผู้ปกครอง ให้รับทราบและเข้าใจตัวผู้เรียนร่วมกัน</p>
      <ol>${NOTES.map(n => `<li style="margin-bottom:8px">${n}</li>`).join('')}</ol>
    </section>
    <section class="page">
      ${head('รายงานผลการพัฒนาคุณภาพผู้เรียนรายบุคคล')}
      <table class="t"><thead><tr><th>รหัสวิชา</th><th>กลุ่มสาระการเรียนรู้</th><th>หน่วยกิต</th>
        <th>คะแนนเต็ม</th><th>ได้</th><th>ระดับ</th></tr></thead><tbody>
        ${subjectRows('core')}<tr><th colspan="6">สาระการเรียนรู้เพิ่มเติม</th></tr>${subjectRows('elective')}
      </tbody></table>
      <table class="t"><tbody>${summary.map(([k, v]) => `<tr><td>${k}</td><td class="num">${v}</td></tr>`).join('')}</tbody></table>
      <div class="row">${sign('ครูประจำชั้น', h.teacher)}${sign('ผู้บริหาร', h.director, h.directorPosition)}</div>
    </section>
    <section class="page tight">
      ${head('รายงานผลการพัฒนาผู้เรียนรายบุคคล')}
      ${assessmentTable('การประเมินการอ่าน คิดวิเคราะห์ และเขียน', s.reading)}
      ${assessmentTable('การประเมินคุณลักษณะอันพึงประสงค์', s.traits)}
      ${assessmentTable('การประเมินกิจกรรมพัฒนาผู้เรียน', s.activities)}
      <div style="margin-top:8px">ความคิดเห็นเพิ่มเติมครูประจำชั้น</div>
      <div class="comment">${esc(comments[s.key])}</div>
      <div class="row">${sign('ครูประจำชั้น', h.teacher)}</div>
      <div style="margin-top:8px">ความคิดเห็นเพิ่มเติมผู้ปกครอง</div>
      <div class="line"></div><div class="line"></div>
      <div class="row">${sign('ผู้ปกครอง', '')}</div>
    </section>`;
  }).join('');
};
