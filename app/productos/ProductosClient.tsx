"use client";

import BottomBarPublic from "../components/BottomBarPublic";
import ProductoCard from "../components/ProductoCard";
import { Loading3DIcon } from "../components/Loading3DIcon";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useMemo, useCallback, useRef } from "react";
import { obtenerProductos } from "../lib/productos-db";
import {
  obtenerCategorias,
  sameCategoryId,
  productMatchesCategoria,
  productMatchesSubcategoria,
  productMatchesSubsubcategoria,
} from "../lib/categorias-db";
import { useUser } from "../context/UserContext";

interface ProductosClientProps {
  initialProducts: any[];
  initialCategorias: any[];
  initialCategoryId: string;
  totalProducts: number;
}

export default function ProductosClient({
  initialProducts,
  initialCategorias,
  initialCategoryId,
  totalProducts,
}: ProductosClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [productos, setProductos] = useState<any[]>(initialProducts);
  const [loading, setLoading] = useState(false);
  const [categorias, setCategorias] = useState<any[]>(initialCategorias);
  const [filterCat, setFilterCat] = useState(initialCategoryId);
  const [filterSub, setFilterSub] = useState("");
  const [filterSubsub, setFilterSubsub] = useState("");
  const [search, setSearch] = useState("");
  const [precioMin, setPrecioMin] = useState("");
  const [precioMax, setPrecioMax] = useState("");
  const [orden, setOrden] = useState("price-high");
  const [filterGenero, setFilterGenero] = useState<"hombre" | "mujer" | "niños" | "">("");
  const [currentPage, setCurrentPage] = useState(1);
  const [productsPerPage, setProductsPerPage] = useState(10);
  const categoriesScrollRef = useRef<HTMLDivElement>(null);

  // Estado para el mapeo de nombres
  const [catMap, setCatMap] = useState<any>({});
  const [subcatMap, setSubcatMap] = useState<any>({});
  const [subsubcatMap, setSubsubcatMap] = useState<any>({});

  useEffect(() => {
    async function fetchCategorias() {
      const cats = await obtenerCategorias();
      const catObj: any = {};
      const subcatObj: any = {};
      const subsubcatObj: any = {};
      cats.forEach((cat: any) => {
        catObj[cat.id] = cat.nombre || cat.id;
        if (cat.subcategorias) {
          cat.subcategorias.forEach((sub: any) => {
            subcatObj[sub.id] = sub.nombre || sub.id;
            if (sub.subcategorias) {
              sub.subcategorias.forEach((subsub: any) => {
                subsubcatObj[subsub.id] = subsub.nombre || subsub.id;
              });
            }
          });
        }
      });
      setCatMap(catObj);
      setSubcatMap(subcatObj);
      setSubsubcatMap(subsubcatObj);
    }
    fetchCategorias();
  }, []);

  function getCategoryName(id: string) {
    return catMap[id] || id;
  }
  function getSubcategoryName(id: string) {
    return subcatMap[id] || id;
  }
  function getSubsubcategoryName(id: string) {
    return subsubcatMap[id] || id;
  }

  // Sincronizar con URL params
  useEffect(() => {
    const catFromUrl = searchParams?.get("cat") || "";
    const subcatFromUrl = searchParams?.get("subcat") || "";
    const subsubcatFromUrl = searchParams?.get("subsubcat") || "";
    const generoFromUrl = searchParams?.get("genero") || "" as "hombre" | "mujer" | "niños" | "";

    setFilterCat(catFromUrl);
    setFilterSub(subcatFromUrl);
    setFilterSubsub(subsubcatFromUrl);
    setFilterGenero(generoFromUrl);
  }, [searchParams]);

  // Cargar productos cuando cambian los filtros
  useEffect(() => {
    async function fetchProductos() {
      setLoading(true);
      try {
        const all = await obtenerProductos({ incluirSinStock: false });
        let prods = all;

        if (filterCat && categorias.length > 0) {
          prods = prods.filter((p) =>
            productMatchesCategoria(p, filterCat, categorias)
          );
          if (filterSub) {
            prods = prods.filter((p) =>
              productMatchesSubcategoria(p, filterCat, filterSub, categorias)
            );
          }
          if (filterSubsub) {
            prods = prods.filter((p) =>
              productMatchesSubsubcategoria(p, filterCat, filterSub, filterSubsub, categorias)
            );
          }
        }

        setProductos(prods || []);
      } catch {
        setProductos([]);
      } finally {
        setLoading(false);
      }
    }
    fetchProductos();
  }, [filterCat, filterSub, filterSubsub, categorias]);

  // Filtrado y orden
  const productosFiltrados = useMemo(() => {
    const minNum = precioMin ? parseFloat(precioMin) : null;
    const maxNum = precioMax ? parseFloat(precioMax) : null;

    const filtered = productos
      .filter((p: any) => {
        const texto = search.toLowerCase().trim();
        const matchTexto =
          !texto ||
          (p.nombre?.toLowerCase() || "").includes(texto) ||
          (p.descripcion?.toLowerCase() || "").includes(texto);

        const basePrice = Number(p.precio || 0);
        const matchMin = minNum === null || basePrice >= minNum;
        const matchMax = maxNum === null || basePrice <= maxNum;
        const matchGenero = !filterGenero || p.genero === filterGenero;

        return matchTexto && matchMin && matchMax && matchGenero;
      })
      .sort((a: any, b: any) => {
        const basePrice = (p: any) => Number(p.precio || 0);
        if (orden === "price-low") return basePrice(a) - basePrice(b);
        if (orden === "price-high") return basePrice(b) - basePrice(a);
        return (new Date(b.createdAt).getTime() || 0) - (new Date(a.createdAt).getTime() || 0);
      });
    return filtered;
  }, [productos, search, precioMin, precioMax, orden, filterGenero]);

  // Paginación
  const getProductsPerPage = () => {
    if (typeof window !== 'undefined') {
      if (window.innerWidth < 640) return 10;
      if (window.innerWidth >= 1024) return 15;
      if (window.innerWidth >= 768) return 9;
      if (window.innerWidth >= 640) return 6;
    }
    return 10;
  };

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    function handleResize() {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        setProductsPerPage(getProductsPerPage());
      }, 150);
    }
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => {
      clearTimeout(timeoutId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const totalPages = Math.ceil(productosFiltrados.length / productsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [productosFiltrados.length, filterCat, filterSub, filterSubsub, search]);

  const paginatedProducts = useMemo(() => {
    return productosFiltrados.slice((currentPage - 1) * productsPerPage, currentPage * productsPerPage);
  }, [productosFiltrados, currentPage, productsPerPage]);

  const selectCategoria = useCallback(
    (catId: string) => {
      setFilterCat(catId);
      setFilterSub("");
      setFilterSubsub("");
      const params = new URLSearchParams();
      if (catId) params.set("cat", catId);
      if (filterGenero) params.set("genero", filterGenero);
      const url = params.toString() ? `/productos?${params.toString()}` : "/productos";
      router.replace(url, { scroll: false });
    },
    [router, filterGenero]
  );

  const selectTodas = useCallback(() => {
    setFilterCat("");
    setFilterSub("");
    setFilterSubsub("");
    const params = new URLSearchParams();
    if (filterGenero) params.set("genero", filterGenero);
    const url = params.toString() ? `/productos?${params.toString()}` : "/productos";
    router.replace(url, { scroll: false });
  }, [router, filterGenero]);

  const inputCls =
    "px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-#e8c862 transition-all";
  const inputStyle = {
    borderColor: "var(--border)",
    background: "var(--bgSecondary)",
    color: "var(--text)"
  };

  return (
    <div className="min-h-screen flex flex-col transition-colors" style={{ background: "var(--bg)", color: "var(--text)" }}>
      <BottomBarPublic />

      <main className="max-w-350 mx-auto w-full px-3 sm:px-5 py-8 flex-1">
        {/* Cabecera */}
        {(filterCat || filterSub || filterSubsub) && (
          <div className="mb-4">
            <nav style={{ color: "var(--textSecondary)" }} className="flex items-center gap-1 text-xs mb-1 select-none">
              <span className="hover:underline cursor-pointer" onClick={selectTodas}>Categorías</span>
              {filterCat && (
                <>
                  <span className="mx-1">›</span>
                  <span className="hover:underline cursor-pointer" onClick={() => selectCategoria(filterCat)}>{getCategoryName(filterCat)}</span>
                </>
              )}
              {filterSub && (
                <>
                  <span className="mx-1">›</span>
                  <span className="hover:underline cursor-pointer" onClick={() => {
                    setFilterSubsub("");
                    const params = new URLSearchParams();
                    params.set("cat", filterCat);
                    params.set("subcat", filterSub);
                    if (filterGenero) params.set("genero", filterGenero);
                    router.replace(`/productos?${params.toString()}`, { scroll: false });
                  }}>{getSubcategoryName(filterSub)}</span>
                </>
              )}
              {filterSubsub && (
                <>
                  <span className="mx-1">›</span>
                  <span style={{ color: "var(--text)" }} className="font-semibold">{getSubsubcategoryName(filterSubsub)}</span>
                </>
              )}
            </nav>
            <h1 style={{ color: "var(--text)" }} className="text-xl sm:text-2xl font-bold leading-tight">
              {filterSubsub
                ? getSubsubcategoryName(filterSubsub)
                : filterSub
                  ? getSubcategoryName(filterSub)
                  : getCategoryName(filterCat)}
            </h1>
          </div>
        )}

        {/* Filtros horizontales */}
        <div style={{ background: "var(--cardBg)", borderColor: "var(--border)" }} className="border rounded-2xl px-4 py-3.5 mb-5 space-y-3 shadow-sm">
          <div className="flex flex-wrap gap-2 items-center">
            <div className="relative flex-1 min-w-40 max-w-[min(75vw,300px)] sm:max-w-sm">
              <span style={{ color: "var(--textSecondary)" }} className="material-icons-round absolute left-3 top-1/2 -translate-y-1/2 text-[17px] pointer-events-none">
                search
              </span>
              <input
                type="text"
                placeholder="Buscar productos..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={inputStyle}
                className={`${inputCls} w-full pl-9 pr-8`}
              />
              {search && (
                <button onClick={() => setSearch("")} style={{ color: "var(--textSecondary)" }} className="absolute right-2.5 top-1/2 -translate-y-1/2 hover:text-[var(--text)]">
                  <span className="material-icons-round text-[15px]">close</span>
                </button>
              )}
            </div>

            <select
              value={filterGenero}
              onChange={(e) => {
                const newGenero = e.target.value as "hombre" | "mujer" | "niños" | "";
                setFilterGenero(newGenero);
                const params = new URLSearchParams(searchParams?.toString() || "");
                if (newGenero) {
                  params.set("genero", newGenero);
                } else {
                  params.delete("genero");
                }
                router.replace(`/productos?${params.toString()}`, { scroll: false });
              }}
              style={inputStyle}
              className={`${inputCls} min-w-32`}
            >
              <option value="">Todos</option>
              <option value="hombre">Hombre</option>
              <option value="mujer">Mujer</option>
              <option value="niños">Niños</option>
            </select>
          </div>
        </div>

        {/* ── Categorías Filter - Scroll Horizontal ────────────── */}
        {categorias.length > 0 && (
          <div className="mb-6 overflow-x-auto pb-2" ref={categoriesScrollRef}>
            <div className="flex gap-2 min-w-max">
              <button
                type="button"
                onClick={selectTodas}
                style={{
                  background: !filterCat ? "var(--primary)" : "var(--cardBg)",
                  borderColor: !filterCat ? "var(--primary)" : "var(--border)",
                  color: !filterCat ? "var(--primaryForeground)" : "var(--text)"
                }}
                className={`px-4 py-2 rounded-full whitespace-nowrap font-medium text-sm transition-all ${
                  !filterCat ? "shadow-sm scale-105" : "hover:border-[var(--primary)] hover:shadow-sm"
                }`}
              >
                Todas
              </button>
              {categorias.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => selectCategoria(cat.id)}
                  style={{
                    background: sameCategoryId(filterCat, cat.id) ? "var(--primary)" : "var(--cardBg)",
                    borderColor: sameCategoryId(filterCat, cat.id) ? "var(--primary)" : "var(--border)",
                    color: sameCategoryId(filterCat, cat.id) ? "var(--primaryForeground)" : "var(--text)"
                  }}
                  className={`px-4 py-2 rounded-full whitespace-nowrap font-medium text-sm transition-all ${
                    sameCategoryId(filterCat, cat.id) ? "shadow-sm scale-105" : "hover:border-[var(--primary)] hover:shadow-sm"
                  }`}
                >
                  {cat.icono && <span className="mr-1">🏷️</span>}
                  {cat.nombre}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Grid de productos o Loading */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-32 transition-opacity duration-500">
            <Loading3DIcon />
            <p className="text-xs text-slate-400 dark:text-white/20 mt-6 font-medium tracking-widest uppercase">Cargando catálogo</p>
          </div>
        ) : productosFiltrados.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
            <div style={{ background: "var(--bgSecondary)" }} className="w-16 h-16 rounded-2xl flex items-center justify-center">
              <span style={{ color: "var(--textSecondary)" }} className="material-icons-round text-3xl">search_off</span>
            </div>
            <div>
              <h3 style={{ color: "var(--text)" }} className="text-lg font-semibold">No se encontraron productos</h3>
              <p style={{ color: "var(--textSecondary)" }} className="text-sm mt-1">Intenta con otros filtros o términos de búsqueda</p>
            </div>
          </div>
        ) : (
          <>
            <div className={`grid grid-cols-2 gap-2 lg:grid-cols-5 animate-in fade-in duration-700`}>
              {paginatedProducts.map((p: any) => (
                <ProductoCard
                  key={p.id}
                  producto={p}
                  showFav={true}
                  isCompact={false}
                />
              ))}
            </div>

            {/* Paginación */}
            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-2 mt-8">
                <button
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 rounded-lg border border-[var(--border)] disabled:opacity-50"
                >
                  Anterior
                </button>
                <span className="text-sm" style={{ color: "var(--textSecondary)" }}>
                  Página {currentPage} de {totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 rounded-lg border border-[var(--border)] disabled:opacity-50"
                >
                  Siguiente
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
