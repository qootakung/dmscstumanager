import React, { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Printer, FileText, Save } from 'lucide-react';
import { getStudents } from '@/utils/studentStorage';
import { sortStudents, getBasicInfo } from '@/utils/pp5GradeCalc';
import { openPrintWindow } from '@/utils/pp5Print';
import { pp5CoverHtml, PP5_COVER_CSS } from '@/utils/pp5CoverHtml';
import { toast } from 'sonner';

interface Props {
  selectedGrade: string;
  selectedSemester: string;
  selectedAcademicYear: string;
  onBack: () => void;
}

interface CoverData {
  documentName: string;
  schoolName: string;
  subDistrict: string;
  district: string;
  province: string;
  area: string;
  teacher1: string;
  teacher2: string;
  academicHead: string;
  administratorName: string;
  administratorPosition: string;
}

const PP5Cover: React.FC<Props> = ({ selectedGrade, selectedSemester, selectedAcademicYear, onBack }) => {
  const storageKey = `pp5-cover-${selectedGrade}-${selectedAcademicYear}-${selectedSemester}`;
  const info = useMemo(
    () => getBasicInfo(selectedGrade, selectedAcademicYear, selectedSemester),
    [selectedGrade, selectedAcademicYear, selectedSemester]
  );

  const [studentCount, setStudentCount] = useState({ total: 0, male: 0, female: 0 });
  const [data, setData] = useState<CoverData>({
    documentName: 'แบบบันทึกผลการเรียนประจำรายวิชา (ปพ.5)',
    schoolName: 'บ้านดอนมูล',
    subDistrict: '', district: '', province: '',
    area: '', teacher1: '', teacher2: '',
    academicHead: '', administratorName: '', administratorPosition: 'ผู้อำนวยการโรงเรียน',
  });

  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      try {
        // ชื่อบุคลากรยึดข้อมูลพื้นฐานเป็นหลัก หน้าปกที่บันทึกไว้อาจค้างชื่อเก่า
        const names: Partial<CoverData> = {};
        if (info?.homeTeacher1) { names.teacher1 = info.homeTeacher1; names.teacher2 = info.homeTeacher2 || ''; }
        if (info?.academicHead) names.academicHead = info.academicHead;
        if (info?.administratorName) names.administratorName = info.administratorName;
        setData(prev => ({ ...prev, ...JSON.parse(saved), ...names }));
        return;
      } catch { /* noop */ }
    }
    if (info) {
      setData(prev => ({
        ...prev,
        schoolName: info.schoolName || prev.schoolName,
        subDistrict: info.subDistrict || '',
        district: info.district || '',
        province: info.province || '',
        area: info.primaryEducationArea || '',
        teacher1: info.homeTeacher1 || '',
        teacher2: info.homeTeacher2 || '',
        academicHead: info.academicHead || '',
        administratorName: info.administratorName || '',
        administratorPosition: info.administratorPosition || 'ผู้อำนวยการโรงเรียน',
      }));
    }
  }, [storageKey, info]);

  useEffect(() => {
    (async () => {
      const all = await getStudents();
      const list = sortStudents(all.filter(s => s.grade === selectedGrade && s.academicYear === selectedAcademicYear));
      setStudentCount({
        total: list.length,
        male: list.filter(s => (s.gender || '').startsWith('ช')).length,
        female: list.filter(s => (s.gender || '').startsWith('ห') || (s.gender || '').startsWith('ญ')).length,
      });
    })();
  }, [selectedGrade, selectedAcademicYear]);

  const set = (k: keyof CoverData, v: string) => setData(prev => ({ ...prev, [k]: v }));
  const handleSave = () => { localStorage.setItem(storageKey, JSON.stringify(data)); toast.success('บันทึกหน้าปกเรียบร้อย'); };

  const coverHtml = () => pp5CoverHtml({
    documentName: data.documentName,
    grade: selectedGrade, year: selectedAcademicYear,
    ...studentCount,
    teachers: [data.teacher1, data.teacher2],
    schoolName: data.schoolName, subDistrict: data.subDistrict || 'บ้านปวง', district: data.district,
    province: data.province, area: data.area,
    academicHead: data.academicHead, director: data.administratorName, directorPosition: data.administratorPosition,
  });

  const handlePrint = () => {
    handleSave();
    if (!openPrintWindow(`หน้าปก ปพ.5 ${selectedGrade}`, coverHtml(), 'portrait', PP5_COVER_CSS)) {
      toast.error('กรุณาอนุญาต pop-ups เพื่อพิมพ์');
    }
  };

  const fields: { key: keyof CoverData; label: string }[] = [
    { key: 'documentName', label: 'ชื่อเอกสาร' },
    { key: 'schoolName', label: 'โรงเรียน' },
    { key: 'subDistrict', label: 'ตำบล' },
    { key: 'district', label: 'อำเภอ' },
    { key: 'province', label: 'จังหวัด' },
    { key: 'area', label: 'สังกัด/เขตพื้นที่' },
    { key: 'teacher1', label: 'ครูประจำชั้น 1' },
    { key: 'teacher2', label: 'ครูประจำชั้น 2' },
    { key: 'academicHead', label: 'หัวหน้าฝ่ายวิชาการ' },
    { key: 'administratorName', label: 'ผู้บริหาร' },
    { key: 'administratorPosition', label: 'ตำแหน่งผู้บริหาร' },
  ];

  return (
    <div className="space-y-4">
      <Card className="border-0 shadow-lg bg-gradient-to-r from-indigo-600 to-violet-700">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <Button variant="ghost" onClick={onBack} className="text-white hover:bg-white/20">
              <ArrowLeft className="w-4 h-4 mr-2" />กลับ
            </Button>
            <CardTitle className="text-xl font-bold text-white flex items-center gap-2">
              <FileText className="w-6 h-6" />หน้าปก ปพ.5
            </CardTitle>
            <div className="text-white text-sm">ปีการศึกษา {selectedAcademicYear}</div>
          </div>
        </CardHeader>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="pt-4 space-y-3">
            {fields.map(f => (
              <div key={f.key} className="flex items-center gap-2">
                <Label className="w-40 shrink-0 text-sm">{f.label}</Label>
                <Input value={data[f.key]} onChange={e => set(f.key, e.target.value)} />
              </div>
            ))}
            <div className="flex gap-2 pt-2">
              <Button variant="outline" onClick={handleSave}><Save className="w-4 h-4 mr-1" />บันทึก</Button>
              <Button onClick={handlePrint} className="bg-violet-700 hover:bg-violet-800">
                <Printer className="w-4 h-4 mr-1" />พิมพ์หน้าปก (A4 แนวตั้ง)
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">ตัวอย่างหน้าปก</CardTitle></CardHeader>
          <CardContent>
            <iframe
              title="ตัวอย่างหน้าปก ปพ.5"
              sandbox=""
              className="w-full h-[640px] border rounded bg-white"
              srcDoc={`<!DOCTYPE html><meta charset="utf-8"><style>
                body{font-family:'TH SarabunPSK','Sarabun',sans-serif;margin:8px;zoom:.6}
                @media (max-width:420px){body{zoom:.45}}
                ${PP5_COVER_CSS}</style><body>${coverHtml()}`}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default PP5Cover;