"use client";

import React from "react";
import type {
  LandingSectionStyles,
  LandingFieldStyle,
} from "../../lib/landing-types";
import { useTheme } from "../../lib/landing-types";

export type FeaturedCategoryItem = {
  title?: string;
  image?: string | null;
  link?: string;
};

export type FeaturedCategoriesSectionProps = {
  title?: string;
  items?: FeaturedCategoryItem[];
  styles?: LandingSectionStyles;
  fieldStyles?: Record<string, LandingFieldStyle>;
  device?: "desktop" | "mobile";
  theme?: "light" | "dark";
};

export default function FeaturedCategoriesSection({
  title,
  items,
  styles,
  fieldStyles,
  device,
  theme: themeProp,
}: FeaturedCategoriesSectionProps) {
  // Detectar el tema del sistema si no se pasa explícitamente
  const systemTheme = useTheme();
  const theme = themeProp || systemTheme;

  const bg = styles?.backgroundColor;
  const color = styles?.textColor;
  const paddingTop = styles?.paddingTop || (typeof window !== "undefined" && window.innerWidth < 768 ? "0.5rem" : "2rem");
  const paddingBottom = styles?.paddingBottom || (typeof window !== "undefined" && window.innerWidth < 768 ? "0.5rem" : "2rem");

  const categories = (items || []).filter(
    (c) => c && (c.title || c.image || c.link)
  );

  // Helper para resolver estilos con soporte de dispositivo y tema
  const resolveFieldStyle = (fieldName: string): React.CSSProperties => {
    const style = fieldStyles?.[fieldName] || {};
    if (!style) return {};

    // Legacy flat shape
    if (style.desktop === undefined && style.mobile === undefined) {
      return style as React.CSSProperties;
    }

    // Device-scoped
    const deviceKey = typeof window !== "undefined" && window.innerWidth >= 768 ? "desktop" : "mobile";
    const deviceStyle = (style as any)[deviceKey] || (style as any).desktop || {};

    // Theme-scoped
    if (deviceStyle.light !== undefined || deviceStyle.dark !== undefined) {
      return deviceStyle[theme] || deviceStyle.light || {};
    }

    return deviceStyle as React.CSSProperties;
  };

  const titleStyle = resolveFieldStyle("title");
  const itemTitleStyle = resolveFieldStyle("itemTitle");

  if (!categories.length && !title) return null;

  return (
    <section
      style={{
        ...(bg ? { backgroundColor: bg } : { backgroundColor: "var(--bg)" }),
        ...(color ? { color } : {}),
        paddingTop,
        paddingBottom,
      }}
      className="px-4 lg:px-6 m-0"
    >
      <div className="max-w-6xl mx-auto text-[var(--text)] relative">
        {title && (
          <h2
            className="section-title py-2 text-center"
            style={titleStyle.color ? titleStyle : { color: "var(--text)" }}
          >
            {title}
          </h2>
        )}

        <div className="grid grid-cols-2 gap-2 md:gap-4">
          {categories.map((cat, idx) => (
            <a
              key={idx}
              href={cat.link || "#"}
              className="group block w-full rounded-2xl border border-[var(--border)] bg-[var(--card)] md:p-1 hover:border-[var(--primary)] hover:bg-[var(--muted)] transition-colors cursor-pointer"
            >
              {cat.image && (
                <div className="aspect-square w-full h-40 sm:h-60 md:h-80 rounded-xl overflow-hidden bg-[var(--muted)] mb-3">
                  <img
                    src={cat.image}
                    alt={cat.title || "Categoría"}
                    className="w-full h-full rounded-2xl object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
              )}
              {cat.title && (
                <h3
                  className="section-subtitle page-lead text-center md:text-left"
                  style={itemTitleStyle.color ? itemTitleStyle : { color: "var(--text, #584738)" }}
                >
                  {cat.title}
                </h3>
              )}
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}