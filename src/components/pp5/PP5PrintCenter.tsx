import React, { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { ArrowLeft, Printer } from 'lucide-react';
import { getStudents } from '@/utils/studentStorage';
import type { Student } from '@/types/student';
import {
  computeSubjectResults, sortStudents, fullName, getBasicInfo,
} from '@/utils/pp5GradeCalc';
import { openPrintWindow } from '@/utils/pp5Print';
import { toast } from 'sonner';

interface Props {
  selectedGrade: string;
  selectedSemester: string;
  selectedAcademicYear: string;
  onBack: () => void;
}

const SECTIONS = [
  { id: 'cover', label: 'หน้าปก ปพ.5' },
  { id: 'front', label: 'ปกหน้า (สรุปจำนวนนักเรียน / ลงนาม)' },
  { id: 'students', label: 'รายชื่อนักเรียน' },
  { id: 'basicInfo', label: 'ข้อมูลพื้นฐานนักเรียน (ผู้ปกครอง / ที่อยู่)' },
  { id: 'ratio', label: 'การกำหนดสัดส่วนคะแนน' },
  { id: 'grades', label: 'สรุปผลการเรียนรายวิชา (ระดับผลการเรียน)' },
  { id: 'elective', label: 'เอกสารรายวิชาเพิ่มเติม (ปกอนุมัติ / คะแนน)' },
  { id: 'chart', label: 'กราฟสรุปผลสัมฤทธิ์ทางการเรียน' },
  { id: 'analysis', label: 'วิเคราะห์ผลสัมฤทธิ์ 8 กลุ่มสาระการเรียนรู้' },
  { id: 'traits', label: 'สรุปคุณลักษณะอันพึงประสงค์' },
  { id: 'reading', label: 'สรุปการอ่าน คิดวิเคราะห์ และเขียน' },
  { id: 'activityCover', label: 'ปกเสนออนุมัติกิจกรรมพัฒนาผู้เรียน' },
  { id: 'activityForms', label: 'แบบประเมินกิจกรรมพัฒนาผู้เรียน (4 ประเภท)' },
  { id: 'activities', label: 'สรุปกิจกรรมพัฒนาผู้เรียน' },
  { id: 'individual', label: 'รายงานผลการพัฒนาคุณภาพผู้เรียนรายบุคคล' },
  { id: 'individualEval', label: 'รายงานผลการประเมินรายบุคคล (อ่านคิดฯ / คุณลักษณะ / กิจกรรม)' },
];


const TRAITS = [
  '1. รักชาติ ศาสน์ กษัตริย์', '2. ซื่อสัตย์ สุจริต', '3. มีวินัย', '4. ใฝ่เรียนรู้',
  '5. อยู่อย่างพอเพียง', '6. มุ่งมั่นในการทำงาน', '7. รักความเป็นไทย', '8. มีจิตสาธารณะ',
];
const READING_ITEMS = [
  '1. สามารถอ่านและหาประสบการณ์จากสื่อ', '2. สามารถจับประเด็นสำคัญ',
  '3. สามารถเปรียบเทียบ/เชื่อมโยงความคิด', '4. สามารถแสดงความคิดเห็นอย่างมีเหตุผล',
  '5. สามารถถ่ายทอดความคิดเห็นด้วยการเขียน',
];
const ACTIVITY_DEFS = [
  { key: 'guidance', name: 'กิจกรรมแนะแนว', short: 'แนะแนว', hours: 40 },
  { key: 'scout', name: 'กิจกรรมลูกเสือ เนตรนารี ยุวกาชาด', short: 'ลูกเสือฯ', hours: 40 },
  { key: 'club', name: 'กิจกรรมชุมนุม/ชมรม', short: 'ชุมนุม', hours: 40 },
  { key: 'social', name: 'กิจกรรมเพื่อสังคมและสาธารณประโยชน์', short: 'เพื่อสังคมฯ', hours: 10 },
] as const;

const SUBJECT_CODES: Record<string, string> = {
  thai: 'ท#3101', math: 'ค#3101', science: 'ว#3101', social: 'ส#3101', history: 'ส#3102',
  health: 'พ#3101', art: 'ศ#3101', career: 'ง#3101', english: 'อ#3101',
  'anti-corruption': 'ส#3202', 'english-comm': 'อ#3201',
};
const subjectCode = (menuId: string, gradeNum: string) =>
  (SUBJECT_CODES[menuId] || '').replace('#3', `1${gradeNum}`);

const readJSON = (key: string): any => {
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
};

const traitLevel = (sum: number) => (sum >= 22 ? 'ดีเยี่ยม' : sum >= 16 ? 'ดี' : sum >= 8 ? 'ผ่าน' : 'ไม่ผ่าน');
const readingLevel = (sum: number) => (sum >= 14 ? 'ดีเยี่ยม' : sum >= 10 ? 'ดี' : sum >= 6 ? 'ผ่าน' : 'ไม่ผ่าน');


const PP5PrintCenter: React.FC<Props> = ({ selectedGrade, selectedSemester, selectedAcademicYear, onBack }) => {
  const [students, setStudents] = useState<Student[]>([]);
  const [selected, setSelected] = useState<string[]>(SECTIONS.map(s => s.id));
  const [loading, setLoading] = useState(true);

  const info = useMemo(
    () => getBasicInfo(selectedGrade, selectedAcademicYear, selectedSemester),
    [selectedGrade, selectedAcademicYear, selectedSemester]
  );

  useEffect(() => {
    (async () => {
      setLoading(true);
      const all = await getStudents();
      setStudents(sortStudents(all.filter(s => s.grade === selectedGrade && s.academicYear === selectedAcademicYear)));
      setLoading(false);
    })();
  }, [selectedGrade, selectedAcademicYear]);

  const toggle = (id: string) =>
    setSelected(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));

  const gradeNum = selectedGrade.replace('ป.', '');
  const header = (title: string) => `
    <div class="center">
      <div class="title">${title}</div>
      <div class="subtitle">โรงเรียน${info?.schoolName || 'บ้านดอนมูล'} ชั้นประถมศึกษาปีที่ ${gradeNum} ปีการศึกษา ${selectedAcademicYear}</div>
    </div>`;

  const buildHtml = (): string => {
    const pages: string[] = [];

    // ถ้าเนื้อหาแต่ละเรื่องไม่เกินครึ่ง A4 จะพิมพ์ 2 เรื่องต่อหน้า ถ้าเกินจะแยกเรื่องละหน้า
    const HALF_MM = 132;
    const ROW_MM = 6.2;
    const pushSheets = (blocks: string[], fixedMm: number) => {
      const count = students.length;
      const pair = fixedMm + count * ROW_MM <= HALF_MM;
      // ชั้นที่นักเรียนมาก บีบแถวลงเล็กน้อยให้ยังอยู่ในหน้าเดียว
      const rowMm = pair ? ROW_MM : Math.min(7, Math.max(5.7, (262 - fixedMm) / Math.max(count, 1)));
      const size = pair ? 2 : 1;
      for (let i = 0; i < blocks.length; i += size) {
        const halves = blocks.slice(i, i + size).map(b => `<div class="part">${b}</div>`);
        // ช่องลงชื่อของแต่ละเรื่องอยู่ท้ายพื้นที่ของเรื่องนั้น เรื่องสุดท้ายจึงอยู่ล่างสุดของ A4
        pages.push(`<div class="sheet" style="--row:${rowMm.toFixed(2)}mm">${halves.join('')}</div>`);
      }
    };

    if (selected.includes('cover')) {
      const cover = readJSON(`pp5-cover-${selectedGrade}-${selectedAcademicYear}-${selectedSemester}`);
      pages.push(`
        <div style="text-align:center;padding-top:26mm;line-height:2">
          <div style="font-size:30pt;font-weight:bold">ปพ.5</div>
          <div style="font-size:24pt;font-weight:bold">${cover?.documentName || 'แบบบันทึกผลการเรียนประจำรายวิชา (ปพ.5)'}</div>
          <div style="font-size:22pt">ชั้นประถมศึกษาปีที่ ${gradeNum}</div>
          <div style="font-size:20pt">ปีการศึกษา ${selectedAcademicYear}</div>
          <div style="font-size:22pt;margin-top:18mm">โรงเรียน${cover?.schoolName || info?.schoolName || 'บ้านดอนมูล'}</div>
          <div style="font-size:18pt;margin-top:16mm">ครูประจำชั้น ${info?.homeTeacher1 || cover?.teacher1 || '.........................................'}</div>
        </div>`);
    }

    if (selected.includes('front')) {
      const cover = readJSON(`pp5-cover-${selectedGrade}-${selectedAcademicYear}-${selectedSemester}`);
      const sign = (name: string, role: string) => `
        <div style="text-align:center;min-width:230px;line-height:1;margin-top:12mm">
          ลงชื่อ .....................................................<br/>
          ( ${name || '.....................................................'} )<br/>${role}
        </div>`;
      pages.push(`
        <div style="text-align:center;line-height:1.9">
          <div style="font-size:26pt;font-weight:bold">ปพ.5</div>
          <div style="font-size:20pt;font-weight:bold">แบบบันทึกผลการพัฒนาคุณภาพผู้เรียน</div>
          <div style="font-size:18pt">ชั้นประถมศึกษาปีที่ ${gradeNum} ปีการศึกษา ${selectedAcademicYear}</div>
          <div style="font-size:18pt">โรงเรียน${cover?.schoolName || info?.schoolName || 'บ้านดอนมูล'}</div>
          <div style="font-size:16pt">สำนักงานเขตพื้นที่การศึกษาประถมศึกษา${info?.primaryEducationArea || '..............................'}</div>
        </div>
        <table style="margin-top:10mm;width:70%;margin-left:auto;margin-right:auto">
          <tbody>
            <tr><td>จำนวนนักเรียนทั้งหมด</td><td class="num" style="width:80px">${students.length}</td><td style="width:50px">คน</td></tr>
            <tr><td>จำนวนนักเรียนที่ผ่านเกณฑ์การประเมิน</td><td class="num">&nbsp;</td><td>คน</td></tr>
            <tr><td>จำนวนนักเรียนที่ไม่ผ่านเกณฑ์การประเมิน</td><td class="num">&nbsp;</td><td>คน</td></tr>
            <tr><td>จำนวนนักเรียนที่จำหน่ายออก</td><td class="num">&nbsp;</td><td>คน</td></tr>
            <tr><td>จำนวนนักเรียนย้ายสถานศึกษา</td><td class="num">&nbsp;</td><td>คน</td></tr>
          </tbody>
        </table>
        <div style="display:flex;justify-content:space-around;flex-wrap:wrap">
          ${sign(info?.homeTeacher1 || cover?.teacher1 || '', 'ครูประจำชั้น')}
          ${sign(info?.homeTeacher2 || cover?.teacher2 || '', 'ครูประจำชั้น')}
          ${sign(info?.academicHead || '', 'หัวหน้าฝ่ายวิชาการ')}
          ${sign(info?.administratorName || cover?.administratorName || '', 'ผู้อำนวยการโรงเรียน')}
        </div>`);
    }



    if (selected.includes('students')) {
      pages.push(`${header('รายชื่อนักเรียน')}
        <table style="margin-top:8px">
          <thead><tr><th style="width:36px">ที่</th><th style="width:90px">เลขประจำตัว</th><th>ชื่อ - นามสกุล</th><th style="width:50px">เพศ</th></tr></thead>
          <tbody>${students.map((s, i) => `<tr><td class="num">${i + 1}</td><td class="num">${s.studentId || ''}</td><td>${fullName(s)}</td><td class="num">${(s.gender || '').charAt(0)}</td></tr>`).join('')}</tbody>
        </table>`);
    }

    if (selected.includes('basicInfo')) {
      const addr = (s: Student) =>
        [s.houseNumber && `บ้านเลขที่ ${s.houseNumber}`, s.moo && `หมู่ ${s.moo}`, s.subDistrict, s.district, s.province, s.postalCode]
          .filter(Boolean).join(' ');
      // ชื่อกับนามสกุลไม่ถูกตัดกลางคำ ถ้าช่องแคบจะขึ้นบรรทัดใหม่ตรงช่องว่างเท่านั้น
      const person = (title?: string, first?: string, last?: string) =>
        [`${title || ''}${first || ''}`, last || ''].filter(Boolean)
          .map(part => `<span class="nw">${part}</span>`).join(' ');
      const studentName = (s: Student) => person(s.titleTh, s.firstNameTh, s.lastNameTh);
      // หน้านี้คอลัมน์เยอะ จึงพิมพ์แนวนอน
      pages.push(`<div class="info-page">${header('ข้อมูลพื้นฐานนักเรียน')}
        <table class="info-table">
          <thead><tr><th>ที่</th><th>เลข<br/>ประจำตัว</th><th>ชื่อ - นามสกุล</th>
            <th>วันเกิด</th><th>ชื่อบิดา</th><th>ชื่อมารดา</th><th>ผู้ปกครอง</th><th>โทรศัพท์</th></tr></thead>
          <tbody>${students.map((s, i) => `<tr>
            <td class="num">${i + 1}</td><td class="num">${s.studentId || ''}</td><td>${studentName(s)}</td>
            <td class="num nw">${s.birthDate || ''}</td>
            <td>${person(s.fatherTitle, s.fatherFirstName, s.fatherLastName)}</td>
            <td>${person(s.motherTitle, s.motherFirstName, s.motherLastName)}</td>
            <td>${person(s.guardianTitle, s.guardianFirstName, s.guardianLastName)}</td>
            <td class="num nw">${s.guardianPhone ? (s.guardianPhone.length === 9 ? `0${s.guardianPhone}` : s.guardianPhone) : ''}</td>
          </tr>`).join('')}</tbody>
        </table>
        <table class="info-table">
          <thead><tr><th style="width:44px">ที่</th><th style="width:260px">ชื่อ - นามสกุล</th><th>ที่อยู่</th></tr></thead>
          <tbody>${students.map((s, i) => `<tr><td class="num">${i + 1}</td><td>${studentName(s)}</td><td>${addr(s)}</td></tr>`).join('')}</tbody>
        </table></div>`);
    }

    if (selected.includes('ratio')) {
      const ratios: any[] = readJSON(`pp5-score-ratio-${selectedGrade}-${selectedAcademicYear}-${selectedSemester}`) || [];
      if (ratios.length === 0) {
        pages.push(`${header('การกำหนดสัดส่วนคะแนน')}<div style="margin-top:10mm;text-align:center;font-size:16pt">ยังไม่ได้บันทึกสัดส่วนคะแนนของชั้นนี้</div>`);
      } else {
        // ทุกวิชาพิมพ์ต่อกันไป ไม่ขึ้นหน้าใหม่ เพื่อประหยัดกระดาษ
        let ratioHtml = `${header('การกำหนดสัดส่วนคะแนน')}
          <table style="margin-top:8px">
            <thead><tr><th style="width:32px">ที่</th><th>กลุ่มสาระการเรียนรู้ / รายวิชา</th>
              <th style="width:90px">ระหว่างปี</th><th style="width:90px">ปลายปี</th><th style="width:70px">รวม</th></tr></thead>
            <tbody>${ratios.map((g: any, i: number) => {
              const mid = Number(g.midYearTotal || 0), end = Number(g.endYearScore || 0);
              return `<tr><td class="num">${i + 1}</td><td>${g.groupName || ''}</td>
                <td class="num">${mid}</td><td class="num">${end}</td><td class="num">${mid + end}</td></tr>`;
            }).join('')}</tbody>
          </table>`;
        ratios.forEach((g: any) => {
          const rows = (g.strands || []).flatMap((st: any) =>
            (st.standards || []).map((s: any) => `<tr><td>${st.strandName || ''}</td><td>${s.standardCode || ''}</td><td class="num">${s.score ?? ''}</td></tr>`)
          ).join('');
          if (!rows) return;
          // ชื่อวิชาอยู่ในหัวตาราง ถ้าตารางยาวข้ามหน้าจะแสดงซ้ำให้เอง
          ratioHtml += `
            <div class="ratio-table" style="padding-top:10px"><table>
              <thead><tr><th colspan="3">สัดส่วนคะแนน : ${g.groupName || ''}</th></tr><tr><th style="width:230px">สาระ</th><th>มาตรฐาน / ผลการเรียนรู้</th><th style="width:90px">คะแนน</th></tr></thead>
              <tbody>${rows}
                <tr><td colspan="2" style="font-weight:bold">รวมคะแนนระหว่างปี</td><td class="num">${g.midYearTotal || 0}</td></tr>
                <tr><td colspan="2" style="font-weight:bold">คะแนนปลายปี</td><td class="num">${g.endYearScore || 0}</td></tr>
                <tr><td colspan="2" style="font-weight:bold">รวมทั้งสิ้น</td><td class="num">${Number(g.midYearTotal || 0) + Number(g.endYearScore || 0)}</td></tr>
              </tbody>
            </table></div>`;
        });
        pages.push(ratioHtml);
      }
    }



    if (selected.includes('grades')) {
      const results = computeSubjectResults(students, selectedGrade, selectedAcademicYear, selectedSemester);
      pages.push(`${header('สรุปผลการเรียนรายวิชา')}
        <table style="margin-top:8px">
          <thead><tr>
            <th style="width:32px">ที่</th><th style="min-width:150px">ชื่อ - นามสกุล</th>
            ${results.map(r => `<th style="width:36px"><div class="rot">${r.def.shortName}</div></th>`).join('')}
            <th style="width:46px">GPA</th>
          </tr></thead>
          <tbody>${students.map((s, i) => {
            let credits = 0, weighted = 0;
            const cells = results.map(r => {
              const res = r.results[s.id] || { grade: 0 };
              credits += r.def.credit; weighted += res.grade * r.def.credit;
              return `<td class="num">${res.grade}</td>`;
            }).join('');
            const gpa = credits ? (weighted / credits).toFixed(2) : '0.00';
            return `<tr><td class="num">${i + 1}</td><td>${fullName(s)}</td>${cells}<td class="num">${gpa}</td></tr>`;
          }).join('')}</tbody>
        </table>`);
    }

    if (selected.includes('elective')) {
      const results = computeSubjectResults(students, selectedGrade, selectedAcademicYear, selectedSemester)
        .filter(r => r.def.category === 'elective');
      pages.push(`
        <div style="text-align:center;line-height:2;padding-top:20mm">
          <div style="font-size:24pt;font-weight:bold">แบบเสนอขออนุมัติผลการเรียน</div>
          <div style="font-size:22pt;font-weight:bold">รายวิชาเพิ่มเติม</div>
          <div style="font-size:18pt">${results.map(r => r.def.name).join(' / ') || '-'}</div>
          <div style="font-size:18pt">ชั้นประถมศึกษาปีที่ ${gradeNum} ปีการศึกษา ${selectedAcademicYear}</div>
          <div style="font-size:18pt">โรงเรียน${info?.schoolName || 'บ้านดอนมูล'}</div>
        </div>
        <div style="display:flex;justify-content:space-around;margin-top:24mm">
          <div style="text-align:center;line-height:1">ลงชื่อ .....................................................<br/>( ${info?.homeTeacher1 || '.........................................'} )<br/>ครูผู้สอน</div>
          <div style="text-align:center;line-height:1">ลงชื่อ .....................................................<br/>( ${info?.administratorName || '.........................................'} )<br/>ผู้อำนวยการโรงเรียน</div>
        </div>`);
      const lists = results.map(r => {
        return `${header(`ผลการเรียนรายวิชาเพิ่มเติม : ${r.def.name}`)}
          <table style="margin-top:8px">
            <thead><tr><th style="width:36px">ที่</th><th style="width:90px">เลขประจำตัว</th><th>ชื่อ - นามสกุล</th>
              <th style="width:80px">คะแนน<br/>(100)</th><th style="width:80px">ระดับ<br/>ผลการเรียน</th></tr></thead>
            <tbody>${students.map((s, i) => {
              const res = r.results[s.id] || { score100: 0, grade: 0, hasData: false };
              return `<tr><td class="num">${i + 1}</td><td class="num">${s.studentId || ''}</td><td>${fullName(s)}</td>
                <td class="num">${res.hasData ? Math.round(res.score100) : ''}</td><td class="num">${res.hasData ? res.grade.toFixed(1) : ''}</td></tr>`;
            }).join('')}</tbody>
          </table>`;
      });
      pushSheets(lists, 34);
    }

    if (selected.includes('chart') || selected.includes('analysis')) {
      const results = computeSubjectResults(students, selectedGrade, selectedAcademicYear, selectedSemester);
      const stats = results.map(r => {
        const vals = students.map(s => r.results[s.id]).filter(v => v?.hasData).map(v => v.score100);
        const n = vals.length;
        const mean = n ? vals.reduce((a, b) => a + b, 0) / n : 0;
        const sd = n > 1 ? Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1)) : 0;
        const cv = mean ? (sd / mean) * 100 : 0;
        return { name: r.def.shortName, full: r.def.name, n, mean, sd, cv };
      });

      if (selected.includes('chart')) {
        const w = 700, h = 440, base = h - 140, barW = (w - 140) / (stats.length * 1.6);
        const bars = stats.map((st, i) => {
          const x = 40 + i * (barW * 1.6);
          const bh = (st.mean / 100) * (base - 20);
          return `<rect x="${x}" y="${base - bh}" width="${barW}" height="${bh}" fill="#3b5ba5"/>
            <text x="${x + barW / 2}" y="${base - bh - 5}" font-size="15" text-anchor="middle">${st.mean.toFixed(1)}</text>
            <text x="${x + barW / 2}" y="${base + 18}" font-size="17" text-anchor="start" transform="rotate(45 ${x + barW / 2} ${base + 18})">${st.name}</text>`;
        }).join('');
        pages.push(`${header('กราฟสรุปผลสัมฤทธิ์ทางการเรียน')}
          <div style="text-align:center;margin-top:8px">
            <svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
              <line x1="38" y1="20" x2="38" y2="${base}" stroke="#333"/>
              <line x1="38" y1="${base}" x2="${w - 10}" y2="${base}" stroke="#333"/>
              ${[0, 20, 40, 60, 80, 100].map(v => {
                const y = base - (v / 100) * (base - 20);
                return `<line x1="38" y1="${y}" x2="${w - 10}" y2="${y}" stroke="#ddd"/><text x="32" y="${y + 4}" font-size="15" text-anchor="end">${v}</text>`;
              }).join('')}
              ${bars}
            </svg>
          </div>
          <div style="text-align:center;font-size:16pt">คะแนนเฉลี่ยร้อยละ จำแนกตามรายวิชา (จำนวนนักเรียน ${students.length} คน)</div>`);
      }

      if (selected.includes('analysis')) {
        const suggest = (cv: number, mean: number) =>
          !mean ? '' : cv <= 10 ? 'ผลการเรียนสม่ำเสมอ ควรรักษาระดับคุณภาพ'
            : cv <= 20 ? 'ผลการเรียนค่อนข้างสม่ำเสมอ ควรพัฒนากลุ่มที่ยังอ่อน'
            : 'ผลการเรียนกระจายมาก ควรจัดสอนซ่อมเสริมเป็นรายบุคคล';
        pages.push(`${header('การวิเคราะห์ผลสัมฤทธิ์ทางการเรียน 8 กลุ่มสาระการเรียนรู้')}
          <table style="margin-top:8px">
            <thead><tr><th style="width:32px">ที่</th><th>รายวิชา</th><th style="width:52px">จำนวน<br/>(คน)</th>
              <th style="width:62px">ค่าเฉลี่ย</th><th style="width:58px">S.D.</th><th style="width:66px">C.V.(%)</th><th>ข้อเสนอแนะ</th></tr></thead>
            <tbody>${stats.map((st, i) => `<tr><td class="num">${i + 1}</td><td>${st.full}</td><td class="num">${st.n}</td>
              <td class="num">${st.mean.toFixed(2)}</td><td class="num">${st.sd.toFixed(2)}</td><td class="num">${st.cv.toFixed(2)}</td>
              <td>${suggest(st.cv, st.mean)}</td></tr>`).join('')}</tbody>
          </table>`);
      }
    }



    const summaryBlocks: string[] = [];
    if (selected.includes('traits')) {
      const d = readJSON(`pp5-desirable-traits-${selectedGrade}-${selectedAcademicYear}-${selectedSemester}`);
      summaryBlocks.push(`${header('สรุปผลการประเมินคุณลักษณะอันพึงประสงค์')}
        <table style="margin-top:8px">
          <thead><tr><th style="width:36px">ที่</th><th>ชื่อ - นามสกุล</th><th style="width:70px">รวม</th><th style="width:100px">สรุปผล</th></tr></thead>
          <tbody>${students.map((s, i) => {
            const row: number[] = d?.scores?.[s.studentId || s.id] || [];
            const sum = row.reduce((a: number, b: number) => a + (Number(b) || 0), 0);
            return `<tr><td class="num">${i + 1}</td><td>${fullName(s)}</td><td class="num">${sum || ''}</td><td class="num">${sum ? traitLevel(sum) : ''}</td></tr>`;
          }).join('')}</tbody>
        </table>`);
    }

    if (selected.includes('reading')) {
      const d = readJSON(`pp5-reading-analysis-${selectedGrade}-${selectedAcademicYear}-${selectedSemester}`);
      summaryBlocks.push(`${header('สรุปผลการประเมินการอ่าน คิดวิเคราะห์ และเขียน')}
        <table style="margin-top:8px">
          <thead><tr><th style="width:36px">ที่</th><th>ชื่อ - นามสกุล</th><th style="width:70px">รวม</th><th style="width:100px">สรุปผล</th></tr></thead>
          <tbody>${students.map((s, i) => {
            const row: number[] = d?.scores?.[s.studentId || s.id] || [];
            const sum = row.reduce((a: number, b: number) => a + (Number(b) || 0), 0);
            return `<tr><td class="num">${i + 1}</td><td>${fullName(s)}</td><td class="num">${sum || ''}</td><td class="num">${sum ? readingLevel(sum) : ''}</td></tr>`;
          }).join('')}</tbody>
        </table>`);
    }

    pushSheets(summaryBlocks, 30);

    const activityData = readJSON(`pp5-student-activity-${selectedGrade}-${selectedAcademicYear}-${selectedSemester}`);
    const actResult = (key: string, sid: string, hours: number): boolean | null => {
      const row: number[] | undefined = activityData?.scores?.[key]?.[sid];
      if (!row || row.length === 0) return null;
      const attended = row.reduce((a: number, b: number) => a + (Number(b) || 0), 0);
      return attended / row.length >= 0.8;
    };
    const actSymbol = (v: boolean | null) => (v === null ? '' : v ? 'ผ.' : 'มผ.');
    const actHours = (key: string, sid: string): number | null => {
      const row: number[] | undefined = activityData?.scores?.[key]?.[sid];
      if (!row || row.length === 0) return null;
      return row.reduce((a: number, b: number) => a + (Number(b) || 0), 0);
    };

    if (selected.includes('activityCover')) {
      pages.push(`
        <div style="text-align:center;line-height:2;padding-top:18mm">
          <div style="font-size:24pt;font-weight:bold">แบบเสนอขออนุมัติผลการประเมิน</div>
          <div style="font-size:22pt;font-weight:bold">กิจกรรมพัฒนาผู้เรียน</div>
          <div style="font-size:18pt">ชั้นประถมศึกษาปีที่ ${gradeNum} ปีการศึกษา ${selectedAcademicYear}</div>
          <div style="font-size:18pt">โรงเรียน${info?.schoolName || 'บ้านดอนมูล'}</div>
        </div>
        <table style="margin-top:10mm;width:80%;margin-left:auto;margin-right:auto">
          <thead><tr><th>กิจกรรม</th><th style="width:90px">เวลาเรียน<br/>(ชั่วโมง)</th><th style="width:70px">ผ่าน</th><th style="width:70px">ไม่ผ่าน</th></tr></thead>
          <tbody>${ACTIVITY_DEFS.map(a => {
            const res = students.map(s => actResult(a.key, s.studentId || s.id, a.hours));
            const pass = res.filter(r => r === true).length;
            const fail = res.filter(r => r === false).length;
            return `<tr><td>${a.name}</td><td class="num">${a.hours}</td><td class="num">${pass || ''}</td><td class="num">${fail || ''}</td></tr>`;
          }).join('')}</tbody>
        </table>
        <div style="display:flex;justify-content:space-around;margin-top:16mm">
          <div style="text-align:center;line-height:1">ลงชื่อ .....................................................<br/>( ${info?.homeTeacher1 || '.........................................'} )<br/>ครูผู้รับผิดชอบกิจกรรม</div>
          <div style="text-align:center;line-height:1">ลงชื่อ .....................................................<br/>( ${info?.administratorName || '.........................................'} )<br/>ผู้อำนวยการโรงเรียน</div>
        </div>`);
    }

    if (selected.includes('activityForms')) {
      const forms = ACTIVITY_DEFS.map(a => {
        return `${header(`แบบประเมิน${a.name}`)}
          <table style="margin-top:8px">
            <thead><tr><th style="width:36px">ที่</th><th style="width:90px">เลขประจำตัว</th><th>ชื่อ - นามสกุล</th>
              <th style="width:90px">เวลาเรียน<br/>(${a.hours} ชม.)</th><th style="width:70px">ร้อยละ</th><th style="width:80px">ผลการประเมิน</th></tr></thead>
            <tbody>${students.map((s, i) => {
              const sid = s.studentId || s.id;
              const h = actHours(a.key, sid);
              const pct = h === null ? '' : Math.round((h / a.hours) * 100).toString();
              return `<tr><td class="num">${i + 1}</td><td class="num">${s.studentId || ''}</td><td>${fullName(s)}</td>
                <td class="num">${h === null ? '' : h}</td><td class="num">${pct}</td><td class="num">${actSymbol(actResult(a.key, sid, a.hours))}</td></tr>`;
            }).join('')}</tbody>
          </table>
          <div style="margin-top:6px;font-size:16pt">เกณฑ์การประเมิน : มีเวลาเข้าร่วมกิจกรรมไม่น้อยกว่าร้อยละ 80 และผ่านจุดประสงค์สำคัญของกิจกรรม</div>
          <div class="sign-bottom">
            <div style="text-align:center;line-height:1">ลงชื่อ .....................................................<br/>( ${activityData?.teacherNames?.[a.key] || info?.homeTeacher1 || '.........................................'} )<br/>ครูผู้สอนกิจกรรม</div>
            <div style="text-align:center;line-height:1">ลงชื่อ .....................................................<br/>( ${info?.administratorName || '.........................................'} )<br/>ผู้อำนวยการโรงเรียน</div>
          </div>`;
      });
      pushSheets(forms, 60);
    }



    if (selected.includes('activities')) {
      pages.push(`${header('สรุปผลการประเมินกิจกรรมพัฒนาผู้เรียน')}
        <table style="margin-top:8px">
          <thead><tr><th style="width:36px">ที่</th><th>ชื่อ - นามสกุล</th>
            ${ACTIVITY_DEFS.map(a => `<th style="width:80px">${a.short}</th>`).join('')}
            <th style="width:80px">สรุปผล</th></tr></thead>
          <tbody>${students.map((s, i) => {
            const sid = s.studentId || s.id;
            const res = ACTIVITY_DEFS.map(a => actResult(a.key, sid, a.hours));
            const known = res.filter(r => r !== null);
            const summary = known.length === 0 ? '' : res.every(r => r === true) ? 'ผ่าน' : 'ไม่ผ่าน';
            return `<tr><td class="num">${i + 1}</td><td>${fullName(s)}</td>${res.map(r => `<td class="num">${actSymbol(r)}</td>`).join('')}<td class="num">${summary}</td></tr>`;
          }).join('')}</tbody>
        </table>`);
    }

    if (selected.includes('individual') || selected.includes('individualEval')) {
      const results = computeSubjectResults(students, selectedGrade, selectedAcademicYear, selectedSemester);
      const traitData = readJSON(`pp5-desirable-traits-${selectedGrade}-${selectedAcademicYear}-${selectedSemester}`);
      const readData = readJSON(`pp5-reading-analysis-${selectedGrade}-${selectedAcademicYear}-${selectedSemester}`);

      const gpaOf = (s: Student) => {
        let credits = 0, weighted = 0;
        results.forEach(r => { credits += r.def.credit; weighted += (r.results[s.id]?.grade || 0) * r.def.credit; });
        return credits ? weighted / credits : 0;
      };
      const ranked = [...students].sort((a, b) => gpaOf(b) - gpaOf(a));
      const rankOf = (s: Student) => ranked.findIndex(x => x.id === s.id) + 1;

      const signPair = `
        <div style="display:flex;justify-content:space-around;margin-top:12mm">
          <div style="text-align:center;line-height:1">ลงชื่อ .....................................................<br/>( ${info?.homeTeacher1 || '.........................................'} )<br/>ครูประจำชั้น</div>
          <div style="text-align:center;line-height:1">ลงชื่อ .....................................................<br/>( ${info?.administratorName || '.........................................'} )<br/>ผู้อำนวยการโรงเรียน</div>
        </div>`;

      students.forEach(s => {
        const sid = s.studentId || s.id;
        const traitRow: number[] = traitData?.scores?.[sid] || [];
        const traitSum = traitRow.reduce((a, b) => a + (Number(b) || 0), 0);
        const readRow: number[] = readData?.scores?.[sid] || [];
        const readSum = readRow.reduce((a, b) => a + (Number(b) || 0), 0);
        const actRes = ACTIVITY_DEFS.map(a => actResult(a.key, sid, a.hours));
        const actSummary = actRes.every(r => r === null) ? '' : actRes.every(r => r === true) ? 'ผ่าน' : 'ไม่ผ่าน';

        if (selected.includes('individual')) {
          let credits = 0, earned = 0, weighted = 0;
          const rows = results.map(r => {
            const res = r.results[s.id] || { score100: 0, grade: 0 };
            credits += r.def.credit;
            weighted += res.grade * r.def.credit;
            if (res.grade > 0) earned += r.def.credit;
            return `<tr><td class="num">${subjectCode(r.def.menuId, gradeNum)}</td><td>${r.def.name}</td>
              <td class="num">${r.def.credit.toFixed(1)}</td><td class="num">100</td>
              <td class="num">${Math.round(res.score100)}</td><td class="num">${res.grade.toFixed(1)}</td></tr>`;
          }).join('');
          const gpa = credits ? (weighted / credits).toFixed(2) : '0.00';
          pages.push(`${header('รายงานผลการพัฒนาคุณภาพผู้เรียนรายบุคคล')}
            <div style="margin:6px 0;font-size:16pt">ชื่อนักเรียน : ${fullName(s)} &nbsp;&nbsp; เลขประจำตัว : ${s.studentId || '-'}</div>
            <table>
              <thead><tr><th style="width:78px">รหัสวิชา</th><th>กลุ่มสาระการเรียนรู้</th>
                <th style="width:70px">น้ำหนัก<br/>หน่วยกิต</th><th style="width:60px">คะแนน<br/>เต็ม</th>
                <th style="width:60px">คะแนน<br/>ที่ได้</th><th style="width:60px">ระดับ<br/>ผลการเรียน</th></tr></thead>
              <tbody>${rows}</tbody>
            </table>
            <table style="margin-top:6px">
              <thead><tr><th colspan="2">สรุปผลการเรียน</th><th style="width:150px">ผลการประเมิน</th></tr></thead>
              <tbody>
                <tr><td colspan="2">จำนวนหน่วยกิตที่เรียน</td><td class="num">${credits.toFixed(1)}</td></tr>
                <tr><td colspan="2">จำนวนหน่วยกิตที่ได้</td><td class="num">${earned.toFixed(1)}</td></tr>
                <tr><td colspan="2">ระดับผลการเรียนเฉลี่ย (GPA)</td><td class="num">${gpa}</td></tr>
                <tr><td colspan="2">คุณลักษณะอันพึงประสงค์</td><td class="num">${traitSum ? traitLevel(traitSum) : ''}</td></tr>
                <tr><td colspan="2">การอ่าน คิดวิเคราะห์และเขียน</td><td class="num">${readSum ? readingLevel(readSum) : ''}</td></tr>
                <tr><td colspan="2">กิจกรรมพัฒนาผู้เรียน</td><td class="num">${actSummary}</td></tr>
                <tr><td colspan="2">สอบได้ลำดับที่</td><td class="num">${rankOf(s)} จาก ${students.length}</td></tr>
              </tbody>
            </table>
            ${signPair}`);
        }

        if (selected.includes('individualEval')) {
          pages.push(`${header('รายงานผลการประเมินรายบุคคล')}
            <div style="margin:6px 0;font-size:16pt">ชื่อนักเรียน : ${fullName(s)} &nbsp;&nbsp; เลขประจำตัว : ${s.studentId || '-'}</div>
            <table class="compact">
              <thead><tr><th>การประเมินการอ่าน คิดวิเคราะห์ และเขียน</th><th style="width:120px">คะแนน</th><th style="width:130px">ผลการประเมิน</th></tr></thead>
              <tbody>${READING_ITEMS.map((t, i) => {
                const v = Number(readRow[i] || 0);
                return `<tr><td>${t}</td><td class="num">${v || ''}</td><td class="num">${v ? readingLevel(v * 5) : ''}</td></tr>`;
              }).join('')}
              <tr><td style="font-weight:bold">สรุปผลการประเมินการอ่าน คิดวิเคราะห์ และเขียน</td><td class="num">${readSum || ''}</td><td class="num">${readSum ? readingLevel(readSum) : ''}</td></tr></tbody>
            </table>
            <table class="compact" style="margin-top:6px">
              <thead><tr><th>การประเมินคุณลักษณะอันพึงประสงค์</th><th style="width:120px">คะแนน</th><th style="width:130px">ผลการประเมิน</th></tr></thead>
              <tbody>${TRAITS.map((t, i) => {
                const v = Number(traitRow[i] || 0);
                return `<tr><td>${t}</td><td class="num">${v || ''}</td><td class="num">${v ? traitLevel(v * 8) : ''}</td></tr>`;
              }).join('')}
              <tr><td style="font-weight:bold">สรุปผลการประเมินคุณลักษณะอันพึงประสงค์</td><td class="num">${traitSum || ''}</td><td class="num">${traitSum ? traitLevel(traitSum) : ''}</td></tr></tbody>
            </table>
            <table class="compact" style="margin-top:6px">
              <thead><tr><th>การประเมินกิจกรรมพัฒนาผู้เรียน</th><th style="width:120px">เวลาเรียน</th><th style="width:130px">ผลการประเมิน</th></tr></thead>
              <tbody>${ACTIVITY_DEFS.map((a, i) => `<tr><td>${a.name}</td><td class="num">${a.hours} ชม.</td><td class="num">${actSymbol(actRes[i])}</td></tr>`).join('')}
              <tr><td style="font-weight:bold">สรุปผลการประเมินกิจกรรมพัฒนาผู้เรียน</td><td class="num">&nbsp;</td><td class="num">${actSummary}</td></tr></tbody>
            </table>
            ${signPair}`);
        }
      });
    }


    return pages.map((p, i) => `<div${i < pages.length - 1 ? ' class="page-break"' : ''}>${p}</div>`).join('');
  };

  const handlePrint = () => {
    if (selected.length === 0) { toast.error('กรุณาเลือกอย่างน้อย 1 ส่วน'); return; }
    const css = `.rot { writing-mode: vertical-rl; transform: rotate(180deg); white-space: nowrap; height: 155px; font-size: 15pt; line-height: 1; margin: 0 auto; }
      body, table { line-height: 1; }
      th, td { height: 7mm; }
      .compact th, .compact td { height: auto; padding: 0 5px; line-height: 1; }
      @page info-landscape { size: A4 landscape; margin: 10mm; }
      .info-page { page: info-landscape; }
      .ratio-table { break-inside: avoid; page-break-inside: avoid; }
      .sheet { min-height: 264mm; display: flex; flex-direction: column; }
      .part { flex: 1 1 0; display: flex; flex-direction: column; }
      .part + .part { padding-top: 4mm; }
      .sheet th, .sheet td { padding: 0 5px; height: var(--row); }
      .sign-bottom { display: flex; justify-content: space-around; margin-top: auto; padding-top: 7mm; }
      .info-table { margin-top: 8px; font-size: 16pt; }
      .info-table th, .info-table td { padding: 1px 6px; height: 7mm; }
      .nw { white-space: nowrap; }`;
    // ถ้าเลือกพิมพ์หน้านี้หน้าเดียว ตั้งกระดาษทั้งเอกสารเป็นแนวนอนด้วย
    const orientation = selected.length === 1 && selected[0] === 'basicInfo' ? 'landscape' : 'portrait';
    if (!openPrintWindow(`ปพ.5 ${selectedGrade} ปีการศึกษา ${selectedAcademicYear}`, buildHtml(), orientation, css)) {
      toast.error('กรุณาอนุญาต pop-ups เพื่อพิมพ์');
    }
  };

  return (
    <div className="space-y-4">
      <Card className="border-0 shadow-lg bg-gradient-to-r from-slate-700 to-gray-900">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <Button variant="ghost" onClick={onBack} className="text-white hover:bg-white/20">
              <ArrowLeft className="w-4 h-4 mr-2" />กลับ
            </Button>
            <CardTitle className="text-xl font-bold text-white flex items-center gap-2">
              <Printer className="w-6 h-6" />การสั่งพิมพ์ ปพ.5
            </CardTitle>
            <div className="text-white text-sm">ปีการศึกษา {selectedAcademicYear}</div>
          </div>
        </CardHeader>
      </Card>

      <Card>
        <CardContent className="pt-4 space-y-4">
          <div className="text-sm text-muted-foreground">
            เลือกส่วนที่ต้องการพิมพ์ ระบบจะรวมเป็นเอกสารเดียว (A4 แนวตั้ง) แยกหน้าให้อัตโนมัติ
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {SECTIONS.map(s => (
              <label key={s.id} className="flex items-center gap-2 border rounded p-2 cursor-pointer hover:bg-muted/50">
                <Checkbox checked={selected.includes(s.id)} onCheckedChange={() => toggle(s.id)} />
                <span>{s.label}</span>
              </label>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" onClick={() => setSelected(SECTIONS.map(s => s.id))}>เลือกทั้งหมด</Button>
            <Button variant="outline" onClick={() => setSelected([])}>ล้างการเลือก</Button>
            <Button onClick={handlePrint} disabled={loading} className="ml-auto bg-slate-800 hover:bg-slate-900">
              <Printer className="w-4 h-4 mr-1" />พิมพ์เอกสาร ({students.length} คน)
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PP5PrintCenter;