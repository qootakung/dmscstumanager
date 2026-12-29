
import React from "react";
import StudentTable from "./StudentTable";
import SignatureSection from "./SignatureSection";
import PrintHeader from "./print/PrintHeader";
import PrintPaymentTypes from "./print/PrintPaymentTypes";
import PrintGradeLevel from "./print/PrintGradeLevel";
import PrintStudentSummary from "./print/PrintStudentSummary";
import type { PaymentVoucherData } from "@/types/finance";

interface PrintPreviewStaticProps {
  voucherData: PaymentVoucherData;
  paymentOptions: string[];
}

// ใบหลักฐานการจ่ายเงินใช้ TH Sarabun PSK ตัวปกติ 16pt ทั้งใบ
// ใช้คลาสซ้อนสองชั้นเพื่อให้ชนะค่าฟอนต์ใน pageStyle ตอนพิมพ์
const voucherFontCss = `
  @font-face {
    font-family: 'VoucherSarabunPSK';
    src: url('${window.location.origin}/fonts/THSarabunPSK-Regular.ttf') format('truetype');
    font-weight: 400;
  }
  .voucher-print.voucher-print, .voucher-print.voucher-print * {
    font-family: 'VoucherSarabunPSK', 'TH SarabunPSK', 'TH Sarabun New', sans-serif !important;
    font-size: 16pt !important;
    font-weight: 400 !important;
    line-height: 1 !important;
    letter-spacing: normal !important;
  }
  .voucher-print.voucher-print td, .voucher-print.voucher-print th { padding: 2px 4px !important; }
  .voucher-print.voucher-print tbody tr { height: 26px !important; }
  .voucher-print.voucher-print tbody td { white-space: nowrap !important; vertical-align: middle !important; }
  /* แถวรายชื่อ (ทุกแถวยกเว้นแถวรวม) จัดข้อความชิดด้านล่าง */
  .voucher-print.voucher-print tbody tr:not(:last-child) td { vertical-align: bottom !important; padding: 4px 4px 0 !important; }
  .voucher-print.voucher-print th { width: auto !important; }
  .voucher-print.voucher-print th:nth-child(6) { width: 110px !important; }
  .voucher-print.voucher-print th:nth-child(4) { white-space: nowrap !important; }
`;

const PrintPreviewStatic = React.forwardRef<HTMLDivElement, PrintPreviewStaticProps>(({ voucherData, paymentOptions }, ref) => {
  return (
    <div ref={ref} className="voucher-print" style={{
      color: "black",
      width: "180mm",
      boxSizing: "border-box"
    }}>
      <style>{voucherFontCss}</style>
      <PrintHeader
        semester={voucherData.semester}
        academicYear={voucherData.academicYear}
      />

      <PrintPaymentTypes
        paymentTypes={voucherData.paymentTypes}
        paymentOptions={paymentOptions}
      />

      {/* Divider */}
      <div style={{ width: "100%", borderBottom: "2px dashed #444", margin: "6px 0" }}></div>

      <PrintGradeLevel grade={voucherData.grade} students={voucherData.students} />
      
      <PrintStudentSummary 
        studentCount={voucherData.students.length}
        schoolName={voucherData.schoolName}
      />

      {/* Student Table */}
      <div style={{ marginBottom: 6 }}>
        <StudentTable 
          students={voucherData.students} 
          amountPerStudent={voucherData.amountPerStudent}
          paymentDate={voucherData.paymentDate}
          isFirstPage={true}
          startIndex={0}
        />
      </div>

      <SignatureSection
        payerName={voucherData.payerName}
        teacherName={
          voucherData.selectedTeacher
            ? `${voucherData.selectedTeacher.firstName} ${voucherData.selectedTeacher.lastName}`
            : ""
        }
        principalName={voucherData.principalName}
      />
    </div>
  );
});

PrintPreviewStatic.displayName = "PrintPreviewStatic";

export default PrintPreviewStatic;
