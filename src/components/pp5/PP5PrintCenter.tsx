import React, { useEffect, useMemo, useRef, useState } from 'react';
import { EMBLEM } from '@/utils/emblem';
import { formatThaiDate } from './ThaiDatePicker';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Check, Printer } from 'lucide-react';
import PP5Attendance from './PP5Attendance';
import PP5AttendanceHoursSummary from './PP5AttendanceHoursSummary';
import CurriculumIndicators from './CurriculumIndicators';
import IndicatorScoreEntry from './IndicatorScoreEntry';
import ElectiveScoreEntry from './ElectiveScoreEntry';
import StandardReport from './StandardReport';
import AchievementAnalysisReport from './AchievementAnalysisReport';
import { getDefaultSubjectsForGrade, type SubjectInfo } from './types';
import { getStudents } from '@/utils/studentStorage';
import type { Student } from '@/types/student';
import {
  computeSubjectResults, sortStudents, fullName, getBasicInfo, PP5_SUBJECTS,
} from '@/utils/pp5GradeCalc';
import { openPrintWindow } from '@/utils/pp5Print';
import { readSubjectHeads } from './BasicInfoEntry';
import { toast } from 'sonner';

interface Props {
  selectedGrade: string;
  selectedSemester: string;
  selectedAcademicYear: string;
  onBack: () => void;
}

type PrintFilter = { subject?: string; activity?: string };
type PrintJob = { ids: string[]; only?: PrintFilter };
type PrintAction = { key: string; label: string; job?: PrintJob; screen?: () => React.ReactNode };
type PrintGroup = { no: number; title: string; actions: PrintAction[] };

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

