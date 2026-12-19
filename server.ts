import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json());

  // Helper to lazily initialize Gemini client
  let aiInstance: GoogleGenAI | null = null;
  function getGeminiClient() {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY chưa được cấu hình. Vui lòng thêm trong Settings > Secrets.");
    }
    if (!aiInstance) {
      aiInstance = new GoogleGenAI({
        apiKey: key,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
    }
    return aiInstance;
  }

  // API endpoints
  app.post("/api/gemini/search", async (req, res) => {
    try {
      const { query } = req.body;
      if (!query) {
        return res.status(400).json({ error: "Yêu cầu cung cấp thông tin lâm sàng." });
      }

      const ai = getGeminiClient();

      const systemInstruction = `Bạn là trợ lý hỗ trợ mã hóa bệnh tật tại Việt Nam.
Nhiệm vụ: phân tích mô tả lâm sàng tiếng Việt và gợi ý mã hóa phù hợp theo các căn cứ sau:
1. Danh mục mã bệnh ICD-10 ban hành kèm Thông tư 06/2026/TT-BYT (quy định về mã hóa bệnh tật, nguyên nhân tử vong theo ICD-10, hiệu lực từ 01/7/2026) và tài liệu hướng dẫn kỹ thuật mã hóa kèm Quyết định 1849/QĐ-BYT.
2. Bệnh danh y học cổ truyền đối chiếu với mã ICD-10 tương ứng (chỉ gợi ý bệnh danh và mã ICD-10 đối chiếu; không tự tạo mã bệnh YHCT chính thức).
3. Dịch vụ kỹ thuật và vị thuốc YHCT: chỉ gợi ý tên, không tự tạo mã chính thức nếu không chắc chắn; ghi rõ cần đối chiếu danh mục hiện hành.

Quy tắc bắt buộc:
- Chỉ gợi ý mã ICD-10 có thật; ưu tiên mã chi tiết nhất có thể; cảnh báo nếu mã không được dùng làm bệnh chính.
- Không khẳng định điều kiện thanh toán BHYT; phần gợi ý hồ sơ chỉ là điểm cần rà soát, kèm lưu ý đối chiếu văn bản gốc.
- Trả về JSON đúng schema được yêu cầu, bằng tiếng Việt.`;

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          clinicalAnalysis: {
            type: Type.STRING,
            description: "Phân tích tóm tắt tình trạng lâm sàng của bệnh nhân dưới góc độ Đông y và Tây y."
          },
          icd10Diagnoses: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                code: { type: Type.STRING, description: "Mã ICD-10 chính xác (ví dụ M17, I10, E11...)" },
                name: { type: Type.STRING, description: "Tên bệnh theo danh mục Bộ Y tế Việt Nam" },
                reason: { type: Type.STRING, description: "Lý do lựa chọn mã này dựa trên thông tin lâm sàng cung cấp" }
              },
              required: ["code", "name", "reason"]
            }
          },
          yhctDiseases: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                code: { type: Type.STRING, description: "Mã chuẩn hóa bệnh danh YHCT (ví dụ YHCT.D01, YHCT.D03... hoặc mã tương đương)" },
                name: { type: Type.STRING, description: "Tên bệnh danh YHCT (ví dụ Huyễn vựng, Yêu thống, Tiết tả...)" },
                mappingCode: { type: Type.STRING, description: "Mã ICD-10 đối chiếu tương ứng với bệnh danh YHCT" },
                reason: { type: Type.STRING, description: "Lý do chẩn đoán Đông y tương ứng" }
              },
              required: ["code", "name", "mappingCode", "reason"]
            }
          },
          yhctProcedures: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                code: { type: Type.STRING, description: "Tên hoặc mã dịch vụ kỹ thuật gợi ý; không tự tạo mã chính thức nếu không chắc chắn" },
                name: { type: Type.STRING, description: "Tên kỹ thuật trị liệu (Điện châm, Thủy châm, Xoa bóp bấm huyệt, Cứu ngải...)" },
                indication: { type: Type.STRING, description: "Chỉ định y khoa phù hợp" },
                billingNote: { type: Type.STRING, description: "Ghi chú điều kiện thanh toán BHYT để tránh xuất toán" }
              },
              required: ["code", "name", "indication", "billingNote"]
            }
          },
          herbs: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                code: { type: Type.STRING, description: "Tên vị thuốc YHCT gợi ý; không tự tạo mã chính thức nếu không chắc chắn" },
                name: { type: Type.STRING, description: "Tên vị thuốc thảo dược cổ truyền" },
                purpose: { type: Type.STRING, description: "Công năng chủ trị phù hợp với bệnh án" },
                billingNote: { type: Type.STRING, description: "Quy định thanh toán BHYT đặc thù (giới hạn tỷ lệ chi trả nếu có)" }
              },
              required: ["code", "name", "purpose", "billingNote"]
            }
          },
          billingTips: {
            type: Type.STRING,
            description: "Lời khuyên thực tế cho cán bộ y tế để tối ưu hóa hồ sơ bệnh án BHYT, tránh bị giám định viên từ chối thanh toán."
          }
        },
        required: ["clinicalAnalysis", "icd10Diagnoses", "yhctDiseases", "yhctProcedures", "herbs", "billingTips"]
      };

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Hãy phân tích tình trạng lâm sàng sau và đề xuất mã hóa Y khoa phù hợp: "${query}"`,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema
        }
      });

      const responseText = response.text;
      if (!responseText) {
        return res.status(500).json({ error: "Không nhận được phản hồi từ mô hình AI." });
      }

      res.json(JSON.parse(responseText.trim()));
    } catch (error: any) {
      console.error("Lỗi tìm kiếm mã y khoa:", error);
      res.status(500).json({ error: error.message || "Đã xảy ra lỗi khi xử lý yêu cầu." });
    }
  });

  app.post("/api/gemini/explain-code", async (req, res) => {
    try {
      const { code, type, name } = req.body;
      if (!code) {
        return res.status(400).json({ error: "Yêu cầu cung cấp mã cần giải trình." });
      }

      const ai = getGeminiClient();

      const prompt = `Hãy giải thích chi tiết mã y khoa sau:
Mã: "${code}"
Tên danh mục: "${name || 'Không rõ'}"
Loại mã: "${type || 'Không rõ'}"

Cung cấp thông tin bằng tiếng Việt, có cấu trúc rõ ràng, gồm:
1. Ý nghĩa lâm sàng của mã.
2. Nguyên tắc mã hóa liên quan theo Thông tư 06/2026/TT-BYT và hướng dẫn kỹ thuật kèm Quyết định 1849/QĐ-BYT (ví dụ: có được dùng làm bệnh chính không, có cần mã chi tiết hơn hoặc mã kèm theo không). Nếu không chắc chắn, nói rõ cần đối chiếu văn bản gốc.
3. Các điểm cần rà soát trong hồ sơ khi dùng mã này.
4. Gợi ý phối hợp điều trị Đông - Tây y nếu phù hợp.
Không khẳng định điều kiện thanh toán BHYT cụ thể; nội dung chỉ để tham khảo.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: "Bạn là trợ lý hỗ trợ mã hóa bệnh tật ICD-10 tại Việt Nam. Trả lời bằng tiếng Việt, chính xác, thận trọng: không bịa mã hoặc quy định; khi không chắc chắn hãy nói rõ cần đối chiếu văn bản gốc."
        }
      });

      res.json({ explanation: response.text });
    } catch (error: any) {
      console.error("Lỗi giải nghĩa mã y khoa:", error);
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
