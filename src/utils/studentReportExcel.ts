import { formatThaiDate } from '@/utils/teacherReportExcel';

import * as XLSX from 'xlsx-js-style';
import { saveAs } from 'file-saver';
import { toast } from "@/components/ui/use-toast";
import type { Student, ReportOptions } from '@/types/student';
import { calculateAge, formatAddress, formatBirthDate, getReportColumns } from '@/utils/studentReportUtils';
import { getColumnWidths } from '@/utils/studentReportLayout';

// ฟอนต์ของรายงานทุกช่อง
const reportFont = { name: 'TH SarabunPSK', sz: 16 };

const studentReportBorder = {
  top: { style: 'thin', color: { rgb: '000000' } },
  bottom: { style: 'thin', color: { rgb: '000000' } },
  left: { style: 'thin', color: { rgb: '000000' } },
  right: { style: 'thin', color: { rgb: '000000' } },
};

type StudentReportField = keyof ReportOptions['additionalFields'];

const EXCEL_SCALE = 1.2;

const excelLayout = (options: ReportOptions, rows: (string | number)[][]) => {
  const widths = getColumnWidths(options).map(w => Math.round(w * EXCEL_SCALE));
  // ความสูงแถวคิดจากจำนวนบรรทัดโดยประมาณ สระบน/ล่างและวรรณยุกต์ไม่กินความกว้าง
  const heights = rows.map(row => ({
    hpt: 24 * Math.max(1, ...row.map((v, i) =>
      Math.ceil((String(v).replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g, '').length * 8 + 8) / widths[i]))),
  }));
  return { cols: widths.map(wpx => ({ wpx })), heights };
};

const getStudentRow = (student: Student, index: number, reportOptions: ReportOptions): (string | number)[] => {
  const row: (string | number)[] = [
    index + 1,
    String(student.studentId ?? ''),
    `${student.titleTh || ''}${student.firstNameTh || ''} ${student.lastNameTh || ''}`.trim(),
  ];

  const fieldOrder: StudentReportField[] = reportOptions.reportType !== '1'
    ? ['gender', 'citizenId', 'signature', 'timeIn', 'signature2', 'timeOut', 'guardianSignature', 'phone', 'gradeLevel', 'address', 'age', 'birthDate']
    : ['gender', 'citizenId', 'signature', 'signature2', 'guardianSignature', 'timeIn', 'timeOut', 'phone', 'gradeLevel', 'address', 'age', 'birthDate'];

  fieldOrder.forEach((field) => {
    if (!reportOptions.additionalFields[field]) return;
    switch (field) {
      case 'gender':
        row.push(student.gender === 'ชาย' || student.gender === 'ช' ? 'ช' : student.gender === 'หญิง' || student.gender === 'ญ' ? 'ญ' : '');
        break;
      case 'citizenId': row.push(student.citizenId || ''); break;
      case 'phone': row.push(student.guardianPhone || ''); break;
      case 'gradeLevel': row.push(student.grade || ''); break;
      case 'address': row.push(formatAddress(student)); break;
      case 'age': row.push(calculateAge(student.birthDate)); break;
      case 'birthDate': row.push(formatBirthDate(student.birthDate)); break;
      default: row.push('');
    }
  });

  for (let customIndex = 0; customIndex < Math.max(0, reportOptions.customColumns || 0); customIndex++) row.push('');
  if (reportOptions.additionalFields.note) row.push('');
  return row;
};

const getClassYearLine = (reportOptions: ReportOptions, classLevel = reportOptions.classLevel): string => {
  const classText = classLevel === 'all' ? 'ทุกระดับชั้น' : `ระดับชั้น ${classLevel}`;
  const semesterText = reportOptions.semester === 'all' ? 'ทุกภาคเรียน' : `ภาคเรียนที่ ${reportOptions.semester}`;
  return `${classText} ${semesterText} ปีการศึกษา ${reportOptions.academicYear}`;
};

