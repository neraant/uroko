"use client";

import { useQuery } from "@tanstack/react-query";
import { Badge } from "@workspace/design-system/components/ui/badge";
import { Button, buttonVariants } from "@workspace/design-system/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@workspace/design-system/components/ui/sheet";
import { SidebarMenuButton } from "@workspace/design-system/components/ui/sidebar";
import { BellIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { type ReactElement, Suspense, useState } from "react";
import { NotificationList } from "@/module/notification/components/notification-list";
import { SectionErrorBoundary } from "@/shared/error/section-error-boundary";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

const MAX_SHOWN_COUNT = 99;

const useUnreadCount = () => useQuery(orpc.notification.countUnread.queryOptions()).data?.count ?? 0;

export function NotificationMenuItem() {
  const t = useTranslations("notification.center");
  const count = useUnreadCount();

  return (
    <NotificationSheet
      trigger={
        <SidebarMenuButton aria-label={t("open", { count })} className="relative overflow-visible">
          <BellIcon />
          <span className="flex-1 group-data-[collapsible=icon]:hidden">{t("title")}</span>
          <UnreadBadge
            count={count}
            className="group-data-[collapsible=icon]:absolute group-data-[collapsible=icon]:-top-1 group-data-[collapsible=icon]:-right-1 group-data-[collapsible=icon]:px-1.5"
          />
        </SidebarMenuButton>
      }
    />
  );
}

export function NotificationIconButton() {
  const t = useTranslations("notification.center");
  const count = useUnreadCount();

  return (
    <NotificationSheet
      trigger={
        <Button variant="ghost" size="icon-sm" aria-label={t("open", { count })} className="relative">
          <BellIcon />
          <UnreadBadge count={count} className="absolute -top-1.5 -right-1.5 px-1.5" />
        </Button>
      }
    />
  );
}

function UnreadBadge({ count, className }: { count: number; className: string }) {
  return (
    count > 0 && (
      <Badge variant="coral" aria-hidden className={className}>
        {count > MAX_SHOWN_COUNT ? `${MAX_SHOWN_COUNT}+` : count}
      </Badge>
    )
  );
}

function NotificationSheet({ trigger }: { trigger: ReactElement }) {
  const t = useTranslations("notification.center");
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger render={trigger} />
      <SheetContent className="data-[side=right]:w-full">
        <SheetHeader>
          <SheetTitle>{t("title")}</SheetTitle>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-4">
          <SectionErrorBoundary>
            <Suspense fallback={<NotificationList.Skeleton />}>
              <NotificationList onOpenItem={close} />
            </Suspense>
          </SectionErrorBoundary>
        </div>
        <SheetFooter>
          <Link
            href={routes.settingsNotifications}
            onClick={close}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            {t("settings")}
          </Link>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
