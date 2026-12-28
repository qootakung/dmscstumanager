
import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, Printer, Scale, GraduationCap, Settings, FileUp } from 'lucide-react';
import { getStudents } from '@/utils/studentStorage';
import type { Student, ReportOptions } from '@/types/student';
import { generateStudentExcel, generateStudentExcelPaginated } from '@/utils/studentReportExcel';
import { printStudentReport } from '@/utils/studentReportPrint';
import { printStudentReportPaginated } from '@/utils/studentReportPrintPaginated';
import ReportOptionsForm from '@/components/student/ReportOptionsForm';
import ReportPreview from '@/components/student/ReportPreview';
import ResizableReportPreview from '@/components/student/ResizableReportPreview';
import PaginatedReportPreview from '@/components/student/PaginatedReportPreview';
import { sortGrades } from '@/utils/studentReportUtils';
import { toast } from "@/components/ui/use-toast";
import { getCurrentTerm, pickTerm } from '@/utils/academicTerm';

const Reports: React.FC = () => {
  const [reportOptions, setReportOptions] = useState<ReportOptions>({
    reportType: '1',
    classLevel: 'all',
    ...getCurrentTerm(),
    pageOrientation: 'portrait',
    additionalFields: {
      gender: false,
      citizenId: false,
      signature: false,
      signature2: false,
      guardianSignature: false,
      timeIn: false,
      timeOut: false,
      phone: false,
      note: false,
      gradeLevel: false,
      address: false,
      age: false,
      birthDate: false,
    },
    customColumns: 0,
    customColumn1: '',
    customColumn2: '',
    showDate: false,
    selectedDate: '',
    fitPage: localStorage.getItem('studentReportFitPage') === '1',
  });
  const [students, setStudents] = useState<Student[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [isResizableMode, setIsResizableMode] = useState(false);
  const [isPaginatedMode, setIsPaginatedMode] = useState(false);

  useEffect(() => {
    const fetchStudents = async () => {
      const storedStudents = await getStudents();
      setStudents(storedStudents);
      setReportOptions(prev => ({ ...prev, ...pickTerm(storedStudents) }));
      setLoaded(true);
    };
    fetchStudents();
  }, []);

  const current = getCurrentTerm();
  const academicYears = useMemo(() => [...new Set([reportOptions.academicYear, ...students.map(s => s.academicYear).filter(Boolean) as string[]])].sort().reverse(), [students, reportOptions.academicYear]);
  const noCurrentData = loaded && !students.some(s => s.academicYear === current.academicYear && s.semester === current.semester);
  const grades = useMemo(() => sortGrades([...new Set(students.map(s => s.grade).filter(Boolean) as string[])]), [students]);

  const handleOptionChange = (field: keyof ReportOptions, value: any) => {
    setReportOptions(prev => {
      // แบบลงทะเบียน: ติ๊กลายมือชื่อและเวลามา-กลับให้อัตโนมัติ เหมือนรายงานครู
      if (field === 'reportType' && value !== '1') {
        return {
          ...prev,
          reportType: value,
          additionalFields: { ...prev.additionalFields, signature: true, timeIn: true, signature2: true, timeOut: true },
        };
      }
      return { ...prev, [field]: value };
    });
  };

  const setFitPage = (fitPage: boolean) => {
    localStorage.setItem('studentReportFitPage', fitPage ? '1' : '0');
    setReportOptions(prev => ({ ...prev, fitPage }));
    if (fitPage) setIsResizableMode(false);
  };

  const handleAdditionalFieldChange = (field: keyof ReportOptions['additionalFields'], checked: boolean) => {
    setReportOptions(prev => ({
      ...prev,
      additionalFields: {
        ...prev.additionalFields,
        [field]: checked,
      },
    }));
  };

  const filteredStudents = useMemo(() => {
    const seen = new Set<string>();

    return students.filter((student) => {
      const matchesClass = reportOptions.classLevel === 'all' || student.grade === reportOptions.classLevel;
      const matchesYear = student.academicYear === reportOptions.academicYear;
      const matchesSemester = reportOptions.semester === 'all' || student.semester === reportOptions.semester;

      if (!matchesClass || !matchesYear || !matchesSemester) {
        return false;
      }

      const key = student.studentId || student.id;
      if (seen.has(key)) {
        return false;
      }

      seen.add(key);
      return true;
    });
  }, [students, reportOptions.classLevel, reportOptions.academicYear, reportOptions.semester]);

  const handleGenerateExcel = () => {
    if (isPaginatedMode) {
      generateStudentExcelPaginated(filteredStudents, reportOptions);
    } else {
      generateStudentExcel(filteredStudents, reportOptions);
    }
  };

  const handlePrint = () => {
    if (isPaginatedMode) {
      printStudentReportPaginated(filteredStudents, reportOptions);
    } else {
      printStudentReport(filteredStudents, reportOptions);
    }
  };

  return (
    <div className="p-3 md:p-6">
      <Card className="max-w-7xl mx-auto overflow-hidden border-0 shadow-lg print:shadow-none">
        <div className="h-1.5 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 print:hidden" />
        <CardContent className="p-4 md:p-6 space-y-4 print:p-0">
          <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-gradient-to-br from-blue-500 to-purple-500 text-white">
                <GraduationCap className="h-5 w-5" />
              </div>
              <h2 className="text-xl font-bold text-indigo-900">รายงานนักเรียน</h2>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleGenerateExcel} className="bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 text-white">
                <Download className="h-4 w-4 mr-2" />
                Excel
              </Button>
              <Button onClick={handlePrint} className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white">
                <Printer className="h-4 w-4 mr-2" />
                พิมพ์
              </Button>
            </div>
          </div>

          <div className="rounded-xl border border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50 [&_label]:text-indigo-900 p-3 md:p-4 [&_label]:font-semibold [&_button[role=combobox]]:bg-white print:hidden">
            <ReportOptionsForm
              reportOptions={reportOptions}
              academicYears={academicYears}
              classLevels={grades}
              onOptionChange={handleOptionChange}
              onAdditionalFieldChange={handleAdditionalFieldChange}
            >
              <Button
                onClick={() => setFitPage(!reportOptions.fitPage)}
                variant={reportOptions.fitPage ? "default" : "outline"}
                size="sm"
                aria-pressed={!!reportOptions.fitPage}
              >
                <Scale className="w-4 h-4 mr-2" />
                สมดุลเต็มหน้า
              </Button>
              <Button
                onClick={() => {
                  setIsPaginatedMode(!isPaginatedMode);
                  setIsResizableMode(false);
                }}
                variant={isPaginatedMode ? "default" : "outline"}
                size="sm"
              >
                <FileUp className="w-4 h-4 mr-2" />
                {isPaginatedMode ? 'ปิดโหมดแยกหน้า' : 'โหมดแยกหน้า'}
              </Button>
              <Button
                onClick={() => {
                  if (!isResizableMode) setFitPage(false);
                  setIsResizableMode(!isResizableMode);
                }}
                variant={isResizableMode ? "default" : "outline"}
                size="sm"
                disabled={isPaginatedMode}
              >
                <Settings className="w-4 h-4 mr-2" />
                {isResizableMode ? 'โหมดปกติ' : 'ปรับความกว้าง'}
              </Button>
            </ReportOptionsForm>
          </div>

          {noCurrentData && (
            <p role="status" className="text-sm rounded-md border border-amber-300 bg-amber-50 text-amber-900 p-3 print:hidden">
              ยังไม่มีข้อมูลนักเรียนของภาคเรียนปัจจุบัน ({current.semester}/{current.academicYear})
              {students.length > 0 && ' จึงเปิดภาคเรียนล่าสุดที่มีข้อมูลให้แทน'}
            </p>
          )}

          <div className="overflow-x-auto [&>div]:mt-0 [&>div]:border-0 [&>div]:p-0 [&_table]:mx-auto [&_.max-h-96]:max-h-none [&_thead_tr]:bg-blue-100 [&_.gap-x-4]:flex-wrap [&_.gap-x-4>span]:rounded-full [&_.gap-x-4>span]:bg-blue-50 [&_.gap-x-4>span]:px-3 [&_.gap-x-4>span]:py-1">
            {isPaginatedMode ? (
              <PaginatedReportPreview students={filteredStudents} reportOptions={reportOptions} />
            ) : isResizableMode ? (
              <ResizableReportPreview students={filteredStudents} reportOptions={reportOptions} />
            ) : (
              <ReportPreview students={filteredStudents} reportOptions={reportOptions} />
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Reports;
