"use client";

import { useEffect } from "react";

interface SEOProps {
  title?: string;
  description?: string;
  image?: string;
  url?: string;
  type?: "website" | "article" | "product";
  keywords?: string[];
  structuredData?: object;
}

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.millystore.com.ec";
const SITE_NAME = "MILLY STORE";

export default function SEO({
  title = "MILLY STORE | Moda europea para mujeres, hombres y niños",
  description = "Tienda online de ropa y moda europea para mujeres, hombres y niños. Envíos inmediatos a todo Ecuador. Encuentra las últimas tendencias de moda en Cariamanga, Loja.",
  image = "/og-image.jpg",
  url = "",
  type = "website",
  keywords = [],
  structuredData,
}: SEOProps) {
  useEffect(() => {
    // Actualizar title
    document.title = title;

    // Helper para actualizar o crear meta tags
    const updateMetaTag = (name: string, content: string, isProperty = false) => {
      const attr = isProperty ? "property" : "name";
      let meta = document.querySelector(`meta[${attr}="${name}"]`) as HTMLMetaElement;
      if (!meta) {
        meta = document.createElement("meta");
        meta.setAttribute(attr, name);
        document.head.appendChild(meta);
      }
      meta.setAttribute("content", content);
    };

    // Meta tags básicos
    updateMetaTag("description", description);
    updateMetaTag("keywords", keywords.join(", "));

    // Open Graph
    updateMetaTag("og:title", title, true);
    updateMetaTag("og:description", description, true);
    updateMetaTag("og:type", type, true);
    updateMetaTag("og:url", url ? `${SITE_URL}${url}` : SITE_URL, true);
    updateMetaTag("og:image", image.startsWith("http") ? image : `${SITE_URL}${image}`, true);
    updateMetaTag("og:site_name", SITE_NAME, true);
    updateMetaTag("og:locale", "es_EC", true);

    // Twitter Cards
    updateMetaTag("twitter:card", "summary_large_image");
    updateMetaTag("twitter:title", title);
    updateMetaTag("twitter:description", description);
    updateMetaTag("twitter:image", image.startsWith("http") ? image : `${SITE_URL}${image}`);

    // Canonical URL
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", url ? `${SITE_URL}${url}` : SITE_URL);

    // Structured Data (JSON-LD)
    if (structuredData) {
      // Eliminar script anterior si existe
      const existingScript = document.querySelector('script[type="application/ld+json"][data-seo]');
      if (existingScript) {
        existingScript.remove();
      }

      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.setAttribute("data-seo", "true");
      script.textContent = JSON.stringify(structuredData);
      document.head.appendChild(script);
    }

    // Cleanup: restaurar metadata por defecto al desmontar
    return () => {
      document.title = "MILLY STORE | Moda europea para mujeres, hombres y niños";
      updateMetaTag("description", "Tienda online de ropa y moda europea para mujeres, hombres y niños. Envíos inmediatos a todo Ecuador. Encuentra las últimas tendencias de moda en Cariamanga, Loja.");
      updateMetaTag("og:title", "MILLY STORE | Moda europea para mujeres, hombres y niños", true);
      updateMetaTag("og:description", "Tienda online de ropa y moda europea para mujeres, hombres y niños. Envíos inmediatos a todo Ecuador. Encuentra las últimas tendencias de moda en Cariamanga, Loja.", true);
      updateMetaTag("og:type", "website", true);
      updateMetaTag("og:url", SITE_URL, true);
      updateMetaTag("og:image", `${SITE_URL}/og-image.jpg`, true);
      updateMetaTag("og:site_name", SITE_NAME, true);
      updateMetaTag("og:locale", "es_EC", true);
      updateMetaTag("twitter:card", "summary_large_image");
      updateMetaTag("twitter:title", "MILLY STORE | Moda europea para mujeres, hombres y niños");
      updateMetaTag("twitter:description", "Tienda online de ropa y moda europea para mujeres, hombres y niños. Envíos inmediatos a todo Ecuador. Encuentra las últimas tendencias de moda en Cariamanga, Loja.");
      updateMetaTag("twitter:image", `${SITE_URL}/og-image.jpg`);
      if (canonical) canonical.setAttribute("href", SITE_URL);
      const script = document.querySelector('script[type="application/ld+json"][data-seo]');
      if (script) script.remove();
    };
  }, [title, description, image, url, type, keywords, structuredData]);

  return null;
}
