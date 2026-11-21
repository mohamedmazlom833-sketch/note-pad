"use client";

import {
  useEffect,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Feather,
  KeyRound,
  LayoutDashboard,
  Lightbulb,
  ListTodo,
  Menu,
  NotebookPen,
  Search,
  Settings,
  ShieldCheck,
  Target,
  X,
} from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { NotificationsMenu } from "./NotificationsMenu";
import { GlobalSearchPalette } from "./GlobalSearchPalette";
import { cn } from "@/lib/utils";
import type { TranslationKey } from "@/lib/i18n/dictionaries";

type NavItem = {
  href: string;
  label: TranslationKey;
  icon: LucideIcon;
};

const PRIMARY_NAV: NavItem[] = [
  { href: "/dashboard", label: "nav.dashboard", icon: LayoutDashboard },
  { href: "/notes", label: "nav.notes", icon: NotebookPen },
  { href: "/tasks", label: "nav.tasks", icon: ListTodo },
  { href: "/journal", label: "nav.journal", icon: BookOpen },
  { href: "/goals", label: "nav.goals", icon: Target },
  { href: "/ideas", label: "nav.ideas", icon: Lightbulb },
  { href: "/calendar", label: "nav.calendar", icon: CalendarDays },
  { href: "/vault", label: "nav.vault", icon: KeyRound },
];

function Brand({ collapsed = false }: { collapsed?: boolean }) {
  const { t } = useI18n();
  return (
    <Link href="/dashboard" className="group flex min-w-0 items-center gap-3">
      <span className="relative flex size-10 shrink-0 items-center justify-center rounded-full border border-gold/30 bg-gradient-to-br from-[#2b2415] via-[#17140d] to-[#0b0a07] shadow-[0_0_24px_-8px_rgba(201,162,74,0.55)]">
        <span className="absolute inset-[3px] rounded-full border border-gold/10" aria-hidden />
        <span className="font-display text-lg leading-none text-gold-light">N</span>
      </span>
      {!collapsed ? (
        <span className="flex min-w-0 flex-col">
          <span className="truncate font-display text-[1.2rem] leading-none tracking-wide text-ivory transition-colors group-hover:text-gold-light">
            {t("app.name")}
          </span>
          <span className="mt-1.5 text-[8px] uppercase tracking-[0.3em] text-gold/55">
            {t("nav.footerNote")}
          </span>
        </span>
      ) : null}
    </Link>
  );
}

