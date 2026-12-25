import { useFormatter } from "next-intl";

const KILOBYTE = 1024;
const MEGABYTE = 1024 * KILOBYTE;

export function useFormatFileSize(): (bytes: number) => string {
  const format = useFormatter();

  return (bytes) => {
    const [value, unit] =
      bytes < KILOBYTE
        ? [bytes, "byte"]
        : bytes < MEGABYTE
          ? [bytes / KILOBYTE, "kilobyte"]
          : [bytes / MEGABYTE, "megabyte"];
    return format.number(value, {
      style: "unit",
      unit,
      unitDisplay: unit === "byte" ? "long" : "short",
      maximumFractionDigits: 1,
    });
  };
}
