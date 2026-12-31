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
  { id: 'front', label: 'ปกสรุปผลการประเมินประจำชั้น' },
  { id: 'subjectCover', label: 'ปกอนุมัติผลการเรียนรายวิชา (ทุกวิชา)' },
  { id: 'evalCover', label: 'ปกอนุมัติคุณลักษณะฯ / อ่าน คิดวิเคราะห์ และเขียน' },
  { id: 'students', label: 'รายชื่อนักเรียน' },
  { id: 'basicInfo', label: 'ข้อมูลพื้นฐานนักเรียน (ผู้ปกครอง / ที่อยู่)' },
  { id: 'ratio', label: 'การกำหนดสัดส่วนคะแนน' },
  { id: 'grades', label: 'สรุปผลการเรียนรายวิชา (ระดับผลการเรียน)' },
  { id: 'elective', label: 'คะแนนรายวิชาเพิ่มเติม' },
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

// ตราสัญลักษณ์จากไฟล์ต้นแบบ ปพ.5 ของโรงเรียน
const EMBLEM = 'data:image/jpeg;base64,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';

const readJSON = (key: string): any => {
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
};

const traitLevel = (sum: number) => (sum >= 22 ? 'ดีเยี่ยม' : sum >= 16 ? 'ดี' : sum >= 8 ? 'ผ่าน' : 'ไม่ผ่าน');
const readingLevel = (sum: number) => (sum >= 14 ? 'ดีเยี่ยม' : sum >= 10 ? 'ดี' : sum >= 6 ? 'ผ่าน' : 'ไม่ผ่าน');
const LEVEL_CODE: Record<string, number> = { 'ดีเยี่ยม': 3, 'ดี': 2, 'ผ่าน': 1, 'ไม่ผ่าน': 0 };
const GRADE_LEVELS = [4, 3.5, 3, 2.5, 2, 1.5, 1, 0];
const LANDSCAPE_SECTIONS = ['basicInfo', 'grades', 'activityForms'];
const DOTS = '.....................................................';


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

    const coverData = readJSON(`pp5-cover-${selectedGrade}-${selectedAcademicYear}-${selectedSemester}`);
    const schoolName = info?.schoolName || coverData?.schoolName || 'บ้านดอนมูล';
    const homeTeacher = info?.homeTeacher1 || coverData?.teacher1 || '';
    const director = info?.administratorName || coverData?.administratorName || '';
    const subjectInfo = (menuId: string): any => {
      const id = menuId === 'anti-corruption' ? 'anticorrupt' : menuId === 'english-comm' ? 'english2' : menuId;
      return (info?.subjects || []).find((x: any) => x?.id === id);
    };

    // หัวปกแบบต้นแบบ: ปพ.5 มุมขวา ตรากลางหน้า และช่องกรอกข้อมูลแบบขีดเส้นใต้
    const field = (label: string, value: string | number = '', grow = 1) =>
      `<span class="fl">${label}</span><span class="fv" style="flex:${grow}">${value === '' ? '&nbsp;' : value}</span>`;
    const frow = (...parts: string[]) => `<div class="frow">${parts.join('')}</div>`;
    const coverHead = (rows: string[]) => `
      <div class="pp5no">ปพ.5</div>
      <div class="center"><img class="emblem" src="${EMBLEM}" alt="" />
        <div class="cover-title">แบบบันทึกผลการพัฒนาคุณภาพผู้เรียน</div></div>
      ${frow(field('โรงเรียน', schoolName))}
      ${frow(field('อำเภอ/เขต', info?.district || 'ทุ่งหัวช้าง'), field('จังหวัด', info?.province || 'ลำพูน'))}
      ${frow(field('ระดับ', 'ประถมศึกษา'), field('ชั้น', `ประถมศึกษาปีที่ ${gradeNum}`), field('ปีการศึกษา', selectedAcademicYear))}
      ${rows.join('')}`;
    const studentCount = () => `
      <div class="sec">สรุปจำนวนนักเรียน</div>
      <div class="count">
        ${frow(field('จำนวนนักเรียนทั้งหมด', students.length), '<span class="fl">คน</span>')}
        ${frow(field('จำหน่ายระหว่างปีการศึกษา'), '<span class="fl">คน</span>')}
        ${frow(field('ย้ายระหว่างปีการศึกษา'), '<span class="fl">คน</span>')}
        ${frow(field('สรุปจำนวนนักเรียนเมื่อสิ้นปีการศึกษา'), '<span class="fl">คน</span>')}
      </div>`;
    const signLine = (role: string, name = '') => `
      <div class="sg"><div>ลงชื่อ.............................................${role}</div><div>( ${name || DOTS} )</div></div>`;
    const approval = (title: string, first: string[]) => `
      <div class="sec">${title}</div>
      <div class="sg-col">
        ${first.join('')}
        <div class="propose">เรียนเสนอเพื่อโปรดพิจารณา</div>
        ${signLine('หัวหน้าฝ่ายวิชาการ', info?.academicHead)}
        <div class="choice">(&nbsp;&nbsp;&nbsp;) อนุมัติ &nbsp;&nbsp;&nbsp; (&nbsp;&nbsp;&nbsp;) ไม่อนุมัติ</div>
        ${signLine('ผู้อนุมัติผลการเรียน', director)}
        <div class="sg"><div>ผู้อำนวยการโรงเรียน${schoolName}</div><div>วันที่ ........ เดือน ................... พ.ศ. ..........</div></div>
      </div>`;
    const percent = (n: number, total: number) => (total ? ((n / total) * 100).toFixed(2) : '0.00');

    if (selected.includes('cover')) {
      pages.push(`<div class="cover">
        <div class="pp5no">ปพ.5</div>
        <div class="center" style="padding-top:6mm">
          <img class="emblem" src="${EMBLEM}" alt="" style="height:36mm" />
          <div style="font-size:24pt;font-weight:bold;margin-top:6mm">แบบบันทึกผลการพัฒนาคุณภาพผู้เรียน</div>
          <div style="font-size:20pt;font-weight:bold">ชั้นประถมศึกษาปีที่ ${gradeNum}</div>
          <div style="font-size:20pt;font-weight:bold">ปีการศึกษา ${selectedAcademicYear}</div>
          <div style="font-size:18pt;margin-top:5mm">โรงเรียน${schoolName}</div>
          ${info?.educationQualityCenter ? `<div style="font-size:18pt">ศูนย์พัฒนาคุณภาพการศึกษา${info.educationQualityCenter}</div>` : ''}
          <div style="font-size:18pt">สำนักงานเขตพื้นที่การศึกษาประถมศึกษา ${info?.primaryEducationArea || 'ลำพูน เขต 2'}</div>
        </div>
        <div class="count" style="margin-top:12mm">
          ${frow(field('จำนวนนักเรียนทั้งหมด', students.length), '<span class="fl">คน</span>')}
          ${['จำนวนนักเรียนที่ผ่านเกณฑ์', 'จำนวนนักเรียนที่ไม่ผ่านเกณฑ์', 'จำนวนนักเรียนที่จำหน่าย', 'จำนวนนักเรียนย้ายสถานศึกษา']
            .map(label => frow(field(label), '<span class="fl">คน</span>')).join('')}
        </div>
        <div class="sg-col" style="margin-top:12mm">
          ${signLine('ครูประจำชั้น', homeTeacher)}
          ${signLine('หัวหน้าระดับประถมศึกษา')}
          ${signLine('ฝ่ายวัดผลประเมินผล')}
          ${signLine('หัวหน้าฝ่ายวิชาการ', info?.academicHead)}
          ${signLine('ผู้อนุมัติผลการเรียน', director)}
          <div class="sg"><div>ผู้อำนวยการโรงเรียน${schoolName}</div><div>วันที่ ........ เดือน ................... พ.ศ. ..........</div></div>
        </div></div>`);
    }

    if (selected.includes('front')) {
      const results = computeSubjectResults(students, selectedGrade, selectedAcademicYear, selectedSemester);
      const group = (title: string, category: string) => {
        const list = results.filter(r => r.def.category === category);
        if (!list.length) return '';
        return `<tr class="grp"><td colspan="11">${title}</td></tr>${list.map(r => {
          const done = students.map(s => r.results[s.id]).filter(v => v?.hasData);
          return `<tr><td>${r.def.name}</td>${GRADE_LEVELS.map(g =>
            `<td class="num">${done.length ? done.filter(v => v.grade === g).length : ''}</td>`).join('')}<td></td><td></td></tr>`;
        }).join('')}`;
      };
      pages.push(`<div class="cover">
        ${coverHead([frow(field('ครูประจำชั้น', homeTeacher))])}
        ${studentCount()}
        <div class="sec">สรุปผลการประเมิน</div>
        <table class="cv-table">
          <thead><tr><th rowspan="2">กลุ่มสาระการเรียนรู้</th><th colspan="10">ระดับผลการเรียน</th></tr>
            <tr>${[...GRADE_LEVELS, 'ร', 'มส'].map(g => `<th style="width:10mm">${g}</th>`).join('')}</tr></thead>
          <tbody>${group('สาระการเรียนรู้พื้นฐาน', 'core')}${group('สาระการเรียนรู้เพิ่มเติม', 'elective')}</tbody>
        </table>
        <div class="sg-col" style="margin-top:9mm">${signLine('ครูประจำชั้น', homeTeacher)}</div></div>`);
    }

    if (selected.includes('subjectCover')) {
      computeSubjectResults(students, selectedGrade, selectedAcademicYear, selectedSemester).forEach(r => {
        const done = students.map(s => r.results[s.id]).filter(v => v?.hasData);
        const subject = subjectInfo(r.def.menuId);
        const weekly = Number(subject?.hoursPerYear) > 0 ? Number(subject.hoursPerYear) / 40 : r.def.credit;
        const counts = GRADE_LEVELS.map(g => done.filter(v => v.grade === g).length);
        pages.push(`<div class="cover">
          ${coverHead([
            frow(field('กลุ่มสาระการเรียนรู้', r.def.name, 2), field('เวลาเรียน', weekly), '<span class="fl">ชั่วโมง/สัปดาห์</span>'),
            frow(field('ครูผู้สอน', subject?.teacherName || '')),
            frow(field('ครูประจำชั้น', homeTeacher)),
          ])}
          ${studentCount()}
          <div class="sec">สรุปผลการประเมิน</div>
          <table class="cv-table">
            <thead><tr><th rowspan="2">จำนวนนักเรียน<br/>(คน)</th><th colspan="10">ระดับผลการเรียน</th></tr>
              <tr>${[...GRADE_LEVELS, 'ร', 'มส'].map(g => `<th style="width:12mm">${g}</th>`).join('')}</tr></thead>
            <tbody>
              <tr><td class="num">${students.length}</td>${counts.map(n => `<td class="num">${done.length ? n : ''}</td>`).join('')}<td></td><td></td></tr>
              <tr><td class="num">คิดเป็นร้อยละ</td>${counts.map(n => `<td class="num" style="font-size:13pt">${done.length ? percent(n, done.length) : ''}</td>`).join('')}<td></td><td></td></tr>
            </tbody>
          </table>
          ${approval('การอนุมัติผลการเรียน', [
            signLine('ครูผู้สอน', subject?.teacherName),
            signLine('หัวหน้ากลุ่มสาระฯ'),
            signLine('ฝ่ายวัดผลประเมินผล'),
          ])}</div>`);
      });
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
      const traitData = readJSON(`pp5-desirable-traits-${selectedGrade}-${selectedAcademicYear}-${selectedSemester}`);
      const readData = readJSON(`pp5-reading-analysis-${selectedGrade}-${selectedAcademicYear}-${selectedSemester}`);
      const activity = readJSON(`pp5-student-activity-${selectedGrade}-${selectedAcademicYear}-${selectedSemester}`);
      const sumOf = (row?: number[]) => (row || []).reduce((a, b) => a + (Number(b) || 0), 0);
      const totalCredit = results.reduce((a, r) => a + r.def.credit, 0);
      const gpas = students.map(s => totalCredit
        ? results.reduce((a, r) => a + (r.results[s.id]?.grade || 0) * r.def.credit, 0) / totalCredit : 0);
      const hasGrade = (s: Student) => results.some(r => r.results[s.id]?.hasData);
      const activityText = (sid: string) => {
        if (!activity) return '';
        const ok = ACTIVITY_DEFS.every(a => {
          const row: number[] = activity.scores?.[a.key]?.[sid] || new Array(a.hours).fill(1);
          return sumOf(row) / row.length >= 0.8;
        });
        return ok ? 'ผ่าน' : 'ไม่ผ่าน';
      };
      const vhead = (text: string) => `<th class="vcol"><div class="rotw">${text}</div></th>`;
      pages.push(`<div class="land-page">
        <div class="doc-head">
          <b>ผลสัมฤทธิ์ทางการเรียนของนักเรียนชั้นประถมศึกษาปีที่ ${gradeNum} ปีการศึกษา ${selectedAcademicYear}</b><br/>
          โรงเรียน${info?.schoolName || 'บ้านดอนมูล'} ตำบล${info?.subDistrict || 'บ้านปวง'} อำเภอ${info?.district || 'ทุ่งหัวช้าง'} จังหวัด${info?.province || 'ลำพูน'}<br/>
          สำนักงานเขตพื้นที่การศึกษาประถมศึกษา${info?.primaryEducationArea || 'ลำพูน เขต 2'}
        </div>
        <table class="grid-table">
          <thead>
            <tr><th style="width:11mm">เลขที่</th><th>ชื่อ - นามสกุล</th>
              ${results.map(r => vhead(r.def.name)).join('')}
              ${['เกรดเฉลี่ย', 'ลำดับที่'].map(vhead).join('')}
              ${['คุณลักษณะอันพึงประสงค์', 'อ่าน คิดวิเคราะห์ และเขียน', 'กิจกรรมพัฒนาผู้เรียน'].map(t => `<th style="width:16mm;vertical-align:bottom"><div class="rotw">${t}</div></th>`).join('')}</tr>
            <tr><th></th><th>จำนวนหน่วยกิต</th>${results.map(r => `<th>${r.def.credit.toFixed(1)}</th>`).join('')}
              <th>${totalCredit.toFixed(1)}</th><th></th><th></th><th></th><th></th></tr>
          </thead>
          <tbody>${students.map((s, i) => {
            const sid = s.studentId || s.id;
            const trait = sumOf(traitData?.scores?.[sid]);
            const read = sumOf(readData?.scores?.[sid]);
            return `<tr><td class="num">${i + 1}</td><td>${fullName(s)}</td>
              ${results.map(r => `<td class="num">${r.results[s.id]?.hasData ? r.results[s.id].grade : ''}</td>`).join('')}
              <td class="num">${hasGrade(s) ? gpas[i].toFixed(2) : ''}</td><td class="num">${hasGrade(s) ? 1 + gpas.filter(g => g > gpas[i]).length : ''}</td>
              <td class="num nw">${trait ? traitLevel(trait) : ''}</td><td class="num nw">${read ? readingLevel(read) : ''}</td>
              <td class="num">${activityText(sid)}</td></tr>`;
          }).join('')}</tbody>
        </table></div>`);
    }

    if (selected.includes('elective')) {
      const results = computeSubjectResults(students, selectedGrade, selectedAcademicYear, selectedSemester)
        .filter(r => r.def.category === 'elective');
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
    // ตารางแบบต้นแบบ: มีช่องคะแนนรายข้อ รวม ระดับ (0-3) และสรุปผล
    const itemTable = (title: string, items: string[], data: any, level: (n: number) => string, itemMm: number) => `
      <div class="center"><div class="title">${title}</div>
        <div class="subtitle">โรงเรียน${info?.schoolName || 'บ้านดอนมูล'} ชั้นประถมศึกษาปีที่ ${gradeNum} ปีการศึกษา ${selectedAcademicYear}</div></div>
      <table class="grid-table" style="margin-top:6px">
        <thead><tr><th style="width:9mm">ที่</th><th>ชื่อ - นามสกุล</th>
          ${items.map(t => `<th style="width:${itemMm}mm"><div class="rotw short">${t.replace(/^\d+\.\s*(สามารถ)?/, '')}</div></th>`).join('')}
          <th style="width:12mm">รวม<br/>คะแนน</th><th style="width:12mm">ระดับ<br/>(0-3)</th><th style="width:17mm">สรุปผล</th></tr></thead>
        <tbody>${students.map((s, i) => {
          const row: number[] = data?.scores?.[s.studentId || s.id] || [];
          const sum = row.reduce((a: number, b: number) => a + (Number(b) || 0), 0);
          return `<tr><td class="num">${i + 1}</td><td>${fullName(s)}</td>
            ${items.map((_, k) => `<td class="num">${row[k] ?? ''}</td>`).join('')}
            <td class="num">${sum || ''}</td><td class="num">${sum ? LEVEL_CODE[level(sum)] : ''}</td><td class="num">${sum ? level(sum) : ''}</td></tr>`;
        }).join('')}</tbody>
      </table>`;
    if (selected.includes('traits')) {
      summaryBlocks.push(itemTable('แบบสรุปการประเมินคุณลักษณะอันพึงประสงค์', TRAITS,
        readJSON(`pp5-desirable-traits-${selectedGrade}-${selectedAcademicYear}-${selectedSemester}`), traitLevel, 9));
    }
    if (selected.includes('reading')) {
      summaryBlocks.push(itemTable('แบบสรุปการประเมิน การอ่าน คิดวิเคราะห์ และเขียน', READING_ITEMS,
        readJSON(`pp5-reading-analysis-${selectedGrade}-${selectedAcademicYear}-${selectedSemester}`), readingLevel, 12));
    }

    pushSheets(summaryBlocks, 72);

    const activityData = readJSON(`pp5-student-activity-${selectedGrade}-${selectedAcademicYear}-${selectedSemester}`);
    // หน้าประเมินกิจกรรมบนจอถือว่านักเรียนที่ไม่ได้แก้ไขเข้าร่วมครบ หน้าพิมพ์จึงใช้ค่าเดียวกัน
    const actRow = (key: string, sid: string, hours: number): number[] | undefined => {
      const row: number[] | undefined = activityData?.scores?.[key]?.[sid];
      if (row && row.length === hours) return row;
      return activityData ? new Array(hours).fill(1) : undefined;
    };
    const actResult = (key: string, sid: string, hours: number): boolean | null => {
      const row = actRow(key, sid, hours);
      if (!row) return null;
      const attended = row.reduce((a: number, b: number) => a + (Number(b) || 0), 0);
      return attended / row.length >= 0.8;
    };
    const actSymbol = (v: boolean | null) => (v === null ? '' : v ? 'ผ.' : 'มผ.');

    if (selected.includes('activityCover')) {
      const counts = ACTIVITY_DEFS.map(a => {
        const res = students.map(s => actResult(a.key, s.studentId || s.id, a.hours));
        return [res.filter(r => r === true).length, res.filter(r => r === false).length];
      });
      const cells = (fn: (n: number) => string) => counts.map(([p, f]) =>
        `<td class="num">${activityData ? fn(p) : ''}</td><td class="num">${activityData ? fn(f) : ''}</td>`).join('');
      pages.push(`<div class="cover">
        ${coverHead([
          frow(field('ผลการประเมิน', 'กิจกรรมพัฒนาผู้เรียน')),
          frow(field('ครูประจำชั้น', homeTeacher)),
        ])}
        ${studentCount()}
        <div class="sec">ผลการประเมินกิจกรรมพัฒนาผู้เรียน</div>
        <table class="cv-table">
          <thead><tr><th rowspan="2">จำนวนนักเรียน<br/>(คน)</th><th colspan="2">แนะแนว</th><th colspan="2">ลูกเสือ เนตรนารีฯ</th><th colspan="2">ชุมนุม/ชมรม</th><th colspan="2">สาธารณประโยชน์</th></tr>
            <tr>${'<th>ผ่าน</th><th>ไม่ผ่าน</th>'.repeat(4)}</tr></thead>
          <tbody><tr><td class="num">${students.length}</td>${cells(String)}</tr>
            <tr><td class="num">คิดเป็นร้อยละ</td>${cells(n => percent(n, students.length))}</tr></tbody>
        </table>
        ${approval('การอนุมัติผลการประเมิน', [
          signLine('ครูประจำชั้น', homeTeacher),
          signLine('หัวหน้าระดับประถมศึกษา'),
          signLine('ฝ่ายวัดผลประเมินผล'),
        ])}</div>`);
    }

    if (selected.includes('evalCover')) {
      const table = (title: string, data: any, level: (n: number) => string) => {
        const levels = students.map(s => {
          const sum = (data?.scores?.[s.studentId || s.id] || []).reduce((a: number, b: number) => a + (Number(b) || 0), 0);
          return sum ? level(sum) : '';
        });
        const done = levels.filter(Boolean).length;
        const names = ['ดีเยี่ยม', 'ดี', 'ผ่าน', 'ไม่ผ่าน'];
        const n = names.map(name => levels.filter(l => l === name).length);
        return `<table class="cv-table" style="margin-top:2mm">
          <thead><tr><th rowspan="2" style="width:34mm">จำนวนนักเรียน<br/>(คน)</th><th colspan="4">${title}</th></tr>
            <tr>${names.map(x => `<th style="width:30mm">${x}</th>`).join('')}</tr></thead>
          <tbody><tr><td class="num">${students.length}</td>${n.map(v => `<td class="num">${done ? v : ''}</td>`).join('')}</tr>
            <tr><td class="num">คิดเป็นร้อยละ</td>${n.map(v => `<td class="num">${done ? percent(v, done) : ''}</td>`).join('')}</tr></tbody>
        </table>`;
      };
      pages.push(`<div class="cover">
        ${coverHead([
          frow(field('ผลการประเมิน', 'คุณลักษณะอันพึงประสงค์ / การอ่าน คิดวิเคราะห์ และเขียน')),
          frow(field('ครูประจำชั้น', homeTeacher)),
        ])}
        ${studentCount()}
        <div class="sec">สรุปผลการประเมิน</div>
        ${table('คุณลักษณะอันพึงประสงค์', readJSON(`pp5-desirable-traits-${selectedGrade}-${selectedAcademicYear}-${selectedSemester}`), traitLevel)}
        ${table('การอ่าน คิดวิเคราะห์ และเขียน', readJSON(`pp5-reading-analysis-${selectedGrade}-${selectedAcademicYear}-${selectedSemester}`), readingLevel)}
        ${approval('การอนุมัติผลการประเมิน', [
          signLine('ครูประจำชั้น', homeTeacher),
          signLine('ฝ่ายวัดผลประเมินผล'),
        ])}</div>`);
    }

    if (selected.includes('activityForms')) {
      // ตารางเช็คเวลาเข้าร่วมรายชั่วโมงแบบต้นแบบ กิจกรรมละ 1 หน้า A4 แนวนอน
      const rowMm = Math.min(6.2, 132 / Math.max(students.length, 20));
      const rowPt = Math.min(15, Math.floor(rowMm * 2.6 * 2) / 2);
      ACTIVITY_DEFS.forEach(a => {
        const hours = Array.from({ length: a.hours }, (_, i) => i);
        const blank = Math.max(0, 20 - students.length);
        pages.push(`<div class="land-page">
          <div class="center"><div class="title">แบบสรุปการประเมิน${a.name}</div>
            <div class="subtitle">ชั้นประถมศึกษาปีที่ ${gradeNum} โรงเรียน${info?.schoolName || 'บ้านดอนมูล'} ปีการศึกษา ${selectedAcademicYear}</div></div>
          <table class="grid-table act-grid" style="--row:${rowMm.toFixed(2)}mm;--fs:${rowPt}pt;margin-top:5px">
            <thead><tr><th rowspan="2" style="width:8mm">ที่</th><th rowspan="2" style="width:56mm">ชื่อ - นามสกุล</th>
                <th colspan="${a.hours}">${a.name} ชั่วโมงที่</th><th rowspan="2" style="width:11mm">รวม</th><th rowspan="2" style="width:10mm">ผล</th></tr>
              <tr>${hours.map(i => `<th class="hr">${i + 1}</th>`).join('')}</tr></thead>
            <tbody>${students.map((s, i) => {
              const sid = s.studentId || s.id;
              const row = actRow(a.key, sid, a.hours);
              return `<tr><td class="num">${i + 1}</td><td>${fullName(s)}</td>
                ${hours.map(h => `<td class="hr">${!row ? '' : row[h] === 1 ? 'ผ' : 'มผ'}</td>`).join('')}
                <td class="num">${row ? row.reduce((x, y) => x + (Number(y) || 0), 0) : ''}</td>
                <td class="num">${actSymbol(actResult(a.key, sid, a.hours))}</td></tr>`;
            }).join('')}${Array.from({ length: blank }, () => `<tr>${'<td></td>'.repeat(a.hours + 4)}</tr>`).join('')}</tbody>
          </table>
          <div style="margin-top:4px">เกณฑ์การประเมิน : มีเวลาเข้าร่วมกิจกรรมไม่น้อยกว่าร้อยละ 80 และผ่านจุดประสงค์สำคัญของกิจกรรม</div>
          <div class="sign-row">
            ${signLine('ครูผู้ประเมิน', activityData?.teacherNames?.[a.key]?.trim() || homeTeacher)}
            ${signLine('ผู้อำนวยการโรงเรียน', director)}
          </div></div>`);
      });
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
      .info-page, .land-page { page: info-landscape; }
      .cover { line-height: 1; position: relative; }
      .pp5no { position: absolute; right: 0; top: 0; }
      .emblem { height: 22mm; }
      .cover-title { font-weight: bold; margin: 1mm 0 1mm; }
      .frow { display: flex; align-items: flex-end; gap: 6px; margin-top: 1.6mm; }
      .fl { white-space: nowrap; font-weight: bold; }
      .fv { border-bottom: 1px solid #000; text-align: center; min-width: 0; line-height: 1.05; }
      .count { margin: 0 14mm 0 22mm; }
      .count .fl { font-weight: normal; }
      .sec { font-weight: bold; margin: 2.5mm 0 1mm; }
      .cv-table th, .cv-table td { padding: 0 3px; height: 6.2mm; background: #fff; }
      .cv-table .grp td { font-weight: bold; background: #ddd; }
      .sg-col { margin-left: 34%; }
      .sg { text-align: center; line-height: 1; margin-top: 2.2mm; }
      .propose { font-weight: bold; margin-top: 2.5mm; }
      .choice { text-align: center; margin-top: 2.2mm; }
      .doc-head { text-align: right; margin-bottom: 4px; line-height: 1.05; }
      .grid-table th, .grid-table td { padding: 0 2px; background: #fff; }
      .vcol { width: 11mm; vertical-align: bottom; }
      .rotw { writing-mode: vertical-rl; transform: rotate(180deg); height: 50mm; margin: 0 auto; line-height: 1; font-size: 15pt; }
      .rotw.short { height: 42mm; font-size: 14pt; }
      .act-grid tbody td { height: var(--row); line-height: 1; font-size: var(--fs); }
      .act-grid { table-layout: fixed; }
      .act-grid th, .act-grid td { padding: 0; overflow: hidden; }
      .act-grid tbody td:nth-child(2) { padding: 0 2px; white-space: nowrap; }
      .act-grid tbody td.hr { text-align: center; font-size: min(13.5pt, var(--fs)); font-weight: normal; }
      .act-grid th.hr { font-size: 10.5pt; }
      .sign-row { display: flex; justify-content: space-around; break-inside: avoid; }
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
    const orientation = selected.every(id => LANDSCAPE_SECTIONS.includes(id)) ? 'landscape' : 'portrait';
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