"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useEntryPage } from "@/components/entry-page";
import LanguageSwitcher from "@/components/portfolio/LanguageSwitcher";
import { portfolioHref, type PortfolioLocale } from "@/lib/portfolio-locale";
const navigation = [
  { label: "Projects", zh: "作品", href: "/projects" },
  { label: "About", zh: "關於", href: "/portfolio#about" },
  { label: "Writing", zh: "文章", href: "/blog" },
  { label: "Contact", zh: "聯絡", href: "/portfolio#contact" },
  { label: "Personal website", zh: "個人網站", href: "/" },
];
export default function Navbar({
  locale = "en",
}: {
  locale?: PortfolioLocale;
}) {
  const zh = locale === "zh-TW";
  const items = navigation.map((item) => ({
    ...item,
    label: zh ? item.zh : item.label,
  }));
  const [open, setOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const entry = useEntryPage();
  // Project pages lead back to the front page the visitor came from.
  const backHome = entry === "home" && !pathname.startsWith("/portfolio");
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    let frame = 0;
    function update() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setScrolled(window.scrollY > 16));
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
    };
  }, []);
  useEffect(() => {
    if (!open) return;
    function onPointer(event: PointerEvent) {
      if (!header.current?.contains(event.target as Node)) setOpen(false);
    }
    window.addEventListener("pointerdown", onPointer);
    return () => window.removeEventListener("pointerdown", onPointer);
  }, [open]);
  return (
    <header
      ref={header}
      className="site-header"
      data-scrolled={scrolled}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
    >
      <Link
        href={backHome ? "/" : portfolioHref("/portfolio", locale)}
        className="wordmark"
        title={
          backHome
            ? zh ? "個人網站首頁" : "Personal homepage"
            : zh ? "作品集首頁" : "Portfolio home"
        }
      >
        <span className="wordmark-avatar" aria-hidden="true">
          Tim
        </span>
        <span className="wordmark-name">Ding-Yuan Chen</span>
      </Link>
      <nav
        className="desktop-nav"
        aria-label={zh ? "主要導覽" : "Main navigation"}
      >
        {items.map((item) => (
          <Link
            key={item.label}
            href={portfolioHref(item.href, locale)}
            className={item.href === "/" ? "nav-away" : undefined}
            aria-current={
              (item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href)) && !item.href.includes("#")
                ? "page"
                : undefined
            }
          >
            {item.label}
            {item.href === "/" && <span aria-hidden="true">↗</span>}
          </Link>
        ))}
      </nav>
      <LanguageSwitcher locale={locale} />
      <button
        ref={toggle}
        type="button"
        className="menu-toggle"
        onClick={() => setOpen(!open)}
        aria-label={
          zh
            ? open
              ? "關閉選單"
              : "開啟選單"
            : open
              ? "Close menu"
              : "Open menu"
        }
        aria-expanded={open}
        aria-controls="mobile-navigation"
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path d={open ? "M6 6l12 12M6 18 18 6" : "M4 7h16M4 12h16M4 17h16"} />
        </svg>
      </button>
      {open && (
        <nav
          className="mobile-nav"
          id="mobile-navigation"
          aria-label={zh ? "行動版導覽" : "Mobile navigation"}
        >
          {/* Articles have a link at the foot of every page. */}
          {items.filter((item) => item.href !== "/blog").map((item) => (
            <Link
              key={item.label}
              href={portfolioHref(item.href, locale)}
              className={item.href === "/" ? "nav-away" : undefined}
              onClick={() => setOpen(false)}
            >
              {item.label}
              {item.href === "/" && <span aria-hidden="true"> ↗</span>}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