// ตราโรงเรียนบ้านดอนมูล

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

  // ติ๊กว่าพิมพ์ข้อไหนแล้ว เก็บในเครื่องนี้ (ไม่ใช้ key pp5- จึงไม่ซิงก์)
  const doneKey = `dm-print-done-${selectedGrade}-${selectedAcademicYear}-${selectedSemester}`;
  const [done, setDone] = useState<string[]>(() => readJSON(doneKey) || []);
  useEffect(() => { setDone(readJSON(doneKey) || []); }, [doneKey]);
  const saveDone = (next: string[]) => {
    setDone(next);
    try { localStorage.setItem(doneKey, JSON.stringify(next)); } catch { /* พื้นที่เต็ม */ }
  };
  // หน้าจอของเมนูอื่นที่เปิดซ้อนในหน้านี้
  const [view, setView] = useState<PrintAction | null>(null);
  // กลับจากหน้าอื่นแล้วเลื่อนมาที่รายการเดิม ไม่ต้องไล่หาใหม่
  const lastKey = useRef('');
  useEffect(() => {
    if (!view && lastKey.current) document.getElementById(`print-row-${lastKey.current}`)?.scrollIntoView({ block: 'center' });
  }, [view]);

  const gradeNum = selectedGrade.replace('ป.', '');
  const header = (title: string) => `
    <div class="center">
      <div class="title">${title}</div>
      <div class="subtitle">โรงเรียน${info?.schoolName || 'บ้านดอนมูล'} ชั้นประถมศึกษาปีที่ ${gradeNum} ปีการศึกษา ${selectedAcademicYear}</div>
    </div>`;

  // สร้างหน้าพิมพ์ของส่วนที่ระบุ (subject / activity = เฉพาะวิชาหรือกิจกรรมนั้น)
  const buildPages = (selected: string[], only: PrintFilter = {}): string[] => {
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
    // ครูประจำชั้นมี 2 คน ให้แสดงและเว้นช่องลงชื่อครบทั้ง 2 คน
    const homeTeachers: string[] = [homeTeacher, info?.homeTeacher2 || coverData?.teacher2 || '']
      .map((n: string) => n.trim()).filter(Boolean);
    const homeNames = homeTeachers.join(' และ ');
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
      <div class="two">
        ${frow(field('จำนวนนักเรียนทั้งหมด', students.length), '<span class="fl">คน</span>')}
        ${frow(field('จำหน่ายระหว่างปีการศึกษา'), '<span class="fl">คน</span>')}
        ${frow(field('ย้ายระหว่างปีการศึกษา'), '<span class="fl">คน</span>')}
        ${frow(field('สรุปจำนวนนักเรียนเมื่อสิ้นปีการศึกษา'), '<span class="fl">คน</span>')}
      </div>`;
    // วันที่อนุมัติจากหน้า "ข้อมูลทั่วไป" ถ้ายังไม่กรอกจะเว้นจุดไว้ให้เขียนเอง
    const [ay, am, ad] = formatThaiDate(info?.approvalDate).split(' ');
    const approvalDateText = ay
      ? `วันที่ ${ay} เดือน ${am} พ.ศ. ${ad}`
      : 'วันที่ ........ เดือน ................... พ.ศ. ..........';
    const signLine = (role: string, name = '') => `
      <div class="sg"><div>ลงชื่อ.............................................${role}</div><div>( ${name || DOTS} )</div></div>`;
    const signHome = () => (homeTeachers.length < 2
      ? signLine('ครูประจำชั้น', homeTeachers[0])
      : `<div class="pair">${homeTeachers.map(n => `
          <div class="sg"><div>ลงชื่อ.................................ครูประจำชั้น</div><div>( ${n} )</div></div>`).join('')}</div>`);
    const assessor = info?.assessmentEvaluator || '';
    const heads = readSubjectHeads(selectedAcademicYear);
    // รายวิชาเพิ่มเติมนับตามกลุ่มสาระที่สังกัด
    const headOf = (menuId: string, name: string) => {
      const fixed: Record<string, string> = { history: 'social', 'anti-corruption': 'social', 'english-comm': 'english' };
      const group = fixed[menuId] || (heads[menuId] !== undefined ? menuId
        : name.includes('วิทย') ? 'science' : name.includes('คณิต') ? 'math' : name.includes('อังกฤษ') ? 'english' : menuId);
      return heads[group] || '';
    };
    const approval = (title: string, first: string[]) => `
      <div class="sec">${title}</div>
      <div class="sg-col">
        ${first.join('')}
        <div class="propose">เรียนเสนอเพื่อโปรดพิจารณา</div>
        ${signLine('หัวหน้าฝ่ายวิชาการ', info?.academicHead)}
        <div class="choice"><span class="box"></span>อนุมัติ<span class="box" style="margin-left:12mm"></span>ไม่อนุมัติ</div>
        ${signLine('ผู้อนุมัติผลการเรียน', director)}
        <div class="sg sg-date"><div>ผู้อำนวยการโรงเรียน${schoolName}</div><div>${approvalDateText}</div></div>
      </div>`;
    const percent = (n: number, total: number) => (total ? ((n / total) * 100).toFixed(2) : '0.00');

    if (selected.includes('cover')) {
      pages.push(`<div class="cover">
        <div class="pp5no">ปพ.5</div>
        <div class="center" style="padding-top:6mm">
          <img class="emblem" src="${EMBLEM}" alt="" style="height:28mm" />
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
          ${signHome()}
          ${signLine('ฝ่ายวัดผลประเมินผล', assessor)}
          ${signLine('หัวหน้าฝ่ายวิชาการ', info?.academicHead)}
          ${signLine('ผู้อนุมัติผลการเรียน', director)}
          <div class="sg sg-date"><div>ผู้อำนวยการโรงเรียน${schoolName}</div><div>${approvalDateText}</div></div>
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
        ${coverHead([frow(field('ครูประจำชั้น', homeNames))])}
        ${studentCount()}
        <div class="sec">สรุปผลการประเมิน</div>
        <table class="cv-table">
          <thead><tr><th rowspan="2">กลุ่มสาระการเรียนรู้</th><th colspan="10">ระดับผลการเรียน</th></tr>
            <tr>${[...GRADE_LEVELS, 'ร', 'มส'].map(g => `<th style="width:10mm">${g}</th>`).join('')}</tr></thead>
          <tbody>${group('สาระการเรียนรู้พื้นฐาน', 'core')}${group('สาระการเรียนรู้เพิ่มเติม', 'elective')}</tbody>
        </table>
        <div class="sg-col" style="margin-top:9mm">${signHome()}</div></div>`);
    }

    if (selected.includes('subjectCover')) {
      computeSubjectResults(students, selectedGrade, selectedAcademicYear, selectedSemester)
        .filter(r => !only.subject || r.def.menuId === only.subject).forEach(r => {
        const done = students.map(s => r.results[s.id]).filter(v => v?.hasData);
        const subject = subjectInfo(r.def.menuId);
        const weekly = Number(subject?.hoursPerYear) > 0 ? Number(subject.hoursPerYear) / 40 : r.def.credit;
        const counts = GRADE_LEVELS.map(g => done.filter(v => v.grade === g).length);
        pages.push(`<div class="cover">
          ${coverHead([
            frow(field('กลุ่มสาระการเรียนรู้', r.def.name, 2), field('เวลาเรียน', weekly), '<span class="fl">ชั่วโมง/สัปดาห์</span>'),
            frow(field('ครูผู้สอน', subject?.teacherName || '')),
            frow(field('ครูประจำชั้น', homeNames)),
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
            signLine('หัวหน้ากลุ่มสาระฯ', headOf(r.def.menuId, r.def.name)),
            signLine('ฝ่ายวัดผลประเมินผล', assessor),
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
        .filter(r => r.def.category === 'elective' && (!only.subject || r.def.menuId === only.subject));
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
          frow(field('ครูประจำชั้น', homeNames)),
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
          signHome(),
          signLine('ฝ่ายวัดผลประเมินผล', assessor),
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
          frow(field('ครูประจำชั้น', homeNames)),
        ])}
        ${studentCount()}
        <div class="sec">สรุปผลการประเมิน</div>
        ${table('คุณลักษณะอันพึงประสงค์', readJSON(`pp5-desirable-traits-${selectedGrade}-${selectedAcademicYear}-${selectedSemester}`), traitLevel)}
        ${table('การอ่าน คิดวิเคราะห์ และเขียน', readJSON(`pp5-reading-analysis-${selectedGrade}-${selectedAcademicYear}-${selectedSemester}`), readingLevel)}
        ${approval('การอนุมัติผลการประเมิน', [
          signHome(),
          signLine('ฝ่ายวัดผลประเมินผล', assessor),
        ])}</div>`);
    }

    if (selected.includes('activityForms')) {
      // ตารางเช็คเวลาเข้าร่วมรายชั่วโมงแบบต้นแบบ กิจกรรมละ 1 หน้า A4 แนวนอน
      const rowMm = Math.min(6.2, 132 / Math.max(students.length, 20));
      const rowPt = Math.min(15, Math.floor(rowMm * 2.6 * 2) / 2);
      ACTIVITY_DEFS.filter(a => !only.activity || a.key === only.activity).forEach(a => {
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
        <div style="display:flex;flex-wrap:wrap;justify-content:space-around;row-gap:8mm;margin-top:11mm">
          ${(homeTeachers.length ? homeTeachers : [DOTS]).map(n => `<div style="text-align:center;line-height:1">ลงชื่อ ${homeTeachers.length > 1 ? '..............................' : DOTS}<br/>( ${n} )<br/>ครูประจำชั้น</div>`).join('')}
          <div style="text-align:center;line-height:1;${homeTeachers.length > 1 ? 'flex-basis:100%' : ''}">ลงชื่อ .....................................................<br/>( ${info?.administratorName || '.........................................'} )<br/>ผู้อำนวยการโรงเรียน</div>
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


    return pages;
  };

  const printJobs = (title: string, jobs: PrintJob[]): boolean => {
    const pages = jobs.flatMap(job => buildPages(job.ids, job.only));
    if (pages.length === 0) { toast.error('ยังไม่มีข้อมูลสำหรับพิมพ์ข้อนี้'); return false; }
    const html = pages.map((p, i) => `<div${i < pages.length - 1 ? ' class="page-break"' : ''}>${p}</div>`).join('');
    const css = `.rot { writing-mode: vertical-rl; transform: rotate(180deg); white-space: nowrap; height: 155px; font-size: 15pt; line-height: 1; margin: 0 auto; }
      body, table { line-height: 1; }
      th, td { height: 7mm; }
      .compact th, .compact td { height: auto; padding: 0 5px; line-height: 1; }
      @page info-landscape { size: A4 landscape; margin: 10mm; }
      .info-page, .land-page { page: info-landscape; }
      .cover { line-height: 1; position: relative; }
      .pp5no { position: absolute; right: 0; top: 0; }
      .emblem { height: 23mm; }
      .cover-title { font-weight: bold; margin: 1mm 0 1mm; }
      .frow { display: flex; align-items: flex-end; gap: 6px; margin-top: 1.6mm; }
      .fl { white-space: nowrap; font-weight: bold; }
      .fv { border-bottom: 1px solid #000; text-align: center; min-width: 0; line-height: 1.05; }
      .count { margin: 0 14mm 0 22mm; }
      .count .fl { font-weight: normal; }
      /* เส้นใต้ยังเริ่มต่อจากหัวข้อเหมือนเดิม ย้ายเฉพาะข้อความให้ชิดซ้ายในแนวเดียวกัน */
      .cover > .frow > .fl:first-child { min-width: 40mm; display: flex; }
      .cover > .frow > .fl:first-child::after { content: ''; flex: 1; border-bottom: 1px solid #000; margin: 0 -6px 0 6px; }
      .cover > .frow > .fv { text-align: left; padding-left: 4mm; }
      .sec { font-weight: bold; margin: 2.5mm 0 1mm; }
      .cv-table th, .cv-table td { padding: 0 3px; height: 6.2mm; background: #fff; }
      .cv-table .grp td { font-weight: bold; background: #ddd; }
      .sg-col { margin-left: 34%; }
      .sg { text-align: center; line-height: 1.1; margin-top: 6.3mm; break-inside: avoid; }
      .sg-date { margin-top: 0; }
      .pair { display: flex; margin-left: -51.5%; }
      .pair > .sg { flex: 1; }
      .box { display: inline-block; width: 4.5mm; height: 4.5mm; border: 1.2px solid #000; margin-right: 2mm; vertical-align: -0.6mm; }
      .two { display: grid; grid-template-columns: 1fr 1fr; column-gap: 8mm; margin: 0 4mm; }
      .propose { font-weight: bold; margin-top: 2.5mm; }
      .choice { text-align: center; margin-top: 3mm; }
      .doc-head { text-align: center; margin-bottom: 4px; line-height: 1.05; }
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
    // ถ้าทุกส่วนเป็นแนวนอน ตั้งกระดาษทั้งเอกสารเป็นแนวนอนด้วย
    const orientation = jobs.every(j => j.ids.every(id => LANDSCAPE_SECTIONS.includes(id))) ? 'landscape' : 'portrait';
    if (!openPrintWindow(title, html, orientation, css)) {
      toast.error('กรุณาอนุญาต pop-ups เพื่อพิมพ์');
      return false;
    }
    return true;
  };

  // ---------- รายการเอกสารตามองค์ประกอบ ปพ.5 ----------
  const screenProps = {
    selectedGrade, selectedSemester, selectedAcademicYear,
    onBack: () => setView(null),
  };
  const direct = (key: string, label: string, ...ids: string[]): PrintAction => ({ key, label, job: { ids } });
  const core = PP5_SUBJECTS.filter(x => x.category === 'core');
  const electiveDefs = [
    ...PP5_SUBJECTS.filter(x => x.category === 'elective').map(x => ({ id: x.menuId, name: x.name })),
    ...((info?.subjects || []) as any[])
      .filter(x => String(x?.id || '').startsWith('custom-elective-'))
      .map(x => ({ id: String(x.id), name: x.name || 'รายวิชาเพิ่มเติม' })),
  ];
  const electiveSubject = (id: string, name: string): SubjectInfo => {
    const mapId = id === 'anti-corruption' ? 'anticorrupt' : id === 'english-comm' ? 'english2' : id;
    const saved = ((info?.subjects || []) as any[]).find(x => x?.id === mapId);
    const base = saved || getDefaultSubjectsForGrade(gradeNum).find(x => x.id === mapId);
    return {
      code: '', shortName: name, hoursPerWeek: 1, hoursPerYear: 40, passingCriteria: 50,
      teacherId: '', teacherName: '', subjectCode: '', category: 'elective', name,
      ...(base || {}),
      id,
    } as SubjectInfo;
  };

  const groups: PrintGroup[] = [
    { no: 1, title: 'หน้าปก ปพ.5', actions: [
      direct('1-cover', 'หน้าปก', 'cover'), direct('1-front', 'ปกสรุปผลการประเมินประจำชั้น', 'front')] },
    { no: 2, title: 'ข้อมูลพื้นฐานนักเรียน', actions: [direct('2', 'ข้อมูลพื้นฐานนักเรียน', 'basicInfo')] },
    { no: 3, title: 'บัญชีเรียกชื่อ', actions: [
      direct('3-list', 'รายชื่อนักเรียน', 'students'),
      { key: '3-day', label: 'เวลาเรียนรายวัน', screen: () => <PP5Attendance {...screenProps} /> },
      { key: '3-hour', label: 'เวลาเรียนรายชั่วโมง', screen: () => <PP5AttendanceHoursSummary {...screenProps} /> },
    ] },
    ...core.map((sub, i): PrintGroup => {
      const no = 4 + i;
      const actions: PrintAction[] = [
        { key: `${no}-1`, label: '1) ปกอนุมัติ', job: { ids: ['subjectCover'], only: { subject: sub.menuId } } },
        { key: `${no}-2`, label: '2) ตัวชี้วัดชั้นปี', screen: () => <CurriculumIndicators gradeLevel={selectedGrade} subjectMenuId={sub.menuId} onBack={screenProps.onBack} /> },
        { key: `${no}-3`, label: '3) คะแนน ตชว.', screen: () => <IndicatorScoreEntry subjectMenuId={sub.menuId} {...screenProps} /> },
        { key: `${no}-4`, label: '4) รายงานรายมาตรฐาน', screen: () => <StandardReport subjectMenuId={sub.menuId} {...screenProps} /> },
      ];
      if (sub.menuId !== 'history') {
        actions.push({ key: `${no}-5`, label: '5) วิเคราะห์ผลสัมฤทธิ์', screen: () => <AchievementAnalysisReport onlyMenuId={sub.menuId} {...screenProps} /> });
      }
      return { no, title: sub.name, actions };
    }),
    { no: 13, title: 'รายวิชาเพิ่มเติม', actions: electiveDefs.flatMap((e): PrintAction[] => [
      { key: `13-${e.id}-1`, label: `${e.name} : ปกอนุมัติ`, job: { ids: ['subjectCover'], only: { subject: e.id } } },
      { key: `13-${e.id}-2`, label: `${e.name} : รายงานผลการเรียนรู้`, screen: () => <ElectiveScoreEntry subjectInfo={electiveSubject(e.id, e.name)} {...screenProps} /> },
    ]) },
    { no: 14, title: 'สรุปผลสัมฤทธิ์ทางการเรียน (ตาราง)', actions: [direct('14', 'ตาราง', 'grades')] },
    { no: 15, title: 'สรุปผลสัมฤทธิ์ทางการเรียน (กราฟ)', actions: [direct('15', 'กราฟ', 'chart')] },
    { no: 16, title: 'วิเคราะห์ผลสัมฤทธิ์รวม 8 กลุ่มสาระฯ', actions: [direct('16', 'วิเคราะห์รวม', 'analysis')] },
    { no: 17, title: 'ปกเสนออนุมัติ คุณลักษณะฯ / อ่าน คิดวิเคราะห์ฯ', actions: [direct('17', 'ปกเสนออนุมัติ', 'evalCover')] },
    { no: 18, title: 'สรุปการประเมินคุณลักษณะอันพึงประสงค์', actions: [direct('18', 'แบบสรุป', 'traits')] },
    { no: 19, title: 'สรุปการประเมินการอ่าน คิดวิเคราะห์ และเขียน', actions: [direct('19', 'แบบสรุป', 'reading')] },
    { no: 20, title: 'ปกเสนออนุมัติกิจกรรมพัฒนาผู้เรียน', actions: [direct('20', 'ปกเสนออนุมัติ', 'activityCover')] },
    { no: 21, title: 'แบบประเมินกิจกรรมพัฒนาผู้เรียน', actions: ACTIVITY_DEFS.map((a, i): PrintAction => (
      { key: `21-${a.key}`, label: `${i + 1}) ${a.name}`, job: { ids: ['activityForms'], only: { activity: a.key } } })) },
    { no: 22, title: 'สรุปการประเมินกิจกรรมพัฒนาผู้เรียน', actions: [direct('22', 'แบบสรุป', 'activities')] },
  ];
  // เอกสารที่ไม่อยู่ในองค์ประกอบ แต่ยังพิมพ์ได้เหมือนเดิม
  const extras: PrintAction[] = [
    direct('x-ratio', 'การกำหนดสัดส่วนคะแนน', 'ratio'),
    direct('x-elective', 'คะแนนรายวิชาเพิ่มเติม (รวมทุกวิชา)', 'elective'),
    direct('x-individual', 'รายงานผลการพัฒนาคุณภาพรายบุคคล', 'individual'),
    direct('x-individualEval', 'รายงานผลการประเมินรายบุคคล', 'individualEval'),
  ];

  const numbered = groups.flatMap(g => g.actions.map(a => ({ ...a, no: g.no })));
  const next = numbered.find(a => !done.includes(a.key));
  const toggleDone = (key: string) =>
    saveDone(done.includes(key) ? done.filter(k => k !== key) : [...done, key]);
  const run = (action: PrintAction) => {
    if (action.screen) { lastKey.current = action.key; setView(action); window.scrollTo({ top: 0 }); return; }
    if (loading) { toast.error('กำลังโหลดรายชื่อนักเรียน รอสักครู่'); return; }
    const title = `${action.label} ${selectedGrade} ปีการศึกษา ${selectedAcademicYear}`;
    if (action.job && printJobs(title, [action.job]) && !done.includes(action.key)) saveDone([...done, action.key]);
  };

  if (view?.screen) {
    const printed = done.includes(view.key);
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
          <Button size="sm" variant="outline" onClick={() => setView(null)}>
            <ArrowLeft className="w-4 h-4 mr-1" />กลับรายการพิมพ์
          </Button>
          <span className="flex-1 min-w-[200px]">{view.label} — กดปุ่มพิมพ์ในหน้านี้ เสร็จแล้วกดติ๊กว่าพิมพ์แล้ว</span>
          <Button size="sm" onClick={() => { if (!printed) toggleDone(view.key); setView(null); }}>
            <Check className="w-4 h-4 mr-1" />พิมพ์แล้ว ไปรายการ
          </Button>
        </div>
        {view.screen()}
      </div>
    );
  }

  const row = (action: PrintAction) => {
    const printed = done.includes(action.key);
    return (
      <div key={action.key} id={`print-row-${action.key}`} className="flex items-center gap-2 py-1.5">
        <button type="button" onClick={() => toggleDone(action.key)}
          aria-label={printed ? 'ยกเลิกเครื่องหมายพิมพ์แล้ว' : 'ทำเครื่องหมายว่าพิมพ์แล้ว'}
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded border ${printed ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-gray-400 bg-white'}`}>
          {printed && <Check className="h-4 w-4" />}
        </button>
        <span className="flex-1 min-w-0 break-words text-sm">{action.label}</span>
        <Button size="sm" variant={printed ? 'outline' : 'default'} onClick={() => run(action)}>
          <Printer className="w-4 h-4 mr-1" />{action.screen ? 'เปิดพิมพ์' : 'พิมพ์'}
        </Button>
      </div>
    );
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
        <CardContent className="flex flex-wrap items-center gap-3 pt-5">
          <div className="flex-1 min-w-[200px] text-sm">
            พิมพ์แล้ว {numbered.filter(a => done.includes(a.key)).length} จาก {numbered.length} รายการ
            {next ? <div className="font-medium">ถัดไป: ข้อ {next.no} {next.label}</div> : <div className="font-medium text-emerald-700">ครบทุกรายการแล้ว</div>}
          </div>
          <Button disabled={!next || loading} onClick={() => next && run(next)}>
            <Printer className="w-4 h-4 mr-2" />{loading ? 'กำลังโหลด...' : 'พิมพ์รายการถัดไป'}
          </Button>
          <Button variant="outline" onClick={() => saveDone([])}>เริ่มนับใหม่</Button>
        </CardContent>
      </Card>

      {groups.map(g => (
        <Card key={g.no}>
          <CardHeader className="py-3">
            <CardTitle className="text-base">{g.no}. {g.title}</CardTitle>
          </CardHeader>
          <CardContent className="pt-0 pb-3 divide-y">{g.actions.map(row)}</CardContent>
        </Card>
      ))}

      <Card>
        <CardHeader className="py-3">
          <CardTitle className="text-base">เอกสารเสริม (ไม่อยู่ในองค์ประกอบ)</CardTitle>
        </CardHeader>
        <CardContent className="pt-0 pb-3 divide-y">{extras.map(row)}</CardContent>
      </Card>
    </div>
  );
};

export default PP5PrintCenter;