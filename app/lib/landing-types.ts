import React from "react";

export type LandingSectionStyleProperties = {
  backgroundColor?: string;
  textColor?: string;
  paddingTop?: string;
  paddingBottom?: string;
  textAlign?: "left" | "center" | "right";
  containerWidth?: "full" | "container" | "narrow";
  borderRadius?: string;
};

// Hook para detectar el tema actual del sistema
export function useTheme(): "light" | "dark" {
  const [theme, setTheme] = React.useState<"light" | "dark">(() => {
    if (typeof window === "undefined") return "dark";
    const stored = localStorage.getItem('tecno-theme');
    if (stored === "light" || stored === "dark") return stored;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? "dark" : "light";
  });

  React.useEffect(() => {
    const handleThemeChange = () => {
      const stored = localStorage.getItem('tecno-theme');
      if (stored === "light" || stored === "dark") {
        setTheme(stored);
      } else {
        setTheme(window.matchMedia('(prefers-color-scheme: dark)').matches ? "dark" : "light");
      }
    };

    const handleCustomEvent = (e: Event) => {
      const customEvent = e as CustomEvent<{ theme: string }>;
      if (customEvent.detail?.theme === "light" || customEvent.detail?.theme === "dark") {
        setTheme(customEvent.detail.theme);
      }
    };

    window.addEventListener('storage', handleThemeChange);
    window.addEventListener('theme-changed', handleCustomEvent);

    return () => {
      window.removeEventListener('storage', handleThemeChange);
      window.removeEventListener('theme-changed', handleCustomEvent);
    };
  }, []);

  return theme;
}

export type LandingSectionStyles = {
  desktop?: {
    light?: LandingSectionStyleProperties;
    dark?: LandingSectionStyleProperties;
  };
  mobile?: {
    light?: LandingSectionStyleProperties;
    dark?: LandingSectionStyleProperties;
  };
} & LandingSectionStyleProperties; // Para compatibilidad con legacy (estructura plana)

// Hero especial para Google Maps
export type HeroGoogleReview = {
  title?: string;
  subtitle?: string;
  badge?: string;
  buttonText?: string;
  buttonLink?: string;
  image?: string | null;
  styles?: LandingSectionStyles;
  fieldStyles?: Record<string, LandingFieldStyle>;
  rating?: number; // Calificación general de Google Maps
  ratingCount?: number; // Número de reseñas
  generalMessage?: string; // Mensaje general
};

export type FieldPosition = {
  left?: number;
  top?: number;
  width?: number;
  height?: number;
  zIndex?: number;
};

export type LandingFieldStyleProperties = {
  color?: string;
  fontWeight?: "normal" | "bold";
  fontStyle?: "normal" | "italic";
  textDecoration?: "none" | "underline";
  fontSize?: string;
  backgroundColor?: string;
  borderRadius?: string;
  paddingInline?: string;
  paddingBlock?: string;
};

export type LandingFieldStyle = {
  desktop?: {
    light?: LandingFieldStyleProperties;
    dark?: LandingFieldStyleProperties;
  };
  mobile?: {
    light?: LandingFieldStyleProperties;
    dark?: LandingFieldStyleProperties;
  };
} & LandingFieldStyleProperties; // Para compatibilidad con legacy (estructura plana)

export type LandingSection = {
  id: string;
  type: string; // p.ej. "hero", "banner", "gallery", etc.
  props: Record<string, any>;
  styles?: LandingSectionStyles;
  fieldStyles?: Record<string, LandingFieldStyle>;
  fieldPositions?: Record<string, { desktop?: FieldPosition; mobile?: FieldPosition }>;
  order: number;
  hidden?: boolean;
};

export type SectionFieldType =
  | "text"
  | "textarea"
  | "image"
  | "color"
  | "select"
  | "number"
  | "boolean";

export type SectionFieldSchema = {
  name: string;
  type: SectionFieldType;
  label: string;
  placeholder?: string;
  options?: { label: string; value: string }[];
  group?: "content" | "styles" | "advanced";
  stylable?: boolean;
};

export type SectionSchema = {
  type: string;
  label: string;
  icon?: string;
  fields: SectionFieldSchema[];
};

// VIP Products Section
export type VIPProductItem = {
  id?: string;
  badge?: string;
  title?: string;
  subtitle?: string;
  buttonText?: string;
  buttonLink?: string;
  image?: string | null;
  fieldStyles?: Record<string, LandingFieldStyle>;
};

export type VIPProductsSectionProps = {
  items?: VIPProductItem[];
  styles?: LandingSectionStyles;
  fieldStyles?: Record<string, LandingFieldStyle>;
  device?: "mobile" | "desktop";
};

export type PreviewTheme = "light" | "dark";
export type PreviewDevice = "desktop" | "mobile";

// Helper para resolver estilos de campo con soporte para dispositivo y tema
export function resolveFieldStyle(
  fieldStyle: LandingFieldStyle | undefined,
  isDesktop: boolean,
  theme?: "light" | "dark"
): React.CSSProperties {
  if (!fieldStyle) return {};

  // Legacy flat shape (no device/theme scoping)
  if (fieldStyle.desktop === undefined && fieldStyle.mobile === undefined) {
    return fieldStyle as React.CSSProperties;
  }

  const deviceKey = isDesktop ? "desktop" : "mobile";
  const deviceStyle = (fieldStyle as any)[deviceKey] || {};

  // Device-scoped but not theme-scoped (legacy)
  if (deviceStyle.light === undefined && deviceStyle.dark === undefined) {
    return deviceStyle as React.CSSProperties;
  }

  // Theme-scoped
  const themeKey = theme || "light";
  return (deviceStyle[themeKey] || deviceStyle.light || {}) as React.CSSProperties;
}

// Helper para resolver estilos de sección con soporte para dispositivo y tema
export function resolveSectionStyle(
  sectionStyle: LandingSectionStyles | undefined,
  isDesktop: boolean,
  theme?: "light" | "dark"
): React.CSSProperties {
  if (!sectionStyle) return {};

  // Legacy flat shape (no device/theme scoping)
  if (sectionStyle.desktop === undefined && sectionStyle.mobile === undefined) {
    return sectionStyle as React.CSSProperties;
  }

  const deviceKey = isDesktop ? "desktop" : "mobile";
  const deviceStyle = (sectionStyle as any)[deviceKey] || {};

  // Device-scoped but not theme-scoped (legacy)
  if (deviceStyle.light === undefined && deviceStyle.dark === undefined) {
    return deviceStyle as React.CSSProperties;
  }

  // Theme-scoped
  const themeKey = theme || "light";
  return (deviceStyle[themeKey] || deviceStyle.light || {}) as React.CSSProperties;
}
