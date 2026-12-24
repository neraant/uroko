import { parse, TYPE, type MessageFormatElement } from "@formatjs/icu-messageformat-parser";
import { expect, test } from "vitest";
import { messages } from "@/shared/i18n/messages.const";

function collectTexts(node: object, path = ""): [string, string][] {
  return Object.entries(node).flatMap(([key, value]: [string, string | object]) =>
    typeof value === "string" ? [[`${path}${key}`, value]] : collectTexts(value, `${path}${key}.`),
  );
}

function collectArguments(elements: MessageFormatElement[]): string[] {
  return elements.flatMap((element) => {
    switch (element.type) {
      case TYPE.literal:
      case TYPE.pound:
        return [];
      case TYPE.tag:
        return [`<${element.value}>`, ...collectArguments(element.children)];
      case TYPE.plural:
      case TYPE.select:
        return [element.value, ...Object.values(element.options).flatMap(({ value }) => collectArguments(value))];
      case TYPE.argument:
      case TYPE.number:
      case TYPE.date:
      case TYPE.time:
        return [element.value];
    }
  });
}

test("every Russian text uses the same arguments as the English one", () => {
  const listArguments = (locale: keyof typeof messages) =>
    Object.fromEntries(
      collectTexts(messages[locale]).map(([key, text]) => [key, [...new Set(collectArguments(parse(text)))].sort()]),
    );

  expect(listArguments("ru")).toEqual(listArguments("en"));
});
