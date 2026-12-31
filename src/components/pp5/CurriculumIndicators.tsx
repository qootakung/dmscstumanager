
import React, { useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Printer } from 'lucide-react';
import { getIndicatorsForGrade, countIndicatorsForGrade, allSubjectGroups } from '@/data/curriculumIndicators';
import { PP5_SUBJECTS } from '@/utils/pp5GradeCalc';

interface CurriculumIndicatorsProps {
  gradeLevel: string; // e.g., 'ป.1'
  onBack: () => void;
  /** พิมพ์/แสดงเฉพาะวิชานี้ (ใช้จากหน้าสั่งพิมพ์ ปพ.5) ไม่ระบุ = ทุกวิชา */
  subjectMenuId?: string;
}

// แบ่งคำไทยด้วยพจนานุกรมของเบราว์เซอร์ แล้วแทรกช่องว่างกว้างศูนย์ระหว่างคำ
// ให้ตัดบรรทัดตรงรอยต่อคำ และกระจายข้อความเต็มบรรทัดแบบ "กระจายแบบไทย" ได้
const thaiWords = (text: string): React.ReactNode => {
  const Segmenter = (Intl as any).Segmenter;
  if (!Segmenter) return text;
  const parts: string[] = Array.from(
    new Segmenter('th', { granularity: 'word' }).segment(text) as Iterable<{ segment: string }>,
    (s) => s.segment,
  );
  const thai = /[\u0E01-\u0E4E]/;
  return parts.map((part, i) => (
    <React.Fragment key={i}>
      {i > 0 && thai.test(part[0]) && thai.test(parts[i - 1].slice(-1)) && <span className="ws"> </span>}
      {part}
    </React.Fragment>
  ));
};

