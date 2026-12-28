import React from 'react';
import {
  FileText,
  NotebookPen,
  BookOpen,
  List,
  Info,
  Target,
  BarChart3,
  UserPlus,
} from 'lucide-react';

interface AssessmentSidebarProps {
  activeSection: string;
  onSectionChange: (section: string) => void;
}

const menuItems = [
  {
    id: 'cover',
    title: 'หน้าปก',
    icon: FileText,
    color: 'text-blue-600',
    bgColor: 'bg-blue-50 hover:bg-blue-100',
  },
  {
    id: 'notes',
    title: 'บันทึกข้อความ',
    icon: NotebookPen,
    color: 'text-green-600',
    bgColor: 'bg-green-50 hover:bg-green-100',
  },
  {
    id: 'introduction',
    title: 'คำนำ',
    icon: BookOpen,
    color: 'text-purple-600',
    bgColor: 'bg-purple-50 hover:bg-purple-100',
  },
  {
    id: 'instructions',
    title: 'คำชี้แจง',
    icon: Info,
    color: 'text-orange-600',
    bgColor: 'bg-orange-50 hover:bg-orange-100',
  },
];

const competencyItems = [
  { id: 'competency-1', title: 'สมรรถนะด้านที่ 1: การสื่อสาร' },
  { id: 'competency-2', title: 'สมรรถนะด้านที่ 2: การคิด' },
  { id: 'competency-3', title: 'สมรรถนะด้านที่ 3: การแก้ปัญหา' },
  { id: 'competency-4', title: 'สมรรถนะด้านที่ 4: การใช้ทักษะชีวิต' },
  { id: 'competency-5', title: 'สมรรถนะด้านที่ 5: การใช้เทคโนโลยี' },
];

export function AssessmentSidebar({ activeSection, onSectionChange }: AssessmentSidebarProps) {
  const sections = [
    { label: 'เมนูหลัก', items: menuItems.map(({ id, title, icon }) => ({ id, title, icon })) },
    { label: 'สมรรถนะ', items: competencyItems.map((c) => ({ ...c, icon: Target })) },
    {
      label: 'รายงาน',
      items: [
        { id: 'summary', title: 'สรุปผลการประเมินรายชั้นเรียน', icon: BarChart3 },
        { id: 'student-report', title: 'สรุปผลการประเมินรายชั้นปี', icon: UserPlus },
      ],
    },
  ];

  return (
    <>
      {/* มือถือ: เลือกหัวข้อจากรายการ */}
      <div className="md:hidden p-3 bg-white border-b print:hidden">
        <select
          aria-label="เลือกหัวข้อแบบประเมิน"
          value={activeSection}
          onChange={(e) => onSectionChange(e.target.value)}
          className="w-full rounded-md border border-slate-300 bg-white p-2 text-sm"
        >
          {sections.map((group) => (
            <optgroup key={group.label} label={group.label}>
              {group.items.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
            </optgroup>
          ))}
        </select>
      </div>

      <nav className="hidden md:block w-60 shrink-0 bg-white border-r border-gray-200 p-3 space-y-5 print:hidden">
        {sections.map((group) => (
          <div key={group.label}>
            <p className="px-2 mb-1 text-sm font-semibold text-gray-500">{group.label}</p>
            {group.items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSectionChange(item.id)}
                aria-current={activeSection === item.id ? 'page' : undefined}
                className={`w-full flex items-center gap-2 rounded-md px-2 py-2 text-left text-sm ${
                  activeSection === item.id ? 'bg-slate-100 font-semibold text-slate-900' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {item.title}
              </button>
            ))}
          </div>
        ))}
      </nav>
    </>
  );
}
