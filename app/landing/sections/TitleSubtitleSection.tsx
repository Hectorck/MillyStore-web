"use client";

import React from "react";
import type {
  LandingSectionStyles,
  LandingFieldStyle,
  FieldPosition,
} from "../../lib/landing-types";
import { useTheme } from "../../lib/landing-types";

export type TitleSubtitleSectionProps = {
  title?: string;
  subtitle?: string;
  styles?: LandingSectionStyles;
  fieldStyles?: Record<string, LandingFieldStyle>;
  fieldPositions?: Record<string, { desktop?: FieldPosition; mobile?: FieldPosition }>;
  device?: "desktop" | "mobile";
  theme?: "light" | "dark";
};

export default function TitleSubtitleSection({
  title,
  subtitle,
  styles,
  fieldStyles,
  fieldPositions,
  device,
  theme: themeProp,
}: TitleSubtitleSectionProps) {
  // Detectar el tema del sistema si no se pasa explícitamente
  const systemTheme = useTheme();
  const theme = themeProp || systemTheme;

  const bg = styles?.backgroundColor;
  const color = styles?.textColor;
  const paddingTop = styles?.paddingTop || "2rem";
  const paddingBottom = styles?.paddingBottom || "2rem";
  const borderRadius = styles?.borderRadius || "0";
  const textAlign = styles?.textAlign || "center";

  // Helper para resolver estilos con soporte de dispositivo y tema
  const resolveFieldStyle = (fieldName: string): React.CSSProperties => {
    const style = fieldStyles?.[fieldName] || {};
    if (!style) return {};

    // Legacy flat shape
    if (style.desktop === undefined && style.mobile === undefined) {
      return style as React.CSSProperties;
    }

    // Device-scoped
    const deviceKey = isDesktop ? "desktop" : "mobile";
    const deviceStyle = (style as any)[deviceKey] || (style as any).desktop || {};

    // Theme-scoped
    if (deviceStyle.light !== undefined || deviceStyle.dark !== undefined) {
      return deviceStyle[theme] || deviceStyle.light || {};
    }

    return deviceStyle as React.CSSProperties;
  };

  const titleStyle = resolveFieldStyle("title");
  const subtitleStyle = resolveFieldStyle("subtitle");

  const getPositioningStyle = (fieldName: string, isDesktop: boolean): React.CSSProperties => {
    if (!fieldPositions?.[fieldName]) return {};
    
    const position = isDesktop 
      ? fieldPositions[fieldName].desktop 
      : fieldPositions[fieldName].mobile;
    
    if (!position) return {};
    
    return {
      ...(position.left !== undefined && { left: `${position.left}px` }),
      ...(position.top !== undefined && { top: `${position.top}px` }),
      ...(position.width !== undefined && { width: `${position.width}px` }),
      ...(position.height !== undefined && { height: `${position.height}px` }),
      ...(position.zIndex !== undefined && { zIndex: position.zIndex }),
    };
  };

  const [isDesktop, setIsDesktop] = React.useState(true);
  React.useEffect(() => {
    const checkDesktop = () => setIsDesktop(window.innerWidth >= 768);
    checkDesktop();
    window.addEventListener("resize", checkDesktop);
    return () => window.removeEventListener("resize", checkDesktop);
  }, []);

  return (
    <section
      style={{
        ...(bg ? { backgroundColor: bg } : { backgroundColor: "var(--bg)" }),
        ...(color ? { color } : {}),
        paddingTop,
        paddingBottom,
      }}
      className="py-12"
    >
      <div
        className="max-w-4xl mx-auto px-4"
        style={{ borderRadius }}
      >
        {title && (
          <h2
            className="section-title mb-4"
            style={{
              ...titleStyle,
              ...getPositioningStyle("title", isDesktop),
              ...(fieldPositions?.title ? { position: "absolute" } : {}),
              textAlign,
            }}
          >
            {title}
          </h2>
        )}
        {subtitle && (
          <p
            className="section-subtitle"
            style={{
              ...subtitleStyle,
              ...getPositioningStyle("subtitle", isDesktop),
              ...(fieldPositions?.subtitle ? { position: "absolute" } : {}),
              textAlign,
            }}
          >
            {subtitle}
          </p>
        )}
      </div>
    </section>
  );
}