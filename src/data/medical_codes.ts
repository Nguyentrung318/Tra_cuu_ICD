export interface MedicalCode {
  code: string;
  name: string;
  englishName?: string;
  type: 'icd10' | 'yhct_procedure' | 'yhct_disease' | 'herb_tt06';
  category: string;
  note?: string;
  guideline?: string;
  mappingCode?: string; // e.g. mapping YHCT disease to ICD-10
  // Các trường bổ sung cho danh mục ICD-10 theo Thông tư 06/2026/TT-BYT
  flags?: string[]; // Cảnh báo mã hóa: không dùng làm bệnh chính, cần mã chi tiết hơn...
  symbol?: string; // † mã nguyên nhân / * mã biểu hiện
  block?: string; // Khối bệnh, ví dụ "A00-A09 Bệnh truyền nhiễm đường ruột"
  codingNote?: string; // Ghi chú hướng dẫn mã hóa (Bao gồm / Loại trừ...)
  searchText?: string; // Chuỗi đã bỏ dấu, tính sẵn để tìm kiếm nhanh không dấu
}

// Đầy đủ 22 chương bệnh ICD-10 (WHO 2019 / Bộ Y tế Việt Nam ban hành),
// trích xuất trực tiếp từ bộ dữ liệu đầy đủ 15.844 mã bệnh (public/data/icd10.json)
export const ICD10_CHAPTERS: string[] = [
  "Bệnh truyền nhiễm và ký sinh trùng (A00-B99)",
  "U tân sinh (C00-D48)",
  "Bệnh máu, cơ quan tạo máu và một số rối loạn liên quan đến cơ chế miễn dịch (D50-D89)",
  "Bệnh nội tiết, dinh dưỡng và chuyển hóa (E00-E90)",
  "Rối loạn tâm thần và hành vi (F00-F99)",
  "Bệnh hệ thần kinh (G00-G99)",
  "Bệnh của mắt và cấu trúc phụ cận (H00-H59)",
  "Bệnh của tai và xương chũm (H60-H95)",
  "Bệnh hệ tuần hoàn (I00-I99)",
  "Bệnh hệ hô hấp (J00-J99)",
  "Bệnh hệ tiêu hóa (K00-K93)",
  "Bệnh của da và mô dưới da (L00-L99)",
  "Bệnh hệ cơ xương khớp và mô liên kết (M00-M99)",
  "Bệnh hệ sinh dục, tiết niệu (N00-N99)",
  "Thai kỳ, sinh đẻ và thời kỳ sau đẻ (O00-O99)",
  "Một số bệnh lý xuất phát trong thời kỳ chu sinh (P00-P96)",
  "Dị tật, biến dạng và bất thường về nhiễm sắc thể bẩm sinh (Q00-Q99)",
  "Triệu chứng, dấu hiệu và những bất thường lâm sàng, cận lâm sàng, không phân loại mục khác (R00-R99)",
  "Tổn thương, ngộ độc và một số hậu quả khác do nguyên nhân bên ngoài (S00-T98)",
  "Các nguyên nhân từ bên ngoài của bệnh tật và tử vong (V01-Y98)",
  "Các yếu tố liên quan đến tình trạng sức khỏe và tiếp cận dịch vụ y tế (Z00-Z99)",
  "Mã phục vụ những mục đích đặc biệt (U00-U85)"
];

