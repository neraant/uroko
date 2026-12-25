"use client";

import type { StudentListItemType } from "@workspace/contract/student/student.schema";
import { Card } from "@workspace/design-system/components/ui/card";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { UserAvatar } from "@workspace/design-system/components/ui/user-avatar";
import Link from "next/link";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { formatMoney } from "@workspace/contract/shared/money.format";
import { routes } from "@/shared/routes.const";

const NO_VALUE = "—";

type StudentItemProps = {
  student: StudentListItemType;
};

export function StudentItem({ student: { id, name, subject, nextLessonAt, debt } }: StudentItemProps) {
  const t = useTranslations("student.list");
  const format = useFormatter();
  const locale = useLocale();

  return (
    <Card as="li" padding="none">
      <Link
        href={`${routes.students}/${id}`}
        className="grid grid-cols-2 items-center gap-3 rounded-2xl p-4 focus-ring transition-colors hover:bg-accent sm:grid-cols-[2fr_1fr_1fr]"
      >
        <span className="col-span-2 flex min-w-0 items-center gap-3 sm:col-span-1">
          <UserAvatar name={name} aria-hidden />
          <span className="flex min-w-0 flex-col">
            <Typography as="span" variant="label" truncate>
              {name}
            </Typography>
            <Typography as="span" variant="text-sm" color="muted" truncate>
              {subject ?? t("noSubject")}
            </Typography>
          </span>
        </span>
        <StudentFact
          label={t("nextLesson")}
          value={nextLessonAt ? format.dateTime(nextLessonAt, "dateTime") : NO_VALUE}
        />
        <StudentFact label={t("debt")} value={debt ? formatMoney(debt.amount, debt.currency, locale) : NO_VALUE} />
      </Link>
    </Card>
  );
}

function StudentFact({ label, value }: { label: string; value: string }) {
  return (
    <span className="flex min-w-0 flex-col">
      <Typography as="span" variant="text-sm" color="muted">
        {label}
      </Typography>
      <Typography as="span" variant="label">
        {value}
      </Typography>
    </span>
  );
}
