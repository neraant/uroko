import { Locale } from "@workspace/contract/shared/locale.schema";
import { LogoMark } from "@workspace/design-system/components/illustrations/logo-mark";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { buttonVariants } from "@workspace/design-system/components/ui/button";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { cn } from "@workspace/design-system/lib/utils";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { PropsWithChildren } from "react";
import { DeepWater } from "@/module/landing/components/deep-water";
import { LANGUAGE_NAMES } from "@/shared/i18n/language-names.const";
import { getLandingUrl, LANDING_PATHS, type LandingPathType, routes } from "@/shared/routes.const";

const CONTENT_ID = "content";
const FOOTER_PAGES = ["privacy", "terms", "contacts"] as const;
const ON_DEEP_WATER = "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground";

type LandingFrameProps = PropsWithChildren<{ path: LandingPathType }>;

export function LandingFrame({ path, children }: LandingFrameProps) {
  return (
    <Column gap="none" className="min-h-dvh">
      <LandingHeader path={path} />
      <div id={CONTENT_ID} tabIndex={-1} className="grow scroll-mt-16 outline-none">
        {children}
      </div>
      <LandingFooter />
    </Column>
  );
}

function LandingHeader({ path }: { path: LandingPathType }) {
  const t = useTranslations("landing.header");
  const tApp = useTranslations("common.app");
  const locale = useLocale();
  const otherLocale = locale === Locale.En ? Locale.Ru : Locale.En;

  return (
    <DeepWater as="header" className="sticky top-0 z-20">
      <a
        href={`#${CONTENT_ID}`}
        className="absolute top-3 left-4 z-10 -translate-y-20 rounded-lg bg-sun px-4 py-2 font-semibold text-ink focus-ring focus:translate-y-0"
      >
        {t("skip")}
      </a>
      <Row justify="between" wrap={false} className="mx-auto h-16 max-w-6xl px-4 sm:px-6">
        <Link href={getLandingUrl(locale)} className="flex items-center gap-2 rounded-lg focus-ring">
          <LogoMark className="size-10" />
          <Typography as="span" variant="heading-sm" color="inherit">
            {tApp("title")}
          </Typography>
        </Link>
        <Row gap="sm" wrap={false}>
          <a
            href={getLandingUrl(otherLocale, path)}
            hrefLang={otherLocale}
            lang={otherLocale}
            className={cn(buttonVariants({ variant: "ghost" }), "px-3", ON_DEEP_WATER)}
          >
            {LANGUAGE_NAMES[otherLocale]}
          </a>
          <Link
            href={routes.signIn}
            prefetch={false}
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "bg-sidebar-accent text-sidebar-accent-foreground",
              ON_DEEP_WATER,
            )}
          >
            {t("signIn")}
          </Link>
        </Row>
      </Row>
    </DeepWater>
  );
}

function LandingFooter() {
  const t = useTranslations("landing.footer");
  const locale = useLocale();

  return (
    <DeepWater as="footer">
      <Row justify="between" gap="xl" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Typography variant="text-sm" color="inherit">
          {t("tagline")}
        </Typography>
        <Row as="nav" aria-label={t("navigation")} className="gap-x-6 gap-y-1">
          {FOOTER_PAGES.map((page) => (
            <Link
              key={page}
              href={getLandingUrl(locale, LANDING_PATHS[page])}
              prefetch={false}
              className="rounded-sm py-2 text-sm font-semibold underline-offset-4 focus-ring hover:underline"
            >
              {t(page)}
            </Link>
          ))}
        </Row>
      </Row>
    </DeepWater>
  );
}
