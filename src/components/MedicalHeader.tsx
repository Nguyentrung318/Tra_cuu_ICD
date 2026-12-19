import { ShieldCheck, FileText } from "lucide-react";
import logoBaoThang from "../assets/logo-bao-thang.png";

export default function MedicalHeader() {
  return (
    <header className="bg-white border-b border-slate-100 sticky top-0 z-40 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Branding & Logo */}
        <div className="flex items-center gap-3">
          <img
            src={logoBaoThang}
            alt="Logo Trung tâm Y tế Khu vực Bảo Thắng"
            className="h-12 w-12 rounded-full shadow-md shadow-brand-600/15 object-contain shrink-0"
          />
          <div>
            <h1 className="text-xl font-bold font-display text-slate-800 tracking-tight flex items-center gap-2">
              Mã Y Khoa Pro
              <span className="text-xs bg-brand-100 text-brand-800 px-2 py-0.5 rounded-full font-medium font-sans">
                v1.3 (2026)
              </span>
            </h1>
            <p className="text-xs text-slate-500 font-sans mt-0.5">
              Trung tâm Y tế Khu vực Bảo Thắng &middot; Tra cứu mã bệnh ICD-10, dịch vụ kỹ thuật và vị thuốc YHCT
            </p>
          </div>
        </div>

        {/* Regulatory Badges */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 bg-slate-50 text-slate-700 px-3 py-1.5 rounded-lg border border-slate-100 text-xs">
            <ShieldCheck className="h-4 w-4 text-brand-600 shrink-0" />
            <span>Thông tư <b>06/2026/TT-BYT</b></span>
          </div>
          <div className="flex items-center gap-1.5 bg-slate-50 text-slate-700 px-3 py-1.5 rounded-lg border border-slate-100 text-xs">
            <FileText className="h-4 w-4 text-brand-blue shrink-0" />
            <span>Quyết định <b>1849/QĐ-BYT</b></span>
          </div>
          <div className="flex items-center gap-1.5 bg-red-50 text-brand-red-dark px-3 py-1.5 rounded-lg border border-red-100 text-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-red animate-pulse"></span>
            <span>Danh mục ICD-10 theo TT 06/2026</span>
          </div>
        </div>
      </div>
    </header>
  );
}
