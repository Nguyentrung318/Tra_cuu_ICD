import { useMemo, useState } from "react";
import {
  Pill,
  Loader2,
  AlertTriangle,
  AlertCircle,
  Copy,
  Check,
  X,
  Trash2,
  Info
} from "lucide-react";
import { MedicalCode } from "../data/medical_codes";
import { DrugIcdResult, DrugIcdVerdict } from "../types";

interface DrugIcdPanelProps {
  diagnoses: MedicalCode[];
  onRemoveDiagnosis: (code: string) => void;
  onClearDiagnoses: () => void;
}

const VERDICT_META: Record<
  DrugIcdVerdict,
  { icon: string; label: string; chipClass: string }
> = {
  PHU_HOP: {
    icon: "✅",
    label: "Phù hợp",
    chipClass: "bg-emerald-50 text-emerald-700 border-emerald-200"
  },
  MOT_PHAN: {
    icon: "⚠️",
    label: "Phù hợp một phần",
    chipClass: "bg-amber-50 text-amber-700 border-amber-200"
  },
  KHONG_PHU_HOP: {
    icon: "❌",
    label: "Không phù hợp",
    chipClass: "bg-rose-50 text-rose-700 border-rose-200"
  },
  CAN_THAM_DINH: {
    icon: "🔍",
    label: "Cần thẩm định",
    chipClass: "bg-sky-50 text-sky-700 border-sky-200"
  }
};

// Tách mã ICD-10 từ các dòng gõ tay, dạng "M25.5 - Đau khớp" hoặc "M25.5"
function parseExtraCodes(text: string): Array<{ code: string; name: string }> {
  const seen = new Set<string>();
  const parsed: Array<{ code: string; name: string }> = [];
  for (const rawLine of text.split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;
    const match = line.match(/^([A-Za-z]\d{2}(?:\.\d{1,2})?[†*]?)\s*(?:[-–:]\s*(.*))?$/);
    if (!match) continue;
    const code = match[1].toUpperCase();
    if (seen.has(code)) continue;
    seen.add(code);
    parsed.push({ code, name: (match[2] || "").trim() });
  }
  return parsed;
}

