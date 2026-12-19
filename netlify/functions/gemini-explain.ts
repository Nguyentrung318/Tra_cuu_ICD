import { GoogleGenAI } from "@google/genai";

export const handler = async (event: any, context: any) => {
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
    const { code, type, name } = JSON.parse(event.body || "{}");
    if (!code) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: "Yêu cầu cung cấp mã cần giải trình." })
      };
    }

    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({ error: "GEMINI_API_KEY chưa được cấu hình trên Netlify." })
      };
    }

    const ai = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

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

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ explanation: response.text })
    };
  } catch (error: any) {
    console.error("Lỗi giải nghĩa mã y khoa:", error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: error.message || "Đã xảy ra lỗi khi xử lý yêu cầu." })
    };
  }
};
