import { expect, test } from "vitest";
import { createCsv } from "@/shared/format/csv.format";

test("starts with a byte order mark and separates columns for the language", () => {
  const rows = [
    ["Date", "Amount"],
    ["2026-03-01", "10.50"],
  ];

  expect(createCsv(rows, "en")).toBe("\uFEFFDate,Amount\r\n2026-03-01,10.50\r\n");
  expect(createCsv(rows, "ru")).toBe("\uFEFFDate;Amount\r\n2026-03-01;10.50\r\n");
});

test.each([
  ['=HYPERLINK("https://example.com")', `"'=HYPERLINK(""https://example.com"")"`],
  ["+1 555 0100", "'+1 555 0100"],
  ["-2+3", "'-2+3"],
  ["@SUM(A1)", "'@SUM(A1)"],
  ["\t=1+1", "'\t=1+1"],
])("does not let a spreadsheet run %j as a formula", (value, cell) => {
  expect(createCsv([[value]], "en")).toBe(`\uFEFF${cell}\r\n`);
});

test("keeps separators, quotes and line breaks inside one cell", () => {
  expect(createCsv([['For March, "two" lessons; thanks\nMia']], "en")).toBe(
    '\uFEFF"For March, ""two"" lessons; thanks\nMia"\r\n',
  );
});