// Đầy đủ 28 chương Danh mục Dịch vụ kỹ thuật khám bệnh, chữa bệnh (Phụ lục 01),
// trích trực tiếp từ bộ dữ liệu 19.438 dịch vụ kỹ thuật (public/data/ky_thuat.json)
export const KY_THUAT_CHAPTERS: string[] = [
  "01. HỒI SỨC CẤP CỨU VÀ CHỐNG ĐỘC",
  "02. NỘI KHOA",
  "03. NHI KHOA",
  "04. LAO (NGOẠI LAO)",
  "05. DA LIỄU",
  "06. TÂM THẦN",
  "07. NỘI TIẾT",
  "08. Y HỌC CỔ TRUYỀN",
  "09. GÂY MÊ HỒI SỨC",
  "10. NGOẠI KHOA",
  "11. BỎNG",
  "12. UNG BƯỚU",
  "13. PHỤ SẢN",
  "14. MẮT",
  "15. TAI MŨI HỌNG",
  "16. RĂNG HÀM MẶT",
  "17. PHỤC HỒI CHỨC NĂNG",
  "18. ĐIỆN QUANG",
  "19. Y HỌC HẠT NHÂN",
  "20. NỘI SOI CHẨN ĐOÁN CAN THIỆP",
  "21. THĂM DÒ CHỨC NĂNG",
  "22. HUYẾT HỌC TRUYỀN MÁU",
  "23. HÓA SINH",
  "24. VI SINH - KÝ SINH TRÙNG",
  "25. GIẢI PHẪU BỆNH",
  "26. VI PHẪU",
  "27. PHẪU THUẬT NỘI SOI",
  "28. PHẪU THUẬT TẠO HÌNH THẨM MỸ"
];

// Đầy đủ 30 nhóm dược lý Danh mục Vị thuốc Y học cổ truyền,
// trích trực tiếp từ bộ dữ liệu 349 vị thuốc (public/data/vi_thuoc.json)
export const VI_THUOC_GROUPS: string[] = [
  "I. Nhóm phát tán phong hàn",
  "II. Nhóm phát tán phong nhiệt",
  "III. Nhóm phát tán phong thấp",
  "IV. Nhóm thuốc trừ hàn",
  "V. Nhóm hồi dương cứu nghịch",
  "VI. Nhóm thanh nhiệt giải thử",
  "VII. Nhóm thanh nhiệt giải độc",
  "VIII. Nhóm thanh nhiệt tả hỏa",
  "IX. Nhóm thanh nhiệt táo thấp",
  "X. Nhóm thanh nhiệt lương huyết",
  "XI. Nhóm thuốc trừ đàm",
  "XII. Nhóm thuốc chỉ khái bình suyễn",
  "XIII. Nhóm thuốc bình can tức phong",
  "XIV. Nhóm thuốc an thần",
  "XV. Nhóm thuốc khai khiếu",
  "XVI. Nhóm thuốc hành khí",
  "XVII. Nhóm thuốc hoạt huyết, khứ ứ",
  "XVIII. Nhóm thuốc chỉ huyết",
  "XIX. Nhóm thuốc thẩm thấp lợi thủy",
  "XX. Nhóm thuốc trục thủy",
  "XXI. Thuốc tả hạ, nhuận hạ",
  "XXII. Nhóm thuốc hóa thấp tiêu đạo",
  "XXIII. Nhóm thuốc thu liễm, cố sáp",
  "XXIV. Nhóm thuốc an thai",
  "XXV. Nhóm thuốc bổ huyết",
  "XXVI. Nhóm thuốc bổ âm",
  "XXVII. Nhóm thuốc bổ dương",
  "XXVIII. Nhóm thuốc bổ khí",
  "XXIX. Nhóm thuốc dùng ngoài",
  "XXX. Nhóm thuốc trị giun sán"
];

export const MEDICAL_CATEGORIES = {
  icd10: ICD10_CHAPTERS,
  yhct_disease: [
    "Bệnh tỳ vị (Tiêu hóa)",
    "Bệnh phế quản - Phổi (Hô hấp)",
    "Bệnh Thận - Bàng quang (Tiết niệu)",
    "Bệnh khớp - Cột sống (Cơ xương khớp)",
    "Bệnh can đởm / Tâm mạch (Tuần hoàn - Thần kinh)"
  ],
  yhct_procedure: KY_THUAT_CHAPTERS,
  herb_tt06: VI_THUOC_GROUPS
};

