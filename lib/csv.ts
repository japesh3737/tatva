/**
 * RFC 4180 CSV serializer with spreadsheet formula-injection protection.
 */
function sanitizeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  let str =
    value instanceof Date
      ? value.toISOString()
      : typeof value === "object"
      ? JSON.stringify(value)
      : String(value);

  // Neutralize Excel/Sheets formula prefixes (=, +, -, @, tab, CR)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }

  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsv(headers: string[], rows: unknown[][]): string {
  const headerLine = headers.map(sanitizeCsvCell).join(",");
  const bodyLines = rows.map((row) => row.map(sanitizeCsvCell).join(","));
  // UTF-8 BOM helps Excel open UTF-8 (including ₹ and Devanagari) cleanly
  return `\uFEFF${[headerLine, ...bodyLines].join("\r\n")}\r\n`;
}
