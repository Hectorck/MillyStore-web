import { MetadataRoute } from 'next';
import admin from './lib/firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';

// Inicializar Firebase Admin (si no está ya inicializado)
let db: any;
try {
  db = getFirestore(admin.app());
} catch (error) {
  console.log('Firebase Admin init (sitemap):', error);
}

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://www.millystore.com.ec';

// Convierte timestamps de Firestore (Timestamp, {_seconds}, ms, Date, string) a Date válido
function toLastModified(value: any): Date {
  try {
    if (!value) return new Date();
    if (value instanceof Date) return value;
    if (typeof value === 'number') return new Date(value);
    if (typeof value === 'string') {
      const d = new Date(value);
      return isNaN(d.getTime()) ? new Date() : d;
    }
    // Firestore Timestamp (admin SDK o client SDK)
    if (typeof value.toDate === 'function') return value.toDate();
    if (typeof value.toMillis === 'function') return new Date(value.toMillis());
    if (typeof value._seconds === 'number') return new Date(value._seconds * 1000);
  } catch {}
  return new Date();
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const routes: MetadataRoute.Sitemap = [
    // Rutas estáticas principales
    {
      url: BASE_URL,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${BASE_URL}/productos`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/blogs`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/politicas`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.5,
    },
  ];

  try {
    // Agregar URLs dinámicas de productos (solo con slugs)
    const productosSnapshot = await db.collection('productos').get();
    const productosUrls = productosSnapshot.docs
      .map((doc: any) => {
        const data = doc.data();
        const slug = data.slug;
        // Solo incluir si tiene slug
        if (!slug) return null;
        return {
          url: `${BASE_URL}/${slug}`,
          lastModified: toLastModified(data.updatedAt || data.fechaCreacion || data.createdAt),
          changeFrequency: 'weekly' as const,
          priority: 0.8,
        };
      })
      .filter((entry) => entry); // Filter out null entries
    routes.push(...productosUrls);

    // Agregar URLs dinámicas de blogs publicados (solo con slugs)
    const blogsSnapshot = await db
      .collection('blogs')
      .where('status', '==', 'published')
      .get();
    const blogsUrls = blogsSnapshot.docs
      .map((doc: any) => {
        const data = doc.data();
        const slug = data.slug;
        // Solo incluir si tiene slug
        if (!slug) return null;
        return {
          url: `${BASE_URL}/${slug}`,
          lastModified: toLastModified(data.updatedAt || data.fechaCreacion || data.createdAt || data.fecha),
          changeFrequency: 'weekly' as const,
          priority: 0.7,
        };
      })
      .filter((entry) => entry); // Filter out null entries
    routes.push(...blogsUrls);

    // Agregar URLs dinámicas de categorías
    const categoriasSnapshot = await db.collection('categorias').get();
    const categoriasUrls = categoriasSnapshot.docs
      .map((doc: any) => {
        const urls = [];
        const categoria = doc.data();
        // URL principal de la categoría
        urls.push({
          url: `${BASE_URL}/products-by-category?cat=${doc.id}`,
          lastModified: toLastModified(categoria.updatedAt || categoria.fechaActualizacion),
          changeFrequency: 'weekly' as const,
          priority: 0.7,
        });
        // URLs de subcategorías
        if (categoria.subcategorias && Array.isArray(categoria.subcategorias)) {
          categoria.subcategorias.forEach((sub: any) => {
            urls.push({
              url: `${BASE_URL}/products-by-category?cat=${doc.id}&subcat=${sub.nombre}`,
              lastModified: toLastModified(categoria.updatedAt || categoria.fechaActualizacion),
              changeFrequency: 'weekly' as const,
              priority: 0.6,
            });
          });
        }
        return urls;
      })
      .flat();
    routes.push(...categoriasUrls);
  } catch (error) {
    console.error('Error generando sitemap:', error);
    // Continuar sin URLs dinámicas si hay error
  }

  return routes;
}
