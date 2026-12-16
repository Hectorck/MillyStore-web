"use client";

import BottomBarPublic from "../components/BottomBarPublic";
import ProductoCard from "../components/ProductoCard";
import { Loading3DIcon } from "../components/Loading3DIcon";
import { useState, useMemo } from "react";
import { useUser } from "../context/UserContext";

interface OfertasClientProps {
  initialProducts: any[];
  totalProducts: number;
}

export default function OfertasClient({
  initialProducts,
  totalProducts,
}: OfertasClientProps) {
  const [productos, setProductos] = useState<any[]>(initialProducts);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [precioMin, setPrecioMin] = useState("");
  const [precioMax, setPrecioMax] = useState("");
  const [orden, setOrden] = useState("price-high");
  const [currentPage, setCurrentPage] = useState(1);
  const [productsPerPage, setProductsPerPage] = useState(12);
  const { user } = useUser();

  const isAdmin = user?.role === "admin";

  // Filtrar y ordenar productos
  const filteredProducts = useMemo(() => {
    let filtered = [...productos];

    // Filtro de búsqueda
    if (search.trim()) {
      const searchLower = search.toLowerCase();
      filtered = filtered.filter((p) =>
        p.nombre?.toLowerCase().includes(searchLower) ||
        p.descripcion?.toLowerCase().includes(searchLower) ||
        p.marca?.toLowerCase().includes(searchLower) ||
        p.sku?.toLowerCase().includes(searchLower)
      );
    }

    // Filtro de precio
    if (precioMin) {
      filtered = filtered.filter((p) => {
        const precio = p.precioPromocional ? parseFloat(p.precioPromocional) : (p.precio || 0);
        return precio >= parseFloat(precioMin);
      });
    }
    if (precioMax) {
      filtered = filtered.filter((p) => {
        const precio = p.precioPromocional ? parseFloat(p.precioPromocional) : (p.precio || 0);
        return precio <= parseFloat(precioMax);
      });
    }

    // Ordenamiento
    switch (orden) {
      case "price-low":
        filtered.sort((a, b) => {
          const priceA = a.precioPromocional ? parseFloat(a.precioPromocional) : (a.precio || 0);
          const priceB = b.precioPromocional ? parseFloat(b.precioPromocional) : (b.precio || 0);
          return priceA - priceB;
        });
        break;
      case "price-high":
        filtered.sort((a, b) => {
          const priceA = a.precioPromocional ? parseFloat(a.precioPromocional) : (a.precio || 0);
          const priceB = b.precioPromocional ? parseFloat(b.precioPromocional) : (b.precio || 0);
          return priceB - priceA;
        });
        break;
      case "newest":
        filtered.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        break;
      case "name-asc":
        filtered.sort((a, b) => (a.nombre || "").localeCompare(b.nombre || ""));
        break;
    }

    return filtered;
  }, [productos, search, precioMin, precioMax, orden]);

  // Paginación
  const totalPages = Math.ceil(filteredProducts.length / productsPerPage);
  const startIndex = (currentPage - 1) * productsPerPage;
  const endIndex = startIndex + productsPerPage;
  const currentProducts = filteredProducts.slice(startIndex, endIndex);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <div className="min-h-screen pb-24" style={{ background: "var(--bg)", color: "var(--text)" }}>
        {/* Header */}
        <div className="px-4 py-6 md:px-6 md:py-8">
          <div className="max-w-7xl mx-auto">
            <h1 className="text-3xl md:text-4xl font-bold mb-2">
              Ofertas Especiales
            </h1>
            <p className="text-sm md:text-base" style={{ color: "var(--textSecondary)" }}>
              Descubre nuestros productos con descuentos exclusivos
            </p>
          </div>
        </div>

        {/* Filtros */}
        <div className="px-4 pb-4 md:px-6 md:pb-6">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row gap-4 p-4 rounded-2xl border" style={{ background: "var(--card)", borderColor: "var(--border)" }}>
              {/* Búsqueda */}
              <div className="flex-1">
                <input
                  type="text"
                  placeholder="Buscar ofertas..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl border text-sm"
                  style={{ background: "var(--bg)", borderColor: "var(--border)", color: "var(--text)" }}
                />
              </div>

              {/* Precio */}
              <div className="flex gap-2">
                <input
                  type="number"
                  placeholder="Min $"
                  value={precioMin}
                  onChange={(e) => setPrecioMin(e.target.value)}
                  className="w-24 px-3 py-2 rounded-xl border text-sm"
                  style={{ background: "var(--bg)", borderColor: "var(--border)", color: "var(--text)" }}
                />
                <input
                  type="number"
                  placeholder="Max $"
                  value={precioMax}
                  onChange={(e) => setPrecioMax(e.target.value)}
                  className="w-24 px-3 py-2 rounded-xl border text-sm"
                  style={{ background: "var(--bg)", borderColor: "var(--border)", color: "var(--text)" }}
                />
              </div>

              {/* Ordenar */}
              <select
                value={orden}
                onChange={(e) => setOrden(e.target.value)}
                className="px-4 py-2 rounded-xl border text-sm"
                style={{ background: "var(--bg)", borderColor: "var(--border)", color: "var(--text)" }}
              >
                <option value="price-high">Precio: Mayor a menor</option>
                <option value="price-low">Precio: Menor a mayor</option>
                <option value="newest">Más recientes</option>
                <option value="name-asc">Nombre A-Z</option>
              </select>
            </div>
          </div>
        </div>

        {/* Resultados */}
        <div className="px-4 md:px-6">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm" style={{ color: "var(--textSecondary)" }}>
                {filteredProducts.length} {filteredProducts.length === 1 ? "oferta encontrada" : "ofertas encontradas"}
              </p>
            </div>

            {loading ? (
              <div className="flex justify-center py-12">
                <Loading3DIcon />
              </div>
            ) : currentProducts.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-lg" style={{ color: "var(--textSecondary)" }}>
                  No hay ofertas disponibles en este momento.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                  {currentProducts.map((producto) => {
                    let href = producto.slug ? `/${producto.slug}` : `/product-detail?id=${producto.id}`;
                    if (isAdmin) href = `/admin/product-detail?id=${producto.id}`;
                    return (
                      <ProductoCard
                        key={producto.id}
                        producto={producto}
                        href={href}
                      />
                    );
                  })}
                </div>

                {/* Paginación */}
                {totalPages > 1 && (
                  <div className="flex justify-center items-center gap-2 mt-8">
                    <button
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage === 1}
                      className="px-4 py-2 rounded-xl text-sm disabled:opacity-50"
                      style={{ background: "var(--card)", borderColor: "var(--border)", color: "var(--text)" }}
                    >
                      Anterior
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                      <button
                        key={page}
                        onClick={() => handlePageChange(page)}
                        className={`px-4 py-2 rounded-xl text-sm ${
                          currentPage === page
                            ? "text-white"
                            : ""
                        }`}
                        style={{
                          background: currentPage === page ? "var(--accent)" : "var(--card)",
                          borderColor: "var(--border)",
                          color: currentPage === page ? "white" : "var(--text)",
                        }}
                      >
                        {page}
                      </button>
                    ))}
                    <button
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      className="px-4 py-2 rounded-xl text-sm disabled:opacity-50"
                      style={{ background: "var(--card)", borderColor: "var(--border)", color: "var(--text)" }}
                    >
                      Siguiente
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
      {!isAdmin && <BottomBarPublic />}
    </>
  );
}
