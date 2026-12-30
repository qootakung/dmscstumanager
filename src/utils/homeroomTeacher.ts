import { getBasicInfo } from '@/utils/pp5GradeCalc';

/** ครูประจำชั้นคนที่ 1 จากข้อมูลพื้นฐาน ปพ.5 (ถ้าไม่มีใช้จากหน้าปก) */
export const getHomeroomTeacher = (grade: string, academicYear: string, semester: string): string => {
  const fromBasic = getBasicInfo(grade, academicYear, semester)?.homeTeacher1;
  if (fromBasic) return fromBasic;
  try {
    return JSON.parse(localStorage.getItem(`pp5-cover-${grade}-${academicYear}-${semester}`) || '{}')?.teacher1 || '';
  } catch {
    return '';
  }
};
