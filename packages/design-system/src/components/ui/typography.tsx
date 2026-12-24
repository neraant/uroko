import { cn } from "@workspace/design-system/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";
import type { ElementType, PropsWithChildren } from "react";

const typographyVariants = cva("", {
  variants: {
    variant: {
      "heading-xl": "font-display text-4xl leading-tight text-balance sm:text-5xl",
      "heading-lg": "font-display text-3xl leading-tight text-balance",
      "heading-md": "font-display text-2xl leading-tight text-balance",
      "heading-sm": "font-display text-lg leading-snug text-balance",
      "text-lg": "text-lg font-normal",
      "text-md": "text-base font-normal",
      "text-sm": "text-sm font-normal",
      label: "text-sm font-semibold",
    },
    color: {
      default: "text-foreground",
      inherit: "text-inherit",
      destructive: "text-destructive",
      muted: "text-muted-foreground",
    },
    align: {
      left: "text-left",
      center: "text-center",
      right: "text-right",
    },
  },
  defaultVariants: {
    variant: "text-md",
    align: "left",
  },
});

type TypographyVariantType = NonNullable<VariantProps<typeof typographyVariants>["variant"]>;

const DEFAULT_TAG: Record<TypographyVariantType, ElementType> = {
  "heading-xl": "h1",
  "heading-lg": "h1",
  "heading-md": "h2",
  "heading-sm": "h3",
  "text-lg": "p",
  "text-md": "p",
  "text-sm": "p",
  label: "label",
};

type TypographyProps = PropsWithChildren<{
  variant?: TypographyVariantType;
  color?: "default" | "inherit" | "destructive" | "muted";
  align?: "left" | "center" | "right";
  truncate?: boolean;
  className?: string;
  as?: ElementType;
}>;

export function Typography({
  variant = "text-md",
  color = "default",
  align = "left",
  truncate = false,
  className,
  as,
  children,
}: TypographyProps) {
  const Tag = as || DEFAULT_TAG[variant];

  return (
    <Tag className={cn(typographyVariants({ variant, color, align }), truncate && "min-w-0 truncate", className)}>
      {children}
    </Tag>
  );
}
