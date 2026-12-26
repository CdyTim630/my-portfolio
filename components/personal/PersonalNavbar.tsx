"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/** Short on purpose, and the same in the bar and the menu: the logo goes home, the rest is a scroll away. */
const links = [
  { label: "About", href: "/#about" },
  { label: "Experience", href: "/#experience" },
  { label: "Blog", href: "/blog" },
  { label: "Portfolio", href: "/portfolio" },
];
/** Every home section in page order, so a link is marked only while its own section is read. */
const spiedSections = [
  { id: "about", href: "/#about" },
  { id: "experience", href: "/#experience" },
  { id: "blog", href: "/#blog" },
  { id: "work", href: "/#work" },
  { id: "contact", href: "/#contact" },
];

export default function PersonalNavbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [section, setSection] = useState("/");
  const toggleRef = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    let frame = 0;
    function update() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setScrolled(window.scrollY > 16);
        const line = window.innerHeight * 0.4;
        const passed = spiedSections.filter(({ id }) => {
          const element = document.getElementById(id);
          return element && element.getBoundingClientRect().top <= line;
        });
        // The last section can be too short to ever reach the line.
        const atEnd =
          window.scrollY > 0 &&
          window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
        setSection((atEnd ? spiedSections : passed).at(-1)?.href ?? "/");
      });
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
    const media = window.matchMedia("(min-width: 1050px)");
    const onResize = () => {
      if (media.matches) setOpen(false);
    };
    const onPointer = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    media.addEventListener("change", onResize);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      media.removeEventListener("change", onResize);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  /** On the home page, Blog scrolls to the articles like its neighbours do. */
  function resolve(href: string) {
    return href === "/blog" && pathname === "/" ? "/#blog" : href;
  }

  function currentState(href: string) {
    if (pathname === "/")
      return href === section ? (href === "/" ? "page" : "location") : undefined;
    return href !== "/" &&
      !href.includes("#") &&
      (pathname === href || pathname.startsWith(`${href}/`))
      ? "page"
      : undefined;
  }

  return (
    <header
      ref={headerRef}
      className="personal-nav"
      data-scrolled={scrolled}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          toggleRef.current?.focus();
        }
      }}
    >
      <div className="personal-nav-row">
        <Link
          href="/"
          className="personal-wordmark"
          aria-label="CdyTim — personal homepage"
        >
          <span className="personal-avatar">
            <span
              aria-hidden="true"
              className="personal-avatar-ring animate-ring-pulse"
            />
            Tim
          </span>
          <span className="personal-brand-name">CdyTim</span>
        </Link>
        <div className="personal-desktop-nav">
          <nav aria-label="Personal website navigation">
            {links.map((link) => (
              <Link
                key={link.href}
                href={resolve(link.href)}
                aria-current={currentState(resolve(link.href))}
                className={
                  link.href === "/portfolio"
                    ? "personal-portfolio-link"
                    : undefined
                }
              >
                {link.label}
                {link.href === "/portfolio" && (
                  <span aria-hidden="true"> ↗</span>
                )}
              </Link>
            ))}
          </nav>
        </div>
        <button
          ref={toggleRef}
          type="button"
          className="personal-menu-toggle"
          onClick={() => setOpen((value) => !value)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="personal-mobile-navigation"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d={open ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"}
            />
          </svg>
        </button>
      </div>
      {open && (
        <nav
          id="personal-mobile-navigation"
          aria-label="Personal website mobile navigation"
          className="personal-mobile-nav animate-fade-in"
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={resolve(link.href)}
              onClick={() => setOpen(false)}
              aria-current={currentState(resolve(link.href))}
              className={
                link.href === "/portfolio"
                  ? "personal-portfolio-link"
                  : undefined
              }
            >
              {link.label}
              {link.href === "/portfolio" && <span aria-hidden="true"> ↗</span>}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
