"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import { isActivePath, publicNav } from "@/lib/config/site";

/**
 * Site header with a disclosure-style mobile menu.
 *
 * The bar is sticky, but not permanently pinned: it slides away as the reader
 * scrolls down and drops back in when they scroll up, so long pages are not
 * crowded by a fixed band. It is always shown at the top of the page and
 * reappears whenever the mobile menu or keyboard focus needs it.
 *
 * The menu is a single toggle (not a focus trap) because it expands inline
 * below the header rather than overlaying the page. Escape closes it and
 * returns focus to the toggle; route changes close it.
 */
export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const lastScrollY = useRef(0);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  // Never hide the bar while its menu is open.
  useEffect(() => {
    if (open) setHidden(false);
  }, [open]);

  // Reveal the bar whenever focus moves into it (keyboard or assistive tech).
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    const reveal = () => setHidden(false);
    header.addEventListener("focusin", reveal);
    return () => header.removeEventListener("focusin", reveal);
  }, []);

  // Hide on scroll down, reveal on scroll up. Work is throttled to one animation
  // frame and tiny deltas are ignored so the bar does not jitter.
  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      const current = window.scrollY;

      if (current <= 8) {
        setHidden(false);
        setScrolled(false);
        lastScrollY.current = current;
        return;
      }

      setScrolled(true);

      const delta = current - lastScrollY.current;
      if (Math.abs(delta) < 6) return;

      setHidden(delta > 0 && current > 120);
      lastScrollY.current = current;
    };

    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <header
      ref={headerRef}
      className="site-header"
      data-hidden={hidden ? "true" : undefined}
      data-scrolled={scrolled ? "true" : undefined}
    >
      <div className="container header-inner">
        <Link className="wordmark" href="/" aria-label="Credibility at Scale — home">
          <span className="wordmark__title">Credibility at Scale</span>
          <span className="wordmark__sub">Official book website</span>
        </Link>

        <nav className="site-nav" aria-label="Primary">
          <ul>
            {publicNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={
                    isActivePath(pathname, item.href) ? "page" : undefined
                  }
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <Link className="btn btn--primary header-cta" href="/buy-contact">
          Buy the Book
        </Link>

        <button
          ref={toggleRef}
          className="menu-toggle"
          type="button"
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpen((value) => !value)}
        >
          <span aria-hidden="true">{open ? "\u00d7" : "\u2630"}</span>
          {open ? "Close" : "Menu"}
        </button>
      </div>

      <div className="mobile-nav" id={menuId} data-open={open}>
        <nav aria-label="Mobile">
          <ul>
            {publicNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={
                    isActivePath(pathname, item.href) ? "page" : undefined
                  }
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/buy-contact">Buy the Book</Link>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
