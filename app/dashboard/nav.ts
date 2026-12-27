import type { IconName } from "./Icon";

export type NavItem = { href: string; label: string; icon: IconName; bottomBar?: boolean };

// `bottomBar` items sit in the phone's bottom bar; the rest are under More.
export const NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: "home", bottomBar: true },
  { href: "/dashboard/today", label: "Today", icon: "today", bottomBar: true },
  { href: "/dashboard/calendar", label: "Calendar", icon: "calendar", bottomBar: true },
  { href: "/dashboard/homework", label: "Homework", icon: "homework" },
  { href: "/dashboard/tasks", label: "Tasks", icon: "tasks" },
  { href: "/dashboard/todo", label: "To Do List", icon: "todo" },
  { href: "/dashboard/wantodo", label: "Want To Do", icon: "want" },
  { href: "/dashboard/habits", label: "Habits", icon: "habits", bottomBar: true },
  { href: "/dashboard/mood", label: "Mood", icon: "mood" },
  { href: "/dashboard/journal", label: "Journal", icon: "journal" },
];

export const isActive = (href: string, pathname: string) =>
  href === "/dashboard" ? pathname === href : pathname.startsWith(href);