// Ghi chú lâm sàng / hướng dẫn thanh toán BHYT được biên soạn thủ công cho một số
// mã ICD-10 thường gặp nhất tại phòng khám. Nội dung này được "overlay" (gắn đè)
// lên bản ghi tương ứng lấy từ bộ dữ liệu ICD-10 đầy đủ 15.844 mã (xem dataLoader.ts),
// giúp giữ lại các ghi chú giá trị mà vẫn có toàn bộ danh mục ICD-10 chính thức.
export const CURATED_ICD10_NOTES: Record<string, { note?: string; guideline?: string }> = {
  "A09": {
    note: "Được BHYT chi trả hoàn toàn khi có chẩn đoán xác định lâm sàng và cận lâm sàng.",
    guideline: "Cần bù nước, điện giải. Chỉ định kháng sinh khi có bằng chứng nhiễm khuẩn hoặc phân có máu."
  },
  "A16": {
    note: "Thanh toán theo chương trình chống lao quốc gia hoặc BHYT tuyến quận/huyện trở lên.",
    guideline: "Phác đồ điều trị lao chuẩn của Bộ Y tế. Cần hội chẩn chuyên khoa trước khi ghi nhận mã."
  },
  "E11": {
    note: "Chi trả thuốc hạ đường huyết đường uống và insulin định kỳ.",
    guideline: "Xét nghiệm HbA1c mỗi 3-6 tháng. Xét nghiệm kiểm tra biến chứng thận và mắt hàng năm."
  },
  "E11.9": {
    note: "Áp dụng thanh toán ngoại trú định kỳ tại trạm y tế xã hoặc phòng khám đa khoa tuyến huyện.",
    guideline: "Kiểm soát đường huyết đói từ 4.4 - 7.2 mmol/L. Giáo dục lối sống và dinh dưỡng cho người bệnh."
  },
  "I10": {
    note: "BHYT chi trả các nhóm thuốc hạ huyết áp cơ bản theo danh mục tuyến kỹ thuật tương ứng.",
    guideline: "Mục tiêu huyết áp < 140/90 mmHg (hoặc < 130/80 mmHg ở bệnh nhân đái tháo đường hoặc suy thận)."
  },
  "I20": {
    note: "Chi trả thuốc giãn vành và can thiệp mạch vành theo tỷ lệ danh mục kỹ thuật cao.",
    guideline: "Cần đo điện tâm đồ cấp, làm xét nghiệm men tim Troponin T/I để loại trừ nhồi máu cơ tim cấp."
  },
  "I63": {
    note: "Chi trả điều trị tiêu sợi huyết trong giờ vàng (dưới 4.5 giờ) và hồi sức đột quỵ tích cực.",
    guideline: "Chụp CT/MRI sọ não khẩn cấp. Theo dõi sát thang điểm NIHSS và các dấu hiệu sinh tồn."
  },
  "J00": {
    note: "BHYT chi trả các thuốc điều trị triệu chứng (giảm ho, hạ sốt, kháng histamin).",
    guideline: "Hạn chế chỉ định kháng sinh không cần thiết. Chủ yếu điều trị hỗ trợ, nâng cao thể trạng."
  },
  "J06.9": {
    note: "Mã phổ biến nhất tại phòng khám ngoại trú. Chi trả thuốc hạ sốt, giảm ho thông thường.",
    guideline: "Rửa mũi bằng nước muối sinh lý, bù nước ấm, chỉ dùng kháng sinh khi có bằng chứng bội nhiễm."
  },
  "J20.9": {
    note: "BHYT thanh toán chụp X-quang phổi thẳng và các xét nghiệm công thức máu kiểm tra.",
    guideline: "Đánh giá mức độ khó thở, nghe phổi phát hiện ran rít/ran ẩm để chỉ định giãn phế quản phù hợp."
  },
  "J45": {
    note: "BHYT chi trả các loại thuốc xịt/hít dự phòng (ICS, LABA) và cắt cơn ngoại trú.",
    guideline: "Đo hô hấp ký kiểm tra chẩn đoán. Hướng dẫn bệnh nhân kỹ thuật xịt hít và bảng kế hoạch hành động."
  },
  "K25": {
    note: "BHYT thanh toán nội soi dạ dày tá tràng chẩn đoán và thuốc ức chế bơm proton (PPI).",
    guideline: "Thực hiện test tìm vi khuẩn H.pylori (loại trừ chống chỉ định). Sử dụng kháng sinh diệt HP nếu dương tính."
  },
  "K29.7": {
    note: "Chi trả điều trị nội khoa ngoại trú. Giới hạn tỷ lệ thanh toán của một số thuốc bảo vệ niêm mạc.",
    guideline: "Kiểm soát chế độ ăn uống, tránh cay nóng, rượu bia, chất kích thích và căng thẳng tâm lý."
  },
  "M17": {
    note: "Chi trả thuốc giảm đau, kháng viêm NSAID và các liệu pháp phục hồi chức năng/vật lý trị liệu.",
    guideline: "Chụp X-quang khớp gối tư thế đứng thẳng. Khuyên bệnh nhân giảm cân nếu thừa cân, tập cơ tứ đầu đùi."
  },
  "M47.8": {
    note: "Được thanh toán kết hợp điều trị Đông - Tây y (điện châm, xoa bóp bấm huyệt kết hợp giảm đau).",
    guideline: "Đánh giá các triệu chứng chèn ép rễ thần kinh (tê tay, đau lan chân) để chụp MRI khi cần thiết."
  },
  "M51.2": {
    note: "BHYT chi trả chụp MRI cột sống khi có chỉ định của bác sĩ chuyên khoa chấn thương/thần kinh.",
    guideline: "Ưu tiên điều trị bảo tồn (vật lý trị liệu, kéo giãn cột sống, điện châm, thuốc). Chỉ định mổ khi liệt hoặc bí tiểu."
  },
  "N39.0": {
    note: "Thanh toán xét nghiệm tổng phân tích nước tiểu, soi tươi vi khuẩn và kháng sinh đồ.",
    guideline: "Uống nhiều nước (> 2 lít/ngày). Kháng sinh đường uống từ 3-7 ngày tùy theo mức độ và đối tượng bệnh nhân."
  },
  "R50.9": {
    note: "Mã tạm thời trong khi chờ kết quả xét nghiệm tìm nguyên nhân đặc hiệu. BHYT chi trả xét nghiệm tầm soát.",
    guideline: "Theo dõi nhiệt độ mỗi 4 giờ. Tìm ổ nhiễm trùng (tai mũi họng, phổi, nước tiểu, máu), test sốt xuất huyết."
  }
};

