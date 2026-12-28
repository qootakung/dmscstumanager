export interface Term {
  academicYear: string;
  semester: string;
}

/** ภาคเรียนที่ 1: 16 พ.ค. – 31 ต.ค. ช่วงที่เหลือเป็นภาคเรียนที่ 2 (ปีการศึกษาเริ่ม 16 พ.ค.) */
export const getCurrentTerm = (date = new Date()): Term => {
  const month = date.getMonth() + 1;
  const started = month > 5 || (month === 5 && date.getDate() >= 16);
  return {
    academicYear: String(date.getFullYear() + 543 - (started ? 0 : 1)),
    semester: started && month <= 10 ? '1' : '2',
  };
};

const rank = (t: Term) => Number(t.academicYear) * 10 + Number(t.semester);

/** ภาคเรียนปัจจุบันถ้ามีข้อมูล ไม่มีก็ภาคเรียนล่าสุดก่อนหน้านั้น */
export const pickTerm = (
  records: { academicYear?: string; semester?: string }[],
  current = getCurrentTerm(),
): Term => {
  const terms = records
    .filter(r => r.academicYear && (r.semester === '1' || r.semester === '2'))
    .map(r => ({ academicYear: r.academicYear!, semester: r.semester! }))
    .sort((a, b) => rank(b) - rank(a));
  return terms.find(t => rank(t) <= rank(current)) ?? terms[0] ?? current;
};

export const pickYear = (
  records: { academicYear?: string }[],
  current = getCurrentTerm().academicYear,
): string => {
  const years = records.map(r => r.academicYear).filter(Boolean).sort().reverse() as string[];
  return years.find(y => Number(y) <= Number(current)) ?? years[0] ?? current;
};
