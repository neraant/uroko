import { CalmTone } from "@workspace/design-system/components/layout/calm-tone";
import { Column } from "@workspace/design-system/components/layout/column";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useFormatter, useTranslations } from "next-intl";
import type { LegalDocumentType } from "@/module/landing/content/legal-document.type";

export function LegalDocument({ document }: { document: LegalDocumentType }) {
  const t = useTranslations("landing.legal");
  const format = useFormatter();

  return (
    <CalmTone as="main">
      <Column className="mx-auto w-full max-w-3xl gap-10 px-4 py-12 sm:px-6 lg:py-16">
        <Column gap="sm">
          <Typography variant="heading-lg">{document.title}</Typography>
          <Typography color="muted">
            {t("updated", { date: format.dateTime(new Date(document.updatedOn), "date") })}
          </Typography>
        </Column>
        {document.sections.map(({ title, paragraphs }) => (
          <Column as="section" key={title}>
            <Typography as="h2" variant="heading-sm">
              {title}
            </Typography>
            {paragraphs.map((paragraph) => (
              <Typography key={paragraph} className="leading-relaxed">
                {paragraph}
              </Typography>
            ))}
          </Column>
        ))}
      </Column>
    </CalmTone>
  );
}