// MEDICAL_CODES giờ chỉ chứa 9 bệnh danh Y học cổ truyền mẫu (đối chiếu ICD-10 để tham khảo;
// mã YHCT.D01-D09 là mã nội bộ của app, chưa phải mã bệnh YHCT chính thức),
// biên soạn thủ công. Ba danh mục lớn còn lại được tải riêng, bất đồng bộ, để tránh
// làm phình to bundle JS ban đầu của ứng dụng:
//  - ICD-10 đầy đủ (15.844 mã)          → public/data/icd10.json
//  - Dịch vụ kỹ thuật, Phụ lục 01 (19.438 mã) → public/data/ky_thuat.json
//  - Vị thuốc YHCT (349 vị)                  → public/data/vi_thuoc.json
// Xem src/data/dataLoader.ts
export const MEDICAL_CODES: MedicalCode[] = [
  // --- Bệnh danh Y học cổ truyền mẫu, đối chiếu ICD-10 để tham khảo ---
  {
    code: "YHCT.D01",
    name: "Tiết tả / Toạt tiết (Tiêu chảy nhiễm khuẩn)",
    type: "yhct_disease",
    category: "Bệnh tỳ vị (Tiêu hóa)",
    mappingCode: "A09",
    note: "Bệnh danh mẫu đối chiếu ICD-10 để tham khảo; mã YHCT.D01 là mã nội bộ của app.",
    guideline: "Thanh toán kết hợp điện châm huyệt Thiên khu, Túc tam lý và uống bài thuốc Hương sa lục quân tử cát cánh."
  },
  {
    code: "YHCT.D02",
    name: "Tiêu khát (Đái tháo đường Type 2)",
    type: "yhct_disease",
    category: "Bệnh nội tiết, dinh dưỡng và chuyển hóa (E00-E90)",
    mappingCode: "E11",
    note: "Bệnh danh mẫu đối chiếu tương đương đái tháo đường, chỉ để tham khảo.",
    guideline: "Phối hợp dùng thuốc hạ đường huyết Tây y với các bài thuốc Đông y dưỡng âm sinh tân (Lục vị địa hoàng hoàn)."
  },
  {
    code: "YHCT.D03",
    name: "Huyễn vựng (Tăng huyết áp / Hội chứng tiền đình)",
    type: "yhct_disease",
    category: "Bệnh can đởm / Tâm mạch (Tuần hoàn - Thần kinh)",
    mappingCode: "I10",
    note: "Chẩn đoán y học cổ truyền đối chiếu tương đương bệnh Tăng huyết áp vô căn.",
    guideline: "Châm cứu bình can tiềm dương (Thái xung, Phong trì). Dùng bài Thiên ma câu đằng ẩm hoặc Lục vị hoàng gia giảm."
  },
  {
    code: "YHCT.D04",
    name: "Cảm mạo phong hàn (Viêm mũi họng cấp / Cảm lạnh)",
    type: "yhct_disease",
    category: "Bệnh phế quản - Phổi (Hô hấp)",
    mappingCode: "J00",
    note: "Thanh toán xông hơi thuốc cổ truyền, cứu ngải tán hàn phục vụ điều trị.",
    guideline: "Huyệt sử dụng: Hợp cốc, Ngoại quan, Liệt khuyết. Bài thuốc: Kinh phòng bại độc tán gia giảm."
  },
  {
    code: "YHCT.D05",
    name: "Tỳ vị hư hàn / Vị quản thống (Loét dạ dày tá tràng)",
    type: "yhct_disease",
    category: "Bệnh tỳ vị (Tiêu hóa)",
    mappingCode: "K25",
    note: "Hội chứng đau dạ dày thể hàn tà phạm vị hoặc tỳ vị hư hàn đối chiếu K25.",
    guideline: "Ôn trung kiện tỳ, hành khí chỉ thống. Cứu ngải huyệt Trung quản, Túc tam lý. Bài thuốc Lý trung thang."
  },
  {
    code: "YHCT.D06",
    name: "Hạc tất phong / Tê thấp (Thoái hóa khớp gối)",
    type: "yhct_disease",
    category: "Bệnh khớp - Cột sống (Cơ xương khớp)",
    mappingCode: "M17",
    note: "Bệnh danh mẫu đối chiếu tương đương thoái hóa khớp gối, chỉ để tham khảo.",
    guideline: "Điện châm quanh khớp gối (Hạc đỉnh, Độc tỵ, Tất nhãn). Đắp thuốc thảo dược tiêu sưng tán hàn. Bài Độc hoạt ký sinh thang."
  },
  {
    code: "YHCT.D07",
    name: "Yêu thống (Đau lưng / Thoái hóa cột sống thắt lưng)",
    type: "yhct_disease",
    category: "Bệnh khớp - Cột sống (Cơ xương khớp)",
    mappingCode: "M47.8",
    note: "Đối chiếu thoái hóa cột sống thắt lưng phục vụ bệnh án kết hợp Đông Tây y.",
    guideline: "Hành khí hoạt huyết, bổ can thận. Châm cứu giáp tích thắt lưng, Thận du, Đại trường du. Vật lý trị liệu xoa bóp bấm huyệt."
  },
  {
    code: "YHCT.D08",
    name: "Tọa cốt phong (Đau thần kinh tọa / Thoát vị đĩa đệm)",
    type: "yhct_disease",
    category: "Bệnh khớp - Cột sống (Cơ xương khớp)",
    mappingCode: "M51.2",
    note: "Đối chiếu bệnh lý thoát vị đĩa đệm có chèn ép rễ thần kinh thắt lưng hông.",
    guideline: "Khu phong tán hàn trừ thấp, thông kinh hoạt lạc. Điện châm huyệt Hoàn khiêu, Ủy trung, Côn lôn. Bài thuốc Độc hoạt ký sinh thang."
  },
  {
    code: "YHCT.D09",
    name: "Lâm chứng (Nhiễm trùng đường tiết niệu)",
    type: "yhct_disease",
    category: "Bệnh Thận - Bàng quang (Tiết niệu)",
    mappingCode: "N39.0",
    note: "Thanh nhiệt thông lâm, lợi niệu tiêu thũng đối chiếu N39.0.",
    guideline: "Châm cứu huyệt Khúc cốt, Trung cực, Tam âm giao. Bài thuốc Bát chính tán."
  },
];