const getGenderCounts = (students: Student[]) => ({
  maleCount: students.filter(student => student.gender === 'ชาย' || student.gender === 'ช').length,
  femaleCount: students.filter(student => student.gender === 'หญิง' || student.gender === 'ญ').length,
});

export const generateStudentExcel = (filteredStudents: Student[], reportOptions: ReportOptions) => {
  // Define styles
  const borderAll = studentReportBorder;
  const titleStyle = { font: { ...reportFont, bold: true }, alignment: { horizontal: 'center', vertical: 'center' } };
  const subtitleStyle = { font: { ...reportFont }, alignment: { horizontal: 'center', vertical: 'center' } };
  const summaryStyle = { font: { ...reportFont, bold: true }, alignment: { vertical: 'center' } };
  const tableHeaderStyle = { font: { ...reportFont, bold: true }, fill: { patternType: 'solid', fgColor: { rgb: 'E8EEF2' } }, border: borderAll, alignment: { horizontal: 'center', vertical: 'center', wrapText: true } };
  const cellStyle = { font: { ...reportFont }, border: borderAll, alignment: { vertical: 'center', wrapText: true } };
  const cellCenterStyle = { ...cellStyle, alignment: { horizontal: 'center', vertical: 'center', wrapText: true } };

  // Create worksheet
  const ws = XLSX.utils.aoa_to_sheet([]);
  
  // Report Headers
  let mainHeader: string[][];
  
  if (reportOptions.reportType === '3') {
    // For "Other Registration Form", use the user-entered headers
    mainHeader = [];
    
    // Add custom headers if provided
    if (reportOptions.customColumn1?.trim()) {
      mainHeader.push([reportOptions.customColumn1]);
    }
    if (reportOptions.customColumn2?.trim()) {
      mainHeader.push([reportOptions.customColumn2]);
    }
    
    mainHeader.push([getClassYearLine(reportOptions)]);
  } else if (reportOptions.reportType === '2') {
    // For meeting registration form, use new text
    mainHeader = [
      ['แบบลงทะเบียนโครงการยกระดับผลสัมฤทธิ์ทางการเรียนรู้'],
      ['โรงเรียนบ้านดอนมูล'],
      [getClassYearLine(reportOptions)]
    ];
  } else {
    // For other report types, use standard headers
    const reportTitle = 'รายชื่อนักเรียนโรงเรียนบ้านดอนมูล';
      
    mainHeader = [
      [reportTitle],
      [getClassYearLine(reportOptions)]
    ];
  }
  
  if (reportOptions.showDate && reportOptions.selectedDate) {
    mainHeader.push([`วันที่ ${formatThaiDate(reportOptions.selectedDate)}`]);
  }

  XLSX.utils.sheet_add_aoa(ws, mainHeader, { origin: 'A1' });
  
  // Apply styles to headers - first header is bold, second header is normal for type 3
  mainHeader.forEach((_, rowIndex) => {
    const cellRef = XLSX.utils.encode_cell({c: 0, r: rowIndex});
    if (ws[cellRef]) {
      if (reportOptions.reportType === '3' && rowIndex === 1) {
        // For type 3, make second header normal weight
        ws[cellRef].s = { font: { ...reportFont }, alignment: { horizontal: 'center', vertical: 'center' } };
      } else {
        ws[cellRef].s = rowIndex === 0 ? titleStyle : subtitleStyle;
      }
    }
  });
  
  // Summary
  const { maleCount, femaleCount } = getGenderCounts(filteredStudents);
  const totalCount = filteredStudents.length;
  const summaryData = [[`จำนวนเพศชาย ${maleCount} คน    เพศหญิง ${femaleCount} คน    รวม ${totalCount} คน`]];
  const summaryRow = mainHeader.length + 2;
  XLSX.utils.sheet_add_aoa(ws, summaryData, { origin: `A${summaryRow}` });
  if(ws[`A${summaryRow}`]) ws[`A${summaryRow}`].s = summaryStyle;

  // Table Columns
  const allColumns = getReportColumns(reportOptions);

  // Table Header
  const tableHeaderRow = summaryRow + 2;
  XLSX.utils.sheet_add_aoa(ws, [allColumns], { origin: `A${tableHeaderRow}` });
  allColumns.forEach((_, colIndex) => {
      const cellRef = XLSX.utils.encode_cell({c: colIndex, r: tableHeaderRow - 1});
      if(ws[cellRef]) ws[cellRef].s = tableHeaderStyle;
  });
  
  // Table Data
  const tableData = filteredStudents.map((student, index) => getStudentRow(student, index, reportOptions));

  const tableDataStartRow = tableHeaderRow + 1;
  XLSX.utils.sheet_add_aoa(ws, tableData, { origin: `A${tableDataStartRow}` });
  
  // Center-aligned columns
  const centeredColumns = ['ลำดับที่', 'รหัสนักเรียน', 'เพศ', 'เลขบัตรประจำตัวประชาชน', 'เบอร์โทร', 'ระดับชั้น', 'อายุ', 'วันเดือนปีเกิด', 'ลายมือชื่อ', 'ลายเซ็นผู้ปกครอง', 'เวลามา', 'เวลากลับ'];
  const centeredColIndices = allColumns.map((col, i) => centeredColumns.includes(col) ? i : -1).filter(i => i !== -1);

  // Apply styles to table data
  tableData.forEach((row, rowIndex) => {
    allColumns.forEach((_, colIndex) => {
      const cellRef = XLSX.utils.encode_cell({c: colIndex, r: tableDataStartRow - 1 + rowIndex});
      if (!ws[cellRef]) ws[cellRef] = { t: 's', v: '' };
      ws[cellRef].s = centeredColIndices.includes(colIndex) ? cellCenterStyle : cellStyle;
    });
  });

  // Merges for headers
  const merges = [];
  mainHeader.forEach((_, rowIndex) => {
    merges.push({ s: { r: rowIndex, c: 0 }, e: { r: rowIndex, c: allColumns.length - 1 } });
  });
  merges.push({ s: { r: summaryRow - 1, c: 0 }, e: { r: summaryRow - 1, c: allColumns.length - 1 } });
  ws['!merges'] = merges;
  
    // Column widths
    const layout = excelLayout(reportOptions, tableData);
    ws['!cols'] = layout.cols;

  // Set row heights for headers
  ws['!rows'] = Array(mainHeader.length).fill({ hpt: 24 });
  ws['!rows'][summaryRow - 1] = { hpt: 24 };
  ws['!rows'][tableHeaderRow - 1] = { hpt: 46 };
  layout.heights.forEach((h, i) => { ws['!rows'][tableDataStartRow - 1 + i] = h; });
  
  // Generate file
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'รายงานนักเรียน');
  const wbbuf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([new Uint8Array(wbbuf)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8' });
  saveAs(blob, `student-report-${Date.now()}.xlsx`);
  toast({
    title: "ดาวน์โหลดรายงานสำเร็จ!",
    description: "ไฟล์ Excel กำลังถูกดาวน์โหลด...",
  })
};

// Export Excel with separate sheets for each grade (Paginated mode)
export const generateStudentExcelPaginated = (filteredStudents: Student[], reportOptions: ReportOptions) => {
  // Group students by grade
  const studentsByGrade = filteredStudents.reduce((acc, student) => {
    const grade = student.grade || 'ไม่ระบุ';
    if (!acc[grade]) acc[grade] = [];
    acc[grade].push(student);
    return acc;
  }, {} as Record<string, Student[]>);

  // Sort grades
  const sortedGrades = Object.keys(studentsByGrade).sort((a, b) => {
    const gradeOrder = ['อ.1', 'อ.2', 'อ.3', 'ป.1', 'ป.2', 'ป.3', 'ป.4', 'ป.5', 'ป.6', 'ม.1', 'ม.2', 'ม.3', 'ม.4', 'ม.5', 'ม.6'];
    const indexA = gradeOrder.indexOf(a);
    const indexB = gradeOrder.indexOf(b);
    if (indexA !== -1 && indexB !== -1) return indexA - indexB;
    if (indexA !== -1) return -1;
    if (indexB !== -1) return 1;
    return a.localeCompare(b);
  });

  // Create workbook
  const wb = XLSX.utils.book_new();

  const borderAll = studentReportBorder;
  const titleStyle = { font: { ...reportFont, bold: true }, alignment: { horizontal: 'center', vertical: 'center' } };
  const subtitleStyle = { font: { ...reportFont }, alignment: { horizontal: 'center', vertical: 'center' } };
  const summaryStyle = { font: { ...reportFont, bold: true }, alignment: { vertical: 'center' } };
  const tableHeaderStyle = { font: { ...reportFont, bold: true }, fill: { patternType: 'solid', fgColor: { rgb: 'E8EEF2' } }, border: borderAll, alignment: { horizontal: 'center', vertical: 'center', wrapText: true } };
  const cellStyle = { font: { ...reportFont }, border: borderAll, alignment: { vertical: 'center', wrapText: true } };
  const cellCenterStyle = { ...cellStyle, alignment: { horizontal: 'center', vertical: 'center', wrapText: true } };

  // Create a sheet for each grade
  sortedGrades.forEach((grade) => {
    const gradeStudents = studentsByGrade[grade];
    
    // Sort students by studentId
    gradeStudents.sort((a, b) => {
      const aId = a.studentId;
      const bId = b.studentId;
      const aIs3Digit = aId.length === 3;
      const bIs3Digit = bId.length === 3;
      if (aIs3Digit && !bIs3Digit) return -1;
      if (!aIs3Digit && bIs3Digit) return 1;
      return parseInt(aId) - parseInt(bId);
    });

    const ws = XLSX.utils.aoa_to_sheet([]);
    
    // Report Headers
    let mainHeader: string[][];
    
    if (reportOptions.reportType === '3') {
      mainHeader = [];
      if (reportOptions.customColumn1?.trim()) {
        mainHeader.push([reportOptions.customColumn1]);
      }
      if (reportOptions.customColumn2?.trim()) {
        mainHeader.push([reportOptions.customColumn2]);
      }
      mainHeader.push([getClassYearLine(reportOptions, grade)]);
    } else if (reportOptions.reportType === '2') {
      mainHeader = [
        ['แบบลงทะเบียนโครงการยกระดับผลสัมฤทธิ์ทางการเรียนรู้'],
        ['โรงเรียนบ้านดอนมูล'],
        [getClassYearLine(reportOptions, grade)]
      ];
    } else {
      const reportTitle = 'รายชื่อนักเรียนโรงเรียนบ้านดอนมูล';
      mainHeader = [
        [reportTitle],
        [getClassYearLine(reportOptions, grade)]
      ];
    }
    
    if (reportOptions.showDate && reportOptions.selectedDate) {
      mainHeader.push([`วันที่ ${formatThaiDate(reportOptions.selectedDate)}`]);
    }

    XLSX.utils.sheet_add_aoa(ws, mainHeader, { origin: 'A1' });
    
    // Apply styles to headers
    mainHeader.forEach((_, rowIndex) => {
      const cellRef = XLSX.utils.encode_cell({c: 0, r: rowIndex});
      if (ws[cellRef]) {
        if (reportOptions.reportType === '3' && rowIndex === 1) {
            ws[cellRef].s = { font: { ...reportFont }, alignment: { horizontal: 'center', vertical: 'center' } };
        } else {
          ws[cellRef].s = rowIndex === 0 ? titleStyle : subtitleStyle;
        }
      }
    });
    
    // Summary
    const { maleCount, femaleCount } = getGenderCounts(gradeStudents);
    const totalCount = gradeStudents.length;
    const summaryData = [[`จำนวนเพศชาย ${maleCount} คน    เพศหญิง ${femaleCount} คน    รวม ${totalCount} คน`]];
    const summaryRow = mainHeader.length + 2;
    XLSX.utils.sheet_add_aoa(ws, summaryData, { origin: `A${summaryRow}` });
    if(ws[`A${summaryRow}`]) ws[`A${summaryRow}`].s = summaryStyle;

    // Table Columns
    const allColumns = getReportColumns(reportOptions);

    // Table Header
    const tableHeaderRow = summaryRow + 2;
    XLSX.utils.sheet_add_aoa(ws, [allColumns], { origin: `A${tableHeaderRow}` });
    allColumns.forEach((_, colIndex) => {
        const cellRef = XLSX.utils.encode_cell({c: colIndex, r: tableHeaderRow - 1});
        if(ws[cellRef]) ws[cellRef].s = tableHeaderStyle;
    });
    
    // Table Data
    const tableData = gradeStudents.map((student, index) => getStudentRow(student, index, reportOptions));

    const tableDataStartRow = tableHeaderRow + 1;
    XLSX.utils.sheet_add_aoa(ws, tableData, { origin: `A${tableDataStartRow}` });
    
    // Center-aligned columns
    const centeredColumns = ['ลำดับที่', 'รหัสนักเรียน', 'เพศ', 'เลขบัตรประจำตัวประชาชน', 'เบอร์โทร', 'ระดับชั้น', 'อายุ', 'วันเดือนปีเกิด', 'ลายมือชื่อ', 'ลายเซ็นผู้ปกครอง', 'เวลามา', 'เวลากลับ'];
    const centeredColIndices = allColumns.map((col, i) => centeredColumns.includes(col) ? i : -1).filter(i => i !== -1);

    // Apply styles to table data
    tableData.forEach((row, rowIndex) => {
      allColumns.forEach((_, colIndex) => {
        const cellRef = XLSX.utils.encode_cell({c: colIndex, r: tableDataStartRow - 1 + rowIndex});
        if (!ws[cellRef]) ws[cellRef] = { t: 's', v: '' };
        ws[cellRef].s = centeredColIndices.includes(colIndex) ? cellCenterStyle : cellStyle;
      });
    });

    // Merges for headers
    const merges = [];
    mainHeader.forEach((_, rowIndex) => {
      merges.push({ s: { r: rowIndex, c: 0 }, e: { r: rowIndex, c: allColumns.length - 1 } });
    });
    merges.push({ s: { r: summaryRow - 1, c: 0 }, e: { r: summaryRow - 1, c: allColumns.length - 1 } });
    ws['!merges'] = merges;
    
    // Column widths
    const layout = excelLayout(reportOptions, tableData);
    ws['!cols'] = layout.cols;

    // Set row heights for headers
    ws['!rows'] = Array(mainHeader.length).fill({ hpt: 24 });
    ws['!rows'][summaryRow - 1] = { hpt: 24 };
    ws['!rows'][tableHeaderRow - 1] = { hpt: 46 };
    layout.heights.forEach((h, i) => { ws['!rows'][tableDataStartRow - 1 + i] = h; });
    
    // Add sheet to workbook
    XLSX.utils.book_append_sheet(wb, ws, grade);
  });
  
  // Generate file
  const wbbuf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([new Uint8Array(wbbuf)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8' });
  saveAs(blob, `student-report-paginated-${Date.now()}.xlsx`);
  
  toast({
    title: "ดาวน์โหลดรายงานสำเร็จ!",
    description: "ไฟล์ Excel แยก Sheet ตามชั้นเรียนกำลังถูกดาวน์โหลด...",
  });
};
