import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import {
  buildDrugIcdPrompt,
  normalizeDrugIcdResult
} from "./netlify/functions/drug-icd";

// Trợ lý AI dùng Groq API (model openai/gpt-oss-120b).
// Cần biến môi trường GROQ_API_KEY; có thể đổi model bằng GROQ_MODEL.
const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_MODEL = "openai/gpt-oss-120b";

async function callGroq(
  systemInstruction: string,
  userPrompt: string,
  jsonMode: boolean
): Promise<string> {
  const key = process.env.GROQ_API_KEY;
  if (!key) {
    throw new Error("GROQ_API_KEY chưa được cấu hình. Vui lòng thêm trong biến môi trường.");
  }
  const response = await fetch(GROQ_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`
    },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || DEFAULT_MODEL,
      temperature: 0.2,
      ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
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
  return content;
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json());

  // API endpoints
  app.post("/api/ai/search", async (req, res) => {
    try {
      const { query } = req.body;
      if (!query) {
        return res.status(400).json({ error: "Yêu cầu cung cấp thông tin lâm sàng." });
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

      const content = await callGroq(
        systemInstruction,
        `Hãy phân tích tình trạng lâm sàng sau và đề xuất mã hóa y khoa phù hợp: "${query}"`,
        true
      );
      const result = JSON.parse(content);

      res.json({
        clinicalAnalysis: result.clinicalAnalysis || "",
        icd10Diagnoses: Array.isArray(result.icd10Diagnoses) ? result.icd10Diagnoses : [],
        yhctDiseases: Array.isArray(result.yhctDiseases) ? result.yhctDiseases : [],
        yhctProcedures: Array.isArray(result.yhctProcedures) ? result.yhctProcedures : [],
        herbs: Array.isArray(result.herbs) ? result.herbs : [],
        billingTips: result.billingTips || ""
      });
    } catch (error: any) {
      console.error("Lỗi tìm kiếm mã y khoa:", error);
      res.status(500).json({ error: error.message || "Đã xảy ra lỗi khi xử lý yêu cầu." });
    }
  });

  app.post("/api/ai/explain-code", async (req, res) => {
    try {
      const { code, type, name } = req.body;
      if (!code) {
        return res.status(400).json({ error: "Yêu cầu cung cấp mã cần giải trình." });
      }

      const prompt = `Hãy giải thích chi tiết mã y khoa sau:
Mã: "${code}"
Tên danh mục: "${name || "Không rõ"}"
Loại mã: "${type || "Không rõ"}"

Cung cấp thông tin bằng tiếng Việt, có cấu trúc rõ ràng, gồm:
1. Ý nghĩa lâm sàng của mã.
2. Nguyên tắc mã hóa liên quan theo Thông tư 06/2026/TT-BYT và hướng dẫn kỹ thuật kèm Quyết định 1849/QĐ-BYT (ví dụ: có được dùng làm bệnh chính không, có cần mã chi tiết hơn hoặc mã kèm theo không). Nếu không chắc chắn, nói rõ cần đối chiếu văn bản gốc.
3. Các điểm cần rà soát trong hồ sơ khi dùng mã này.
4. Gợi ý phối hợp điều trị Đông - Tây y nếu phù hợp.
Không khẳng định điều kiện thanh toán BHYT cụ thể; nội dung chỉ để tham khảo.`;

      const explanation = await callGroq(
        "Bạn là trợ lý hỗ trợ mã hóa bệnh tật ICD-10 tại Việt Nam. Trả lời bằng tiếng Việt, chính xác, thận trọng: không bịa mã hoặc quy định; khi không chắc chắn hãy nói rõ cần đối chiếu văn bản gốc.",
        prompt,
        false
      );

      res.json({ explanation });
    } catch (error: any) {
      console.error("Lỗi giải nghĩa mã y khoa:", error);
      res.status(500).json({ error: error.message || "Đã xảy ra lỗi khi xử lý yêu cầu." });
    }
  });


  app.post("/api/ai/drug-icd", async (req, res) => {
    try {
      const drugName = String(req.body?.drugName || "").trim();
      const activeIngredient = String(req.body?.activeIngredient || "").trim();
      const indications = String(req.body?.indications || "").trim().slice(0, 8000);
      const icdCodes = (Array.isArray(req.body?.icdCodes) ? req.body.icdCodes : [])
        .filter((c: any) => c && typeof c.code === "string" && c.code.trim())
        .slice(0, 20)
        .map((c: any) => ({
          code: c.code.trim(),
          name: typeof c.name === "string" ? c.name.trim() : ""
        }));

      if (!drugName) {
        return res.status(400).json({ error: "Yêu cầu nhập tên thuốc." });
      }
      if (icdCodes.length === 0) {
        return res.status(400).json({ error: "Yêu cầu nhập ít nhất một mã ICD-10." });
      }

      const { systemInstruction, userPrompt } = buildDrugIcdPrompt({
        drugName,
        activeIngredient,
        indications,
        icdCodes
      });
      const content = await callGroq(systemInstruction, userPrompt, true);
      res.json(normalizeDrugIcdResult(JSON.parse(content), icdCodes));
    } catch (error: any) {
      console.error("Lỗi đánh giá thuốc - ICD:", error);
      res.status(500).json({ error: error.message || "Đã xảy ra lỗi khi xử lý yêu cầu." });
    }
  });

  // Vite middleware setup for development, or static file serving for production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server đang chạy trên cổng http://0.0.0.0:${PORT}`);
  });
}

startServer();