const CurriculumIndicators: React.FC<CurriculumIndicatorsProps> = ({ gradeLevel, onBack, subjectMenuId }) => {
  const printRef = useRef<HTMLDivElement>(null);

  const only = PP5_SUBJECTS.find(x => x.menuId === subjectMenuId);
  const indicatorData = getIndicatorsForGrade(gradeLevel)
    .filter(item => !only || (item.group.id === only.groupId && (!only.strandFilter || only.strandFilter(item.subject.strand))));
  const totalCount = only
    ? indicatorData.reduce((sum, item) => sum + item.indicators.length, 0)
    : countIndicatorsForGrade(gradeLevel);

  const handlePrint = () => {
    const printWindow = window.open('', '', 'height=900,width=700');
    if (!printWindow || !printRef.current) return;

    printWindow.document.write(`
      <html lang="th">
        <head>
          <meta charset="utf-8" />
          <title>ตัวชี้วัดชั้น ${gradeLevel}</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Sarabun:wght@400;700&display=swap');
            * { margin: 0; padding: 0; box-sizing: border-box; }
            /* ทุกข้อความ 16pt, ระยะบรรทัด 1, ไม่เว้นระยะก่อน/หลังย่อหน้า */
            body { font-family: 'TH SarabunPSK', 'TH Sarabun', 'Sarabun', sans-serif; font-size: 16pt; line-height: 1; padding: 10mm; }
            h1 { font-size: 16pt; text-align: center; }
            h2 { font-size: 16pt; background: #f0f0f0; padding: 0 8px; break-after: avoid; }
            h3 { font-size: 16pt; padding-left: 8px; break-after: avoid; }
            .standard-name { color: #333; padding-left: 16px; break-after: avoid; }
            .indicator-list { padding-left: 32px; }
            .indicator-item { padding-left: 1.45em; text-indent: -1.45em; }
            .indicator-item::before { content: '• '; }
            /* จัดข้อความกระจายเต็มบรรทัด และไม่ให้ข้อความหนึ่งข้อถูกตัดข้ามหน้า */
            .standard-name, .indicator-item { text-align: justify; break-inside: avoid; }
            .ws { font-size: 0; }
            .summary { text-align: center; }
            .page-break { page-break-before: always; }
            @media print {
              body { padding: 10mm; }
            }
          </style>
        </head>
        <body>
          ${printRef.current.innerHTML}
        </body>
      </html>
    `);
    printWindow.document.close();
    setTimeout(() => {
      printWindow.focus();
      printWindow.print();
      printWindow.close();
    }, 500);
  };

  // Group by subject group
  const groupedData: { [groupId: string]: typeof indicatorData } = {};
  indicatorData.forEach(item => {
    if (!groupedData[item.group.id]) {
      groupedData[item.group.id] = [];
    }
    groupedData[item.group.id].push(item);
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Button variant="outline" onClick={onBack} className="gap-2">
          <ArrowLeft className="w-4 h-4" /> กลับหน้าหลัก
        </Button>
        <Button onClick={handlePrint} className="gap-2 bg-pink-600 hover:bg-pink-700">
          <Printer className="w-4 h-4" /> พิมพ์ตัวชี้วัด A4
        </Button>
      </div>

      <Card>
        <CardHeader className="bg-gradient-to-r from-pink-500 to-rose-500 text-white rounded-t-lg">
          <CardTitle className="text-xl text-center">
            ตัวชี้วัดชั้นปี ชั้นประถมศึกษาปีที่ {gradeLevel.replace('ป.', '')}
          </CardTitle>
          <p className="text-center text-pink-100 text-sm">
            ตามหลักสูตรแกนกลางการศึกษาขั้นพื้นฐาน พุทธศักราช 2551 (ฉบับปรับปรุง พ.ศ. 2560) | รวมทั้งหมด {totalCount} ตัวชี้วัด
          </p>
        </CardHeader>
        <CardContent className="p-4">
          {allSubjectGroups.map(group => {
            const items = groupedData[group.id];
            if (!items || items.length === 0) return null;

            // Count indicators in this group
            const groupCount = items.reduce((sum, i) => sum + i.indicators.length, 0);

            return (
              <div key={group.id} className="mb-6">
                <h2 className="text-lg font-bold bg-gradient-to-r from-pink-100 to-rose-100 p-3 rounded-lg border border-pink-200 mb-3">
                  {group.name} ({groupCount} ตัวชี้วัด)
                </h2>
                {items.map((item, idx) => (
                  <div key={`${item.subject.id}-${item.standard.code}-${idx}`} className="ml-2 mb-4">
                    <h3 className="font-bold text-pink-800 text-base mb-1">
                      {item.subject.strand}
                    </h3>
                    <div className="ml-4 mb-2">
                      <p className="font-semibold text-sm text-gray-700">
                        มาตรฐาน {item.standard.code}: {item.standard.name}
                      </p>
                      <div className="ml-4 mt-1">
                        {item.indicators.map((ind, i) => (
                          <div key={ind.id} className="flex gap-2 text-sm py-0.5">
                            <span className="text-pink-500 font-bold min-w-[24px]">{i + 1}.</span>
                            <span>{ind.text}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Hidden print content */}
      <div className="hidden">
        <div ref={printRef}>
          <h1>ตัวชี้วัดชั้นปี {only ? only.name : ''} ชั้นประถมศึกษาปีที่ {gradeLevel.replace('ป.', '')}</h1>
          <p className="summary">
            ตามหลักสูตรแกนกลางการศึกษาขั้นพื้นฐาน พุทธศักราช 2551 (ฉบับปรับปรุง พ.ศ. 2560)<br/>
            โรงเรียนบ้านดอนมูล | รวมทั้งหมด {totalCount} ตัวชี้วัด
          </p>

          {allSubjectGroups.map(group => {
            const items = groupedData[group.id];
            if (!items || items.length === 0) return null;
            const groupCount = items.reduce((sum, i) => sum + i.indicators.length, 0);

            return (
              <div key={group.id}>
                <h2>{group.name} ({groupCount} ตัวชี้วัด)</h2>
                {items.map((item, idx) => (
                  <div key={`print-${item.subject.id}-${item.standard.code}-${idx}`}>
                    <h3>{item.subject.strand}</h3>
                    <div className="standard-name">
                      มาตรฐาน {item.standard.code}: {thaiWords(item.standard.name)}
                    </div>
                    <div className="indicator-list">
                      {item.indicators.map((ind, i) => (
                        <div key={ind.id} className="indicator-item">
                          {i + 1}. {thaiWords(ind.text)}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default CurriculumIndicators;