function NavLinks({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const { t } = useI18n();

  return (
    <nav aria-label={t("nav.navigation")} className="space-y-1">
      {PRIMARY_NAV.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            title={collapsed ? t(item.label) : undefined}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group relative flex items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 text-[13px] transition-all duration-200",
              collapsed && "justify-center px-0",
              active
                ? "border-gold/20 bg-gradient-to-r from-gold/[0.12] to-gold/[0.03] text-ivory shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]"
                : "text-mist hover:border-line-soft hover:bg-white/[0.03] hover:text-ivory",
            )}
          >
            {active ? (
              <span className="absolute inset-y-2 start-0 w-[2px] rounded-full bg-gradient-to-b from-gold-light to-gold/30" aria-hidden />
            ) : null}
            <span
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-lg transition-colors",
                active ? "text-gold-light" : "text-faint group-hover:text-gold/70",
              )}
            >
              <Icon className="size-[17px]" />
            </span>
            {!collapsed ? <span className="truncate">{t(item.label)}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarFooter({ collapsed }: { collapsed: boolean }) {
  const { t } = useI18n();
  return (
    <div className="border-t border-line-soft p-3">
      {!collapsed ? (
        <div className="mb-3 flex items-start gap-2.5 rounded-xl border border-gold/10 bg-gold/[0.035] px-3 py-3">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-gold/60" aria-hidden />
          <div>
            <p className="text-[10px] font-medium text-mist">{t("nav.storageNote")}</p>
            <p className="mt-1 text-[9px] leading-relaxed text-faint">{t("common.localPrivacy")}</p>
          </div>
        </div>
      ) : null}
      <Link
        href="/settings"
        title={collapsed ? t("nav.settings") : undefined}
        className={cn(
          "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] text-mist transition-colors hover:bg-white/[0.03] hover:text-ivory",
          collapsed && "justify-center px-0",
        )}
      >
        <span className="flex size-7 items-center justify-center text-faint">
          <Settings className="size-[17px]" />
        </span>
        {!collapsed ? <span>{t("nav.settings")}</span> : null}
      </Link>
      <p className={cn("mt-2 text-[8px] uppercase tracking-[0.22em] text-faint/60", collapsed ? "text-center" : "px-3")}>
        {collapsed ? "PN" : t("app.short")} · v1.0
      </p>
    </div>
  );
}

function Header({
  onOpenMenu,
  onOpenSearch,
}: {
  onOpenMenu: () => void;
  onOpenSearch: () => void;
}) {
  const { t, locale } = useI18n();

  return (
    <header className="glass-nav sticky top-0 z-30 border-b border-line-soft">
      <div className="flex h-[var(--header-height)] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label={t("nav.open")}
          className="flex size-9 items-center justify-center rounded-lg border border-line-soft bg-white/[0.03] text-mist transition-colors hover:text-ivory lg:hidden"
        >
          <Menu className="size-4" />
        </button>

        <button
          type="button"
          onClick={onOpenSearch}
          className="group flex h-9 min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-line-soft bg-black/25 px-3 text-start text-xs text-faint transition-colors hover:border-gold/25 hover:text-mist sm:max-w-sm"
          aria-label={t("common.search")}
        >
          <Search className="size-3.5 shrink-0" aria-hidden />
          <span className="truncate">{t("header.searchPlaceholder")}</span>
          <span className="ms-auto hidden shrink-0 items-center gap-0.5 rounded border border-line-soft px-1.5 py-0.5 font-mono text-[9px] text-faint/80 sm:flex">
            <span>Ctrl</span>
            <span>K</span>
          </span>
        </button>

        <div className="ms-auto flex shrink-0 items-center gap-1.5">
          <div className="hidden sm:block">
            <LanguageSwitcher />
          </div>
          <NotificationsMenu />
          <Link
            href="/settings"
            aria-label={t("nav.settings")}
            title={t("nav.settings")}
            className="flex size-9 items-center justify-center rounded-lg border border-transparent text-faint transition-colors hover:border-line-soft hover:bg-white/[0.04] hover:text-ivory"
          >
            <Settings className="size-4" aria-hidden />
          </Link>
        </div>
      </div>
      <span className="sr-only">{locale}</span>
    </header>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem("pn_sidebar") === "collapsed");
    } catch {
      // Ignore storage errors.
    }
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, [mobileOpen]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((current) => !current);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((current) => {
      const next = !current;
      try {
        window.localStorage.setItem("pn_sidebar", next ? "collapsed" : "expanded");
      } catch {
        // Ignore storage errors.
      }
      return next;
    });
  };

  const shellStyle = {
    "--sidebar-current": collapsed ? "var(--sidebar-collapsed)" : "var(--sidebar-width)",
  } as CSSProperties;

  return (
    <div style={shellStyle} className="min-h-dvh lg:ps-[var(--sidebar-current)]">
      <aside
        className={cn(
          "glass-nav fixed inset-y-0 start-0 z-40 hidden flex-col border-e border-line-soft transition-[width] duration-300 lg:flex",
          collapsed ? "w-[var(--sidebar-collapsed)]" : "w-[var(--sidebar-width)]",
        )}
      >
        <div className={cn("flex h-[var(--header-height)] items-center border-b border-line-soft px-4", collapsed && "justify-center px-0")}>
          <Brand collapsed={collapsed} />
        </div>

        <div className={cn("muted-scroll flex-1 overflow-y-auto px-3 py-5", collapsed && "px-2.5")}>
          {!collapsed ? (
            <p className="mb-2.5 px-3 text-[9px] font-medium uppercase tracking-[0.24em] text-faint/70">
              {t("nav.navigation")}
            </p>
          ) : null}
          <NavLinks collapsed={collapsed} />
        </div>

        <SidebarFooter collapsed={collapsed} />

        <button
          type="button"
          onClick={toggleCollapsed}
          aria-label={collapsed ? t("nav.expand") : t("nav.collapse")}
          title={collapsed ? t("nav.expand") : t("nav.collapse")}
          className="absolute -end-3 top-[5.15rem] flex size-6 items-center justify-center rounded-full border border-line bg-surface-2 text-faint shadow-lg transition-colors hover:border-gold/40 hover:text-gold-light"
        >
          {collapsed ? <ChevronRight className="size-3 rtl:-scale-x-100" /> : <ChevronLeft className="size-3 rtl:-scale-x-100" />}
        </button>
      </aside>

      <div className="flex min-h-dvh flex-col">
        <Header onOpenMenu={() => setMobileOpen(true)} onOpenSearch={() => setSearchOpen(true)} />
        <main className="mx-auto w-full max-w-[92rem] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
        <footer className="mx-auto w-full max-w-[92rem] px-4 pb-6 text-center text-[9px] uppercase tracking-[0.2em] text-faint/60 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-2">
            <Feather className="size-3 text-gold/30" aria-hidden />
            {t("footer.madeWith")}
          </span>
        </footer>
      </div>

      {mobileOpen ? (
        <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true" aria-label={t("nav.navigation")}>
          <button
            type="button"
            aria-label={t("nav.close")}
            onClick={() => setMobileOpen(false)}
            className="scrim animate-fade-in absolute inset-0 cursor-default"
          />
          <aside className="glass-nav animate-fade-in absolute inset-y-0 start-0 flex w-[18rem] max-w-[86vw] flex-col border-e border-line shadow-2xl">
            <div className="flex h-[var(--header-height)] items-center justify-between border-b border-line-soft px-4">
              <Brand />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label={t("nav.close")}
                className="flex size-8 items-center justify-center rounded-lg text-faint transition-colors hover:bg-white/5 hover:text-ivory"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="muted-scroll flex-1 overflow-y-auto px-3 py-5">
              <NavLinks collapsed={false} onNavigate={() => setMobileOpen(false)} />
            </div>
            <SidebarFooter collapsed={false} />
          </aside>
        </div>
      ) : null}

      <GlobalSearchPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
