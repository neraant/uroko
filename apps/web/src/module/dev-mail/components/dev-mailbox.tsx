"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import type { DevMailType } from "@workspace/contract/dev-mail/dev-mail.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Button } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/design-system/components/ui/tabs";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useFormatter, useTranslations } from "next-intl";
import { use, useState } from "react";
import { browser } from "react-dom";
import { devMailQuery } from "@/module/dev-mail/utils/dev-mail.query";

const GRID = "grid items-start gap-6 md:grid-cols-[20rem_1fr]";

export function DevMailbox() {
  use(browser());
  const t = useTranslations("notification.devMail");
  const { data: mails } = useSuspenseQuery(devMailQuery);
  const [selectedId, setSelectedId] = useState<string>();
  const selected = mails.find(({ id }) => id === selectedId) ?? mails[0];

  if (!selected) {
    return <EmptyState title={t("empty")} />;
  }

  return (
    <div className={GRID}>
      <Column as="ul" gap="sm" aria-label={t("list")} className="max-h-72 overflow-y-auto p-1 md:max-h-[75vh]">
        {mails.map((mail) => (
          <li key={mail.id}>
            <MailButton mail={mail} isSelected={mail.id === selected.id} onSelect={() => setSelectedId(mail.id)} />
          </li>
        ))}
      </Column>
      <MailPreview key={selected.id} mail={selected} />
    </div>
  );
}

type MailButtonProps = { mail: DevMailType; isSelected: boolean; onSelect: () => void };

function MailButton({ mail, isSelected, onSelect }: MailButtonProps) {
  const format = useFormatter();

  return (
    <Button
      variant={isSelected ? "secondary" : "ghost"}
      aria-current={isSelected}
      onClick={onSelect}
      className="h-auto w-full justify-start py-2 text-left whitespace-normal"
    >
      <Column as="span" gap="xs" minWidth="0">
        <Typography as="span" variant="label">
          {mail.subject}
        </Typography>
        <Typography as="span" variant="text-sm" color="muted" className="break-all">
          {mail.to.email}
        </Typography>
        <Typography as="span" variant="text-sm" color="muted">
          {format.dateTime(new Date(mail.sentAt), "dateTime")}
        </Typography>
      </Column>
    </Button>
  );
}

function MailPreview({ mail }: { mail: DevMailType }) {
  const t = useTranslations("notification.devMail");

  return (
    <Card as="article" minWidth="0">
      <Typography as="h2" variant="heading-sm">
        {mail.subject}
      </Typography>
      <Typography variant="text-sm" color="muted" className="break-all">
        {t("to", { email: mail.to.email })}
      </Typography>
      <Tabs defaultValue="html">
        <TabsList>
          <TabsTrigger value="html">{t("html")}</TabsTrigger>
          <TabsTrigger value="text">{t("text")}</TabsTrigger>
        </TabsList>
        <TabsContent value="html">
          <iframe
            title={mail.subject}
            srcDoc={`<base target="_blank">${mail.html}`}
            sandbox="allow-popups allow-popups-to-escape-sandbox"
            className="h-[36rem] w-full rounded-lg border border-border bg-white"
          />
        </TabsContent>
        <TabsContent value="text">
          <pre className="font-sans text-sm break-words whitespace-pre-wrap">{mail.text}</pre>
        </TabsContent>
      </Tabs>
    </Card>
  );
}

function DevMailboxSkeleton() {
  return (
    <div className={GRID} aria-hidden>
      <Skeleton className="h-72" />
      <Skeleton className="h-96" />
    </div>
  );
}

DevMailbox.Skeleton = DevMailboxSkeleton;
