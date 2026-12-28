
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Edit, Trash2, Users, GraduationCap, Calendar, Hash, ChevronDown, ChevronUp } from 'lucide-react';
import type { Student } from '@/types/student';
import { usePermissions } from '@/hooks/usePermissions';

interface StudentListProps {
  students: Student[];
  onEdit: (student: Student) => void;
  onDelete: (student: Student) => void;
}

const YearColors = [
  'bg-slate-700 ',
  'bg-slate-700 ',
  'bg-slate-700 ',
  'bg-slate-700 ',
  'bg-slate-700 ',
  'bg-slate-700 ',
];

const StudentList: React.FC<StudentListProps> = ({
  students,
  onEdit,
  onDelete
}) => {
  const { canEdit } = usePermissions();
  const [collapsedYears, setCollapsedYears] = useState<Record<string, boolean>>({});

  // Group students by academic year
  const grouped = students.reduce((acc, student) => {
    const year = student.academicYear;
    if (!acc[year]) acc[year] = [];
    acc[year].push(student);
    return acc;
  }, {} as Record<string, Student[]>);

  const sortedYears = Object.keys(grouped).sort((a, b) => parseInt(b) - parseInt(a));

  const toggleYear = (year: string) => {
    setCollapsedYears(prev => ({ ...prev, [year]: !prev[year] }));
  };

  const renderStudentTable = (yearStudents: Student[], yearIndex: number) => (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className=" bg-slate-50 border-b border-gray-200">
            <th className="text-left p-4 font-semibold text-gray-700">
              <div className="flex items-center gap-2">
                <Hash className="w-4 h-4 text-blue-500" />
                รหัสนักเรียน
              </div>
            </th>
            <th className="text-left p-4 font-semibold text-gray-700">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-green-500" />
                ชื่อ-นามสกุล
              </div>
            </th>
            <th className="text-left p-4 font-semibold text-gray-700">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-purple-500" />
                ระดับชั้น
              </div>
            </th>
            <th className="text-center p-4 font-semibold text-gray-700">การจัดการ</th>
          </tr>
        </thead>
        <tbody>
          {yearStudents.map((student, index) => (
            <tr
              key={student.id}
              className={`border-b border-gray-100 hover:bg-slate-50 transition-all duration-300 ${
                index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'
              }`}
            >
              <td className="p-4">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 ${YearColors[yearIndex % YearColors.length]} rounded-xl flex items-center justify-center text-white font-bold text-sm`}>
                    {student.studentId.slice(-2)}
                  </div>
                  <span className="font-medium text-gray-900">{student.studentId}</span>
                </div>
              </td>
              <td className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-slate-700 rounded-full flex items-center justify-center text-white font-bold text-xs">
                    {student.firstNameTh.charAt(0)}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">
                      {student.titleTh} {student.firstNameTh} {student.lastNameTh}
                    </p>
                    <p className="text-sm text-gray-500">{student.grade}</p>
                  </div>
                </div>
              </td>
              <td className="p-4">
                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-slate-50 text-purple-700 border border-purple-200">
                  {student.grade}
                </span>
              </td>
              <td className="p-4">
                <div className="flex justify-center gap-2">
                  {canEdit ? (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onEdit(student)}
                        className=" bg-slate-700 text-white border-0 hover:bg-slate-800 shadow-lg transition-all duration-300"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onDelete(student)}
                        className=" bg-slate-700 text-white border-0 hover:bg-slate-800 shadow-lg transition-all duration-300"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </>
                  ) : (
                    <span className="text-xs text-muted-foreground italic">อ่านอย่างเดียว</span>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  if (students.length === 0) {
    return (
      <Card className="shadow-sm border-0 rounded-xl overflow-hidden">
        <CardHeader className=" bg-slate-700 text-white p-6">
          <CardTitle className="flex items-center gap-3 text-2xl">
            <div className="p-2 bg-white/20 rounded-xl">
              <Users className="w-6 h-6" />
            </div>
            รายชื่อนักเรียนทั้งหมด (0 คน)
          </CardTitle>
        </CardHeader>
        <CardContent className="p-12">
          <div className="flex flex-col items-center gap-4">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center">
              <Users className="w-10 h-10 text-gray-400" />
            </div>
            <div>
              <p className="text-xl font-medium text-gray-500 mb-2">ไม่มีข้อมูลนักเรียน</p>
              <p className="text-gray-400">กรุณาเพิ่มข้อมูลนักเรียนก่อนใช้งาน</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Overall Summary */}
      <Card className="shadow-sm border-0 rounded-xl overflow-hidden">
        <CardHeader className=" bg-slate-700 text-white p-6">
          <CardTitle className="flex items-center gap-3 text-2xl">
            <div className="p-2 bg-white/20 rounded-xl">
              <Users className="w-6 h-6" />
            </div>
            รายชื่อนักเรียนทั้งหมด ({students.length} คน)
          </CardTitle>
          <p className="text-blue-100 mt-2">
            แยกตามปีการศึกษา สามารถแก้ไขและลบข้อมูลได้
          </p>
        </CardHeader>
      </Card>

      {/* Group by Academic Year */}
      {sortedYears.map((year, yearIndex) => {
        const yearStudents = grouped[year];
        const isCollapsed = collapsedYears[year];
        const gradient = YearColors[yearIndex % YearColors.length];

        return (
          <Card key={year} className="shadow-xl border-0 rounded-xl overflow-hidden">
            <CardHeader
              className={` ${gradient} text-white p-5 cursor-pointer select-none`}
              onClick={() => toggleYear(year)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/20 rounded-xl">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <CardTitle className="text-xl">
                      ปีการศึกษา {year}
                    </CardTitle>
                    <p className="text-white/80 text-sm mt-1">
                      จำนวน {yearStudents.length} คน
                    </p>
                  </div>
                </div>
                <div className="p-2 bg-white/20 rounded-xl transition-transform duration-300">
                  {isCollapsed ? <ChevronDown className="w-5 h-5" /> : <ChevronUp className="w-5 h-5" />}
                </div>
              </div>
            </CardHeader>
            {!isCollapsed && (
              <CardContent className="p-0">
                {renderStudentTable(yearStudents, yearIndex)}
              </CardContent>
            )}
          </Card>
        );
      })}
    </div>
  );
};

export default StudentList;
