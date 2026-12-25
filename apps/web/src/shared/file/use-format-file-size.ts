import { useFormatter } from "next-intl";

const KILOBYTE = 1024;
const MEGABYTE = 1024 * KILOBYTE;
const GIGABYTE = 1024 * MEGABYTE;

export function useFormatFileSize(): (bytes: number) => string {
  const format = useFormatter();

  return (bytes) => {
    const [value, unit] =
      bytes < KILOBYTE
        ? [bytes, "byte"]
        : bytes < MEGABYTE
          ? [bytes / KILOBYTE, "kilobyte"]
          : bytes < GIGABYTE
            ? [bytes / MEGABYTE, "megabyte"]
            : [bytes / GIGABYTE, "gigabyte"];
    return format.number(value, {
      style: "unit",
      unit,
      unitDisplay: unit === "byte" ? "long" : "short",
      maximumFractionDigits: 1,
    });
  };
}
