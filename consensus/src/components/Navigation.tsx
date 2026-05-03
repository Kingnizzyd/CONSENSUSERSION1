"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Search, Trophy, User, Radio, LogOut, LogIn } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSession } from "./SessionProvider";

const tabs = [
  { href: "/", label: "Feed", icon: Home },
  { href: "/search", label: "Search", icon: Search },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
  { href: "/creator", label: "Creator", icon: Radio },
  { href: "/profile", label: "Profile", icon: User },
];

export function TopBar() {
  const { user, demoMode, signOut } = useSession();
  return (
    <header className="sticky top-0 z-40 backdrop-blur-xl bg-bg/80 border-b border-border">
      <div className="mx-auto max-w-6xl px-4 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-display font-bold tracking-tight">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-brand to-rose-800 flex items-center justify-center text-white font-black text-xs">
            TC
          </div>
          <span className="hidden sm:inline">The Consensus</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {tabs.map((t) => (
            <NavLink key={t.href} {...t} />
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {demoMode && (
            <span className="pill bg-amber-500/15 text-amber-400 border border-amber-500/30 hidden sm:inline-flex">
              demo mode
            </span>
          )}
          {user ? (
            <button onClick={signOut} className="btn-ghost text-sm" title="Sign out">
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          ) : (
            <Link href="/auth" className="btn-primary text-sm">
              <LogIn className="w-4 h-4" />
              <span className="hidden sm:inline">Sign in</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

function NavLink({ href, label, icon: Icon }: { href: string; label: string; icon: typeof Home }) {
  const pathname = usePathname();
  const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
  return (
    <Link
      href={href}
      className={cn(
        "px-3 py-2 rounded-xl text-sm font-medium flex items-center gap-2 transition-colors",
        active ? "bg-elevated text-text" : "text-muted hover:text-text hover:bg-elevated/60"
      )}
    >
      <Icon className="w-4 h-4" />
      {label}
    </Link>
  );
}

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-bg/95 backdrop-blur-xl border-t border-border">
      <div className="grid grid-cols-5 h-16">
        {tabs.map((t) => {
          const active = t.href === "/" ? pathname === "/" : pathname.startsWith(t.href);
          const Icon = t.icon;
          return (
            <Link
              key={t.href}
              href={t.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 text-[10px] font-medium",
                active ? "text-brand" : "text-muted"
              )}
            >
              <Icon className={cn("w-5 h-5", active && "fill-brand/10")} />
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
