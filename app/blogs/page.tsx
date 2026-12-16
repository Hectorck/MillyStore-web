import { Metadata } from "next";
import { getPublishedBlogs } from "../lib/blogs-db";
import BlogsClient from "./BlogsClient";

// ISR: Revalidar cada 30 minutos
export const revalidate = 1800;

export async function generateMetadata(): Promise<Metadata> {
  const title = "Blog | MILLY STORE - Consejos de moda y tendencias";
  const description = "Descubre los últimos consejos de moda, tendencias y novedades de MILLY STORE. Artículos sobre estilo, combinaciones y tendencias europeas para mujeres, hombres y niños.";

  return {
    title,
    description,
    keywords: ["blog moda", "consejos de vestir", "tendencias moda", "MILLY STORE", "moda europea", "ropa online", "fashion blog"],
    openGraph: {
      title,
      description,
      url: "https://www.millystore.com.ec/blogs",
      type: "website",
      siteName: "MILLY STORE",
      locale: "es_EC",
      images: [
        {
          url: "https://www.millystore.com.ec/og-image.jpg",
          width: 1200,
          height: 630,
          alt: "MILLY STORE Blog - Consejos de moda",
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
      canonical: "https://www.millystore.com.ec/blogs",
    },
  };
}

export default async function BlogsPage() {
  // Cargar blogs en el servidor para SSR
  let blogs: any[] = [];

  try {
    blogs = await getPublishedBlogs();
  } catch (error) {
    console.error("Error loading blogs:", error);
  }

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

  return <BlogsClient initialBlogs={serializeData(blogs)} />;
}
