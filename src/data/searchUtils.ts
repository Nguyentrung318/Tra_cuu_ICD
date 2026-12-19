// Tiện ích tìm kiếm không dấu và xếp hạng kết quả cho các danh mục lớn.

/**
 * Bỏ dấu tiếng Việt và đưa về chữ thường để tìm kiếm không dấu.
 * Ví dụ: "Viêm phổi" -> "viem phoi", "Đái tháo đường" -> "dai thao duong".
 */
export function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Tính điểm xếp hạng cho 1 kết quả theo từ khóa đã bỏ dấu.
 * Điểm càng cao càng đứng trước:
 *  100: mã khớp chính xác
 *   80: mã bắt đầu bằng từ khóa (tìm theo mã)
 *   60: tên bắt đầu bằng từ khóa
 *   40: mã chứa từ khóa
 *   20: tên/mô tả chứa từ khóa
 *    0: không khớp
 * Hỗ trợ nhiều từ: mọi từ trong từ khóa đều phải xuất hiện trong chuỗi tìm kiếm.
 */
export function scoreSearchResult(
  code: string,
  name: string,
  searchText: string,
  normalizedQuery: string
): number {
  if (!normalizedQuery) return 1;
  const tokens = normalizedQuery.split(" ").filter(Boolean);
  for (const token of tokens) {
    if (!searchText.includes(token)) return 0;
  }
  const normalizedCode = normalizeSearchText(code);
  const normalizedName = normalizeSearchText(name);
  if (normalizedCode === normalizedQuery) return 100;
  if (normalizedCode.startsWith(normalizedQuery)) return 80;
  if (normalizedName.startsWith(normalizedQuery)) return 60;
  if (normalizedCode.includes(normalizedQuery)) return 40;
  return 20;
}
