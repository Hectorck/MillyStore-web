import { Metadata } from "next";
import { obtenerProductos } from "../lib/productos-db";
import OfertasClient from "./OfertasClient";

// Dynamic rendering para actualizaciones en tiempo real
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const title = `Ofertas Especiales | MILLY STORE - Moda Europea Online`;
  const description = `Descubre nuestras ofertas especiales en ropa y moda europea. Descuentos exclusivos en vestidos, tops, pantalones y más con envíos inmediatos a todo Ecuador.`;

  return {
    title,
    description,
    keywords: ["ofertas", "descuentos", "ropa en oferta", "moda europea", "comprar ropa", "tienda online", "MILLY STORE", "envíos Ecuador"],
    openGraph: {
      title,
      description,
      url: `https://www.millystore.com.ec/ofertas`,
      type: "website",
      siteName: "MILLY STORE",
      locale: "es_EC",
      images: [
        {
          url: "https://www.millystore.com.ec/og-image.jpg",
          width: 1200,
          height: 630,
          alt: "MILLY STORE - Ofertas Especiales",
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
      canonical: `https://www.millystore.com.ec/ofertas`,
    },
  };
}

export default async function OfertasPage() {
  // Cargar productos en el servidor
  let productos: any[] = [];

  try {
    productos = await obtenerProductos({ incluirSinStock: false });
  } catch (error) {
    console.error("Error loading products:", error);
  }

  // Filtrar solo productos con oferta (promocionar=true o descuento>0)
  const ofertas = productos.filter((p: any) => {
    return p.promocionar === true || (p.descuento && p.descuento > 0);
  });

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
    <OfertasClient
      initialProducts={serializeData(ofertas)}
      totalProducts={ofertas.length}
    />
  );
}
