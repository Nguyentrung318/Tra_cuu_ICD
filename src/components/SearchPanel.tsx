import { useState, useMemo, useEffect } from "react";
import { Search, Filter, Plus, FileSearch, Eye, Loader2, AlertTriangle } from "lucide-react";
import { MEDICAL_CODES, MedicalCode, MEDICAL_CATEGORIES } from "../data/medical_codes";
import { loadIcd10Codes, loadKyThuatCodes, loadViThuocCodes } from "../data/dataLoader";
import { normalizeSearchText, scoreSearchResult } from "../data/searchUtils";

interface SearchPanelProps {
  onSelectCode: (code: MedicalCode) => void;
  onAddDiagnosis: (code: MedicalCode) => void;
}

// Giới hạn số dòng render ra DOM cùng lúc để tránh giật lag khi các danh mục lớn
// (ICD-10, Dịch vụ kỹ thuật...) có tới hàng chục nghìn mã. Người dùng được nhắc thu hẹp tìm kiếm.
const MAX_RENDERED_RESULTS = 200;

/**
 * Hook dùng chung để tải bất đồng bộ 1 bộ dữ liệu lớn (ICD-10 / Dịch vụ kỹ thuật / Vị thuốc YHCT)
 * từ file tĩnh trong public/data, có cache ở tầng loader nên chỉ thực sự fetch 1 lần / phiên.
 */
