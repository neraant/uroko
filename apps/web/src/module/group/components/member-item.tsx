"use client";

import type { GroupDtoType, GroupMemberDtoType } from "@workspace/contract/group/group.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Badge } from "@workspace/design-system/components/ui/badge";
import { Button } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/design-system/components/ui/dropdown-menu";
import { UserAvatar } from "@workspace/design-system/components/ui/user-avatar";
import { EllipsisVerticalIcon } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { MemberPriceDialog } from "@/module/group/components/member-price-dialog";
import { RemoveMemberDialog } from "@/module/group/components/remove-member-dialog";
import { formatMoney } from "@workspace/contract/shared/money.format";
import { routes } from "@/shared/routes.const";

type MemberItemProps = {
  group: GroupDtoType;
  member: GroupMemberDtoType;
};

export function MemberItem({ group, member }: MemberItemProps) {
  const t = useTranslations("group");
  const locale = useLocale();
  const [dialog, setDialog] = useState<"price" | "remove" | null>(null);
  const price = member.personalPrice ?? (member.currency === group.currency ? group.lessonPrice : null);
  const close = () => setDialog(null);

  return (
    <Card as="li" padding="sm">
      <Row justify="between" wrap={false}>
        <Row wrap={false} minWidth="0">
          <UserAvatar name={member.name} />
          <Column gap="xs" minWidth="0">
            <Row gap="sm">
              <Link href={`${routes.students}/${member.studentId}`} className="font-semibold break-words focus-ring">
                {member.name}
              </Link>
              {member.isArchived && <Badge variant="outline">{t("members.archived")}</Badge>}
            </Row>
            <Row gap="sm">
              <Card.Description>
                {price === null ? t("members.noPrice") : formatMoney(price, member.currency, locale)}
              </Card.Description>
              {member.personalPrice !== null && <Badge variant="info">{t("members.personalPrice")}</Badge>}
            </Row>
          </Column>
        </Row>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="ghost" size="icon" aria-label={t("members.actions", { name: member.name })} />}
          >
            <EllipsisVerticalIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setDialog("price")}>{t("memberPrice.open")}</DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={() => setDialog("remove")}>
              {t("removeMember.open")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </Row>
      <MemberPriceDialog group={group} member={member} isOpen={dialog === "price"} onClose={close} />
      <RemoveMemberDialog groupId={group.id} member={member} isOpen={dialog === "remove"} onClose={close} />
    </Card>
  );
}
