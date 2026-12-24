import { readFileSync } from "node:fs";

const THEME_BLOCKS = {
  "playful light": [":root"],
  "playful dark": [":root", ".dark"],
  "calm light": [":root", '[data-tone="calm"]'],
  "calm dark": [":root", ".dark", '[data-tone="calm"]', '.dark [data-tone="calm"]'],
} as const;

const TEXT_PAIRS: readonly (readonly [text: string, backgrounds: readonly string[]])[] = [
  ["foreground", ["background", "muted", "sky-soft", "mint-soft", "sun-soft", "destructive-soft"]],
  ["card-foreground", ["card"]],
  ["popover-foreground", ["popover"]],
  ["muted-foreground", ["background", "card", "popover", "muted"]],
  ["primary", ["background", "card"]],
  ["primary-foreground", ["primary"]],
  ["secondary-foreground", ["secondary"]],
  ["accent-foreground", ["accent"]],
  ["destructive", ["background", "card", "popover", "destructive-soft"]],
  ["destructive-foreground", ["destructive"]],
  ["ink", ["coral", "sun", "mint", "sky", "pink"]],
  ["coral-text", ["coral-soft", "background", "card"]],
  ["sun-text", ["sun-soft", "background", "card", "popover"]],
  ["mint-text", ["mint-soft", "background", "card", "popover"]],
  ["sky-text", ["sky-soft", "background", "card", "popover"]],
  ["pink-text", ["pink-soft", "background", "card"]],
  ["sidebar-foreground", ["sidebar"]],
  ["sidebar-primary-foreground", ["sidebar-primary"]],
  ["sidebar-accent-foreground", ["sidebar-accent"]],
  ["background", ["foreground"]],
];

const CONTROL_PAIRS: typeof TEXT_PAIRS = [
  ["input", ["background", "card", "popover"]],
  ["ring", ["background", "card", "popover"]],
  ["sidebar-ring", ["sidebar"]],
];

type ContrastRowType = { theme: string; pair: string; ratio: number; minimum: number };

function readTokens(css: string, selector: string): [name: string, value: string][] {
  const start = css.indexOf(`\n${selector} {`);
  if (start === -1) throw new Error(`No ${selector} block in globals.css`);
  const block = css.slice(start, css.indexOf("\n}", start));
  return Array.from(block.matchAll(/--([\w-]+): ([^;]+);/g), ([, name = "", value = ""]) => [name, value]);
}

function toLuminance(color: string | undefined): number {
  const match = /^oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)$/.exec(color ?? "");
  if (!match) throw new Error(`Expected an opaque oklch() color, got ${color}`);
  const [lightness = 0, chroma = 0, hue = 0] = match.slice(1).map(Number);
  const a = chroma * Math.cos((hue * Math.PI) / 180);
  const b = chroma * Math.sin((hue * Math.PI) / 180);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const red = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const green = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const blue = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
  const [r, g, bl] = [red, green, blue].map((channel) => Math.min(1, Math.max(0, channel)));
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (bl ?? 0);
}

function getRatio(first: string | undefined, second: string | undefined): number {
  const [darker = 0, lighter = 0] = [toLuminance(first), toLuminance(second)].sort((x, y) => x - y);
  return (lighter + 0.05) / (darker + 0.05);
}

export function getContrastRows(): ContrastRowType[] {
  const css = readFileSync(new URL("./globals.css", import.meta.url), "utf8");

  return Object.entries(THEME_BLOCKS).flatMap(([theme, selectors]) => {
    const tokens = new Map(selectors.flatMap((selector) => readTokens(css, selector)));
    const toRows = (pairs: typeof TEXT_PAIRS, minimum: number) =>
      pairs.flatMap(([color, backgrounds]) =>
        backgrounds.map((background) => ({
          theme,
          pair: `${color} on ${background}`,
          ratio: getRatio(tokens.get(color), tokens.get(background)),
          minimum,
        })),
      );
    return [...toRows(TEXT_PAIRS, 4.5), ...toRows(CONTROL_PAIRS, 3)];
  });
}
