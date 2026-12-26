// ปพ.6 รายงานผลการพัฒนาคุณภาพผู้เรียนรายบุคคล
// ไม่มีหน้ากรอกคะแนนของตัวเอง: ประกอบจากข้อมูล ปพ.5 (ใช้กติกาเดียวกับหน้าตัดสินผลการเรียน)
import type { Student } from '@/types/student';
import {
  computeSubjectResults, fullName, getBasicInfo, ratioKey, findRatioGroup, type PP5SubjectDef,
} from '@/utils/pp5GradeCalc';
import { decideStudent, type FixRecordLite } from '@/utils/pp5Decision';
import { loadActivityResults, ACTIVITY_DEFS } from '@/utils/pp5Activities';
import type { SemesterAttendance } from '@/utils/pp5Attendance';
import { getDefaultSubjectsForGrade } from '@/components/pp5/types';
import { DESIRABLE_TRAITS, traitLevel } from '@/components/pp5/DesirableTraitsAssessment';
import { READING_INDICATORS, readingLevel } from '@/components/pp5/ReadingAnalysisAssessment';

export const PP6_PASS_CRITERIA = 50;

export interface PP6Subject {
  code: string;
  name: string;
  credit: number;
  category: 'core' | 'elective';
  score: number | null;
  result: string;
}

export interface PP6Assessment {
  items: { name: string; label: string }[];
  summary: string;
}

export interface PP6Student {
  key: string;
  no: number;
  studentId: string;
  name: string;
  subjects: PP6Subject[];
  creditTotal: number;
  creditEarned: number;
  gpa: number | null;
  rank: number | null;
  attendancePercent: number | null;
  traits: PP6Assessment;
  reading: PP6Assessment;
  activities: PP6Assessment;
  decision: string;
  /** สิ่งที่ยังไม่ได้กรอกใน ปพ.5 */
  missing: string[];
}

const readJSON = (key: string): any => {
  try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; }
};

const assessment = (
  names: string[],
  row: unknown,
  level: (sum: number) => { label: string },
): PP6Assessment => {
  const filled = Array.isArray(row) && row.length === names.length;
  const scores = filled ? (row as number[]).map(Number) : [];
  const itemLabel = ['ไม่ผ่าน', 'ผ่าน', 'ดี', 'ดีเยี่ยม'];
  return {
    items: names.map((name, i) => ({ name, label: filled ? itemLabel[scores[i]] ?? '-' : '-' })),
    summary: filled ? level(scores.reduce((a, b) => a + (b || 0), 0)).label : '-',
  };
};

const BASIC_ID: Record<string, string> = { 'anti-corruption': 'anticorrupt', 'english-comm': 'english2' };

