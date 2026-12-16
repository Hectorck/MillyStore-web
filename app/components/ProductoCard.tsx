"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { useUser } from "../context/UserContext";
import { useRouter } from "next/navigation";
import { useTracking } from "../lib/useAnalytics";
import { getCatalogPricing } from "../lib/pricing";
import { themeManager } from "./themeManager";

const ProductoCard = React.memo(function ProductoCard({
  producto,
  onClick,
  showFav = false,
  isCompact = true,
  index = 0,
}: {
  producto?: any;
  onClick?: any;
  showFav?: boolean;
  index?: number;
  isCompact?: boolean;
} = {}): JSX.Element | null {
  if (!producto || !producto.id) return null;

  const cardRef = React.useRef<HTMLDivElement>(null);
  const [isLight, setIsLight] = React.useState(false);

  React.useEffect(() => {
    const checkTheme = () => {
      const currentTheme = themeManager.getTheme();
      const light = currentTheme === 'light';
      setIsLight(light);
    };

    checkTheme();
    const handler = () => checkTheme();
    window.addEventListener('theme-changed', handler);
    return () => window.removeEventListener('theme-changed', handler);
  }, []);

  const { isLogged, isAdmin, favoritos, addFavorito, removeFavorito } = useUser();
  const router = useRouter();
  const { trackProductClick } = useTracking();
  const primeraImagenTieneWatermark = Boolean(producto.imagenesWatermark?.[0]);
  const isFav = favoritos?.some((p) => p.id === producto.id);


  const isVisualOnlyProduct =
  producto.categoria === "1785564342207";

  const hasVariations =
    producto?.hasVariations || producto?.isCamiseta || false;
  const stockVariantsRaw = producto?.stockVariants || [];
  const stockVariants = Array.isArray(stockVariantsRaw) 
    ? stockVariantsRaw 
    : Object.values(stockVariantsRaw || {}).filter((v: any) => v && typeof v === 'object');

  const totalStock = hasVariations
    ? stockVariants.reduce((sum: number, v: any) => sum + (v?.cantidad || 0), 0) || 0
    : producto?.stock || 0;
  const sinStock = totalStock === 0;

  const { discount, hasDiscount, fakeOldPrice, finalPrice } =
    getCatalogPricing(producto);

  const getDetailUrl = () => {
    // Use SKU if available, otherwise fallback to slug or ID
    const sku = producto.sku;
    const slug = producto.slug;

    let detailUrl = sku ? `/product-detail?sku=${sku}` : slug ? `/${slug}` : `/product-detail?id=${producto.id}`;
    try {
      if (typeof window !== "undefined" && window.location.pathname.startsWith("/admin")) {
        detailUrl = `/admin/product-detail?id=${producto.id}`;
      } else {
        if (isAdmin) detailUrl = `/admin/product-detail?id=${producto.id}`;
      }
    } catch {
      if (isAdmin) detailUrl = `/admin/product-detail?id=${producto.id}`;
    }
    return detailUrl;
  };

  const detailUrl = getDetailUrl();

  const goToDetail = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    trackProductClick().catch(console.error);
    router.push(detailUrl);
  };

  const handleFav = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    isFav ? removeFavorito(producto.id) : addFavorito(producto);
  };

  return (
    <>
      <Link
        href={detailUrl}
        className="pc-link"
        style={{
          opacity: 0,
          animation: "pc-fadeIn 0.3s ease forwards",
          animationDelay: `${Math.min(index * 50, 300)}ms`,
        }}
      >
        <div 
          ref={cardRef}
          className="pc-card" 
          onClick={onClick || goToDetail}
        >
          {/* ── IMAGEN ── */}
          <div className="pc-img-wrap">
            {/* Imagen del producto */}
            {producto.imagenes && producto.imagenes.length > 0 && (
              <img
                src={producto.imagenes[0]}
                alt={producto.nombre}
                loading="lazy"
              />
            )}

            {/* Badge descuento */}
            {hasDiscount && (
              <div className="pc-badge-discount">-{discount}%</div>
            )}

            {/* Sin stock */}
            {sinStock && (
              <div className="pc-no-stock">
                <span>Sin stock</span>
              </div>
            )}

            {/* Favorito */}
            {isLogged && showFav && (
              <button
                onClick={handleFav}
                className={`pc-fav${isFav ? " is-fav" : ""}`}
                title={isFav ? "Quitar de favoritos" : "Añadir a favoritos"}
              >
                <span className="material-icons-round" style={{ fontSize: 15 }}>
                  {isFav ? "favorite" : "favorite_border"}
                </span>
              </button>
            )}
          </div>

          {/* ── INFO ── */}
          <div className="pc-info">
            <span className="pc-name">{producto.nombre}</span>

            {!isVisualOnlyProduct && (
              <div className="pc-prices">
                {hasDiscount && (
                  <span className="pc-price-old">
                    ${fakeOldPrice.toFixed(2)}
                  </span>
                )}

                <span className="pc-price-final">
                  ${finalPrice.toFixed(2)}{" "}
                  <span className="pc-price-currency">USD</span>
                </span>
              </div>
            )}
          </div>
        </div>
      </Link>
    </>
  );
});

export default ProductoCard;