"use client";

import { useLabels } from "@workspace/design-system/components/layout/labels-provider";
import { Button } from "@workspace/design-system/components/ui/button";
import { cn } from "@workspace/design-system/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";
import { CircleAlertIcon, CircleCheckIcon, InfoIcon, TriangleAlertIcon, XIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

const bannerVariants = cva("flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl px-4 py-3 text-sm", {
  variants: {
    variant: {
      info: "bg-sky-soft text-sky-text",
      success: "bg-mint-soft text-mint-text",
      warning: "bg-sun-soft text-sun-text",
      destructive: "bg-destructive-soft text-destructive",
    },
  },
});

const BANNER_ICON = {
  info: InfoIcon,
  success: CircleCheckIcon,
  warning: TriangleAlertIcon,
  destructive: CircleAlertIcon,
} as const;

type BannerProps = Omit<ComponentProps<"div">, "title"> & {
  variant?: NonNullable<VariantProps<typeof bannerVariants>["variant"]>;
  title: ReactNode;
  actions?: ReactNode;
  onDismiss?: VoidFunction;
};

export function Banner({ variant = "info", title, actions, onDismiss, className, children, ...props }: BannerProps) {
  const { labels } = useLabels();
  const Icon = BANNER_ICON[variant];

  return (
    <div
      role={variant === "destructive" ? "alert" : "status"}
      data-slot="banner"
      className={cn(bannerVariants({ variant }), className)}
      {...props}
    >
      <div className="flex min-w-0 flex-1 basis-60 gap-3">
        <Icon aria-hidden className="size-5 shrink-0" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="font-semibold">{title}</p>
          {children && <div className="text-foreground">{children}</div>}
        </div>
      </div>
      {(actions || onDismiss) && (
        <div className="flex flex-wrap items-center gap-2">
          {actions}
          {onDismiss && (
            <Button variant="ghost" size="icon-sm" aria-label={labels.dismiss} onClick={onDismiss}>
              <XIcon />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
