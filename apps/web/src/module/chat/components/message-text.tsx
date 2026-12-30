import { splitByLinks } from "@workspace/contract/chat/message.links";

export function MessageText({ text }: { text: string }) {
  return (
    <p className="text-sm wrap-anywhere whitespace-pre-wrap">
      {splitByLinks(text).map((part, index) =>
        part.isLink ? (
          <a
            key={index}
            href={part.text}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-sm underline underline-offset-4 focus-ring"
          >
            {part.text}
          </a>
        ) : (
          part.text
        ),
      )}
    </p>
  );
}
