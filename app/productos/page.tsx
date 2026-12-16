import { Metadata } from "next";
import { obtenerProductos } from "../lib/productos-db";
import { obtenerCategorias } from "../lib/categorias-db";
import ProductosClient from "./ProductosClient";

// ISR: Revalidar cada 30 minutos
export const revalidate = 1800;

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ cat?: string; subcat?: string }> }): Promise<Metadata> {
  const resolvedSearchParams = await searchParams;
  const catId = resolvedSearchParams.cat || "";
  let categoryName = "Catálogo completo";

  if (catId) {
    try {
      const categorias = await obtenerCategorias();
      const findCategory = (cats: any[], id: string): any => {
        for (const cat of cats) {
          if (cat.id === id) return cat;
          if (cat.subcategorias) {
            const sub = findCategory(cat.subcategorias, id);
            if (sub) return sub;
          }
        }
        return null;
      };
      const cat = findCategory(categorias, catId);
      if (cat) categoryName = cat.nombre || catId;
    } catch (error) {
      console.error("Error loading category for metadata:", error);
    }
  }

  const title = `${categoryName} | MILLY STORE - Moda Europea Online`;
  const description = `Explora nuestra colección de ${categoryName}. Ropa y moda europea de calidad con envíos inmediatos a todo Ecuador. ${categoryName} para mujeres, hombres y niños.`;
  const url = catId ? `/productos?cat=${catId}` : "/productos";

  return {
    title,
    description,
    keywords: [categoryName, "ropa online", "moda europea", "comprar ropa", "tienda online", "MILLY STORE", "envíos Ecuador"],
    openGraph: {
      title,
      description,
      url: `https://www.millystore.com.ec${url}`,
      type: "website",
      siteName: "MILLY STORE",
      locale: "es_EC",
      images: [
        {
          url: "https://www.millystore.com.ec/og-image.jpg",
          width: 1200,
          height: 630,
          alt: `MILLY STORE - ${categoryName}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["https://www.millystore.com.ec/twitter-image.jpg"],
    },
    alternates: {
      canonical: `https://www.millystore.com.ec${url}`,
    },
  };
}

export default async function ProductosPage({ searchParams }: { searchParams: Promise<{ cat?: string; subcat?: string; genero?: string; minPrice?: string; maxPrice?: string }> }) {
  const resolvedSearchParams = await searchParams;
  // Cargar datos iniciales en el servidor
  let productos: any[] = [];
  let categorias: any[] = [];

  try {
    [productos, categorias] = await Promise.all([
      obtenerProductos({ incluirSinStock: false }), // Solo productos con stock para SEO
      obtenerCategorias(),
    ]);
  } catch (error) {
    console.error("Error loading initial data:", error);
  }

  // Filtrar productos por categoría si existe
  const catId = resolvedSearchParams.cat || "";
  const filteredProducts = catId
    ? productos.filter((p: any) => {
        const matchesCategory = (prod: any, cat: any): boolean => {
          if (prod.categoria === cat.id) return true;
          if (cat.subcategorias) {
            return cat.subcategorias.some((sub: any) => {
              if (prod.subcategoria === sub.id) return true;
              if (sub.subcategorias) {
                return sub.subcategorias.some((subsub: any) => prod.subsubcategoria === subsub.id);
              }
              return false;
            });
          }
          return false;
        };

        return categorias.some((cat: any) => matchesCategory(p, cat));
      })
    : productos;

  // Tomar solo los primeros 20 productos para la página inicial
  const initialProducts = filteredProducts.slice(0, 20);

  // Serializar datos para evitar errores de hidratación
  const serializeData = (data: any) => {
    if (!data) return null;
    return JSON.parse(JSON.stringify(data, (key, value) => {
      // Convertir Timestamps de Firestore a strings ISO
      if (value && typeof value === 'object' && '_seconds' in value && '_nanoseconds' in value) {
        return new Date(value._seconds * 1000).toISOString();
      }
      // Convertir Timestamps de Firestore con toMillis()
      if (value && typeof value === 'object' && typeof value.toMillis === 'function') {
        return new Date(value.toMillis()).toISOString();
      }
      return value;
    }));
  };

  return (
    <ProductosClient
      initialProducts={serializeData(initialProducts)}
      initialCategorias={serializeData(categorias)}
      initialCategoryId={catId}
      totalProducts={filteredProducts.length}
    />
  );
}
