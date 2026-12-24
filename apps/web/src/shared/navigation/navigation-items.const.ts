import { UserRole, type UserRoleType } from "@workspace/contract/auth/auth.schema";
import {
  BookOpenIcon,
  CalendarDaysIcon,
  GaugeIcon,
  HouseIcon,
  MessageCircleIcon,
  PresentationIcon,
  ScrollTextIcon,
  SettingsIcon,
  UserRoundCogIcon,
  UserRoundIcon,
  UsersRoundIcon,
  WalletIcon,
} from "lucide-react";
import { routes } from "@/shared/routes.const";

const dashboard = { href: routes.dashboard, label: "dashboard", icon: HouseIcon } as const;
const calendar = { href: routes.calendar, label: "calendar", icon: CalendarDaysIcon } as const;
const students = { href: routes.students, label: "students", icon: UserRoundIcon } as const;
const groups = { href: routes.groups, label: "groups", icon: UsersRoundIcon } as const;
const chats = { href: routes.chats, label: "chats", icon: MessageCircleIcon } as const;
const boards = { href: routes.boards, label: "boards", icon: PresentationIcon } as const;
const homework = { href: routes.homework, label: "homework", icon: BookOpenIcon } as const;
const payments = { href: routes.payments, label: "payments", icon: WalletIcon } as const;
const settings = { href: routes.settings, label: "settings", icon: SettingsIcon } as const;
const overview = { href: routes.admin, label: "adminOverview", icon: GaugeIcon } as const;
const users = { href: routes.adminUsers, label: "adminUsers", icon: UserRoundCogIcon } as const;
const log = { href: routes.adminLog, label: "adminLog", icon: ScrollTextIcon } as const;

export const NAVIGATION_ITEMS = {
  [UserRole.Tutor]: [dashboard, calendar, students, groups, chats, boards, homework, payments, settings],
  [UserRole.Student]: [dashboard, calendar, homework, chats, payments, settings],
  [UserRole.Admin]: [overview, users, log, settings],
} as const satisfies Record<UserRoleType, readonly object[]>;
