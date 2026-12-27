import { logout } from "@/app/auth/actions";
import MobileNav from "./MobileNav";
import Sidebar from "./Sidebar";
import ThemePicker from "./ThemePicker";

function LogOut() {
  return (
    <form action={logout}>
      <button
        type="submit"
        className="w-full rounded-lg border border-border bg-card px-3 py-2 text-left text-sm font-medium text-foreground transition-colors hover:bg-input"
      >
        Log out
      </button>
    </form>
  );
}

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="flex min-h-screen bg-background">
      <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col gap-4 overflow-y-auto border-r border-border bg-sidebar p-4 md:flex">
        <div className="px-2">
          <div className="font-display text-xl text-sidebar-active">LifeFlow</div>
          <div className="text-xs text-muted">Your personal OS</div>
        </div>
        <Sidebar />
        <div className="flex-1" />
        <ThemePicker />
        <LogOut />
      </aside>
      <main className="min-w-0 flex-1 px-4 pt-6 pb-28 md:p-8">{children}</main>
      <MobileNav>
        <ThemePicker />
        <LogOut />
      </MobileNav>
    </div>
  );
}
