/** Spreadsheet-safe CSV. A leading quote stops Excel running a cell as a formula; it is removed on upload. */
export function toCsv(headers: string[], rows: (string | number)[][]) {
  const cell = (value: string | number) => {
    let text = String(value ?? "");
    if (/^[=+\-@\t]/.test(text)) text = `'${text}`;
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return "\uFEFF" + [headers, ...rows].map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n";
}

export function parseCsv(input: string): Record<string, string>[] {
  const text = input.replace(/^\uFEFF/, "");
  const delimiter = /^[^\r\n",]*;/.test(text) ? ";" : ",";
  const rows: string[][] = [[""]];
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const row = rows[rows.length - 1];
    if (quoted) {
      if (char !== '"') row[row.length - 1] += char;
      else if (text[i + 1] === '"') { row[row.length - 1] += '"'; i++; }
      else quoted = false;
    } else if (char === '"' && !row[row.length - 1]) quoted = true;
    else if (char === delimiter) row.push("");
    else if (char === "\n") rows.push([""]);
    else if (char !== "\r") row[row.length - 1] += char;
  }
  if (quoted) throw new Error("A quoted cell is not closed.");
  const [headers, ...body] = rows;
  const names = headers.map((header) => header.trim().toLowerCase());
  return body
    .filter((row) => row.some((value) => value.trim()))
    .map((row) => Object.fromEntries(names.map((name, i) => [name, (row[i] ?? "").replace(/^'(?=[=+\-@\t])/, "")])));
}
