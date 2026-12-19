// Đánh giá phù hợp Thuốc - ICD-10 (nhập thủ công) dùng Groq API (model openai/gpt-oss-120b).
// Căn cứ chính: đoạn chỉ định tờ HDSD do người dùng dán vào. Không có kho Dược thư/phác đồ
// như app adr_baothang nên kết quả chỉ để tham khảo nhanh, không thay thẩm định chính thức.
// Cần biến môi trường GROQ_API_KEY trên Netlify; có thể đổi model bằng GROQ_MODEL.

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_MODEL = "openai/gpt-oss-120b";

const VALID_VERDICTS = ["PHU_HOP", "MOT_PHAN", "KHONG_PHU_HOP", "CAN_THAM_DINH"];

async function callGroqJson(apiKey: string, systemInstruction: string, userPrompt: string) {
  const response = await fetch(GROQ_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || DEFAULT_MODEL,
      temperature: 0.1,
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

export function buildDrugIcdPrompt(input: {
  drugName: string;
  activeIngredient?: string;
  indications?: string;
  icdCodes: Array<{ code: string; name?: string }>;
}) {
  const systemInstruction = `Bạn là dược sĩ lâm sàng hỗ trợ rà soát sự phù hợp giữa thuốc và mã chẩn đoán ICD-10 tại Việt Nam, phục vụ kiểm tra hồ sơ trước giám định BHYT.

Nhiệm vụ: với MỘT thuốc và danh sách mã ICD-10 được cung cấp, đánh giá từng mã thuộc một trong 4 mức:
- "PHU_HOP": thuốc có chỉ định điều trị trực tiếp bệnh của mã này.
- "MOT_PHAN": thuốc chỉ điều trị triệu chứng do chính bệnh này gây ra, không điều trị bệnh gốc.
- "KHONG_PHU_HOP": thuốc không có chỉ định cho bệnh này; gồm cả thuốc chỉ dự phòng biến chứng, điều trị bệnh kèm theo, hoặc mã nguyên nhân bên ngoài (V01-Y98) không phải chẩn đoán bệnh.
- "CAN_THAM_DINH": thiếu căn cứ để kết luận, cần dược sĩ thẩm định thêm.

Nguyên tắc bắt buộc:
1. Căn cứ ưu tiên hàng đầu là đoạn "Chỉ định theo tờ HDSD" người dùng cung cấp (nếu có). Chỉ kết luận PHU_HOP khi bệnh của mã nằm trong chỉ định đó hoặc là dạng bệnh thuộc cùng nhóm bệnh được chỉ định rõ ràng.
2. Nếu không có đoạn chỉ định tờ HDSD, dựa vào kiến thức dược lý về hoạt chất nhưng phải thận trọng: không chắc chắn thì chọn CAN_THAM_DINH, không suy đoán PHU_HOP.
3. Thuốc kháng nhiễm khuẩn (kháng sinh, kháng virus, kháng nấm): mã bệnh chung chung, "không xác định" hoặc không nêu căn nguyên mà thuốc điều trị thì không được PHU_HOP; chọn KHONG_PHU_HOP nếu bệnh không do nhiễm khuẩn, CAN_THAM_DINH nếu có thể do nhiễm khuẩn nhưng hồ sơ chưa nêu rõ.
4. Không bịa trích dẫn, số hiệu văn bản, điều khoản hay tên tài liệu. Trường "basis" chỉ ghi một trong hai giá trị: "Chỉ định tờ HDSD (người dùng cung cấp)" hoặc "Kiến thức dược lý (cần đối chiếu)".
5. Lý do từng mã viết ngắn gọn 1-2 câu tiếng Việt, nêu rõ bệnh của mã và mối liên hệ với thuốc.
6. Trả lời duy nhất bằng một đối tượng JSON hợp lệ, không kèm văn bản ngoài JSON, đúng cấu trúc:
{
  "results": [{"code": "Mã ICD-10 đúng như đầu vào", "verdict": "PHU_HOP|MOT_PHAN|KHONG_PHU_HOP|CAN_THAM_DINH", "reason": "Lý do ngắn gọn", "basis": "Chỉ định tờ HDSD (người dùng cung cấp) hoặc Kiến thức dược lý (cần đối chiếu)"}],
  "summary": "Nhận xét tổng thể 1-3 câu về thuốc với tổ hợp mã này"
}
Mảng results phải có đúng một mục cho mỗi mã đầu vào, giữ nguyên thứ tự và nguyên văn mã.`;

  const codeLines = input.icdCodes
    .map((c) => `- ${c.code}${c.name ? ` - ${c.name}` : ""}`)
    .join("\n");

  const userPrompt = `Thuốc: ${input.drugName}
Hoạt chất: ${input.activeIngredient?.trim() || "(không cung cấp)"}
Chỉ định theo tờ HDSD: ${input.indications?.trim() || "(không cung cấp - đánh giá thận trọng theo kiến thức dược lý)"}

Danh sách mã ICD-10 cần đánh giá:
${codeLines}`;

  return { systemInstruction, userPrompt };
}

export function normalizeDrugIcdResult(
  raw: any,
  icdCodes: Array<{ code: string; name?: string }>
) {
  const byCode = new Map<string, any>();
  if (Array.isArray(raw?.results)) {
    for (const item of raw.results) {
      if (item && typeof item.code === "string") {
        byCode.set(item.code.trim().toUpperCase(), item);
      }
    }
  }

  const results = icdCodes.map((input) => {
    const found = byCode.get(input.code.trim().toUpperCase());
    const verdict =
      found && VALID_VERDICTS.includes(found.verdict) ? found.verdict : "CAN_THAM_DINH";
    return {
      code: input.code,
      name: input.name || "",
      verdict,
      reason:
        found && typeof found.reason === "string" && found.reason.trim()
          ? found.reason.trim()
          : "Mô hình không trả kết luận cho mã này, cần dược sĩ thẩm định.",
      basis:
        found && typeof found.basis === "string" && found.basis.trim()
          ? found.basis.trim()
          : "Kiến thức dược lý (cần đối chiếu)"
    };
  });

  return {
    results,
    summary: typeof raw?.summary === "string" ? raw.summary : "",
    // Cảnh báo rủi ro xuất toán khi không có mã nào đạt PHU_HOP
    xuatToanWarning: !results.some((r) => r.verdict === "PHU_HOP")
  };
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
    const body = JSON.parse(event.body || "{}");
    const drugName = String(body.drugName || "").trim();
    const activeIngredient = String(body.activeIngredient || "").trim();
    const indications = String(body.indications || "").trim().slice(0, 8000);
    const icdCodes = (Array.isArray(body.icdCodes) ? body.icdCodes : [])
      .filter((c: any) => c && typeof c.code === "string" && c.code.trim())
      .slice(0, 20)
      .map((c: any) => ({
        code: c.code.trim(),
        name: typeof c.name === "string" ? c.name.trim() : ""
      }));

    if (!drugName) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: "Yêu cầu nhập tên thuốc." })
      };
    }
    if (icdCodes.length === 0) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: "Yêu cầu nhập ít nhất một mã ICD-10." })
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

    const { systemInstruction, userPrompt } = buildDrugIcdPrompt({
      drugName,
      activeIngredient,
      indications,
      icdCodes
    });
    const raw = await callGroqJson(key, systemInstruction, userPrompt);
    const normalized = normalizeDrugIcdResult(raw, icdCodes);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(normalized)
    };
  } catch (error: any) {
    console.error("Lỗi đánh giá thuốc - ICD:", error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: error.message || "Đã xảy ra lỗi khi xử lý yêu cầu." })
    };
  }
};
