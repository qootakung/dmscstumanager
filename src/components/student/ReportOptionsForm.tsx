import React from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Columns3 } from 'lucide-react';
import type { ReportOptions } from '@/types/student';

interface ReportOptionsFormProps {
  reportOptions: ReportOptions;
  academicYears: string[];
  classLevels: string[];
  onOptionChange: (field: keyof ReportOptions, value: any) => void;
  onAdditionalFieldChange: (field: keyof ReportOptions['additionalFields'], checked: boolean) => void;
  /** ปุ่มโหมดแสดงผล วางต่อท้ายแถวเครื่องมือ */
  children?: React.ReactNode;
}

type Field = keyof ReportOptions['additionalFields'];

const FIELDS: [Field, string][] = [
  ['gender', 'เพศ'],
  ['citizenId', 'เลขบัตรประจำตัวประชาชน'],
  ['signature', 'ลายมือชื่อ'],
  ['signature2', 'ลายมือชื่อ (ช่องที่ 2)'],
  ['guardianSignature', 'ลายเซ็นผู้ปกครอง'],
  ['timeIn', 'เวลามา'],
  ['timeOut', 'เวลากลับ'],
  ['phone', 'เบอร์โทร'],
  ['note', 'หมายเหตุ'],
  ['gradeLevel', 'ระดับชั้น'],
  ['address', 'ที่อยู่'],
  ['age', 'อายุ'],
  ['birthDate', 'ว/ด/ป เกิด'],
];

interface PickProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  items: [string, string][];
}

const Pick: React.FC<PickProps> = ({ label, value, onChange, items }) => (
  <div>
    <Label>{label}</Label>
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="mt-1" aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map(([v, text]) => <SelectItem key={v} value={v}>{text}</SelectItem>)}
      </SelectContent>
    </Select>
  </div>
);

const ReportOptionsForm: React.FC<ReportOptionsFormProps> = ({
  reportOptions,
  academicYears,
  classLevels,
  onOptionChange,
  onAdditionalFieldChange,
  children,
}) => {
  const fields = FIELDS;
  const selected = fields.filter(([key]) => reportOptions.additionalFields[key]).length + (reportOptions.customColumns || 0);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Pick label="ประเภทรายงาน" value={reportOptions.reportType} onChange={(v) => onOptionChange('reportType', v)}
          items={[['1', 'รายชื่อนักเรียน'], ['2', 'แบบลงทะเบียนการประชุม'], ['3', 'แบบลงทะเบียนอื่นๆ']]} />
        <Pick label="ปีการศึกษา" value={reportOptions.academicYear} onChange={(v) => onOptionChange('academicYear', v)}
          items={academicYears.map(y => [y, y])} />
        <Pick label="ภาคเรียน" value={reportOptions.semester} onChange={(v) => onOptionChange('semester', v)}
          items={[['1', 'ภาคเรียนที่ 1'], ['2', 'ภาคเรียนที่ 2'], ['all', 'ทุกภาคเรียน']]} />
        <Pick label="ระดับชั้น" value={reportOptions.classLevel} onChange={(v) => onOptionChange('classLevel', v)}
          items={[['all', 'ทุกระดับชั้น'], ...classLevels.map(l => [l, l] as [string, string])]} />
      </div>

      {reportOptions.reportType === '3' && (
        <div className="grid md:grid-cols-2 gap-3">
          <div>
            <Label htmlFor="customColumn1">หัวข้อบรรทัดที่ 1</Label>
            <Input id="customColumn1" className="mt-1" value={reportOptions.customColumn1 || ''}
              onChange={(e) => onOptionChange('customColumn1', e.target.value)}
              placeholder="เช่น แบบลงทะเบียนโครงการยกระดับผลสัมฤทธิ์ทางการเรียนรู้" />
          </div>
          <div>
            <Label htmlFor="customColumn2">หัวข้อบรรทัดที่ 2</Label>
            <Input id="customColumn2" className="mt-1" value={reportOptions.customColumn2 || ''}
              onChange={(e) => onOptionChange('customColumn2', e.target.value)}
              placeholder="เช่น กิจกรรม ส่งเสริมความเป็นเลิศทางวิชาการ" />
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center space-x-2">
          <Checkbox id="showDate" checked={!!reportOptions.showDate}
            onCheckedChange={(checked) => onOptionChange('showDate', !!checked)} />
          <Label htmlFor="showDate">แสดงวันที่ในรายงาน</Label>
        </div>
        {reportOptions.showDate && (
          <Input type="date" aria-label="เลือกวันที่" className="w-44 bg-white" value={reportOptions.selectedDate || ''}
            onChange={(e) => onOptionChange('selectedDate', e.target.value)} />
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm">
                <Columns3 className="w-4 h-4 mr-2" />
                คอลัมน์ที่แสดง{selected > 0 ? ` (${selected})` : ''}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-80 max-w-[90vw] max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                {fields.map(([key, text]) => (
                  <div key={key} className="flex items-center space-x-2">
                    <Checkbox id={key} checked={reportOptions.additionalFields[key]}
                      onCheckedChange={(checked) => onAdditionalFieldChange(key, !!checked)} />
                    <Label htmlFor={key} className="text-sm">{text}</Label>
                  </div>
                ))}
              </div>
              <div className="mt-4">
                <Label htmlFor="customColumns">จำนวนคอลัมน์ว่างเพิ่มเติม</Label>
                <Input id="customColumns" type="number" min="0" max="10" className="mt-1"
                  value={reportOptions.customColumns}
                  onChange={(e) => onOptionChange('customColumns', parseInt(e.target.value) || 0)} />
              </div>
            </PopoverContent>
          </Popover>
        <Select value={reportOptions.pageOrientation} onValueChange={(v) => onOptionChange('pageOrientation', v)}>
          <SelectTrigger className="h-9 w-36" aria-label="แนวกระดาษ">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="portrait">แนวตั้ง</SelectItem>
            <SelectItem value="landscape">แนวนอน</SelectItem>
          </SelectContent>
        </Select>
        {children}
      </div>
    </div>
  );
};

export default ReportOptionsForm;
