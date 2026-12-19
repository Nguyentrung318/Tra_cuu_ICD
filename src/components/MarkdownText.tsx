import React from "react";

// Bộ hiển thị Markdown tối giản, an toàn (không dùng dangerouslySetInnerHTML):
// tiêu đề #, đậm **, nghiêng *, danh sách - / 1., bảng |...|, đoạn văn.
// Dùng cho nội dung AI trả về để không hiện ký tự Markdown thô.

function renderInline(rawText: string, keyPrefix: string): React.ReactNode[] {
  const text = rawText.replace(/<br\s*\/?>/gi, " ").replace(/<\/?(b|i|strong|em|span|p)>/gi, "");
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g).filter(Boolean);
  return parts.map((part, i) => {
    const key = `${keyPrefix}-${i}`;
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={key}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return <em key={key}>{part.slice(1, -1)}</em>;
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={key} className="bg-slate-100 px-1 rounded text-[0.95em]">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  return /^\s*\|?[\s:|-]+\|?\s*$/.test(line) && line.includes("-");
}

export default function MarkdownText({ text }: { text: string }) {
  const lines = (text || "").replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Bảng Markdown
    if (trimmed.startsWith("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const header = splitTableRow(trimmed);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      const key = `b${blockKey++}`;
      blocks.push(
        <div key={key} className="overflow-x-auto my-2">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr>
                {header.map((cell, ci) => (
                  <th
                    key={ci}
                    className="border border-slate-200 bg-slate-50 px-2 py-1 font-semibold"
                  >
                    {renderInline(cell, `${key}-h${ci}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, ri) => (
                <tr key={ri}>
                  {row.map((cell, ci) => (
                    <td key={ci} className="border border-slate-200 px-2 py-1 align-top">
                      {renderInline(cell, `${key}-r${ri}c${ci}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Đường kẻ ngang
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(<hr key={`b${blockKey++}`} className="border-slate-200 my-2" />);
      i += 1;
      continue;
    }

    // Trích dẫn > ...
    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      const key = `b${blockKey++}`;
      blocks.push(
        <blockquote
          key={key}
          className="border-l-2 border-slate-300 pl-3 my-1 text-slate-500 italic"
        >
          {renderInline(quoteLines.join(" "), key)}
        </blockquote>
      );
      continue;
    }

    // Tiêu đề
    const heading = trimmed.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      const key = `b${blockKey++}`;
      const level = heading[1].length;
      const cls =
        level <= 2
          ? "font-bold text-slate-800 mt-3 mb-1"
          : "font-semibold text-slate-700 mt-2 mb-1";
      blocks.push(
        <p key={key} className={cls}>
          {renderInline(heading[2], key)}
        </p>
      );
      i += 1;
      continue;
    }

    // Danh sách gạch đầu dòng
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ""));
        i += 1;
      }
      const key = `b${blockKey++}`;
      blocks.push(
        <ul key={key} className="list-disc pl-5 my-1 space-y-0.5">
          {items.map((item, ii) => (
            <li key={ii}>{renderInline(item, `${key}-${ii}`)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Danh sách đánh số
    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+[.)]\s+/, ""));
        i += 1;
      }
      const key = `b${blockKey++}`;
      blocks.push(
        <ol key={key} className="list-decimal pl-5 my-1 space-y-0.5">
          {items.map((item, ii) => (
            <li key={ii}>{renderInline(item, `${key}-${ii}`)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Đoạn văn thường (gộp các dòng liên tiếp)
    const para: string[] = [trimmed];
    i += 1;
    while (i < lines.length) {
      const next = lines[i].trim();
      if (
        !next ||
        /^#{1,4}\s+/.test(next) ||
        /^[-*•]\s+/.test(next) ||
        /^\d+[.)]\s+/.test(next) ||
        next.startsWith("|") ||
        next.startsWith(">") ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(next)
      ) {
        break;
      }
      para.push(next);
      i += 1;
    }
    const key = `b${blockKey++}`;
    blocks.push(
      <p key={key} className="my-1">
        {renderInline(para.join(" "), key)}
      </p>
    );
  }

  return <div>{blocks}</div>;
}
