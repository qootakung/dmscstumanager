
import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, Printer, Settings, FileUp } from 'lucide-react';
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
    setReportOptions(prev => ({ ...prev, [field]: value }));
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
      <Card className="max-w-7xl mx-auto print:border-none print:shadow-none">
        <CardContent className="p-4 md:p-6 space-y-4 print:p-0">
          <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
            <h2 className="text-xl font-semibold">รายงานนักเรียน</h2>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleGenerateExcel}>
                <Download className="h-4 w-4 mr-2" />
                Excel
              </Button>
              <Button onClick={handlePrint}>
                <Printer className="h-4 w-4 mr-2" />
                พิมพ์
              </Button>
            </div>
          </div>

          <div className="pb-4 border-b print:hidden">
            <ReportOptionsForm
              reportOptions={reportOptions}
              academicYears={academicYears}
              classLevels={grades}
              onOptionChange={handleOptionChange}
              onAdditionalFieldChange={handleAdditionalFieldChange}
            >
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
                onClick={() => setIsResizableMode(!isResizableMode)}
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

          <div className="overflow-x-auto [&>div]:mt-0 [&>div]:border-0 [&>div]:p-0 [&_table]:mx-auto">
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
