import { buttonVariants } from "@workspace/design-system/components/ui/button";
import { cn } from "@workspace/design-system/lib/utils";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { routes } from "@/shared/routes.const";

export function GetStartedLink() {
  const t = useTranslations("landing");

  return (
    <Link
      href={routes.signUp}
      prefetch={false}
      className={cn(
        buttonVariants({ size: "lg" }),
        "h-14 bg-sun px-8 text-lg text-ink shadow-[0_var(--press-depth)_0_0_var(--coral)]",
      )}
    >
      {t("getStarted")}
    </Link>
  );
}
