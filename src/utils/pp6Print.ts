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

// กันไม่ให้คำประสมและวลีสั้น ๆ ถูกตัดคนละบรรทัด
const keep = (t: string) => `<span style="white-space:nowrap">${t}</span>`;
const keepPhrases = (t: string) => t.replace(
  /ผู้ปกครอง|ผู้เรียน|ดีเยี่ยม|ไม่ผ่าน|ครูประจำชั้น|เกิน 3 วัน|4 ระดับ|ร้อยละ 80/g, keep);

// ข้อระดับผลการเรียน จัดเป็นตาราง 2 คอลัมน์ให้อ่านง่าย (ข้อความมาจาก NOTES เดิม)
const noteHtml = (note: string) => {
  const m = /^(.*?): (.+)$/.exec(note);
  const grades = m ? m[2].split(', ') : [];
  if (!m || grades.length !== 8) return keepPhrases(note);
  const cell = (g: string) => (g ? `<span>${g.replace(/^(\S+) /, '<b>$1</b>')}</span>` : '');
  return `${m[1]}<div class="scale">${grades.slice(0, 4).map((g, i) => cell(g) + cell(grades[i + 4])).join('')}</div>`;
};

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
  .cover { text-align: center; color: #000; }
  .cv { position: relative; max-width: 170mm; height: 271mm; margin: 0 auto; display: flex; flex-direction: column; align-items: center; border: 2px solid #1b2a4a; padding: 11mm 7mm 13mm; line-height: 1.25; }
  .cv::before { content: ''; position: absolute; inset: 1mm; border: 1px solid #1b2a4a; }
  .cv-tag { align-self: flex-end; margin-right: 5mm; border: 1px solid #1b2a4a; padding: 1.5mm 6mm; font-size: 22pt; font-weight: bold; }
  .emblem { height: 35mm; margin: 4mm 0 5mm; }
  .cv-title { font-size: 31pt; font-weight: bold; }
  .cv-level { font-size: 26pt; font-weight: bold; }
  .cv-school { font-size: 29pt; font-weight: bold; margin-top: 7mm; }
  .cv-addr { font-size: 21pt; }
  .cv-class { width: 122mm; max-width: 100%; margin-top: 9mm; border-top: 1px solid #1b2a4a; border-bottom: 1px solid #1b2a4a; padding: 3.5mm 0; font-size: 25pt; font-weight: bold; }
  .cv-class span { display: inline-block; width: 6mm; }
  .cv-box { width: 122mm; max-width: 100%; margin-top: 6mm; border: 1px solid #1b2a4a; text-align: left; font-size: 22pt; }
  .cv-box > div { padding: 3.5mm 5mm; }
  .cv-box > div + div { border-top: 1px solid #999; }
  .cv-box b { margin-left: 2mm; }
  .cv-two { display: flex; }
  .cv-two span:first-child { flex: 0 0 58%; }
  .cv-signs { width: 100%; margin-top: auto; font-size: 16pt; line-height: 1; }
  .cv-row { display: flex; justify-content: center; align-items: flex-start; }
  .cv-row > div { width: 50%; }
  .cv-row + .cv-row { margin-top: 12mm; }
  .cv-2t .emblem { height: 29mm; margin: 1mm 0 3mm; }
  .cv-2t .cv-school { margin-top: 3mm; }
  .cv-2t .cv-class { margin-top: 4mm; padding: 2mm 0; }
  .cv-2t .cv-box { margin-top: 4mm; }
  .cv-2t .cv-box > div { padding: 2mm 5mm; }
  @media screen and (max-width: 600px) { .page.guide { padding: 4mm 0; } .page.guide p { text-indent: 8mm; } .page.guide ol { padding-left: 7mm; } .page.guide .scale { grid-template-columns: 1fr; } .cv { height: auto; padding: 6mm 3mm; } .cv-title { font-size: 21pt; } .cv-school { font-size: 20pt; } .cv-signs { font-size: 12pt; margin-top: 10mm; } }
  /* หน้าคำชี้แจง: เผื่อขอบเข้าเล่ม (รวมขอบกระดาษ ซ้าย 3 ซม. ขวา 2 ซม. บน 2.5 ซม.) ระยะบรรทัด 1 */
  .guide { padding: 15mm 10mm 0 20mm; font-size: 16pt; line-height: 1; }
  .guide-title { font-size: 20pt; font-weight: bold; margin-bottom: 8mm; }
  .guide p { text-indent: 2cm; margin: 0 0 5mm; }
  .guide ol { margin: 0; padding-left: 2.55cm; }
  .guide li { margin-bottom: 4mm; padding-left: 1.5mm; }
  .guide .scale { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5mm 6mm; margin: 2mm 0 0 4mm; }
  .guide .scale b { display: inline-block; width: 8mm; font-weight: normal; }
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
    // ครูประจำชั้น 1 คน: ลงชื่อคู่กับ ผอ. / 2 คน: ครูคู่กันแถวบน ผอ. แถวล่าง
    const homeSign = (name: string) => `<div>ลงชื่อ ${DOTS}<br/>ครูประจำชั้น<br/>( ${esc(name) || DOTS} )</div>`;
    const directorSign = `<div>ลงชื่อ ${DOTS}<br/>( ${esc(h.director) || DOTS} )<br/>${esc(h.directorPosition)}</div>`;
    const coverSigns = h.teacher2
      ? `<div class="cv-signs"><div class="cv-row">${homeSign(h.teacher)}${homeSign(h.teacher2)}</div><div class="cv-row">${directorSign}</div></div>`
      : `<div class="cv-signs"><div class="cv-row">${homeSign(h.teacher)}${directorSign}</div></div>`;
    return `
    <section class="page cover">
      <div class="cv${h.teacher2 ? ' cv-2t' : ''}">
        <div class="cv-tag">ปพ.6</div>
        <img class="emblem" src="${EMBLEM}" alt="" />
        <div class="cv-title">รายงานผลการพัฒนาคุณภาพผู้เรียนรายบุคคล</div>
        <div class="cv-level">ระดับประถมศึกษา</div>
        <div class="cv-school">โรงเรียน${esc(h.schoolName)}</div>
        <div class="cv-addr">ตำบล${esc(h.subDistrict)} อำเภอ${esc(h.district)} จังหวัด${esc(h.province)}<br/>สำนักงานเขตพื้นที่การศึกษาประถมศึกษา${esc(h.area)}</div>
        <div class="cv-class">ชั้นประถมศึกษาปีที่ ${gradeNo}<span></span>ปีการศึกษา ${esc(h.year)}</div>
        <div class="cv-box">
          <div>ชื่อนักเรียน : <b>${esc(s.name)}</b></div>
          <div class="cv-two"><span>เลขประจำตัว : <b>${esc(s.studentId)}</b></span><span>เลขที่ : <b>${s.no}</b></span></div>
        </div>
        ${coverSigns}
      </div>
    </section>
    <section class="page guide">
      <div class="center guide-title">คำชี้แจง</div>
      <p>${keepPhrases('รายงานผลการพัฒนาคุณภาพผู้เรียนรายบุคคล (ปพ.6) ใช้สื่อสารระหว่างสถานศึกษากับผู้ปกครอง ให้รับทราบและเข้าใจตัวผู้เรียนร่วมกัน')}</p>
      <ol>${NOTES.map(n => `<li>${noteHtml(n)}</li>`).join('')}</ol>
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
