export interface AiSearchResult {
  clinicalAnalysis: string;
  icd10Diagnoses: Array<{
    code: string;
    name: string;
    reason: string;
  }>;
  yhctDiseases: Array<{
    code: string;
    name: string;
    mappingCode: string;
    reason: string;
  }>;
  yhctProcedures: Array<{
    code: string;
    name: string;
    indication: string;
    billingNote: string;
  }>;
  herbs: Array<{
    code: string;
    name: string;
    purpose: string;
    billingNote: string;
  }>;
  billingTips: string;
}

export type DrugIcdVerdict =
  | "PHU_HOP"
  | "MOT_PHAN"
  | "KHONG_PHU_HOP"
  | "CAN_THAM_DINH";

export interface DrugIcdResultItem {
  code: string;
  name: string;
  verdict: DrugIcdVerdict;
  reason: string;
  basis: string;
}

export interface DrugIcdResult {
  results: DrugIcdResultItem[];
  summary: string;
  xuatToanWarning: boolean;
}