function useRemoteCodes(loader: () => Promise<MedicalCode[]>, errorLabel: string) {
  const [codes, setCodes] = useState<MedicalCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    loader()
      .then((result) => {
        if (!cancelled) {
          setCodes(result);
          setLoading(false);
        }
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setError(err.message || `Không thể tải ${errorLabel}.`);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { codes, loading, error };
}

export default function SearchPanel({ onSelectCode, onAddDiagnosis }: SearchPanelProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  // 3 danh mục lớn được nạp bất đồng bộ song song (không nằm trong bundle JS ban đầu)
  const icd10 = useRemoteCodes(loadIcd10Codes, "danh mục ICD-10 đầy đủ");
  const kyThuat = useRemoteCodes(loadKyThuatCodes, "danh mục Dịch vụ kỹ thuật (Phụ lục 01)");
  const viThuoc = useRemoteCodes(loadViThuocCodes, "danh mục Vị thuốc YHCT");

  const remoteLoading = icd10.loading || kyThuat.loading || viThuoc.loading;
  const remoteErrors = [icd10.error, kyThuat.error, viThuoc.error].filter(Boolean) as string[];

  // Gộp danh mục bệnh danh YHCT (biên soạn thủ công, nhỏ) với 3 bộ dữ liệu lớn tải riêng.
  // Bệnh danh YHCT được tính sẵn chuỗi tìm kiếm không dấu tại đây.
  const allCodes = useMemo(() => {
    const yhctDiseases = MEDICAL_CODES.map((item) => ({
      ...item,
      searchText: normalizeSearchText(
        `${item.code} ${item.name} ${item.mappingCode || ""}`
      )
    }));
    return [...icd10.codes, ...kyThuat.codes, ...viThuoc.codes, ...yhctDiseases];
  }, [icd10.codes, kyThuat.codes, viThuoc.codes]);

  // Get distinct categories for the selected type to populate second filter
  const categoriesList = useMemo(() => {
    if (selectedType === "all") {
      return Object.values(MEDICAL_CATEGORIES).flat();
    }
    return MEDICAL_CATEGORIES[selectedType as keyof typeof MEDICAL_CATEGORIES] || [];
  }, [selectedType]);

  // Lọc và tìm kiếm: không phân biệt dấu tiếng Việt, hỗ trợ nhiều từ,
  // kết quả được xếp hạng (mã khớp chính xác và mã bắt đầu bằng từ khóa đứng trước).
  const filteredCodes = useMemo(() => {
    const normalizedQuery = normalizeSearchText(searchQuery);
    const scored: Array<{ item: MedicalCode; score: number; index: number }> = [];

    allCodes.forEach((item, index) => {
      // 1. Filter by type
      if (selectedType !== "all" && item.type !== selectedType) return;
      // 2. Filter by category
      if (selectedCategory !== "all" && item.category !== selectedCategory) return;
      // 3. Search query (không dấu)
      if (!normalizedQuery) {
        scored.push({ item, score: 1, index });
        return;
      }
      const searchText =
        item.searchText ||
        normalizeSearchText(`${item.code} ${item.name} ${item.englishName || ""}`);
      const score = scoreSearchResult(item.code, item.name, searchText, normalizedQuery);
      if (score > 0) scored.push({ item, score, index });
    });

    if (normalizedQuery) {
      scored.sort((a, b) => b.score - a.score || a.index - b.index);
    }
    return scored.map((entry) => entry.item);
  }, [allCodes, searchQuery, selectedType, selectedCategory]);

  // Chỉ render tối đa MAX_RENDERED_RESULTS dòng đầu để đảm bảo hiệu năng UI
  const visibleCodes = useMemo(
    () => filteredCodes.slice(0, MAX_RENDERED_RESULTS),
    [filteredCodes]
  );
  const hiddenCount = filteredCodes.length - visibleCodes.length;

  const getBadgeStyle = (type: string) => {
    switch (type) {
      case "icd10":
        return "bg-brand-50 text-brand-800 border-brand-100";
      case "yhct_disease":
        return "bg-emerald-50 text-emerald-800 border-emerald-100";
      case "yhct_procedure":
        return "bg-indigo-50 text-indigo-800 border-indigo-100";
      case "herb_tt06":
        return "bg-amber-50 text-amber-800 border-amber-100";
      default:
        return "bg-slate-50 text-slate-800 border-slate-100";
    }
  };

  const getTypeName = (type: string) => {
    switch (type) {
      case "icd10":
        return "ICD-10";
      case "yhct_disease":
        return "Bệnh YHCT";
      case "yhct_procedure":
        return "DVKT";
      case "herb_tt06":
        return "Vị thuốc YHCT";
      default:
        return "Khác";
    }
  };

  // Cảnh báo mã hóa quan trọng cần hiện ngay trên dòng kết quả
  const getFlagWarning = (item: MedicalCode): string | null => {
    if (!item.flags || item.flags.length === 0) return null;
    const important = item.flags.filter(
      (flag) =>
        flag.includes("Không được dùng làm bệnh chính") ||
        flag.includes("Không sử dụng vì có mã cụ thể hơn") ||
        flag.includes("Chỉ mã hóa nguyên nhân tử vong")
    );
    return important.length > 0 ? important.join(" • ") : null;
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
      {/* Header section */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="bg-brand-50 text-brand-700 p-2 rounded-lg">
            <FileSearch className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800 font-display">Tra cứu nhanh danh mục</h3>
            <p className="text-[11px] text-slate-400 font-sans">
              {remoteLoading
                ? "Đang tải đầy đủ danh mục ICD-10, Dịch vụ kỹ thuật & Vị thuốc YHCT..."
                : "Tìm kiếm tức thì theo mã hoặc tên, gõ không dấu vẫn tìm được"}
            </p>
          </div>
        </div>
        {remoteLoading ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
            <Loader2 className="h-3 w-3 animate-spin" />
            Đang tải...
          </span>
        ) : (
          <span className="text-xs font-mono font-bold text-brand-700 bg-brand-50 px-2 py-0.5 rounded-full">
            {filteredCodes.length.toLocaleString("vi-VN")} kết quả
          </span>
        )}
      </div>

      {remoteErrors.length > 0 && (
        <div className="flex items-start gap-2 bg-rose-50 text-rose-700 text-xs px-3 py-2 rounded-xl border border-rose-100">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <span>{remoteErrors.join(" ")} Các danh mục còn lại vẫn hoạt động bình thường.</span>
        </div>
      )}

      {/* Inputs: Search & Filters */}
      <div className="space-y-3">
        {/* Search bar */}
        <div className="relative">
          <Search className="absolute left-3.5 top-3 h-4.5 w-4.5 text-slate-400" />
          <input
            type="text"
            placeholder="Nhập mã (M17, E11...) hoặc tên bệnh, vị thuốc (không dấu cũng được)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-hidden focus:bg-white focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all"
          />
        </div>

        {/* Filters Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {/* Type Selector */}
          <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1 border border-slate-200 rounded-xl">
            <Filter className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <select
              value={selectedType}
              onChange={(e) => {
                setSelectedType(e.target.value);
                setSelectedCategory("all"); // Reset category filter
              }}
              className="w-full bg-transparent text-xs font-semibold text-slate-600 focus:outline-hidden cursor-pointer"
            >
              <option value="all">Tất cả danh mục mã</option>
              <option value="icd10">Tây y (ICD-10)</option>
              <option value="yhct_disease">Bệnh danh YHCT (mẫu đối chiếu)</option>
              <option value="yhct_procedure">Dịch vụ kỹ thuật (Phụ lục 01)</option>
              <option value="herb_tt06">Vị thuốc YHCT</option>
            </select>
          </div>

          {/* Category Selector */}
          <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1 border border-slate-200 rounded-xl">
            <Filter className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-transparent text-xs font-semibold text-slate-600 focus:outline-hidden cursor-pointer"
            >
              <option value="all">Tất cả phân nhóm chương</option>
              {categoriesList.map((cat, idx) => (
                <option key={idx} value={cat}>
                  {cat.length > 35 ? cat.substring(0, 35) + "..." : cat}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Results List */}
      <div className="max-h-[380px] overflow-y-auto space-y-2 pr-1">
        {remoteLoading && filteredCodes.length > 0 && (
          <div className="flex items-center gap-2 text-[11px] text-slate-500 bg-slate-50 border border-dashed border-slate-200 rounded-xl px-3 py-2">
            <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
            <span>Danh mục lớn đang tải, kết quả bên dưới chưa đầy đủ. Chờ vài giây để tra cứu toàn bộ 35.640 mục.</span>
          </div>
        )}
        {remoteLoading && filteredCodes.length === 0 ? (
          <div className="text-center py-10 text-slate-400 border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
            <Loader2 className="h-8 w-8 mx-auto text-slate-300 mb-2 animate-spin" />
            <p className="text-xs font-medium">Đang tải danh mục đầy đủ...</p>
          </div>
        ) : filteredCodes.length === 0 ? (
          <div className="text-center py-10 text-slate-400 border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
            <FileSearch className="h-8 w-8 mx-auto text-slate-300 mb-2" />
            <p className="text-xs font-medium">Không tìm thấy mã y khoa nào</p>
            <p className="text-[11px] mt-0.5">Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm</p>
          </div>
        ) : (
          visibleCodes.map((item) => (
            <div
              key={item.code}
              className="group flex items-center justify-between p-3 rounded-xl border border-slate-100 hover:border-slate-200 hover:bg-slate-50/40 transition-all shadow-2xs hover:shadow-xs"
            >
              <div className="flex items-start gap-3 min-w-0 flex-1">
                {/* Code badge */}
                <div className="shrink-0 flex flex-col items-center">
                  <span className="font-mono text-xs font-bold text-slate-800 bg-slate-100 px-2 py-1 rounded-md min-w-[70px] text-center border border-slate-200">
                    {item.code}
                  </span>
                  <span className={`text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-full mt-1 border ${getBadgeStyle(item.type)}`}>
                    {getTypeName(item.type)}
                  </span>
                </div>

                {/* Name and context */}
                <div className="min-w-0 flex-1">
                  <h4 className="text-xs font-bold text-slate-800 leading-snug group-hover:text-brand-700 transition-colors line-clamp-2">
                    {item.name}
                  </h4>
                  {item.mappingCode && (
                    <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-100/60 rounded px-1.5 py-0.2 mt-1">
                      Đối chiếu: #{item.mappingCode}
                    </span>
                  )}
                  {getFlagWarning(item) && (
                    <span className="flex items-center gap-1 text-[10px] font-semibold text-amber-700 mt-1">
                      <AlertTriangle className="h-3 w-3 shrink-0" />
                      {getFlagWarning(item)}
                    </span>
                  )}
                  <span className="block text-[10px] text-slate-400 mt-1 truncate">
                    {item.category}
                  </span>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-1.5 shrink-0 ml-3">
                <button
                  onClick={() => onSelectCode(item)}
                  className="p-2 hover:bg-slate-200/60 rounded-lg text-slate-500 hover:text-slate-700 transition cursor-pointer"
                  title="Xem chi tiết & giải trình AI"
                >
                  <Eye className="h-4 w-4" />
                </button>
                {item.type === 'icd10' && (
                  <button
                    onClick={() => onAddDiagnosis(item)}
                    className="p-2 bg-brand-50 hover:bg-brand-100 text-brand-700 rounded-lg transition cursor-pointer"
                    title="Thêm mã vào đánh giá Thuốc – ICD"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}

        {hiddenCount > 0 && (
          <div className="text-center py-3 text-[11px] text-amber-700 bg-amber-50/60 border border-dashed border-amber-200 rounded-xl">
            Còn {hiddenCount.toLocaleString("vi-VN")} kết quả khác chưa hiển thị. Hãy nhập thêm từ khóa hoặc chọn Chương/Nhóm bệnh cụ thể để thu hẹp kết quả.
          </div>
        )}
      </div>
    </div>
  );
}
