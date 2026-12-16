import admin from "./firebase-admin";

const COLLECTION = "productos";

// Tipos
export interface StockVariant {
  talla?: string;
  color?: string;
  cantidad: number;
  precio?: number;
  precioPromocional?: number;
  attributes?: Record<string, string>;
  label?: string;
  variantKey?: string;
}

export interface Producto {
  id: string;
  nombre?: string;
  descripcion?: string;
  precio?: number;
  precioPromocional?: string;
  descuento?: number;
  stock?: number;
  isCamiseta?: boolean;
  hasVariations?: boolean;
  stockVariants?: StockVariant[];
  variationAttributeIds?: string[];
  tallas?: string[];
  colores?: string[];
  categoria?: string;
  subcategoria?: string;
  subsubcategoria?: string;
  marca?: string;
  bodegaId?: string;
  genero?: "hombre" | "mujer" | "niños";
  destacado?: boolean;
  promocionar?: boolean;
  promocionarTitulo?: string;
  promocionarDescripcion?: string;
  promocionarDescuento?: number;
  imagen?: string;
  imagenes?: string[];
  createdAt?: number | Date;
  fechaCreacion?: any;
  slug?: string;
  [key: string]: any;
}

/** Stock total: suma variantes si el producto tiene variaciones */
export function getStockTotal(producto: Producto): number {
  const variants = Array.isArray(producto.stockVariants)
    ? producto.stockVariants
    : [];
  if (producto.hasVariations || variants.length > 0) {
    return variants.reduce(
      (sum, v) => sum + Number(v?.cantidad || 0),
      0
    );
  }
  return Number(producto.stock ?? 0);
}

/** Visible en catálogo público (misma lógica que ProductoCard) */
export function productoTieneStockDisponible(producto: Producto): boolean {
  const variants = Array.isArray(producto.stockVariants)
    ? producto.stockVariants
    : [];
  if (producto.hasVariations || variants.length > 0) {
    return getStockTotal(producto) > 0;
  }
  if (typeof producto.stock !== "number") return true;
  return producto.stock > 0;
}

function filtrarProductosConStock(productos: Producto[], opts: { incluirSinStock?: boolean } = {}) {
  if (opts.incluirSinStock) return productos;
  return productos.filter(productoTieneStockDisponible);
}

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

// Obtener todos los productos (Server Component - usa admin SDK)
export async function obtenerProductosServer(opts = {}) {
  const limitValue = opts.limit || 100;
  const adminDb = admin.firestore();
  const snapshot = await adminDb.collection(COLLECTION).limit(limitValue).get();
  let productos = snapshot.docs.map(doc => {
    const data = doc.data();
    const producto = { id: doc.id, ...data };

    // Normalizar createdAt
    if (!producto.createdAt) {
      if (data.fechaCreacion && data.fechaCreacion._seconds) {
        producto.createdAt = data.fechaCreacion._seconds * 1000;
      } else if (data.fechaCreacion && typeof data.fechaCreacion === 'number') {
        producto.createdAt = data.fechaCreacion;
      } else {
        producto.createdAt = 0;
      }
    }

    // Normalizar todo el objeto para serialización
    return normalizeForSerialization(producto);
  });

  return filtrarProductosConStock(productos, opts);
}