export default function DrugIcdPanel({
  diagnoses,
  onRemoveDiagnosis,
  onClearDiagnoses
}: DrugIcdPanelProps) {
  const [drugName, setDrugName] = useState("");
  const [activeIngredient, setActiveIngredient] = useState("");
  const [indications, setIndications] = useState("");
  const [extraCodesText, setExtraCodesText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DrugIcdResult | null>(null);
  const [copied, setCopied] = useState(false);

  const icdCodes = useMemo(() => {
    const merged = new Map<string, { code: string; name: string }>();
    for (const diag of diagnoses) {
      merged.set(diag.code.toUpperCase(), { code: diag.code, name: diag.name });
    }
    for (const extra of parseExtraCodes(extraCodesText)) {
      if (!merged.has(extra.code)) {
        merged.set(extra.code, extra);
      }
    }
    return Array.from(merged.values()).slice(0, 20);
  }, [diagnoses, extraCodesText]);

  const handleEvaluate = async () => {
    if (!drugName.trim()) {
      setError("Vui lòng nhập tên thuốc.");
      return;
    }
    if (icdCodes.length === 0) {
      setError("Vui lòng chọn mã ICD-10 ở cột tra cứu hoặc gõ thêm mã vào ô bên dưới.");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const response = await fetch("/api/ai/drug-icd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          drugName: drugName.trim(),
          activeIngredient: activeIngredient.trim(),
          indications: indications.trim(),
          icdCodes
        })
      });
      if (!response.ok) {
        const errData = await response.json().catch(() => null);
        throw new Error(
          errData?.error ||
            "Không gọi được AI. Kiểm tra biến GROQ_API_KEY trong cấu hình Netlify."
        );
      }
      const data = await response.json();
      setResult(data);
    } catch (err: any) {
      setError(err.message || "Đã xảy ra lỗi khi đánh giá thuốc - ICD.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopyResult = async () => {
    if (!result) return;
    const lines = [
      `Đánh giá phù hợp Thuốc - ICD-10 (tham khảo, AI Groq)`,
      `Thuốc: ${drugName}${activeIngredient ? ` (${activeIngredient})` : ""}`,
      ...result.results.map((r) => {
        const meta = VERDICT_META[r.verdict];
        return `${meta.icon} ${r.code}${r.name ? ` - ${r.name}` : ""}: ${meta.label}. ${r.reason} [Căn cứ: ${r.basis}]`;
      }),
      result.summary ? `Nhận xét: ${result.summary}` : "",
      result.xuatToanWarning
        ? "Cảnh báo: không có mã nào đạt mức Phù hợp, nguy cơ xuất toán nếu chỉ định thuốc này."
        : ""
    ].filter(Boolean);
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Trình duyệt chặn clipboard: bỏ qua, người dùng tự bôi đen sao chép
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-200 focus:border-brand-400";
  const labelClass =
    "text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1";

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
      {/* Header */}
      <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
        <div className="bg-gradient-to-r from-brand-500 to-emerald-500 text-white p-2.5 rounded-lg shadow-sm">
          <Pill className="h-4 w-4" />
        </div>
        <div>
          <h3 className="text-sm font-bold font-display text-slate-800">
            Đánh giá phù hợp Thuốc – ICD
          </h3>
          <p className="text-[10px] text-slate-400 font-sans">
            Nhập thủ công một thuốc, đối chiếu với các mã chẩn đoán
          </p>
        </div>
      </div>

      <div>
        <label className={labelClass}>Tên thuốc *</label>
        <input
          value={drugName}
          onChange={(e) => setDrugName(e.target.value)}
          placeholder="Ví dụ: Cefanew 500mg"
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass}>Hoạt chất</label>
        <input
          value={activeIngredient}
          onChange={(e) => setActiveIngredient(e.target.value)}
          placeholder="Ví dụ: Cefalexin (dưới dạng Cefalexin monohydrat)"
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass}>Chỉ định theo tờ HDSD (dán vào)</label>
        <textarea
          value={indications}
          onChange={(e) => setIndications(e.target.value)}
          rows={4}
          placeholder="Dán mục Chỉ định trong tờ hướng dẫn sử dụng thuốc. Có đoạn này kết quả đáng tin hơn nhiều."
          className={inputClass}
        />
        {!indications.trim() && (
          <p className="flex items-center gap-1 text-[10px] text-amber-600 mt-1">
            <AlertTriangle className="h-3 w-3 shrink-0" />
            Chưa dán chỉ định tờ HDSD: AI chỉ dựa vào kiến thức dược lý, kết quả kém tin cậy hơn.
          </p>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label className={labelClass}>Mã ICD-10 đã chọn ({diagnoses.length})</label>
          {diagnoses.length > 0 && (
            <button
              type="button"
              onClick={onClearDiagnoses}
              className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-rose-600 transition cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
              Xóa hết
            </button>
          )}
        </div>
        {diagnoses.length === 0 ? (
          <p className="text-[11px] text-slate-400 italic">
            Chưa chọn mã nào. Bấm nút + ở cột tra cứu để đưa mã vào đây, hoặc gõ mã ở ô dưới.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {diagnoses.map((diag) => (
              <span
                key={diag.code}
                className="inline-flex items-center gap-1 bg-brand-50 border border-brand-100 text-brand-800 rounded-full pl-2.5 pr-1.5 py-1 text-[11px] font-medium"
                title={diag.name}
              >
                {diag.code}
                <button
                  type="button"
                  onClick={() => onRemoveDiagnosis(diag.code)}
                  className="p-0.5 rounded-full hover:bg-brand-100 text-brand-500 hover:text-brand-800 transition cursor-pointer"
                  title={`Bỏ mã ${diag.code}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <div>
        <label className={labelClass}>Gõ thêm mã ICD-10 (mỗi dòng một mã)</label>
        <textarea
          value={extraCodesText}
          onChange={(e) => setExtraCodesText(e.target.value)}
          rows={3}
          placeholder={"M25.5 - Đau khớp\nM10.0 - Bệnh gút vô căn"}
          className={inputClass}
        />
      </div>

      <button
        type="button"
        onClick={handleEvaluate}
        disabled={loading}
        className="w-full py-3 px-4 rounded-xl text-xs font-bold bg-gradient-to-r from-brand-600 to-emerald-600 text-white shadow-sm shadow-brand-600/10 hover:opacity-95 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-wait"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Đang đánh giá {icdCodes.length} mã...
          </>
        ) : (
          <>
            <Pill className="h-4 w-4" />
            Đánh giá phù hợp ({icdCodes.length} mã)
          </>
        )}
      </button>

      {error && (
        <div className="bg-rose-50 text-rose-800 p-3.5 rounded-xl text-xs border border-rose-100 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="space-y-3">
          {result.xuatToanWarning && (
            <div className="bg-rose-50 text-rose-800 p-3.5 rounded-xl text-xs border border-rose-200 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500 mt-0.5" />
              <span>
                <b>Cảnh báo rủi ro xuất toán:</b> không có mã nào đạt mức Phù hợp. Nếu chỉ định
                thuốc này với tổ hợp mã trên, hồ sơ có nguy cơ bị xuất toán.
              </span>
            </div>
          )}

          <div className="space-y-2">
            {result.results.map((r) => {
              const meta = VERDICT_META[r.verdict];
              return (
                <div
                  key={r.code}
                  className="border border-slate-100 rounded-xl p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800">
                      {r.code}
                      {r.name && (
                        <span className="font-medium text-slate-500"> - {r.name}</span>
                      )}
                    </span>
                    <span
                      className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${meta.chipClass}`}
                    >
                      {meta.icon} {meta.label}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{r.reason}</p>
                  <p className="text-[10px] text-slate-400">Căn cứ: {r.basis}</p>
                </div>
              );
            })}
          </div>

          {result.summary && (
            <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 border border-slate-100 rounded-xl p-3">
              {result.summary}
            </p>
          )}

          <button
            type="button"
            onClick={handleCopyResult}
            className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 hover:text-slate-800 transition cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Đã sao chép kết quả" : "Sao chép kết quả"}
          </button>
        </div>
      )}

      <div className="flex items-start gap-2 text-[10px] text-slate-500 bg-slate-50 p-3 rounded-lg border border-slate-100 leading-relaxed">
        <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-slate-400" />
        <span>
          Kết quả chỉ để tham khảo nhanh: căn cứ chính là đoạn chỉ định tờ HDSD bạn dán vào. Bản
          này không có kho Dược thư Quốc gia, Thông tư 20/2022/TT-BYT, 37/2024/TT-BYT, phác đồ
          BYT và không đọc file tờ HDSD như app Đánh giá Thuốc–ICD đầy đủ; thẩm định chính thức
          cần đối chiếu các nguồn đó. Không nhập thông tin định danh bệnh nhân vào đây.
        </span>
      </div>
    </div>
  );
}
