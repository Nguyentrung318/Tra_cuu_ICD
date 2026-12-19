// Trợ lý AI gợi ý mã hóa dùng Groq API (model llama-3.3-70b-versatile).
// Cần biến môi trường GROQ_API_KEY trên Netlify; có thể đổi model bằng GROQ_MODEL.

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_MODEL = "llama-3.3-70b-versatile";

async function callGroqJson(apiKey: string, systemInstruction: string, userPrompt: string) {
  const response = await fetch(GROQ_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || DEFAULT_MODEL,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemInstruction },
        { role: "user", content: userPrompt }
      ]
    })
  });

  const data: any = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.error?.message || `Groq API lỗi HTTP ${response.status}`);
  }
  const content = data?.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("Không nhận được phản hồi từ mô hình AI.");
  }
  return JSON.parse(content);
}

export const handler = async (event: any) => {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json; charset=utf-8"
  };

  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ message: "Successful preflight" })
    };
  }

  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: "Method Not Allowed" })
    };
  }

  try {
    const { query } = JSON.parse(event.body || "{}");
    if (!query || !String(query).trim()) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: "Yêu cầu cung cấp thông tin lâm sàng." })
      };
    }

    const key = process.env.GROQ_API_KEY;
    if (!key) {
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({ error: "GROQ_API_KEY chưa được cấu hình trên Netlify." })
      };
    }

    const systemInstruction = `Bạn là trợ lý hỗ trợ mã hóa bệnh tật tại Việt Nam.
Nhiệm vụ: phân tích mô tả lâm sàng tiếng Việt và gợi ý mã hóa phù hợp theo các căn cứ sau:
1. Danh mục mã bệnh ICD-10 ban hành kèm Thông tư 06/2026/TT-BYT (quy định về mã hóa bệnh tật, nguyên nhân tử vong theo ICD-10, hiệu lực từ 01/7/2026) và tài liệu hướng dẫn kỹ thuật mã hóa kèm Quyết định 1849/QĐ-BYT.
2. Bệnh danh y học cổ truyền đối chiếu với mã ICD-10 tương ứng (chỉ gợi ý bệnh danh và mã ICD-10 đối chiếu; không tự tạo mã bệnh YHCT chính thức).
3. Dịch vụ kỹ thuật và vị thuốc YHCT: chỉ gợi ý tên, không tự tạo mã chính thức nếu không chắc chắn; ghi rõ cần đối chiếu danh mục hiện hành.

Quy tắc bắt buộc:
- Chỉ gợi ý mã ICD-10 có thật; ưu tiên mã chi tiết nhất có thể; cảnh báo nếu mã không được dùng làm bệnh chính.
- Không khẳng định điều kiện thanh toán BHYT; phần gợi ý hồ sơ chỉ là điểm cần rà soát, kèm lưu ý đối chiếu văn bản gốc.
- Trả lời duy nhất bằng một đối tượng JSON hợp lệ, không kèm văn bản ngoài JSON, đúng cấu trúc sau:
{
  "clinicalAnalysis": "Phân tích tóm tắt tình trạng lâm sàng dưới góc độ Tây y và YHCT",
  "icd10Diagnoses": [{"code": "Mã ICD-10, ví dụ M17, I10, E11.9", "name": "Tên bệnh theo danh mục Bộ Y tế", "reason": "Lý do lựa chọn mã"}],
  "yhctDiseases": [{"code": "Để trống nếu không chắc mã chính thức, không tự tạo mã", "name": "Bệnh danh YHCT, ví dụ Huyễn vựng, Yêu thống", "mappingCode": "Mã ICD-10 đối chiếu tương ứng", "reason": "Lý do chẩn đoán YHCT tương ứng"}],
  "yhctProcedures": [{"code": "Để trống nếu không chắc mã chính thức", "name": "Tên dịch vụ kỹ thuật gợi ý, ví dụ Điện châm", "indication": "Chỉ định phù hợp", "billingNote": "Điểm cần rà soát trong hồ sơ, không khẳng định điều kiện thanh toán"}],
  "herbs": [{"code": "Để trống nếu không chắc mã chính thức", "name": "Tên vị thuốc YHCT", "purpose": "Công năng chủ trị phù hợp", "billingNote": "Điểm cần rà soát, không khẳng định điều kiện thanh toán"}],
  "billingTips": "Gợi ý rà soát hồ sơ trước khi gửi giám định, kèm lưu ý đối chiếu văn bản gốc"
}
Mỗi mảng gợi ý 1-4 mục phù hợp nhất; mảng nào không phù hợp thì để rỗng.`;

    const result = await callGroqJson(
      key,
      systemInstruction,
      `Hãy phân tích tình trạng lâm sàng sau và đề xuất mã hóa y khoa phù hợp: "${query}"`
    );

    // Chuẩn hóa kết quả để giao diện luôn nhận đủ trường
    const normalized = {
      clinicalAnalysis: result.clinicalAnalysis || "",
      icd10Diagnoses: Array.isArray(result.icd10Diagnoses) ? result.icd10Diagnoses : [],
      yhctDiseases: Array.isArray(result.yhctDiseases) ? result.yhctDiseases : [],
      yhctProcedures: Array.isArray(result.yhctProcedures) ? result.yhctProcedures : [],
      herbs: Array.isArray(result.herbs) ? result.herbs : [],
      billingTips: result.billingTips || ""
    };

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(normalized)
    };
  } catch (error: any) {
    console.error("Lỗi tìm kiếm mã y khoa:", error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: error.message || "Đã xảy ra lỗi khi xử lý yêu cầu." })
    };
  }
};
