// ความกว้างคอลัมน์รายงานนักเรียน ใช้ชุดเดียวกันทั้งหน้าแสดง ใบพิมพ์ และ Excel
import type { CSSProperties } from 'react';
import type { ReportOptions } from '@/types/student';
import { getReportColumns } from '@/utils/studentReportUtils';
import { loadColumnWidths } from '@/utils/columnWidthStorage';

const DEFAULT_WIDTHS: Record<string, number> = {
  'ลำดับที่': 60, 'รหัสนักเรียน': 100, 'ชื่อ - นามสกุล': 220, 'เพศ': 45, 'ลายมือชื่อ': 90,
  'ลายเซ็นผู้ปกครอง': 100, 'เบอร์โทร': 100, 'ระดับชั้น': 70, 'อายุ': 140, 'เวลามา': 60, 'เวลากลับ': 60,
  'เลขบัตรประจำตัวประชาชน': 130, 'ที่อยู่': 180, 'วันเดือนปีเกิด': 100, 'หมายเหตุ': 80,
};

export const getDefaultColumnWidths = (options: ReportOptions): number[] =>
  getReportColumns(options).map(c => DEFAULT_WIDTHS[c] ?? 80);

// ผูกกับชุดคอลัมน์ ไม่ผูกกับชั้น/ปี ค่าที่ล็อกจึงใช้ได้ทั้งโหมดแยกหน้าและทุกชั้น
export const columnLayoutKey = (options: ReportOptions): string =>
  `student_cols_${options.reportType}_${getReportColumns(options).join('|')}`;

// ความกว้างพื้นที่พิมพ์ของ A4 เป็นพิกเซล (หักขอบกระดาษ 10 มม. และระยะในหน้า 16px ต่อข้าง)
export const PAGE_WIDTH = { portrait: 686, landscape: 1014 };

// คอลัมน์ที่ควรได้พื้นที่ว่างเพิ่ม ตัวเลขคือน้ำหนักในการแบ่ง ('' คือคอลัมน์ว่างที่เพิ่มเอง)
const WRITE_IN: Record<string, number> = { 'ลายมือชื่อ': 2, 'ลายเซ็นผู้ปกครอง': 2, 'หมายเหตุ': 1.5, '': 1.5 };

const PRINT_MIN: Record<string, number> = { 'ลำดับที่': 75, 'รหัสนักเรียน': 115, 'ชื่อ - นามสกุล': 250, 'เวลามา': 80, 'เวลากลับ': 80 };

/** กระจายความกว้างให้เต็มหน้า: มีช่องเขียน ให้พื้นที่ช่องเขียนและชื่อ ไม่มีก็ขยายทุกคอลัมน์เท่าสัดส่วน */
export const balancedColumnWidths = (options: ReportOptions): number[] => {
  const columns = getReportColumns(options);
  // ขั้นต่ำที่หัวคอลัมน์ตัวพิมพ์ 16pt ไม่ตัดบรรทัดกลางคำ
  const base = getDefaultColumnWidths(options).map((w, i) => Math.max(w, PRINT_MIN[columns[i]] ?? 0));
  const page = PAGE_WIDTH[options.pageOrientation];
  const extra = page - totalWidth(base);
  const weights = columns.map(c => WRITE_IN[c] ?? (c === 'ชื่อ - นามสกุล' || c === 'ที่อยู่' ? 1 : 0));
  const share = columns.some(c => c in WRITE_IN) ? totalWidth(weights) : 0;
  const widths = base.map((w, i) =>
    Math.floor(extra > 0 && share ? w + (extra * weights[i]) / share : (w * page) / totalWidth(base)));
  widths[2] += page - totalWidth(widths); // เศษจากการปัดให้ช่องชื่อ
  return widths;
};

export const getColumnWidths = (options: ReportOptions): number[] => {
  if (options.fitPage) return balancedColumnWidths(options);
  // ค่าที่เคยบันทึกด้วยคีย์แบบเดิม ใช้เป็นค่าตั้งต้นจนกว่าจะมีค่าใหม่
  const legacyKey = `student_${options.reportType}_${options.classLevel}_${options.academicYear}`;
  return loadColumnWidths(columnLayoutKey(options), loadColumnWidths(legacyKey, getDefaultColumnWidths(options)));
};

export const totalWidth = (widths: number[]) => widths.reduce((a, b) => a + b, 0);

/** ตารางกว้างคงที่ตามผลรวมคอลัมน์ ข้อความยาวจะขึ้นบรรทัดใหม่แทนการดันคอลัมน์ */
export const fixedTableStyle = (widths: number[]): CSSProperties =>
  ({ tableLayout: 'fixed', width: `${totalWidth(widths)}px` });

/** สัดส่วนของแต่ละคอลัมน์ เมื่อกระดาษแคบกว่าตาราง ทุกคอลัมน์จะย่อลงในอัตราเดียวกัน */
export const columnPercent = (widths: number[], index: number) => `${(widths[index] / totalWidth(widths)) * 100}%`;
