
/**
 * Datos estructurados SEO para MILLY STORE
 * Schema.org
 */

const SITE_URL =
  process.env.NEXT_PUBLIC_BASE_URL ||
  "https://millystore.com.ec";

export function StructuredData() {
  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: "MILLY STORE",
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
    description:
      "Tienda online de moda europea para mujeres, hombres y niños. Encuentra ropa y tendencias de moda con envíos a todo Ecuador.",
  };

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: "MILLY STORE",
    url: SITE_URL,
    publisher: {
      "@id": `${SITE_URL}/#organization`,
    },
    inLanguage: "es-EC",
  };

  const storeSchema = {
    "@context": "https://schema.org",
    "@type": "Store",
    "@id": `${SITE_URL}/#store`,
    name: "MILLY STORE",
    url: SITE_URL,
    image: `${SITE_URL}/og-image.jpg`,
    logo: `${SITE_URL}/logo.png`,
    description:
      "Tienda online de ropa y moda europea para mujeres, hombres y niños. Envíos a todo Ecuador.",
    priceRange: "$$",
    address: {
      "@type": "PostalAddress",
      addressCountry: "EC",
    },
    areaServed: {
      "@type": "Country",
      name: "Ecuador",
    },
    parentOrganization: {
      "@id": `${SITE_URL}/#organization`,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(organizationSchema),
        }}
      />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(websiteSchema),
        }}
      />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(storeSchema),
        }}
      />
    </>
  );
}
