import { MedicalCode, CURATED_ICD10_NOTES } from "./medical_codes";

// Định dạng gọn nhẹ được sinh sẵn trong public/data/icd10.json
// (xem quy trình sinh dữ liệu: mỗi bản ghi tương ứng 1 dòng trong bộ ICD-10 WHO 2019 / Bộ Y tế)
interface RawIcd10Entry {
  code: string;
  name: string;
  en?: string;
  cat?: string;
  guide?: string;
  flags?: string[];
}

let cachedPromise: Promise<MedicalCode[]> | null = null;

/**
 * Tải toàn bộ 15.844 mã ICD-10 từ file tĩnh public/data/icd10.json.
 * Kết quả được cache trong bộ nhớ (module-level) để chỉ tải 1 lần / phiên làm việc,
 * dù component gọi lại nhiều lần (StrictMode, remount, đổi tab...).
 */
export function loadIcd10Codes(): Promise<MedicalCode[]> {
  if (!cachedPromise) {
    cachedPromise = fetch("/data/icd10.json")
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Không tải được danh mục ICD-10 (HTTP ${res.status})`);
        }
        return res.json();
      })
      .then((raw: RawIcd10Entry[]) => {
        return raw.map((item) => {
          const overlay = CURATED_ICD10_NOTES[item.code];
          const flagsNote = item.flags && item.flags.length > 0 ? item.flags.join(" • ") : undefined;

          const code: MedicalCode = {
            code: item.code,
            name: item.name,
            englishName: item.en,
            type: "icd10",
            category: item.cat || "Khác",
            // Ưu tiên ghi chú BHYT biên soạn thủ công (nếu có), nếu không thì dùng cờ cảnh báo mã hóa (nếu có)
            note: overlay?.note || flagsNote,
            guideline: overlay?.guideline || item.guide
          };
          return code;
        });
      })
      .catch((err) => {
        // Reset cache khi lỗi để lần gọi tiếp theo có thể thử tải lại
        cachedPromise = null;
        throw err;
      });
  }
  return cachedPromise;
}
