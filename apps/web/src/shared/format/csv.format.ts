import type { LocaleType } from "@workspace/contract/shared/locale.schema";

const BYTE_ORDER_MARK = "\uFEFF";
const LINE_END = "\r\n";

// Excel splits columns by the list separator of the region, and in Russian that is a semicolon.
const SEPARATORS: Record<LocaleType, string> = { en: ",", ru: ";" };

export function createCsv(rows: string[][], locale: LocaleType): string {
  const separator = SEPARATORS[locale];
  return BYTE_ORDER_MARK + rows.map((row) => row.map(toCell).join(separator) + LINE_END).join("");
}

function toCell(value: string): string {
  const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",;\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}
