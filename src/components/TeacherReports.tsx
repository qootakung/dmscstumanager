import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, Printer, Users, Settings } from 'lucide-react';
import { getTeachers } from '@/utils/teacherStorage';
import type { Teacher } from '@/types/teacher';
import type { TeacherReportOptions } from '@/types/teacherReport';
import { generateTeacherExcel, formatThaiDate } from '@/utils/teacherReportExcel';
import TeacherReportForm from '@/components/teacher/TeacherReportForm';
import TeacherReportPreview from '@/components/teacher/TeacherReportPreview';
import ResizableTeacherReportPreview from '@/components/teacher/ResizableTeacherReportPreview';
import { toast } from "@/components/ui/use-toast";
import { printTeacherReport } from '@/utils/teacherReportPrint';
import { getCurrentTerm, pickYear } from '@/utils/academicTerm';

const TeacherReports: React.FC = () => {
  const [reportOptions, setReportOptions] = useState<TeacherReportOptions>({
    reportType: '1',
    academicYear: getCurrentTerm().academicYear,
    pageOrientation: 'landscape',
    additionalFields: {
      email: false,
      citizenId: false,
      salary: false,
      birthDate: false,
      position: false,
      education: false,
      major: false,
      phone: false,
      lineId: false,
      appointmentDate: false,
      scoutLevel: false,
      signature: false,
      signature2: false,
      timeIn: false,
      timeOut: false,
      note: false,
    },
    fieldOrder: [],
    customColumns: 0,
    showDate: false,
    selectedDate: '',
    customTitle1: '',
    customTitle2: '',
  });
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [isResizableMode, setIsResizableMode] = useState(false);

  useEffect(() => {
    const fetchTeachers = async () => {
        const storedTeachers = await getTeachers();
        setTeachers(storedTeachers);
        setReportOptions(prev => ({ ...prev, academicYear: pickYear(storedTeachers) }));
        setLoaded(true);
    };
    fetchTeachers();
  }, []);

  const currentYear = getCurrentTerm().academicYear;
  const academicYears = useMemo(() => [...new Set([reportOptions.academicYear, ...teachers.map(t => t.academicYear).filter(Boolean) as string[]])].sort().reverse(), [teachers, reportOptions.academicYear]);
  const noCurrentData = loaded && !teachers.some(t => t.academicYear === currentYear);

  const handleOptionChange = (field: keyof TeacherReportOptions, value: any) => {
    setReportOptions(prev => {
      // ถ้าเปลี่ยน reportType เป็น 2 (แบบลงทะเบียนการประชุม) ให้เช็ค signature, timeIn, signature2, timeOut อัตโนมัติ
      if (field === 'reportType' && value === '2') {
        const fieldsToCheck = ['signature', 'timeIn', 'signature2', 'timeOut'];
        const newFieldOrder = [...prev.fieldOrder];
        const newAdditionalFields = { ...prev.additionalFields };
        
        fieldsToCheck.forEach(fieldName => {
          const typedFieldName = fieldName as keyof TeacherReportOptions['additionalFields'];
          if (!prev.additionalFields[typedFieldName]) {
            newAdditionalFields[typedFieldName] = true;
            if (!newFieldOrder.includes(fieldName)) {
              newFieldOrder.push(fieldName);
            }
          }
        });
        
        return {
          ...prev,
          [field]: value,
          additionalFields: newAdditionalFields,
          fieldOrder: newFieldOrder,
        };
      }
      
      return { ...prev, [field]: value };
    });
  };

  const handleAdditionalFieldChange = (field: keyof TeacherReportOptions['additionalFields'], checked: boolean) => {
    setReportOptions(prev => {
      const newFieldOrder = checked 
        ? [...prev.fieldOrder, field]
        : prev.fieldOrder.filter(f => f !== field);
      
      return {
        ...prev,
        additionalFields: {
          ...prev.additionalFields,
          [field]: checked,
        },
        fieldOrder: newFieldOrder,
      };
    });
  };

  const handleGenerateExcel = () => {
    generateTeacherExcel(teachers, reportOptions);
    toast({
      title: "ดาวน์โหลดรายงานสำเร็จ!",
      description: "ไฟล์ Excel กำลังถูกดาวน์โหลด...",
    });
  };

  const handlePrint = () => {
    printTeacherReport(teachers, reportOptions);
  };

  return (
    <div className="p-3 md:p-6">
      <Card className="max-w-7xl mx-auto overflow-hidden border-0 shadow-lg print:shadow-none">
        <div className="h-1.5 bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 print:hidden" />
        <CardContent className="p-4 md:p-6 space-y-4 print:p-0">
          <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-gradient-to-br from-amber-500 to-red-500 text-white">
                <Users className="h-5 w-5" />
              </div>
              <h2 className="text-xl font-bold text-orange-900">รายงานครูและบุคลากร</h2>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleGenerateExcel} className="bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 text-white">
                <Download className="h-4 w-4 mr-2" />
                Excel
              </Button>
              <Button onClick={handlePrint} className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white">
                <Printer className="h-4 w-4 mr-2" />
                พิมพ์
              </Button>
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 [&_label]:text-orange-900 p-3 md:p-4 [&_label]:font-semibold [&_button[role=combobox]]:bg-white print:hidden">
            <TeacherReportForm
              reportOptions={reportOptions}
              academicYears={academicYears}
              onOptionChange={handleOptionChange}
              onAdditionalFieldChange={handleAdditionalFieldChange}
            >
              <Button
                onClick={() => setIsResizableMode(!isResizableMode)}
                variant={isResizableMode ? "default" : "outline"}
                size="sm"
              >
                <Settings className="w-4 h-4 mr-2" />
                {isResizableMode ? 'โหมดปกติ' : 'ปรับความกว้าง'}
              </Button>
            </TeacherReportForm>
          </div>

          {noCurrentData && (
            <p role="status" className="text-sm rounded-md border border-amber-300 bg-amber-50 text-amber-900 p-3 print:hidden">
              ยังไม่มีข้อมูลครูของปีการศึกษาปัจจุบัน ({currentYear})
              {teachers.length > 0 && ' จึงเปิดปีล่าสุดที่มีข้อมูลให้แทน'}
            </p>
          )}

          <div className="overflow-x-auto [&>div]:mt-0 [&>div]:border-0 [&>div]:p-0 [&_table]:mx-auto [&_.max-h-96]:max-h-none [&_thead_tr]:bg-amber-100 [&_.gap-x-4]:flex-wrap [&_.gap-x-4>span]:rounded-full [&_.gap-x-4>span]:bg-amber-50 [&_.gap-x-4>span]:px-3 [&_.gap-x-4>span]:py-1">
            {isResizableMode ? (
              <ResizableTeacherReportPreview reportOptions={reportOptions} teachers={teachers} formatThaiDate={formatThaiDate} />
            ) : (
              <TeacherReportPreview reportOptions={reportOptions} teachers={teachers} formatThaiDate={formatThaiDate} />
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default TeacherReports;
