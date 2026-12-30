const LINK = /\bhttps?:\/\/[^\s<>"«»“”]+/gi;
const PUNCTUATION_AT_END = /[.,!?:;'’*…]$/;
const BRACKETS = [
  ["(", ")"],
  ["[", "]"],
  ["{", "}"],
] as const;

export type MessagePartType = { text: string; isLink: boolean };

export function splitByLinks(text: string): MessagePartType[] {
  const parts: MessagePartType[] = [];
  let end = 0;
  for (const match of text.matchAll(LINK)) {
    const link = trimLink(match[0]);
    if (!URL.canParse(link)) {
      continue;
    }
    if (match.index > end) {
      parts.push({ text: text.slice(end, match.index), isLink: false });
    }
    parts.push({ text: link, isLink: true });
    end = match.index + link.length;
  }
  if (end < text.length) {
    parts.push({ text: text.slice(end), isLink: false });
  }
  return parts;
}

export function findLinks(text: string): string[] {
  return [...new Set(splitByLinks(text).flatMap((part) => (part.isLink ? [part.text] : [])))];
}

function trimLink(link: string): string {
  let trimmed = link;
  while (PUNCTUATION_AT_END.test(trimmed) || endsWithExtraBracket(trimmed)) {
    trimmed = trimmed.slice(0, -1);
  }
  return trimmed;
}

const endsWithExtraBracket = (link: string): boolean =>
  BRACKETS.some(([open, close]) => link.endsWith(close) && link.split(close).length > link.split(open).length);
