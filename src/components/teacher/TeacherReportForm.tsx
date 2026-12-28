
import React from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Columns3 } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import type { TeacherReportOptions } from '@/types/teacherReport';

interface TeacherReportFormProps {
  reportOptions: TeacherReportOptions;
  academicYears: string[];
  onOptionChange: (field: keyof TeacherReportOptions, value: any) => void;
  onAdditionalFieldChange: (field: keyof TeacherReportOptions['additionalFields'], checked: boolean) => void;
  /** ปุ่มโหมดแสดงผล วางต่อท้ายแถวเครื่องมือ */
  children?: React.ReactNode;
}

const TeacherReportForm: React.FC<TeacherReportFormProps> = ({
  reportOptions,
  academicYears,
  onOptionChange,
  onAdditionalFieldChange,
  children,
}) => {

  const selected = Object.values(reportOptions.additionalFields).filter(Boolean).length + (reportOptions.customColumns || 0);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="reportType">ประเภทรายงาน</Label>
          <Select 
            value={reportOptions.reportType} 
            onValueChange={(value) => onOptionChange('reportType', value as '1' | '2' | '3')}
          >
            <SelectTrigger id="reportType">
              <SelectValue placeholder="เลือกประเภทรายงาน" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">รายชื่อข้าราชการครูและบุคลากร</SelectItem>
              <SelectItem value="2">แบบลงทะเบียนการประชุม</SelectItem>
              <SelectItem value="3">แบบลงทะเบียนอื่นๆ</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="academicYear">ปีการศึกษา</Label>
          <Select 
            value={reportOptions.academicYear} 
            onValueChange={(value) => onOptionChange('academicYear', value)}
          >
            <SelectTrigger id="academicYear">
              <SelectValue placeholder="เลือกปีการศึกษา" />
            </SelectTrigger>
            <SelectContent>
              {academicYears.map(year => (
                <SelectItem key={year} value={year}>{year}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex items-center space-x-2">
        <Checkbox
          id="showDate"
          checked={reportOptions.showDate}
          onCheckedChange={(checked) => onOptionChange('showDate', Boolean(checked))}
        />
        <Label htmlFor="showDate">แสดงวันที่ในรายงาน</Label>
      </div>

      {reportOptions.showDate && (
        <div>
          <Label htmlFor="selectedDate">เลือกวันที่</Label>
          <Input
            type="date"
            id="selectedDate"
            value={reportOptions.selectedDate}
            onChange={(e) => onOptionChange('selectedDate', e.target.value)}
          />
        </div>
      )}

      {reportOptions.reportType === '3' && (
        <div className="space-y-4 bg-blue-50 p-4 rounded-lg border border-blue-200">
          <h3 className="font-semibold text-blue-900">ข้อมูลเพิ่มเติมสำหรับแบบลงทะเบียนอื่นๆ</h3>
          <div>
            <Label htmlFor="customTitle1">หัวข้อบรรทัดที่ 1</Label>
            <Input
              type="text"
              id="customTitle1"
              placeholder="เช่น แบบลงทะเบียนโครงการยกระดับผลสัมฤทธิ์ทางการเรียนรู้"
              value={reportOptions.customTitle1 || ''}
              onChange={(e) => onOptionChange('customTitle1', e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="customTitle2">หัวข้อบรรทัดที่ 2</Label>
            <Input
              type="text"
              id="customTitle2"
              placeholder="เช่น กิจกรรม ส่งเสริมความเป็นเลิศทางวิชาการ"
              value={reportOptions.customTitle2 || ''}
              onChange={(e) => onOptionChange('customTitle2', e.target.value)}
            />
          </div>
        </div>
      )}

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
          <div className="flex items-center space-x-2">
            <Checkbox
              id="position"
              checked={reportOptions.additionalFields.position}
              onCheckedChange={(checked) => onAdditionalFieldChange('position', Boolean(checked))}
            />
            <Label htmlFor="position">ตำแหน่ง</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="email"
              checked={reportOptions.additionalFields.email}
              onCheckedChange={(checked) => onAdditionalFieldChange('email', Boolean(checked))}
            />
            <Label htmlFor="email">Email</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="citizenId"
              checked={reportOptions.additionalFields.citizenId}
              onCheckedChange={(checked) => onAdditionalFieldChange('citizenId', Boolean(checked))}
            />
            <Label htmlFor="citizenId">เลขบัตรประจำตัวประชาชน</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="salary"
              checked={reportOptions.additionalFields.salary}
              onCheckedChange={(checked) => onAdditionalFieldChange('salary', Boolean(checked))}
            />
            <Label htmlFor="salary">เงินเดือน</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="birthDate"
              checked={reportOptions.additionalFields.birthDate}
              onCheckedChange={(checked) => onAdditionalFieldChange('birthDate', Boolean(checked))}
            />
            <Label htmlFor="birthDate">วัน/เดือน/ปีเกิด</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="appointmentDate"
              checked={reportOptions.additionalFields.appointmentDate}
              onCheckedChange={(checked) => onAdditionalFieldChange('appointmentDate', Boolean(checked))}
            />
            <Label htmlFor="appointmentDate">วันที่บรรจุ</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="education"
              checked={reportOptions.additionalFields.education}
              onCheckedChange={(checked) => onAdditionalFieldChange('education', Boolean(checked))}
            />
            <Label htmlFor="education">วุฒิการศึกษา</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="major"
              checked={reportOptions.additionalFields.major}
              onCheckedChange={(checked) => onAdditionalFieldChange('major', Boolean(checked))}
            />
            <Label htmlFor="major">วิชาเอก</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="phone"
              checked={reportOptions.additionalFields.phone}
              onCheckedChange={(checked) => onAdditionalFieldChange('phone', Boolean(checked))}
            />
            <Label htmlFor="phone">เบอร์โทร</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="lineId"
              checked={reportOptions.additionalFields.lineId}
              onCheckedChange={(checked) => onAdditionalFieldChange('lineId', Boolean(checked))}
            />
            <Label htmlFor="lineId">ID Line</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="scoutLevel"
              checked={reportOptions.additionalFields.scoutLevel}
              onCheckedChange={(checked) => onAdditionalFieldChange('scoutLevel', Boolean(checked))}
            />
            <Label htmlFor="scoutLevel">วุฒิทางลูกเสือ</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="signature"
              checked={reportOptions.additionalFields.signature}
              onCheckedChange={(checked) => onAdditionalFieldChange('signature', Boolean(checked))}
            />
            <Label htmlFor="signature">ลายมือชื่อ</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="signature2"
              checked={reportOptions.additionalFields.signature2}
              onCheckedChange={(checked) => onAdditionalFieldChange('signature2', Boolean(checked))}
            />
            <Label htmlFor="signature2">ลายมือชื่อ (ช่องที่ 2)</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="timeIn"
              checked={reportOptions.additionalFields.timeIn}
              onCheckedChange={(checked) => onAdditionalFieldChange('timeIn', Boolean(checked))}
            />
            <Label htmlFor="timeIn">เวลามา</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="timeOut"
              checked={reportOptions.additionalFields.timeOut}
              onCheckedChange={(checked) => onAdditionalFieldChange('timeOut', Boolean(checked))}
            />
            <Label htmlFor="timeOut">เวลากลับ</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="note"
              checked={reportOptions.additionalFields.note}
              onCheckedChange={(checked) => onAdditionalFieldChange('note', Boolean(checked))}
            />
            <Label htmlFor="note">หมายเหตุ</Label>
          </div>
        </div>
            <div className="mt-4">
              <Label htmlFor="customColumns">จำนวนคอลัมน์ว่างเพิ่มเติม</Label>
              <Input
                type="number"
                id="customColumns"
                value={reportOptions.customColumns?.toString() || '0'}
                onChange={(e) => onOptionChange('customColumns', parseInt(e.target.value) || 0)}
                className="mt-1"
                min="0"
                max="10"
              />
            </div>
          </PopoverContent>
        </Popover>
        <Select value={reportOptions.pageOrientation} onValueChange={(value) => onOptionChange('pageOrientation', value)}>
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

export default TeacherReportForm;