export const buildPP6 = (
  students: Student[],
  grade: string,
  year: string,
  semester: string,
  attendance: SemesterAttendance | null,
): PP6Student[] => {
  const suffix = `${grade}-${year}-${semester}`;
  const info = getBasicInfo(grade, year, semester);
  const defaults = getDefaultSubjectsForGrade(grade.replace('ป.', ''));
  const ratios = readJSON(ratioKey(grade, year, semester)) || [];
  const results = computeSubjectResults(students, grade, year, semester);
  const fixes: FixRecordLite[] = (readJSON(`pp5-fix-grades-${suffix}`)?.records || []).map((r: any) => ({
    studentId: String(r.studentId ?? ''), subject: String(r.subject ?? ''),
    status: String(r.status ?? ''), resultGrade: String(r.resultGrade ?? ''),
  }));
  const traitScores = readJSON(`pp5-desirable-traits-${suffix}`)?.scores || {};
  const readingScores = readJSON(`pp5-reading-analysis-${suffix}`)?.scores || {};
  const keys = students.map(s => s.studentId || s.id);
  const activity = loadActivityResults(grade, year, semester, keys);

  const codeOf = (def: PP5SubjectDef): string => {
    const id = BASIC_ID[def.menuId] || def.menuId;
    const saved = info?.subjects?.find((x: any) => x?.id === id);
    return saved?.subjectCode || defaults.find(x => x.id === id)?.subjectCode || '';
  };
  // วิชาพื้นฐานที่ยังไม่ได้บันทึกสัดส่วนคะแนน คำนวณเกรดไม่ได้ จึงไม่แสดงเป็น 0
  const hasRatio = (def: PP5SubjectDef) => def.category === 'elective' || !!findRatioGroup(ratios, def.menuId, def.groupId);

  const rows: PP6Student[] = students.map((st, index) => {
    const key = keys[index];
    const inputs = results.map(sr => {
      const r = sr.results[st.id];
      const hasData = !!r?.hasData && hasRatio(sr.def);
      return {
        name: sr.def.name, shortName: sr.def.shortName, credit: sr.def.credit,
        score100: hasData ? r.score100 : 0, grade: hasData ? r.grade : 0, hasData,
      };
    });
    const att = attendance?.byStudent[key];
    const act = activity[key];
    const decided = decideStudent({
      studentId: st.id, subjects: inputs, passCriteria: PP6_PASS_CRITERIA,
      attendance: att, activity: act, fixes,
    });

    const subjects: PP6Subject[] = results.map((sr, i) => {
      const cell = decided.cells[i];
      // ไม่มีคะแนนและไม่มีรายการ ร/มส/ผลหลังแก้ = ยังไม่กรอก
      const blank = !inputs[i].hasData && !cell.status && !fixes.some(f =>
        f.studentId === st.id && f.resultGrade.trim() !== '' && f.subject.trim() !== '' &&
        (sr.def.name.includes(f.subject.trim()) || f.subject.trim() === sr.def.shortName));
      return {
        code: codeOf(sr.def), name: sr.def.name, credit: sr.def.credit, category: sr.def.category,
        score: inputs[i].hasData ? inputs[i].score100 : null,
        result: blank ? '-' : cell.display,
      };
    });

    const traits = assessment(DESIRABLE_TRAITS, traitScores[key], traitLevel);
    const reading = assessment(READING_INDICATORS, readingScores[key], readingLevel);

    const missing: string[] = [];
    const noScore = subjects.filter(s => s.result === '-').map(s => s.name);
    if (noScore.length) missing.push(`คะแนน: ${noScore.join(', ')}`);
    if (traits.summary === '-') missing.push('คุณลักษณะอันพึงประสงค์');
    if (reading.summary === '-') missing.push('การอ่าน คิดวิเคราะห์ และเขียน');
    if (!att?.hasRecords) missing.push('เวลาเรียน');

    const complete = noScore.length === 0;
    const graded = decided.cells.map((c, i) => ({ g: subjects[i].result === '-' ? null : c.grade, credit: subjects[i].credit }));
    const failedAssessment = traits.summary === 'ไม่ผ่าน' || reading.summary === 'ไม่ผ่าน';
    // ผลไม่ผ่านที่รู้แน่แล้วให้แสดงเลย ส่วน "ผ่าน" ต้องกรอกครบก่อน
    const knownFail = failedAssessment || !!att?.failed || act.failedShortNames.length > 0 ||
      decided.cells.some((c, i) => subjects[i].result !== '-' && (c.failed || c.status === 'มส'));
    const decision = knownFail ? 'ไม่ผ่าน (ต้องซ่อมเสริม)'
      : decided.rCount > 0 ? 'รอการตัดสิน (ร)'
      : missing.length ? 'ข้อมูลยังไม่ครบ'
      : 'ผ่านการตัดสิน';

    const activityItems = ACTIVITY_DEFS.map(d => ({ name: d.name, label: act.byActivity[d.key] ? 'ผ่าน' : 'ไม่ผ่าน' }));

    return {
      key, no: index + 1, studentId: st.studentId || '', name: fullName(st), subjects,
      creditTotal: subjects.reduce((a, s) => a + s.credit, 0),
      creditEarned: graded.reduce((a, x) => a + (x.g !== null && x.g > 0 ? x.credit : 0), 0),
      gpa: complete ? decided.gpa : null,
      rank: null,
      attendancePercent: att?.hasRecords ? att.percent : null,
      traits, reading,
      activities: {
        // นักเรียนที่ยังไม่มีข้อมูลรายชั่วโมง ปพ.5 ถือว่าผ่าน จึงใช้กติกาเดียวกัน
        items: activityItems,
        summary: act.allPassed ? 'ผ่าน' : 'ไม่ผ่าน',
      },
      decision, missing,
    };
  });

  // จัดอันดับจากเกรดเฉลี่ย เฉพาะเมื่อคะแนนครบทั้งห้อง
  if (rows.length && rows.every(r => r.gpa !== null)) {
    rows.forEach(r => { r.rank = 1 + rows.filter(o => (o.gpa as number) > (r.gpa as number)).length; });
  }
  return rows;
};
