import React, { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Printer, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { getStudents } from '@/utils/studentStorage';
import { getTeachersLatestYear } from '@/utils/teacherStorage';
import type { Student } from '@/types/student';
import { sortStudents, getBasicInfo } from '@/utils/pp5GradeCalc';
import { loadYearAttendance, type SemesterAttendance } from '@/utils/pp5Attendance';
import { openPrintWindow } from '@/utils/pp5Print';
import { getCurrentUser } from '@/utils/userStorage';
import { buildPP6 } from '@/utils/pp6Report';
import { buildPP6Html, PP6_CSS } from '@/utils/pp6Print';

interface Props {
  selectedGrade: string;
  selectedSemester: string;
  selectedAcademicYear: string;
  onBack: () => void;
  /** เปิดเมนู ปพ.5 ที่เป็นต้นทางของข้อมูล */
  onOpenSection: (sectionId: string) => void;
  onGradeChange: (grade: string) => void;
  onYearChange: (year: string) => void;
  grades: string[];
  years: string[];
}

const SOURCES = [
  ['basic-info-basic-data', 'ข้อมูลพื้นฐาน'],
  ['learning-reports-pp5-cover', 'หน้าปก ปพ.5'],
  ['basic-info-score-ratio', 'สัดส่วนคะแนน'],
  ['basic-info-study-time', 'เวลาเรียน'],
  ['assessment-desirable-traits', 'คุณลักษณะ'],
  ['assessment-reading-analysis', 'อ่าน คิดวิเคราะห์'],
  ['assessment-student-activity', 'กิจกรรมพัฒนาผู้เรียน'],
  ['assessment-grade-decision', 'ตัดสินผลการเรียน'],
  ['assessment-fix-grades', 'แก้ 0 ร มส'],
];

const PP6Report: React.FC<Props> = ({
  selectedGrade, selectedSemester, selectedAcademicYear, onBack, onOpenSection,
  onGradeChange, onYearChange, grades, years,
}) => {
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<SemesterAttendance | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedKey, setSelectedKey] = useState('');
  const [comments, setComments] = useState<Record<string, string>>({});
  const [principal, setPrincipal] = useState('');

  // ชื่อ ผอ. จากทะเบียนครู ใช้เมื่อ ปพ.5 ยังไม่ได้บันทึกชื่อไว้
  useEffect(() => {
    getTeachersLatestYear().then(list => {
      const p = list.find(t => t.position === 'ผู้อำนวยการโรงเรียน');
      if (p) setPrincipal(`${p.firstName} ${p.lastName}`);
    }).catch(() => {});
  }, []);

  const commentKey = `pp5-pp6-comments-${selectedGrade}-${selectedAcademicYear}-${selectedSemester}`;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setAttendance(null);
      try {
        const all = await getStudents();
        const inClass = all.filter(s => s.grade === selectedGrade && s.academicYear === selectedAcademicYear);
        const list = sortStudents(inClass);
        const idsByCode: Record<string, string[]> = {};
        inClass.forEach(s => (idsByCode[s.studentId || s.id] ||= []).push(s.id));
        const att = await loadYearAttendance(idsByCode, selectedAcademicYear).catch(() => null);
        if (cancelled) return;
        setStudents(list);
        setAttendance(att);
        setSelectedKey(list[0] ? list[0].studentId || list[0].id : '');
      } catch (e) {
        console.error('Error loading PP6 data:', e);
        if (!cancelled) { setStudents([]); toast.error('โหลดรายชื่อนักเรียนไม่สำเร็จ'); }
      }
      if (!cancelled) setLoading(false);
    })();
    try { setComments(JSON.parse(localStorage.getItem(commentKey) || '{}')); } catch { setComments({}); }
    return () => { cancelled = true; };
  }, [selectedGrade, selectedAcademicYear, commentKey]);

  const rows = useMemo(
    () => buildPP6(students, selectedGrade, selectedAcademicYear, selectedSemester, attendance),
    [students, selectedGrade, selectedAcademicYear, selectedSemester, attendance],
  );
  const current = rows.find(r => r.key === selectedKey);

  const info = getBasicInfo(selectedGrade, selectedAcademicYear, selectedSemester);
  // ยึดข้อมูลพื้นฐานเป็นหลัก หน้าปก ปพ.5 เป็นสำเนาที่อาจค้างชื่อเก่า จึงใช้เมื่อข้อมูลพื้นฐานว่าง
  let cover: any = null;
  try {
    cover = JSON.parse(localStorage.getItem(`pp5-cover-${selectedGrade}-${selectedAcademicYear}-${selectedSemester}`) || 'null');
  } catch { /* ข้อมูลหน้าปกเสีย ใช้ข้อมูลพื้นฐานแทน */ }
  // ครูคนที่ 1 และ 2 ต้องมาจากแหล่งเดียวกัน ไม่ผสมกัน
  const fromBasic = !!info?.homeTeacher1;
  const teacherSource = fromBasic ? 'ข้อมูลพื้นฐาน' : cover?.teacher1 ? 'หน้าปก ปพ.5' : '';
  const coverDiffers = fromBasic && !!cover?.teacher1 && cover.teacher1.trim() !== info.homeTeacher1.trim();
  const header = {
    schoolName: info?.schoolName || 'บ้านดอนมูล',
    subDistrict: info?.subDistrict || 'บ้านปวง',
    district: info?.district || 'ทุ่งหัวช้าง',
    province: info?.province || 'ลำพูน',
    area: info?.primaryEducationArea || 'ลำพูน เขต 2',
    grade: selectedGrade,
    year: selectedAcademicYear,
    teacher: (fromBasic ? info.homeTeacher1 : cover?.teacher1) || '',
    teacher2: (fromBasic ? info.homeTeacher2 : cover?.teacher2) || '',
    director: info?.administratorName || cover?.administratorName || principal,
    directorPosition: info?.administratorPosition || 'ผู้อำนวยการโรงเรียนบ้านดอนมูล',
  };

  const saveComment = (key: string, text: string) => {
    const next = { ...comments, [key]: text };
    setComments(next);
    localStorage.setItem(commentKey, JSON.stringify(next));
  };

  const print = (list: typeof rows) => {
    const incomplete = list.filter(r => r.missing.length > 0).length;
    if (incomplete && !window.confirm(`มีนักเรียน ${incomplete} คนที่ข้อมูลยังไม่ครบ ช่องที่ขาดจะพิมพ์เป็น "-" ต้องการพิมพ์ต่อหรือไม่`)) return;
    if (!openPrintWindow(`ปพ.6 ${selectedGrade} ${selectedAcademicYear}`, buildPP6Html(header, list, comments), 'portrait', PP6_CSS)) {
      toast.error('กรุณาอนุญาต pop-ups เพื่อพิมพ์');
    }
  };

  const user = getCurrentUser();
  const canEdit = user?.role === 'admin' || !!user?.canEdit;

  const selectCls = 'border rounded-md px-2 py-1.5 text-sm bg-background';

  return (
    <div className="space-y-4">
      <Card className="border-0 shadow-lg bg-gradient-to-r from-cyan-600 to-teal-700">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between gap-2">
            <Button variant="ghost" onClick={onBack} className="text-white hover:bg-white/20">
              <ArrowLeft className="w-4 h-4 mr-2" />เมนู ปพ.5
            </Button>
            <CardTitle className="text-xl font-bold text-white flex items-center gap-2">
              <FileText className="w-6 h-6" />ปพ.6 รายงานผลผู้เรียนรายบุคคล
            </CardTitle>
          </div>
        </CardHeader>
      </Card>

      <Card>
        <CardContent className="pt-4 space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-sm">ปีการศึกษา
              <select className={`${selectCls} ml-2`} value={selectedAcademicYear} onChange={e => onYearChange(e.target.value)}>
                {years.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </label>
            <label className="text-sm">ชั้น
              <select className={`${selectCls} ml-2`} value={selectedGrade} onChange={e => onGradeChange(e.target.value)}>
                {grades.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
            </label>
            <label className="text-sm">นักเรียน
              <select className={`${selectCls} ml-2`} value={selectedKey} onChange={e => setSelectedKey(e.target.value)}>
                {rows.map(r => <option key={r.key} value={r.key}>{r.no}. {r.name}</option>)}
              </select>
            </label>
            <div className="ml-auto flex gap-2">
              <Button variant="outline" disabled={!current || loading} onClick={() => current && print([current])}>
                <Printer className="w-4 h-4 mr-1" />พิมพ์คนนี้
              </Button>
              <Button disabled={!rows.length || loading} onClick={() => print(rows)}>
                <Printer className="w-4 h-4 mr-1" />พิมพ์ทั้งห้อง
              </Button>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted-foreground">ข้อมูลดึงจาก ปพ.5 — แก้ไขที่:</span>
            {SOURCES.map(([id, label]) => (
              <Button key={id} size="sm" variant="outline" onClick={() => onOpenSection(id)}>{label}</Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="py-8 text-center text-muted-foreground">กำลังโหลด...</div>
      ) : !current ? (
        <div className="py-8 text-center text-muted-foreground">
          ไม่พบข้อมูลนักเรียน {selectedGrade} ปีการศึกษา {selectedAcademicYear}
        </div>
      ) : (
        <>
          <div className="rounded-md border px-3 py-2 text-sm">
            ครูประจำชั้น: <strong>{[header.teacher, header.teacher2].filter(Boolean).join(', ') || 'ยังไม่ได้ระบุ'}</strong>
            {teacherSource && <span className="text-muted-foreground"> (จาก{teacherSource} {selectedGrade})</span>}
            {' · '}ผู้อำนวยการ: <strong>{header.director || 'ยังไม่ได้ระบุ'}</strong>
            <Button size="sm" variant="link" onClick={() => onOpenSection('basic-info-basic-data')}>
              ชื่อไม่ถูก? แก้ในข้อมูลพื้นฐานแล้วกดบันทึก
            </Button>
            {coverDiffers && (
              <div className="text-amber-800">
                หน้าปก ปพ.5 ยังเป็นชื่อ {cover.teacher1} ซึ่งไม่ตรงกับข้อมูลพื้นฐาน
              </div>
            )}
          </div>
          {current.missing.length > 0 && (
            <div className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              ข้อมูลยังไม่ครบ: {current.missing.join(' / ')}
            </div>
          )}
          <Card>
            <CardContent className="pt-4 space-y-2">
              <label className="text-sm font-medium" htmlFor="pp6-comment">
                ความคิดเห็นครูประจำชั้น ({current.name}) — บันทึกอัตโนมัติ
              </label>
              <Textarea id="pp6-comment" rows={3} readOnly={!canEdit} value={comments[current.key] || ''}
                onChange={e => saveComment(current.key, e.target.value)} />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <iframe
                title="ตัวอย่าง ปพ.6"
                sandbox=""
                className="w-full h-[900px] bg-white border rounded"
                srcDoc={`<!DOCTYPE html><meta charset="utf-8"><style>
                  body{font-family:'TH SarabunPSK','Sarabun',sans-serif;margin:16px;color:#000}
                  table{width:100%;border-collapse:collapse}th,td{border:1px solid #000}
                  .center{text-align:center}.num{text-align:center}.title{font-size:20pt;font-weight:bold}
                  ${PP6_CSS}.page{border-bottom:2px dashed #999;padding-bottom:24px;margin-bottom:24px}
                  </style><body>${buildPP6Html(header, [current], comments)}`}
              />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};

export default PP6Report;
