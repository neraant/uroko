"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { PageContainer } from "@workspace/design-system/components/layout/page";
import { Card } from "@workspace/design-system/components/ui/card";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { useLocale, useTranslations } from "next-intl";
import { type PropsWithChildren, type ReactNode, use } from "react";
import { browser } from "react-dom";
import { ArchiveStudentDialog } from "@/module/student/components/archive-student-dialog";
import { ArchivedBanner } from "@/module/student/components/archived-banner";
import { EditStudentDialog } from "@/module/student/components/edit-student-dialog";
import { StudentNav } from "@/module/student/components/student-nav";
import { formatMoney } from "@workspace/contract/shared/money.format";
import { orpc } from "@/shared/orpc/orpc.client";

type StudentCardProps = PropsWithChildren<{
  id: string;
  access: ReactNode;
}>;

export function StudentCard({ id, access, children }: StudentCardProps) {
  use(browser());
  const t = useTranslations("student.card");
  const locale = useLocale();
  const { data: student } = useSuspenseQuery(orpc.student.get.queryOptions({ input: { id } }));
  const { email, phone, goal, lessonPrice, currency, payerName, payerEmail, payerPhone } = student;
  const hasAbout = goal !== null || lessonPrice !== null || email !== null || phone !== null;
  const hasPayer = payerName !== null || payerEmail !== null || payerPhone !== null;

  return (
    <PageContainer
      title={student.name}
      description={[student.subject, student.level].filter(Boolean).join(", ")}
      actions={
        <>
          <EditStudentDialog student={student} />
          {!student.archivedAt && <ArchiveStudentDialog student={student} />}
        </>
      }
    >
      {student.archivedAt && <ArchivedBanner id={id} archivedAt={student.archivedAt} />}
      {(hasAbout || hasPayer) && (
        <div className="grid items-start gap-4 md:grid-cols-2">
          {hasAbout && (
            <DetailsCard title={t("about")}>
              <Detail label={t("email")}>{email && <ContactLink href={`mailto:${email}`}>{email}</ContactLink>}</Detail>
              <Detail label={t("phone")}>{phone && <ContactLink href={`tel:${phone}`}>{phone}</ContactLink>}</Detail>
              <Detail label={t("lessonPrice")}>
                {lessonPrice !== null && formatMoney(lessonPrice, currency, locale)}
              </Detail>
              <Detail label={t("goal")}>{goal}</Detail>
            </DetailsCard>
          )}
          {hasPayer && (
            <DetailsCard title={t("payer")}>
              <Detail label={t("payerName")}>{payerName}</Detail>
              <Detail label={t("email")}>
                {payerEmail && <ContactLink href={`mailto:${payerEmail}`}>{payerEmail}</ContactLink>}
              </Detail>
              <Detail label={t("phone")}>
                {payerPhone && <ContactLink href={`tel:${payerPhone}`}>{payerPhone}</ContactLink>}
              </Detail>
            </DetailsCard>
          )}
        </div>
      )}
      {access}
      <StudentNav />
      {children}
    </PageContainer>
  );
}

function DetailsCard({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <Card as="section" aria-label={title}>
      <Card.Title as="h2">{title}</Card.Title>
      <dl className="flex flex-col gap-2 text-sm">{children}</dl>
    </Card>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  if (!children) {
    return null;
  }

  return (
    <div className="grid grid-cols-[8rem_1fr] gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words whitespace-pre-line">{children}</dd>
    </div>
  );
}

function ContactLink({ href, children }: PropsWithChildren<{ href: string }>) {
  return (
    <a href={href} className="rounded-sm text-primary underline-offset-4 focus-ring hover:underline">
      {children}
    </a>
  );
}

function StudentCardSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden>
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-32 w-full rounded-2xl" />
      <Skeleton className="h-11 w-full max-w-lg rounded-xl" />
    </div>
  );
}

StudentCard.Skeleton = StudentCardSkeleton;
