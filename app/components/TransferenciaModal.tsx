"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { getSnapshotPricing } from "../lib/pricing";
import { trackPurchase, trackPurchaseGA } from "../lib/analytics-db";

interface TransferenciaModalProps {
  carrito: any[];
  subtotal: number;
  total: number;
  onClose: () => void;
  cuentasBancarias: any[];
  atributos: any[];
  getVariationText: (p: any) => string;
  onOrdenCreada: () => void;
  clearCarrito: () => void;
}

type Region = "Costa" | "Sierra" | "Oriente";

interface Ciudad {
  id: string;
  nombre: string;
  precio: number;
  region: Region;
}

const REGIONES: { id: Region; icon: string }[] = [
  { id: "Costa", icon: "beach_access" },
  { id: "Sierra", icon: "landscape" },
  { id: "Oriente", icon: "forest" },
];

const CIUDADES: Ciudad[] = [
  { id: "loja", nombre: "Loja", precio: 5.5, region: "Sierra" },
  { id: "azuay", nombre: "Azuay", precio: 6.5, region: "Sierra" },
  { id: "bolivar", nombre: "Bolívar", precio: 7, region: "Sierra" },
  { id: "canar", nombre: "Cañar", precio: 6.5, region: "Sierra" },
  { id: "carchi", nombre: "Carchi", precio: 7.5, region: "Sierra" },
  { id: "chimborazo", nombre: "Chimborazo", precio: 7, region: "Sierra" },
  { id: "cotopaxi", nombre: "Cotopaxi", precio: 7, region: "Sierra" },
  { id: "eloro", nombre: "El Oro", precio: 6.5, region: "Costa" },
  { id: "esmeraldas", nombre: "Esmeraldas", precio: 7.5, region: "Costa" },
  { id: "guayas", nombre: "Guayas", precio: 6, region: "Costa" },
  { id: "imbabura", nombre: "Imbabura", precio: 7.5, region: "Sierra" },
  { id: "losrios", nombre: "Los Ríos", precio: 7, region: "Costa" },
  { id: "manabi", nombre: "Manabí", precio: 7, region: "Costa" },
  { id: "moronasantiago", nombre: "Morona Santiago", precio: 7.5, region: "Oriente" },
  { id: "napo", nombre: "Napo", precio: 7.5, region: "Oriente" },
  { id: "orellana", nombre: "Orellana", precio: 7.5, region: "Oriente" },
  { id: "pastaza", nombre: "Pastaza", precio: 7.5, region: "Oriente" },
  { id: "pichincha", nombre: "Pichincha", precio: 7, region: "Sierra" },
  { id: "santaelena", nombre: "Santa Elena", precio: 7, region: "Costa" },
  { id: "santodomingodelostsachilas", nombre: "Santo Domingo de los Tsáchilas", precio: 7, region: "Costa" },
  { id: "sucumbios", nombre: "Sucumbíos", precio: 7.5, region: "Oriente" },
  { id: "tungurahua", nombre: "Tungurahua", precio: 7, region: "Sierra" },
  { id: "zamora-chinchipe", nombre: "Zamora-Chinchipe", precio: 6.5, region: "Oriente" },
];

const money = (n: number) => `$${n.toFixed(2)}`;

const normalizar = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const resaltar = (nombre: string, q: string) => {
  if (!q) return nombre;
  const i = normalizar(nombre).indexOf(q);
  if (i < 0) return nombre;
  return (
    <>
      {nombre.slice(0, i)}
      <mark className="bg-transparent font-bold text-purple-700 underline decoration-purple-400/60 underline-offset-2 dark:text-purple-300">
        {nombre.slice(i, i + q.length)}
      </mark>
      {nombre.slice(i + q.length)}
    </>
  );
};

const inputCls =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-base text-slate-800 placeholder:text-slate-400 transition-shadow focus:border-purple-500 focus:outline-none focus:ring-4 focus:ring-purple-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 sm:text-sm";

const labelCls =
  "mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300";

const ESTILOS = `
@keyframes tm-sheet-in { from { transform: translateY(100%); } to { transform: translateY(0); } }
@keyframes tm-pop-in { from { opacity: 0; transform: translateY(-6px) scale(.98); } to { opacity: 1; transform: none; } }
@keyframes tm-fade-in { from { opacity: 0; } to { opacity: 1; } }
.tm-panel { animation: tm-sheet-in .3s cubic-bezier(.32,.72,0,1); }
.tm-sheet { animation: tm-sheet-in .28s cubic-bezier(.32,.72,0,1); }
.tm-pop { animation: tm-pop-in .14s ease-out; }
.tm-fade { animation: tm-fade-in .2s ease-out; }
@media (min-width: 640px) { .tm-panel { animation: tm-pop-in .18s ease-out; } }
@media (prefers-reduced-motion: reduce) { .tm-panel, .tm-sheet, .tm-pop, .tm-fade { animation: none; } }
`;

