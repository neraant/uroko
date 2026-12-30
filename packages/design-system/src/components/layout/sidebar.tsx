"use client";

import { useLabels } from "@workspace/design-system/components/layout/labels-provider";
import { Row } from "@workspace/design-system/components/layout/row";
import { UserAvatar } from "@workspace/design-system/components/ui/user-avatar";
import { getInitials } from "@workspace/design-system/lib/initials";
import { Avatar, AvatarFallback } from "@workspace/design-system/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/design-system/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@workspace/design-system/components/ui/sidebar";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { EllipsisVerticalIcon, LogOutIcon, MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { createElement, type ElementType, type PropsWithChildren, type ReactNode } from "react";

export type SidebarItemType = {
  href: string;
  label: string;
  icon: ElementType;
};

export type SidebarUserType = {
  name: string;
  image?: string | null;
};

type SidebarLayoutProps = PropsWithChildren<{
  title: string;
  logo?: ReactNode;
  items: SidebarItemType[];
  pathname: string;
  user: SidebarUserType;
  accountMenu?: ReactNode;
  footerItem?: ReactNode;
  phoneAction?: ReactNode;
  signOutLabel: string;
  onSignOut: VoidFunction;
  homeHref: string;
  linkAs?: ElementType;
}>;

const THEME_OPTION = [
  { value: "light", label: "themeLight", icon: SunIcon },
  { value: "dark", label: "themeDark", icon: MoonIcon },
  { value: "system", label: "themeSystem", icon: MonitorIcon },
] as const;

function isActivePath(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function findActiveHref(pathname: string, items: SidebarItemType[]) {
  const matches = items.map((item) => item.href).filter((href) => isActivePath(pathname, href));
  return matches.sort((first, second) => second.length - first.length)[0];
}

function SidebarBrand({
  title,
  logo,
  homeHref,
  linkAs: LinkComponent,
}: {
  title: string;
  logo?: ReactNode;
  homeHref: string;
  linkAs: ElementType;
}) {
  const { setOpenMobile } = useSidebar();

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          size="lg"
          variant="ghost"
          className="[&_svg]:size-7"
          render={createElement(LinkComponent, { href: homeHref, onClick: () => setOpenMobile(false) })}
          aria-label={title}
        >
          <Avatar variant="brand">
            <AvatarFallback>{logo ?? getInitials(title)}</AvatarFallback>
          </Avatar>
          <Typography as="span" variant="heading-sm" color="inherit" truncate>
            {title}
          </Typography>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

function SidebarNavigation({
  items,
  pathname,
  linkAs: LinkComponent,
}: {
  items: SidebarItemType[];
  pathname: string;
  linkAs: ElementType;
}) {
  const { setOpenMobile } = useSidebar();
  const activeHref = findActiveHref(pathname, items);

  return (
    <SidebarMenu>
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = item.href === activeHref;

        return (
          <SidebarMenuItem key={item.href}>
            <SidebarMenuButton
              render={createElement(LinkComponent, {
                href: item.href,
                "aria-current": isActive ? "page" : undefined,
                onClick: () => setOpenMobile(false),
              })}
              isActive={isActive}
              tooltip={item.label}
              aria-label={item.label}
            >
              <Icon />
              <Typography as="span" variant="text-sm" color="inherit">
                {item.label}
              </Typography>
            </SidebarMenuButton>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}

function SidebarAccountMenu({
  user,
  children,
  signOutLabel,
  onSignOut,
}: PropsWithChildren<{
  user: SidebarUserType;
  signOutLabel: string;
  onSignOut: VoidFunction;
}>) {
  const { isMobile } = useSidebar();
  const { labels } = useLabels();
  const { theme, setTheme } = useTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<SidebarMenuButton variant="ghost" tooltip={user.name} aria-label={user.name} />}>
        <UserAvatar name={user.name} image={user.image} />
        <Typography
          as="span"
          variant="text-sm"
          color="inherit"
          truncate
          className="flex-1 group-data-[collapsible=icon]:hidden"
        >
          {user.name}
        </Typography>
        <EllipsisVerticalIcon className="ml-auto group-data-[collapsible=icon]:hidden" />
      </DropdownMenuTrigger>
      <DropdownMenuContent side={isMobile ? "bottom" : "top"} align="start">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{labels.theme}</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={theme ?? "system"} onValueChange={setTheme}>
            {THEME_OPTION.map((option) => {
              const Icon = option.icon;

              return (
                <DropdownMenuRadioItem key={option.value} value={option.value}>
                  <Icon />
                  {labels[option.label]}
                </DropdownMenuRadioItem>
              );
            })}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        {children && (
          <>
            <DropdownMenuSeparator />
            {children}
          </>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={onSignOut}>
          <LogOutIcon />
          {signOutLabel}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function SidebarLayout({
  title,
  logo,
  items,
  pathname,
  user,
  accountMenu,
  footerItem,
  phoneAction,
  homeHref,
  linkAs,
  signOutLabel,
  onSignOut,
  children,
}: SidebarLayoutProps) {
  const { labels } = useLabels();
  const LinkComponent = linkAs ?? "a";

  return (
    <SidebarProvider defaultOpen={true}>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <SidebarBrand title={title} logo={logo} homeHref={homeHref} linkAs={LinkComponent} />
        </SidebarHeader>
        <SidebarContent role="navigation" aria-label={labels.mainNavigation}>
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarNavigation items={items} pathname={pathname} linkAs={LinkComponent} />
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
            {footerItem && <SidebarMenuItem className="hidden md:block">{footerItem}</SidebarMenuItem>}
            <SidebarMenuItem>
              <SidebarAccountMenu user={user} signOutLabel={signOutLabel} onSignOut={onSignOut}>
                {accountMenu}
              </SidebarAccountMenu>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>
      <SidebarInset>
        <Row justify="between" wrap={false} className="mb-4 md:hidden">
          <SidebarTrigger />
          {phoneAction}
        </Row>
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}
