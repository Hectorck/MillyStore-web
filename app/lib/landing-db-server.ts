import admin from "./firebase-admin";

// Normalizar objeto para serialización (quitar Timestamps de Firebase)
function normalizeForSerialization(obj: any): any {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj !== 'object') return obj;

  if (Array.isArray(obj)) {
    return obj.map(normalizeForSerialization);
  }

  // Convertir Timestamp de Firebase a milisegundos
  if (obj._seconds !== undefined && obj._nanoseconds !== undefined) {
    return obj._seconds * 1000 + Math.floor(obj._nanoseconds / 1000000);
  }

  const result: any = {};
  for (const key in obj) {
    if (obj.hasOwnProperty(key)) {
      result[key] = normalizeForSerialization(obj[key]);
    }
  }
  return result;
}

// Estructura por defecto de la landing page
const DEFAULT_LANDING = {
  hero: {
    title: "Bienvenido a Marca Estilo",
    subtitle: "Camisetas exclusivas para marcar tu estilo",
    image: null,
    buttonText: "Explorar productos",
    buttonLink: "/tienda"
  },
  featuredProducts: [],
  categories: [],
  benefits: [
    {
      icon: "local_shipping",
      title: "Envíos rápidos",
      description: "Recibe tus productos en tiempo récord."
    },
    {
      icon: "verified",
      title: "Garantía de calidad",
      description: "Solo productos originales y garantizados."
    },
    {
      icon: "support_agent",
      title: "Soporte experto",
      description: "Atención personalizada para tu negocio."
    }
  ],
  testimonials: [],
  brands: [],
  sections: [],
};

// Landing publicada para el servidor (usa admin SDK)
export const getLandingPageServer = async () => {
  try {
    const adminDb = admin.firestore();
    const landingRef = adminDb.collection("landingPage").doc("main");
    const landingSnap = await landingRef.get();

    let base: any | null = null;
    if (landingSnap.exists) {
      base = landingSnap.data();
    } else {
      return {
        id: "main",
        ...DEFAULT_LANDING,
      };
    }

    // Hero published con fallback al legacy hero
    let hero: any = base.heroPublished || base.hero || null;

    if (
      hero &&
      hero.title === DEFAULT_LANDING.hero.title &&
      hero.subtitle === DEFAULT_LANDING.hero.subtitle &&
      hero.buttonText === DEFAULT_LANDING.hero.buttonText &&
      hero.buttonLink === DEFAULT_LANDING.hero.buttonLink &&
      !base.heroPublished
    ) {
      hero = null;
    }

    // Productos destacados published con fallback
    const featuredProducts =
      base.featuredProductsPublished ||
      base.featuredProducts ||
      [];

    // Secciones desde subcolección + fallback al array legacy
    let sections: any[] = [];
    try {
      const sectionsCol = landingRef.collection("sectionsPublished");
      const snap = await sectionsCol.get();
      if (!snap.empty) {
        sections = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      }
    } catch (err) {
      console.error("Error leyendo secciones de landing:", err);
    }

    if (!sections.length) {
      sections = base.sections || DEFAULT_LANDING.sections || [];
    }

    const result = {
      id: "main",
      hero,
      featuredProducts,
      categories: base.categories ?? DEFAULT_LANDING.categories,
      benefits: base.benefits ?? DEFAULT_LANDING.benefits,
      testimonials: base.testimonials ?? DEFAULT_LANDING.testimonials,
      brands: base.brands ?? DEFAULT_LANDING.brands,
      sections,
    };

    // Normalizar para serialización
    return normalizeForSerialization(result);
  } catch (error) {
    console.error("Error obteniendo landing page (server):", error);
    return {
      id: "main",
      ...DEFAULT_LANDING,
    };
  }
};
