"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Sends a GA4 page_view event on every client-side route change.
 * The initial gtag config uses send_page_view: false, so this component
 * is the single source of page_view hits (one per route, no duplicates).
 */
export default function GaPageView() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === "undefined" || !(window as any).gtag) return;

    const pagePath = pathname || "/";
    (window as any).gtag("event", "page_view", {
      page_path: pagePath,
      page_location: window.location.origin + pagePath,
      page_title: document.title,
    });
  }, [pathname]);

  return null;
}
