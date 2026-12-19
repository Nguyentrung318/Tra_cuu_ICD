import { MedicalCode, CURATED_ICD10_NOTES } from "./medical_codes";
import { normalizeSearchText } from "./searchUtils";

// ===================== ICD-10 (15.844 mã) =====================
interface RawIcd10Entry {
  code: string;
  name: string;
  en?: string;
  cat?: string;
  guide?: string;
  flags?: string[];
  symbol?: string;
  block?: string;
  note?: string;
}

let icd10Promise: Promise<MedicalCode[]> | null = null;

/**
 * Tải toàn bộ 15.844 mã ICD-10 từ file tĩnh public/data/icd10.json.
 * Kết quả được cache trong bộ nhớ (module-level) để chỉ tải 1 lần / phiên làm việc.
 */
export function loadIcd10Codes(): Promise<MedicalCode[]> {
  if (!icd10Promise) {
    icd10Promise = fetch("/data/icd10.json")
      .then((res) => {
        if (!res.ok) throw new Error(`Không tải được danh mục ICD-10 (HTTP ${res.status})`);
        return res.json();
      })
      .then((raw: RawIcd10Entry[]) => {
        return raw.map((item) => {
          const overlay = CURATED_ICD10_NOTES[item.code];
          const code: MedicalCode = {
            code: item.code,
            name: item.name,
            englishName: item.en,
            type: "icd10",
            category: item.cat || "Khác",
            note: overlay?.note,
            guideline: overlay?.guideline || item.guide,
            flags: item.flags && item.flags.length > 0 ? item.flags : undefined,
            symbol: item.symbol,
            block: item.block,
            codingNote: item.note,
            searchText: normalizeSearchText(
              `${item.code} ${item.name} ${item.en || ""}`
            )
          };
          return code;
        });
      })
      .catch((err) => {
        icd10Promise = null;
        throw err;
      });
  }
  return icd10Promise;
}

// ============ Dịch vụ kỹ thuật, Phụ lục 01 (19.438 mã) ============
interface RawKyThuatEntry {
  code: string;
  name: string;
  cat: string;
}

let kyThuatPromise: Promise<MedicalCode[]> | null = null;

/**
 * Tải toàn bộ 19.438 dịch vụ kỹ thuật khám bệnh, chữa bệnh (Phụ lục 01)
 * từ file tĩnh public/data/ky_thuat.json.
 */
export function loadKyThuatCodes(): Promise<MedicalCode[]> {
  if (!kyThuatPromise) {
    kyThuatPromise = fetch("/data/ky_thuat.json")
      .then((res) => {
        if (!res.ok) throw new Error(`Không tải được danh mục Dịch vụ kỹ thuật (HTTP ${res.status})`);
        return res.json();
      })
      .then((raw: RawKyThuatEntry[]) => {
        return raw.map((item) => {
          const code: MedicalCode = {
            code: item.code,
            name: item.name,
            type: "yhct_procedure",
            category: item.cat || "Khác",
            searchText: normalizeSearchText(`${item.code} ${item.name}`)
          };
          return code;
        });
      })
      .catch((err) => {
        kyThuatPromise = null;
        throw err;
      });
  }
  return kyThuatPromise;
}

// ============= Vị thuốc Y học cổ truyền, TT 06 (349 vị) =============
interface RawViThuocEntry {
  code: string;
  name: string;
  cat: string;
  la?: string; // Tên khoa học (Latin) của vị thuốc
  sp?: string; // Tên khoa học cây/con/khoáng vật nguồn gốc
  origin?: string; // Nguồn gốc: Nam dược / Bắc dược
}

let viThuocPromise: Promise<MedicalCode[]> | null = null;

/**
 * Tải toàn bộ 349 vị thuốc Y học cổ truyền
 * từ file tĩnh public/data/vi_thuoc.json.
 */
export function loadViThuocCodes(): Promise<MedicalCode[]> {
  if (!viThuocPromise) {
    viThuocPromise = fetch("/data/vi_thuoc.json")
      .then((res) => {
        if (!res.ok) throw new Error(`Không tải được danh mục Vị thuốc YHCT (HTTP ${res.status})`);
        return res.json();
      })
      .then((raw: RawViThuocEntry[]) => {
        return raw.map((item) => {
          const guidelineParts: string[] = [];
          if (item.sp) guidelineParts.push(`Nguồn gốc thực vật/động vật/khoáng vật: ${item.sp}`);
          const code: MedicalCode = {
            code: item.code,
            name: item.name,
            englishName: item.la, // Tên khoa học (Latin), tái sử dụng trường englishName
            type: "herb_tt06",
            category: item.cat || "Khác",
            note: item.origin,
            guideline: guidelineParts.length > 0 ? guidelineParts.join(" ") : undefined,
            searchText: normalizeSearchText(
              `${item.code} ${item.name} ${item.la || ""}`
            )
          };
          return code;
        });
      })
      .catch((err) => {
        viThuocPromise = null;
        throw err;
      });
  }
  return viThuocPromise;
}
