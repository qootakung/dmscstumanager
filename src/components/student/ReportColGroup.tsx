import React from 'react';
import { columnPercent } from '@/utils/studentReportLayout.ts';

const ReportColGroup: React.FC<{ widths: number[] }> = ({ widths }) => (
  <colgroup>
    {widths.map((_, i) => <col key={i} style={{ width: columnPercent(widths, i) }} />)}
  </colgroup>
);

export default ReportColGroup;
