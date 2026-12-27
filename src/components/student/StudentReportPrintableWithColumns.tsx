
import React from 'react';
import type { Student, ReportOptions } from '@/types/student';
import { getReportColumns, calculateAge, formatAddress, formatBirthDate } from '@/utils/studentReportUtils';
import ReportColGroup from '@/components/student/ReportColGroup';
import { getColumnWidths, fixedTableStyle, totalWidth } from '@/utils/studentReportLayout.ts';

interface StudentReportPrintableWithColumnsProps {
  students: Student[];
  reportOptions: ReportOptions;
}

const StudentReportPrintableWithColumns: React.FC<StudentReportPrintableWithColumnsProps> = ({ 
  students, 
  reportOptions 
}) => {
  const allColumns = getReportColumns(reportOptions);
  
  const columnWidths = getColumnWidths(reportOptions);

  const maleCount = students.filter(s => s.gender === 'ชาย').length;
  const femaleCount = students.filter(s => s.gender === 'หญิง').length;

  const pageSize = reportOptions.pageOrientation === 'landscape' ? 'A4 landscape' : 'A4 portrait';

  return (
    <div className="p-4 font-sarabun">
      <style>{`
        body { 
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        @page {
          size: ${pageSize};
          margin: 10mm;
        }
        @media print {
          .print-container {
            width: 100% !important;
            max-width: 100% !important;
            overflow: visible !important;
          }
          .print-table {
            width: min(${totalWidth(columnWidths)}px, 100%) !important;
            table-layout: fixed !important;
            font-size: 16pt !important;
            font-family: 'TH SarabunPSK', 'TH Sarabun', 'Sarabun', sans-serif !important;
          }
          .print-table th,
          .print-table td {
            min-width: 0 !important;
            padding: 4px 6px !important;
            white-space: normal !important;
            word-break: keep-all !important;
            overflow-wrap: break-word !important;
            hyphens: none !important;
          }
          table, th, td {
            border: 1px solid #000 !important;
            border-collapse: collapse !important;
          }
          th {
            background-color: #f3f4f6 !important;
          }
          thead {
            display: table-header-group !important;
          }
          .report-header {
            display: block !important;
          }
          tr {
            page-break-inside: avoid !important;
          }
        }
      `}</style>
      
      <div className="text-center mb-2 font-sarabun report-header print:text-[18pt] print:font-['TH_SarabunPSK','TH_Sarabun','Sarabun',sans-serif]">
        {reportOptions.reportType === '3' ? (
          <>
            {reportOptions.customColumn1?.trim() && (
              <h3 className="text-lg font-bold print:text-[18pt]">
                {reportOptions.customColumn1}
              </h3>
            )}
            {reportOptions.customColumn2?.trim() && (
              <p className="text-lg print:text-[16pt]">
                {reportOptions.customColumn2}
              </p>
            )}
          </>
        ) : reportOptions.reportType === '2' ? (
          <>
            <h3 className="text-lg font-bold print:text-[18pt]">
              แบบลงทะเบียนโครงการยกระดับผลสัมฤทธิ์ทางการเรียนรู้
            </h3>
            <p className="text-base print:text-[16pt]">โรงเรียนบ้านดอนมูล</p>
          </>
        ) : (
          <h3 className="text-lg font-bold print:text-[18pt]">
            รายชื่อนักเรียนโรงเรียนบ้านดอนมูล
          </h3>
        )}
        
        <p className="text-sm print:text-[16pt]">
          {reportOptions.classLevel === 'all' ? 'ทุกระดับชั้น' : `ระดับชั้น ${reportOptions.classLevel}`} ภาคเรียนที่ {reportOptions.semester} ปีการศึกษา {reportOptions.academicYear}
        </p>
      </div>

      <div className="text-sm flex justify-start gap-x-4 mb-2 font-sarabun print:text-[16pt] print:font-['TH_SarabunPSK','TH_Sarabun','Sarabun',sans-serif]">
        <span>จำนวนเพศชาย {maleCount} คน</span>
        <span>เพศหญิง {femaleCount} คน</span>
        <span>รวม {students.length} คน</span>
      </div>

      <div className="overflow-auto print-container">
        <table className="border-collapse border border-black text-sm print-table" style={fixedTableStyle(columnWidths)}>
          <ReportColGroup widths={columnWidths} />
          <thead>
            <tr className="bg-gray-100">
              {allColumns.map((column, index) => (
                <th 
                  key={index} 
                  className="border border-black px-2 py-1 text-center font-medium"
                 
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {students.map((student, index) => (
              <tr key={student.id}>
                <td className="border border-black px-2 py-1 text-center break-words">{index + 1}</td>
                <td className="border border-black px-2 py-1 text-center break-words">{student.studentId}</td>
                <td className="border border-black px-2 py-1 break-words">{(student.titleTh || '')}{student.firstNameTh} {student.lastNameTh}</td>
                
                {/* For type 3, add the fixed columns */}
                {reportOptions.reportType === '3' && (
                  <>
                    <td className="border border-black px-2 py-1"></td>
                    <td className="border border-black px-2 py-1"></td>
                    <td className="border border-black px-2 py-1"></td>
                    <td className="border border-black px-2 py-1"></td>
                  </>
                )}
                
                {/* Additional fields for non-type-3 reports - Order matches form display */}
                {reportOptions.reportType !== '3' && (
                  <>
                    {reportOptions.additionalFields.gender && (
                      <td className="border border-black px-2 py-1 text-center">{student.gender === 'ชาย' ? 'ช' : 'ญ'}</td>
                    )}
                    {reportOptions.additionalFields.citizenId && (
                      <td className="border border-black px-2 py-1 text-center">{student.citizenId}</td>
                    )}
                    {reportOptions.additionalFields.signature && (
                      <td className="border border-black px-2 py-1"></td>
                    )}
                    {reportOptions.additionalFields.signature2 && (() => {
                      const firstIndex = allColumns.indexOf('ลายมือชื่อ');
                      const secondIndex = allColumns.indexOf('ลายมือชื่อ', firstIndex + 1);
                      return <td className="border border-black px-2 py-1"></td>;
                    })()}
                    {reportOptions.additionalFields.guardianSignature && (
                      <td className="border border-black px-2 py-1"></td>
                    )}
                    {reportOptions.additionalFields.timeIn && (
                      <td className="border border-black px-2 py-1"></td>
                    )}
                    {reportOptions.additionalFields.timeOut && (
                      <td className="border border-black px-2 py-1"></td>
                    )}
                    {reportOptions.additionalFields.phone && (
                      <td className="border border-black px-2 py-1 text-center break-words">{student.guardianPhone}</td>
                    )}
                    {reportOptions.additionalFields.gradeLevel && (
                      <td className="border border-black px-2 py-1 text-center">{student.grade}</td>
                    )}
                    {reportOptions.additionalFields.address && (
                      <td className="border border-black px-2 py-1 break-words">{formatAddress(student)}</td>
                    )}
                    {reportOptions.additionalFields.age && (
                      <td className="border border-black px-2 py-1 text-center">{calculateAge(student.birthDate)}</td>
                    )}
                    {reportOptions.additionalFields.birthDate && (
                      <td className="border border-black px-2 py-1 text-center">{formatBirthDate(student.birthDate)}</td>
                    )}

                    {/* Custom empty columns */}
                    {Array.from({ length: reportOptions.customColumns || 0 }).map((_, colIndex) => {
                      const columnIndex = allColumns.length - (reportOptions.additionalFields.note ? 1 : 0) - (reportOptions.customColumns || 0) + colIndex;
                      return (
                        <td key={`custom-${colIndex}`} className="border border-black px-2 py-1"></td>
                      );
                    })}

                    {/* Note column at the end */}
                    {reportOptions.additionalFields.note && (
                      <td className="border border-black px-2 py-1"></td>
                    )}
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default StudentReportPrintableWithColumns;
