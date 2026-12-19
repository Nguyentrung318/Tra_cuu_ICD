import { useState } from "react";
import MedicalHeader from "./components/MedicalHeader";
import SearchPanel from "./components/SearchPanel";
import AiAssistantPanel from "./components/AiAssistantPanel";
import DrugIcdPanel from "./components/DrugIcdPanel";
import CodeDetailsModal from "./components/CodeDetailsModal";
import { MedicalCode } from "./data/medical_codes";
import { Sparkles, FileSearch, Heart, Info, Landmark, HelpCircle, GraduationCap } from "lucide-react";

export default function App() {
  const [selectedCodeItem, setSelectedCodeItem] = useState<MedicalCode | null>(null);
  
  // Danh sách mã ICD-10 đã chọn để đánh giá phù hợp Thuốc - ICD
  const [diagnoses, setDiagnoses] = useState<MedicalCode[]>([]);

  const [activeTab, setActiveTab] = useState<'ai' | 'search'>('search');

  // Thêm mã ICD-10 vào danh sách đánh giá (bệnh danh YHCT lấy mã ICD đối chiếu)
  const handleAddDiagnosis = (codeItem: MedicalCode) => {
    const item: MedicalCode | null =
      codeItem.type === 'icd10'
        ? codeItem
        : codeItem.type === 'yhct_disease' && codeItem.mappingCode
          ? { ...codeItem, code: codeItem.mappingCode, type: 'icd10' }
          : null;
    if (!item) return;
    setDiagnoses(prev =>
      prev.some(d => d.code === item.code) ? prev : [...prev, item]
    );
  };

  const handleRemoveDiagnosis = (code: string) => {
    setDiagnoses(prev => prev.filter(d => d.code !== code));
  };

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col font-sans">
      
      {/* Dynamic Header */}
      <MedicalHeader />

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left Column: AI Assistant and Manual Search Panels (col-span-7) */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Tabs Controller */}
            <div className="bg-white p-1 rounded-2xl border border-slate-100 shadow-2xs flex gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('ai')}
                className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
                  activeTab === 'ai'
                    ? "bg-gradient-to-r from-brand-600 to-emerald-600 text-white shadow-sm shadow-brand-600/10"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-800"
                }`}
              >
                <Sparkles className="h-4 w-4" />
                Trợ lý AI Groq
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${activeTab === 'ai' ? "bg-white/20 text-white" : "bg-brand-50 text-brand-700"}`}>
                  Gợi ý mã
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('search')}
                className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
                  activeTab === 'search'
                    ? "bg-gradient-to-r from-brand-600 to-emerald-600 text-white shadow-sm shadow-brand-600/10"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-800"
                }`}
              >
                <FileSearch className="h-4 w-4" />
                Tra cứu Danh mục
                <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-medium">
                  35.640 mục
                </span>
              </button>
            </div>

            {/* Render selected search utility */}
            {activeTab === 'ai' ? (
              <AiAssistantPanel 
                onSelectCode={setSelectedCodeItem}
                onAddDiagnosis={handleAddDiagnosis}
              />
            ) : (
              <SearchPanel 
                onSelectCode={setSelectedCodeItem}
                onAddDiagnosis={handleAddDiagnosis}
              />
            )}

            {/* Extra Education Card about new Medical Circular laws in Vietnam */}
            <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600 shrink-0">
                  <Landmark className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800 font-display">Thông tư 06/2026/TT-BYT</h4>
                  <p className="text-[10.5px] text-slate-500 leading-relaxed mt-1 font-sans">
                    Quy định về mã hóa bệnh tật, nguyên nhân tử vong theo ICD-10. Phụ lục ban hành danh mục 15.844 mã bệnh, hiệu lực từ 01/7/2026.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2 bg-brand-50 rounded-lg text-brand-600 shrink-0">
                  <GraduationCap className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800 font-display">Quyết định 1849/QĐ-BYT</h4>
                  <p className="text-[10.5px] text-slate-500 leading-relaxed mt-1 font-sans">
                    Ban hành tài liệu hướng dẫn kỹ thuật mã hóa bệnh tật, nguyên nhân tử vong theo ICD-10, dùng kèm Thông tư 06/2026/TT-BYT.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2 bg-sky-50 rounded-lg text-sky-600 shrink-0">
                  <HelpCircle className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800 font-display">Rà soát trước khi gửi giám định</h4>
                  <p className="text-[10.5px] text-slate-500 leading-relaxed mt-1 font-sans">
                    App cảnh báo mã không được dùng làm bệnh chính, mã cần chọn chi tiết hơn và gợi ý điểm cần kiểm tra trong hồ sơ. Kết quả chỉ để tham khảo, không thay thế đối chiếu văn bản gốc.
                  </p>
                </div>
              </div>
            </div>

          </div>

          {/* Right Column: Đánh giá phù hợp Thuốc - ICD (col-span-5) */}
          <div className="lg:col-span-5">
            <DrugIcdPanel
              diagnoses={diagnoses}
              onRemoveDiagnosis={handleRemoveDiagnosis}
              onClearDiagnoses={() => setDiagnoses([])}
            />
          </div>

        </div>
      </main>

      {/* Code Details & AI Explanation Modal */}
      <CodeDetailsModal 
        codeItem={selectedCodeItem}
        onClose={() => setSelectedCodeItem(null)}
      />

      {/* Footer bar */}
      <footer className="bg-white border-t border-slate-100 py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-2 text-xs text-slate-400 font-sans">
          <p className="leading-relaxed">
            Nguồn dữ liệu: ICD-10 gồm 15.844 mã theo phụ lục Thông tư 06/2026/TT-BYT (WHO ICD-10);
            dịch vụ kỹ thuật gồm 19.438 mục theo Phụ lục 01; vị thuốc YHCT gồm 349 vị;
            bệnh danh YHCT hiện có 9 mục mẫu đối chiếu, chưa phải danh mục mã YHCT chính thức.
            Đánh giá Thuốc – ICD chỉ để tham khảo nhanh, không thay thẩm định chính thức.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <p>© 2026 Mã Y Khoa Pro.</p>
            <div className="flex items-center gap-1">
              <span>Phát triển với sự tận tâm bởi</span>
              <Heart className="h-3.5 w-3.5 text-rose-500 fill-rose-500" />
              <span className="font-semibold text-slate-500">DSCKI.Nguyễn Thành Trung</span>
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
}