/* ------------------------------------------------------------------ */
/* Selector de provincia: bottom-sheet en móvil, popover en laptop     */
/* ------------------------------------------------------------------ */

interface CitySelectProps {
  value: string;
  onChange: (id: string) => void;
  ciudades: Ciudad[];
}

function CitySelect({ value, onChange, ciudades }: CitySelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [isDesktop, setIsDesktop] = useState(false);
  const [pos, setPos] = useState<{
    left: number;
    width: number;
    top?: number;
    bottom?: number;
    maxH: number;
  } | null>(null);

  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const tecladoRef = useRef(false);
  const centrarRef = useRef(false);

  const seleccionada = ciudades.find((c) => c.id === value);
  const q = normalizar(query.trim());

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 640px)");
    const actualizar = () => setIsDesktop(mq.matches);
    actualizar();
    mq.addEventListener("change", actualizar);
    return () => mq.removeEventListener("change", actualizar);
  }, []);

  const grupos = useMemo(
    () =>
      REGIONES.map((r) => ({
        ...r,
        items: ciudades.filter(
          (c) => c.region === r.id && (!q || normalizar(c.nombre).includes(q))
        ),
      })).filter((g) => g.items.length > 0),
    [ciudades, q]
  );

  const plano = useMemo(() => grupos.flatMap((g) => g.items), [grupos]);
  const indices = useMemo(
    () => new Map(plano.map((c, i) => [c.id, i])),
    [plano]
  );

  const mostrar = (idx: number, centrar = false) => {
    const list = listRef.current;
    const el = list?.querySelector<HTMLElement>(`[data-index="${idx}"]`);
    if (!list || !el) return;
    const HEADER = 36; // alto del encabezado sticky de cada región
    if (centrar) {
      list.scrollTop = el.offsetTop - list.clientHeight / 2 + el.clientHeight / 2;
      return;
    }
    const top = el.offsetTop;
    const bottom = top + el.offsetHeight;
    if (top < list.scrollTop + HEADER) list.scrollTop = top - HEADER;
    else if (bottom > list.scrollTop + list.clientHeight)
      list.scrollTop = bottom - list.clientHeight;
  };

  const calcularPos = () => {
    const r = triggerRef.current?.getBoundingClientRect();
    if (!r) return;
    const abajo = window.innerHeight - r.bottom - 16;
    const arriba = r.top - 16;
    const haciaArriba = abajo < 340 && arriba > abajo;
    setPos({
      left: r.left,
      width: r.width,
      top: haciaArriba ? undefined : r.bottom + 8,
      bottom: haciaArriba ? window.innerHeight - r.top + 8 : undefined,
      maxH: Math.max(260, Math.min(400, haciaArriba ? arriba : abajo)),
    });
  };

  const abrir = () => {
    if (isDesktop) calcularPos();
    const todos = REGIONES.flatMap((r) => ciudades.filter((c) => c.region === r.id));
    const idx = todos.findIndex((c) => c.id === value);
    setQuery("");
    setActive(idx >= 0 ? idx : 0);
    centrarRef.current = idx >= 0;
    setOpen(true);
  };

  const cerrar = (devolverFoco = false) => {
    setOpen(false);
    if (devolverFoco) triggerRef.current?.focus({ preventScroll: true });
  };

  const elegir = (id: string) => {
    onChange(id);
    cerrar(true);
  };

  // Al abrir: foco en búsqueda (solo laptop) y scroll hasta la opción activa
  useEffect(() => {
    if (!open) return;
    mostrar(active, centrarRef.current);
    centrarRef.current = false;
    tecladoRef.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, active]);

  useEffect(() => {
    if (open && isDesktop) searchRef.current?.focus({ preventScroll: true });
  }, [open, isDesktop]);

  // Cerrar al hacer click fuera / scroll / resize (laptop)
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) cerrar(false);
    };
    const onScroll = (e: Event) => {
      if (isDesktop && !panelRef.current?.contains(e.target as Node)) cerrar(false);
    };
    const onResize = () => {
      if (isDesktop) cerrar(false);
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isDesktop]);

  const onSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      tecladoRef.current = true;
      setActive((i) => Math.min(i + 1, Math.max(plano.length - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      tecladoRef.current = true;
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const c = plano[active];
      if (c) elegir(c.id);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      cerrar(true);
    } else if (e.key === "Tab") {
      cerrar(false);
    }
  };

  const onTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowDown" && !open) {
      e.preventDefault();
      abrir();
    }
  };

  const panelClase = isDesktop
    ? "tm-pop fixed z-[70] flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/20 dark:border-slate-700 dark:bg-slate-900"
    : "tm-sheet fixed inset-x-0 bottom-0 z-[70] flex h-[78dvh] flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-slate-900";

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => (open ? cerrar(false) : abrir())}
        onKeyDown={onTriggerKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`flex w-full items-center gap-3 rounded-xl border bg-white px-3.5 py-3 text-left transition-shadow focus:outline-none focus-visible:ring-4 focus-visible:ring-purple-500/20 dark:bg-slate-800 ${
          open
            ? "border-purple-500 ring-4 ring-purple-500/15"
            : "border-slate-300 hover:border-slate-400 dark:border-slate-700 dark:hover:border-slate-600"
        }`}
      >
        <span
          className={`material-icons-round text-xl ${
            seleccionada ? "text-purple-600 dark:text-purple-400" : "text-slate-400"
          }`}
        >
          location_on
        </span>
        <span className="min-w-0 flex-1">
          {seleccionada ? (
            <>
              <span className="block truncate text-base font-medium text-slate-800 dark:text-slate-100 sm:text-sm">
                {seleccionada.nombre}
              </span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                Región {seleccionada.region}
              </span>
            </>
          ) : (
            <span className="block text-base text-slate-400 sm:text-sm">
              Selecciona una provincia
            </span>
          )}
        </span>
        {seleccionada && (
          <span className="rounded-full bg-purple-100 px-2.5 py-1 text-xs font-semibold tabular-nums text-purple-700 dark:bg-purple-500/20 dark:text-purple-300">
            {money(seleccionada.precio)}
          </span>
        )}
        <span
          className={`material-icons-round text-slate-400 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        >
          expand_more
        </span>
      </button>

      {open && (
        <>
          {/* Fondo oscuro solo en móvil */}
          <div
            className="tm-fade fixed inset-0 z-[60] bg-slate-950/50 sm:hidden"
            onClick={() => cerrar(false)}
            aria-hidden="true"
          />

          <div
            ref={panelRef}
            className={panelClase}
            style={
              isDesktop && pos
                ? {
                    left: pos.left,
                    width: pos.width,
                    top: pos.top,
                    bottom: pos.bottom,
                    maxHeight: pos.maxH,
                  }
                : undefined
            }
          >
            {/* Encabezado solo en móvil */}
            {!isDesktop && (
              <div className="shrink-0">
                <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
                <div className="flex items-center justify-between px-4 pb-1 pt-3">
                  <div>
                    <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                      Provincia de envío
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      El costo de envío se suma al total
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => cerrar(false)}
                    aria-label="Cerrar"
                    className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <span className="material-icons-round">close</span>
                  </button>
                </div>
              </div>
            )}

            {/* Buscador */}
            <div className="shrink-0 border-b border-slate-100 px-3 pb-3 pt-3 dark:border-slate-800 sm:px-3">
              <div className="relative">
                <span className="material-icons-round pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xl text-slate-400">
                  search
                </span>
                <input
                  ref={searchRef}
                  type="text"
                  role="combobox"
                  aria-expanded="true"
                  aria-autocomplete="list"
                  autoComplete="off"
                  enterKeyHint="done"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActive(0);
                    if (listRef.current) listRef.current.scrollTop = 0;
                  }}
                  onKeyDown={onSearchKeyDown}
                  placeholder="Buscar provincia"
                  className="w-full rounded-xl bg-slate-100 py-2.5 pl-10 pr-10 text-base text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-purple-500/20 dark:bg-slate-800 dark:text-slate-100 sm:text-sm"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setActive(0);
                      searchRef.current?.focus({ preventScroll: true });
                    }}
                    aria-label="Borrar búsqueda"
                    className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                  >
                    <span className="material-icons-round text-lg">close</span>
                  </button>
                )}
              </div>
            </div>

            {/* Lista */}
            <div
              ref={listRef}
              role="listbox"
              aria-label="Provincias de envío"
              className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[max(0.5rem,env(safe-area-inset-bottom))]"
            >
              {grupos.length === 0 ? (
                <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
                  <span className="material-icons-round text-4xl text-slate-300 dark:text-slate-600">
                    search_off
                  </span>
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    No encontramos “{query.trim()}”
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Revisa la ortografía o prueba con otro nombre.
                  </p>
                </div>
              ) : (
                grupos.map((g) => (
                  <div key={g.id} role="group" aria-label={g.id}>
                    <div className="sticky top-0 z-10 flex h-9 items-center gap-2 bg-slate-50/95 px-4 text-xs font-semibold text-slate-500 backdrop-blur dark:bg-slate-900/95 dark:text-slate-400">
                      <span className="material-icons-round text-base">{g.icon}</span>
                      {g.id}
                      <span className="ml-auto font-normal tabular-nums">
                        {g.items.length}
                      </span>
                    </div>
                    {g.items.map((c) => {
                      const i = indices.get(c.id) ?? 0;
                      const sel = c.id === value;
                      const activa = i === active;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          role="option"
                          aria-selected={sel}
                          data-index={i}
                          onClick={() => elegir(c.id)}
                          onMouseMove={() => {
                            if (!activa) setActive(i);
                          }}
                          className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors sm:py-2.5 ${
                            sel
                              ? "bg-purple-50 dark:bg-purple-500/10"
                              : activa
                              ? "bg-slate-100 dark:bg-slate-800"
                              : ""
                          }`}
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                              sel
                                ? "border-purple-600 bg-purple-600 text-white"
                                : "border-slate-300 dark:border-slate-600"
                            }`}
                          >
                            {sel && (
                              <span className="material-icons-round text-[14px] leading-none">
                                check
                              </span>
                            )}
                          </span>
                          <span
                            className={`min-w-0 flex-1 truncate text-base sm:text-sm ${
                              sel
                                ? "font-semibold text-purple-800 dark:text-purple-200"
                                : "text-slate-700 dark:text-slate-200"
                            }`}
                          >
                            {resaltar(c.nombre, q)}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-1 text-sm font-semibold tabular-nums sm:text-xs ${
                              sel
                                ? "bg-purple-600 text-white"
                                : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                            }`}
                          >
                            {money(c.precio)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Título de sección                                                   */
/* ------------------------------------------------------------------ */

function SectionTitle({
  n,
  title,
  hint,
}: {
  n: number;
  title: string;
  hint?: string;
}) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-purple-600 text-sm font-bold text-white">
        {n}
      </span>
      <div className="min-w-0">
        <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100 sm:text-lg">
          {title}
        </h3>
        {hint && (
          <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Modal                                                               */
/* ------------------------------------------------------------------ */

export default function TransferenciaModal({
  carrito,
  subtotal,
  total,
  onClose,
  cuentasBancarias,
  getVariationText,
  onOrdenCreada,
  clearCarrito,
}: TransferenciaModalProps) {
  const [formData, setFormData] = useState({
    nombre: "",
    cedulaRuc: "",
    telefono: "",
    email: "",
    ciudad: "",
    zona: "",
    direccion: "",
    cuentaBancariaId: "",
  });
  const [evidenciaFile, setEvidenciaFile] = useState<File | null>(null);
  const [evidenciaPreview, setEvidenciaPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resumenAbierto, setResumenAbierto] = useState(false);
  const [arrastrando, setArrastrando] = useState(false);
  const [copiado, setCopiado] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const ciudadSeleccionada = formData.ciudad
    ? CIUDADES.find((c) => c.id === formData.ciudad)
    : undefined;
  const costoEnvio = ciudadSeleccionada?.precio || 0;
  const totalConEnvio = total + costoEnvio;
  const numProductos = carrito.reduce((acc, p) => acc + (p.cantidad || 1), 0);
  const cuentaSeleccionada = cuentasBancarias.find(
    (c) => c.id === formData.cuentaBancariaId
  );

  // Bloquear el scroll de la página mientras el modal está abierto
  useEffect(() => {
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previo;
    };
  }, []);

  const procesarArchivo = (file?: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("El comprobante debe ser una imagen (JPG, PNG, etc.)");
      return;
    }
    setError("");
    setEvidenciaFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setEvidenciaPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    procesarArchivo(e.target.files?.[0]);
  };

  const quitarEvidencia = () => {
    setEvidenciaFile(null);
    setEvidenciaPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const copiar = async (texto: string, key: string) => {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(key);
      setTimeout(() => setCopiado(null), 1800);
    } catch {
      // Si el navegador bloquea el portapapeles no pasa nada
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // Validaciones
    if (!formData.nombre.trim()) {
      setError("El nombre es requerido");
      return;
    }
    if (!formData.cedulaRuc.trim()) {
      setError("La cédula/RUC es requerida");
      return;
    }
    const cedulaRucDigits = formData.cedulaRuc.replace(/\D/g, "");
    if (cedulaRucDigits.length !== 10 && cedulaRucDigits.length !== 13) {
      setError("La cédula debe tener 10 dígitos o el RUC 13 dígitos");
      return;
    }
    if (!formData.telefono.trim()) {
      setError("El teléfono es requerido");
      return;
    }
    if (!formData.email.trim()) {
      setError("El correo electrónico es requerido");
      return;
    }
    if (!formData.ciudad) {
      setError("Selecciona una provincia de envío");
      return;
    }
    if (!formData.zona.trim()) {
      setError("La ciudad es requerida");
      return;
    }
    if (!formData.direccion.trim()) {
      setError("La dirección es requerida");
      return;
    }
    if (!formData.cuentaBancariaId) {
      setError("Selecciona una cuenta bancaria");
      return;
    }
    if (!evidenciaFile) {
      setError("Debes adjuntar la evidencia de la transferencia");
      return;
    }

    setLoading(true);

    try {
      // Subir evidencia
      const formDataUpload = new FormData();
      formDataUpload.append("file", evidenciaFile);

      const uploadRes = await fetch("/api/upload/transferencia-evidencia", {
        method: "POST",
        body: formDataUpload,
      });

      if (!uploadRes.ok) {
        const errorData = await uploadRes.json();
        console.error("Error al subir evidencia:", errorData);
        throw new Error(errorData.error || "Error al subir la evidencia");
      }

      const uploadData = await uploadRes.json();
      const evidenciaUrl = uploadData.url;

      // Crear orden
      const ordenPayload = {
        productos: carrito.map((p) => ({
          id: p.id,
          cantidad: p.cantidad || 1,
          selectedTalla: p.selectedTalla,
          selectedColor: p.selectedColor,
          selectedVariations: p.selectedVariations,
          variationAttributeIds: p.variationAttributeIds,
          selectedVariationsConNombres: p.selectedVariationsConNombres,
          personalizacionValues: p.personalizacionValues,
          personalizacionValuesConNombres: p.personalizacionValuesConNombres,
        })),
        metodoPago: "transferencia",
        datosCliente: {
          nombre: formData.nombre,
          cedulaRuc: formData.cedulaRuc,
          telefono: formData.telefono,
          email: formData.email,
        },
        datosEnvio: {
          ciudad: formData.ciudad,
          nombreCiudad: CIUDADES.find((c) => c.id === formData.ciudad)?.nombre,
          zona: formData.zona,
          direccion: formData.direccion,
          costoEnvio,
        },
        cuentaBancariaId: formData.cuentaBancariaId,
        evidenciaTransferencia: evidenciaUrl,
        total: totalConEnvio,
        estado: "pendiente_pago",
      };

      const ordenRes = await fetch("/api/ordenes/transferencia", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(ordenPayload),
      });

      if (!ordenRes.ok) {
        const errorData = await ordenRes.json();
        throw new Error(errorData.error || "Error al crear la orden");
      }

      const ordenData = await ordenRes.json();

      // Track purchase analytics for transferencia
      try {
        await trackPurchase("transferencia");
      } catch (analyticsError) {
        console.error(
          "[TransferenciaModal] Error tracking transferencia purchase analytics:",
          analyticsError
        );
        // No fallar el proceso si falla el tracking
      }

      // Track purchase event in Google Analytics
      try {
        trackPurchaseGA("transferencia", carrito, totalConEnvio);
      } catch (gaError) {
        console.error(
          "[TransferenciaModal] Error tracking transferencia purchase in GA:",
          gaError
        );
        // No fallar el proceso si falla el tracking de GA
      }

      alert(
        "✅ Orden creada exitosamente. Hemos enviado un correo con los detalles de tu compra."
      );
      clearCarrito();
      onOrdenCreada();
    } catch (err: any) {
      console.error("Error:", err);
      setError(err.message || "Error al procesar la orden");
    } finally {
      setLoading(false);
    }
  };

  const calcularPrecioData = (p: any) => {
    const { basePrice, discount, hasDiscount, fakeOldPrice, finalPrice } =
      getSnapshotPricing(p);
    return { basePrice, discount, hasDiscount, fakeOldPrice, finalPrice };
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-sm sm:items-center sm:p-4">
      <style>{ESTILOS}</style>

      <div className="tm-panel flex max-h-[96dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-slate-900 sm:max-h-[92vh] sm:max-w-5xl sm:rounded-3xl">
        {/* Encabezado */}
        <div className="shrink-0 border-b border-slate-200 px-4 py-3.5 dark:border-slate-800 sm:px-6 sm:py-4">
          <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700 sm:hidden" />
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-purple-600 dark:bg-purple-500/20 dark:text-purple-300">
                <span className="material-icons-round">account_balance</span>
              </span>
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 sm:text-xl">
                  Pagar por transferencia
                </h2>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                  Completa tus datos, transfiere y sube el comprobante
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <span className="material-icons-round">close</span>
            </button>
          </div>
        </div>

        {/* Contenido con scroll */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <form
            id="transferencia-form"
            onSubmit={handleSubmit}
            noValidate
            className="grid gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8"
          >
            {/* Resumen del pedido: colapsable en móvil, columna fija en laptop */}
            <aside className="lg:sticky lg:top-6 lg:col-start-2 lg:row-start-1 lg:self-start">
              <button
                type="button"
                onClick={() => setResumenAbierto((v) => !v)}
                aria-expanded={resumenAbierto}
                className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-left dark:border-slate-800 dark:bg-slate-800/50 lg:hidden"
              >
                <span className="material-icons-round text-purple-600 dark:text-purple-400">
                  shopping_bag
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">
                    Resumen del pedido
                  </span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">
                    {numProductos} {numProductos === 1 ? "producto" : "productos"}
                  </span>
                </span>
                <span className="font-bold tabular-nums text-slate-800 dark:text-slate-100">
                  {money(totalConEnvio)}
                </span>
                <span
                  className={`material-icons-round text-slate-400 transition-transform ${
                    resumenAbierto ? "rotate-180" : ""
                  }`}
                >
                  expand_more
                </span>
              </button>

              <div
                className={`${
                  resumenAbierto ? "block" : "hidden"
                } mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/40 lg:mt-0 lg:block`}
              >
                <div className="hidden items-center justify-between px-5 pb-2 pt-5 lg:flex">
                  <h3 className="font-semibold text-slate-800 dark:text-slate-100">
                    Resumen del pedido
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {numProductos} {numProductos === 1 ? "producto" : "productos"}
                  </span>
                </div>

                <ul className="max-h-64 divide-y divide-slate-200 overflow-y-auto px-4 dark:divide-slate-700/60 lg:px-5">
                  {carrito.map((p, idx) => {
                    const { finalPrice } = calcularPrecioData(p);
                    const lineTotal = finalPrice * (p.cantidad || 1);
                    const variacion = getVariationText(p);
                    return (
                      <li key={idx} className="flex gap-3 py-3">
                        <div className="relative shrink-0">
                          <div className="h-14 w-14 overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-700">
                            <img
                              src={p.imagenes?.[0] || "/no-image.png"}
                              alt={p.nombre}
                              className="h-full w-full object-contain"
                            />
                          </div>
                          <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-slate-700 px-1 text-[11px] font-semibold text-white dark:bg-slate-500">
                            {p.cantidad || 1}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 text-sm font-medium text-slate-800 dark:text-slate-100">
                            {p.nombre}
                          </p>
                          {variacion && (
                            <p className="mt-0.5 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                              {variacion}
                            </p>
                          )}
                        </div>
                        <span className="text-sm font-semibold tabular-nums text-slate-800 dark:text-slate-100">
                          {money(lineTotal)}
                        </span>
                      </li>
                    );
                  })}
                </ul>

                <div className="space-y-2 border-t border-slate-200 px-4 py-4 text-sm dark:border-slate-700/60 lg:px-5">
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-300">Subtotal</span>
                    <span className="tabular-nums text-slate-800 dark:text-slate-100">
                      {money(subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-300">
                      Envío
                      {ciudadSeleccionada && (
                        <span className="ml-1.5 text-xs text-purple-600 dark:text-purple-400">
                          {ciudadSeleccionada.nombre}
                        </span>
                      )}
                    </span>
                    {ciudadSeleccionada ? (
                      <span className="tabular-nums text-slate-800 dark:text-slate-100">
                        {money(costoEnvio)}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">Elige tu provincia</span>
                    )}
                  </div>
                  <div className="flex items-baseline justify-between border-t border-slate-200 pt-3 dark:border-slate-700/60">
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      Total a pagar
                    </span>
                    <span className="text-2xl font-bold tabular-nums text-purple-700 dark:text-purple-300">
                      {money(totalConEnvio)}
                    </span>
                  </div>
                </div>
              </div>
            </aside>

            {/* Pasos del formulario */}
            <div className="min-w-0 space-y-8 lg:col-start-1 lg:row-start-1">
              {/* 1. Datos personales */}
              <section>
                <SectionTitle n={1} title="Tus datos" />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>Nombre completo *</label>
                    <input
                      type="text"
                      required
                      autoComplete="name"
                      value={formData.nombre}
                      onChange={(e) =>
                        setFormData({ ...formData, nombre: e.target.value })
                      }
                      className={inputCls}
                      placeholder="Tu nombre completo"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Cédula/RUC *</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      autoComplete="off"
                      value={formData.cedulaRuc}
                      onChange={(e) =>
                        setFormData({ ...formData, cedulaRuc: e.target.value })
                      }
                      className={inputCls}
                      placeholder="Cédula o RUC"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Teléfono *</label>
                    <input
                      type="tel"
                      inputMode="tel"
                      required
                      autoComplete="tel"
                      value={formData.telefono}
                      onChange={(e) =>
                        setFormData({ ...formData, telefono: e.target.value })
                      }
                      className={inputCls}
                      placeholder="09xxxxxxxx"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Correo electrónico *</label>
                    <input
                      type="email"
                      inputMode="email"
                      required
                      autoComplete="email"
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      className={inputCls}
                      placeholder="tu@email.com"
                    />
                  </div>
                </div>
              </section>

              {/* 2. Envío */}
              <section>
                <SectionTitle
                  n={2}
                  title="Envío"
                  hint="Elige la provincia y escribe la dirección de entrega"
                />
                <div className="space-y-4">
                  <div>
                    <label className={labelCls}>Provincia de envío *</label>
                    <CitySelect
                      value={formData.ciudad}
                      onChange={(id) => setFormData({ ...formData, ciudad: id })}
                      ciudades={CIUDADES}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Ciudad *</label>
                    <input
                      type="text"
                      required
                      autoComplete="address-level2"
                      value={formData.zona}
                      onChange={(e) =>
                        setFormData({ ...formData, zona: e.target.value })
                      }
                      className={inputCls}
                      placeholder="Ej: Centro, Norte, Sur, sector específico..."
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Dirección exacta *</label>
                    <textarea
                      required
                      autoComplete="street-address"
                      value={formData.direccion}
                      onChange={(e) =>
                        setFormData({ ...formData, direccion: e.target.value })
                      }
                      rows={3}
                      className={`${inputCls} resize-none`}
                      placeholder="Calle principal, número, referencias..."
                    />
                  </div>
                </div>
              </section>

              {/* 3. Pago */}
              <section>
                <SectionTitle
                  n={3}
                  title="Transferencia"
                  hint="Elige una cuenta, transfiere el monto y sube tu comprobante"
                />

                <div className="space-y-4">
                  <div>
                    <label className={labelCls}>Cuenta bancaria *</label>
                    {cuentasBancarias.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                        No hay cuentas disponibles por ahora.
                      </p>
                    ) : (
                      <div role="radiogroup" className="space-y-3">
                        {cuentasBancarias.map((cuenta) => {
                          const sel = cuenta.id === formData.cuentaBancariaId;
                          return (
                            <label
                              key={cuenta.id}
                              className={`block cursor-pointer rounded-2xl border p-4 transition-colors focus-within:ring-4 focus-within:ring-purple-500/15 ${
                                sel
                                  ? "border-purple-500 bg-purple-50/60 dark:bg-purple-500/10"
                                  : "border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600"
                              }`}
                            >
                              <input
                                type="radio"
                                name="cuentaBancaria"
                                value={cuenta.id}
                                checked={sel}
                                onChange={() =>
                                  setFormData({
                                    ...formData,
                                    cuentaBancariaId: cuenta.id,
                                  })
                                }
                                className="sr-only"
                              />
                              <div className="flex items-center gap-3">
                                <span
                                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                                    sel
                                      ? "border-purple-600"
                                      : "border-slate-300 dark:border-slate-600"
                                  }`}
                                >
                                  {sel && (
                                    <span className="h-2.5 w-2.5 rounded-full bg-purple-600" />
                                  )}
                                </span>
                                <span className="min-w-0 flex-1 truncate font-semibold text-slate-800 dark:text-slate-100">
                                  {cuenta.banco}
                                </span>
                                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                  {cuenta.tipo}
                                </span>
                              </div>

                              {sel && (
                                <div className="mt-4 space-y-3 border-t border-purple-200/70 pt-4 dark:border-purple-500/20">
                                  <div className="flex items-center justify-between gap-3">
                                    <div className="min-w-0">
                                      <p className="text-xs text-slate-500 dark:text-slate-400">
                                        Número de cuenta
                                      </p>
                                      <p className="break-all text-lg font-semibold tabular-nums tracking-wide text-slate-800 dark:text-slate-100">
                                        {cuenta.numeroCuenta}
                                      </p>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        copiar(String(cuenta.numeroCuenta), cuenta.id);
                                      }}
                                      className="flex shrink-0 items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-purple-700 shadow-sm ring-1 ring-purple-200 transition-colors hover:bg-purple-50 dark:bg-slate-800 dark:text-purple-300 dark:ring-purple-500/30 dark:hover:bg-slate-700"
                                    >
                                      <span className="material-icons-round text-base">
                                        {copiado === cuenta.id ? "check" : "content_copy"}
                                      </span>
                                      {copiado === cuenta.id ? "Copiado" : "Copiar"}
                                    </button>
                                  </div>
                                  <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                                    <div>
                                      <p className="text-xs text-slate-500 dark:text-slate-400">
                                        Titular
                                      </p>
                                      <p className="font-medium text-slate-800 dark:text-slate-100">
                                        {cuenta.titular}
                                      </p>
                                    </div>
                                    <div>
                                      <p className="text-xs text-slate-500 dark:text-slate-400">
                                        Cédula/RUC
                                      </p>
                                      <p className="font-medium tabular-nums text-slate-800 dark:text-slate-100">
                                        {cuenta.cedulaRuc}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="flex items-center justify-between rounded-xl bg-white px-3.5 py-2.5 dark:bg-slate-900">
                                    <span className="text-sm text-slate-600 dark:text-slate-300">
                                      Monto a transferir
                                      {!ciudadSeleccionada && (
                                        <span className="block text-xs text-slate-400">
                                          Elige tu provincia para incluir el envío
                                        </span>
                                      )}
                                    </span>
                                    <span className="text-lg font-bold tabular-nums text-purple-700 dark:text-purple-300">
                                      {money(totalConEnvio)}
                                    </span>
                                  </div>
                                </div>
                              )}
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Comprobante */}
                  <div>
                    <label className={labelCls}>Comprobante de transferencia *</label>
                    <input
                      ref={fileInputRef}
                      id="evidencia-file"
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="peer sr-only"
                    />

                    {!evidenciaPreview ? (
                      <label
                        htmlFor="evidencia-file"
                        onDragOver={(e) => {
                          e.preventDefault();
                          setArrastrando(true);
                        }}
                        onDragLeave={() => setArrastrando(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setArrastrando(false);
                          procesarArchivo(e.dataTransfer.files?.[0]);
                        }}
                        className={`flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition-colors peer-focus-visible:ring-4 peer-focus-visible:ring-purple-500/20 ${
                          arrastrando
                            ? "border-purple-500 bg-purple-50 dark:bg-purple-500/10"
                            : "border-slate-300 hover:border-purple-400 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/50"
                        }`}
                      >
                        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-purple-100 text-purple-600 dark:bg-purple-500/20 dark:text-purple-300">
                          <span className="material-icons-round text-2xl">upload_file</span>
                        </span>
                        <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                          Sube tu comprobante
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          Toca para elegir una imagen
                          <span className="hidden sm:inline"> o arrástrala aquí</span>
                        </span>
                      </label>
                    ) : (
                      <div className="rounded-2xl border border-slate-200 p-3 dark:border-slate-700 sm:p-4">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300">
                            <span className="material-icons-round">check</span>
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                              {evidenciaFile?.name}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {evidenciaFile
                                ? `${Math.max(1, Math.round(evidenciaFile.size / 1024))} KB`
                                : ""}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="rounded-lg px-3 py-2 text-xs font-semibold text-purple-700 hover:bg-purple-50 dark:text-purple-300 dark:hover:bg-purple-500/10"
                          >
                            Cambiar
                          </button>
                          <button
                            type="button"
                            onClick={quitarEvidencia}
                            aria-label="Quitar comprobante"
                            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-red-500 dark:hover:bg-slate-800"
                          >
                            <span className="material-icons-round text-xl">delete_outline</span>
                          </button>
                        </div>
                        <img
                          src={evidenciaPreview}
                          alt="Vista previa del comprobante"
                          className="mt-3 max-h-64 w-full rounded-xl bg-slate-50 object-contain dark:bg-slate-800"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </section>
            </div>
          </form>
        </div>

        {/* Pie fijo: error + total + acciones */}
        <div className="shrink-0 border-t border-slate-200 bg-white px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 dark:border-slate-800 dark:bg-slate-900 sm:px-6">
          {error && (
            <div
              role="alert"
              className="mb-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
            >
              <span className="material-icons-round mt-0.5 shrink-0 text-base">
                error_outline
              </span>
              {error}
            </div>
          )}
          <div className="flex items-center gap-3">
            <div className="min-w-0 lg:hidden">
              <p className="text-xs text-slate-500 dark:text-slate-400">Total a pagar</p>
              <p className="text-xl font-bold tabular-nums text-purple-700 dark:text-purple-300">
                {money(totalConEnvio)}
              </p>
            </div>
            <div className="ml-auto flex flex-1 items-center justify-end gap-3 sm:flex-none">
              <button
                type="button"
                onClick={onClose}
                className="hidden rounded-xl border border-slate-300 px-5 py-3 font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 sm:inline-flex"
              >
                Cancelar
              </button>
              <button
                type="submit"
                form="transferencia-form"
                disabled={loading}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-purple-600 px-6 py-3 font-semibold text-white shadow-lg shadow-purple-600/25 transition-colors hover:bg-purple-700 disabled:cursor-not-allowed disabled:bg-purple-400 disabled:shadow-none sm:flex-none"
              >
                {loading ? (
                  <>
                    <span className="material-icons-round animate-spin text-base">
                      refresh
                    </span>
                    Procesando...
                  </>
                ) : (
                  <>
                    <span className="material-icons-round text-base">send</span>
                    Enviar orden
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}