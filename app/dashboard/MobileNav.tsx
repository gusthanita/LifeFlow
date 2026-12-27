"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { NAV, isActive } from "./nav";
import Icon from "./Icon";

const BAR = NAV.filter((i) => i.bottomBar);
const MORE = NAV.filter((i) => !i.bottomBar);

// Phone navigation: a bottom bar, plus a sheet for the other pages.
// `children` (theme picker, log out) goes at the end of the sheet.
export default function MobileNav({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const sheet = useRef<HTMLDialogElement>(null);
  const inMore = MORE.some((i) => isActive(i.href, pathname));
  const tab = (active: boolean) =>
    `flex min-h-14 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 text-xs ${active ? "font-semibold text-primary" : "text-foreground"}`;

  return (
    <div className="md:hidden">
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 flex border-t border-border bg-card pb-[env(safe-area-inset-bottom)]">
        {BAR.map((item) => {
          const active = isActive(item.href, pathname);
          return (
            <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={tab(active)}>
              <Icon name={item.icon} size={22} />
              {item.label}
            </Link>
          );
        })}
        <button type="button" onClick={() => sheet.current?.showModal()} aria-haspopup="dialog" className={tab(inMore)}>
          <Icon name="more" size={22} />
          More
        </button>
      </nav>

      <dialog
        ref={sheet}
        aria-label="More pages"
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="mx-0 mt-auto mb-0 w-full max-w-none rounded-t-2xl bg-card p-0 text-foreground backdrop:bg-black/40"
      >
        <div className="flex flex-col gap-4 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between">
            <span className="text-lg font-semibold">More</span>
            <button type="button" onClick={() => sheet.current?.close()} className="min-h-11 cursor-pointer px-2 text-primary">
              Close
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1">
            {MORE.map((item) => {
              const active = isActive(item.href, pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => sheet.current?.close()}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-11 items-center gap-3 rounded-lg px-2 ${active ? "font-semibold text-primary" : ""}`}
                >
                  <Icon name={item.icon} size={20} />
                  {item.label}
                </Link>
              );
            })}
          </div>
          {children}
        </div>
      </dialog>
    </div>
  );
}
