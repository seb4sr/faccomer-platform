"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

const AZUL = "#003F87";

interface Producto { codigo: string; nombre: string; total_unidades: number; clasificacion: string; }
interface Escuela { nit: string; nombre: string; cantidad_alumnos: number; productos: Producto[]; }

type Filtro = "Todos" | "Perecedero" | "No Perecedero";
const FILTROS: { key: Filtro; label: string }[] = [
  { key: "Todos", label: "Todos" },
  { key: "Perecedero", label: "Perecederos" },
  { key: "No Perecedero", label: "No Perecederos" },
];

function ListaCheckbox({
  titulo, items, seleccionados, onToggle, onToggleTodos, sortControls,
}: {
  titulo: string;
  items: { key: string; label: string }[];
  seleccionados: Set<string>;
  onToggle: (key: string) => void;
  onToggleTodos: () => void;
  sortControls?: React.ReactNode;
}) {
  const todasMarcadas = items.length > 0 && items.every(i => seleccionados.has(i.key));
  return (
    <div className="shrink-0 flex flex-col border-2 rounded-2xl overflow-hidden w-64" style={{ borderColor: AZUL }}>
      <div className="flex items-center gap-2 px-3 py-2 text-white text-xs font-bold" style={{ backgroundColor: AZUL }}>
        <input type="checkbox" checked={todasMarcadas} onChange={onToggleTodos} className="w-3.5 h-3.5 cursor-pointer accent-white" />
        <span>{titulo} ({items.length})</span>
      </div>
      {sortControls && (
        <div className="flex flex-wrap gap-x-3 gap-y-1 px-3 py-1.5" style={{ backgroundColor: "#002d63" }}>
          {sortControls}
        </div>
      )}
      <div className="overflow-y-auto flex-1" style={{ minHeight: "120px" }}>
        {items.map((item, i) => (
          <label key={item.key}
            className="flex items-start gap-2 px-3 py-2 cursor-pointer text-xs hover:bg-blue-50 border-b"
            style={{ backgroundColor: i % 2 === 0 ? "#f0f6ff" : "#fff", borderColor: "#e0eaf8" }}>
            <input type="checkbox" checked={seleccionados.has(item.key)} onChange={() => onToggle(item.key)}
              className="mt-0.5 w-3.5 h-3.5 cursor-pointer shrink-0" style={{ accentColor: AZUL }} />
            <span className="leading-tight font-medium" style={{ color: "#1e3a5f" }}>{item.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

export default function TotalProductos() {
  const router = useRouter();
  const [carpeta, setCarpeta] = useState("");
  const [escuelas, setEscuelas] = useState<Escuela[]>([]);
  const [seleccionadas, setSeleccionadas] = useState<Set<string>>(new Set());
  const [productosSeleccionados, setProductosSeleccionados] = useState<Set<string>>(new Set());
  const [cargando, setCargando] = useState(false);
  const [buscado, setBuscado] = useState(false);
  const [filtro, setFiltro] = useState<Filtro>("Todos");
  const [ordenEscuelas, setOrdenEscuelas] = useState<"alfa" | "alumnos" | null>(null);
  const [ordenProductosAlfa, setOrdenProductosAlfa] = useState(false);

  function toggleOrdenEscuelas(tipo: "alfa" | "alumnos") {
    setOrdenEscuelas(prev => prev === tipo ? null : tipo);
  }

  async function buscar() {
    if (!carpeta.trim()) return;
    setCargando(true); setBuscado(false); setEscuelas([]); setSeleccionadas(new Set()); setProductosSeleccionados(new Set());
    try {
      const res = await fetch(`http://localhost:5000/api/v1/entrega/${carpeta.trim()}`);
      const data = await res.json();
      const lista: Escuela[] = data.escuelas ?? [];
      setEscuelas(lista);
      setSeleccionadas(new Set(lista.map(e => e.nit)));
      const todosCodigos = new Set<string>();
      for (const esc of lista) for (const p of esc.productos) todosCodigos.add(p.codigo);
      setProductosSeleccionados(todosCodigos);
    } catch { setEscuelas([]); }
    finally { setCargando(false); setBuscado(true); }
  }

  const productosAgregados = useMemo(() => {
    const map: Record<string, Producto> = {};
    for (const esc of escuelas) {
      if (!seleccionadas.has(esc.nit)) continue;
      for (const p of esc.productos) {
        if (!map[p.codigo]) map[p.codigo] = { ...p };
        else map[p.codigo].total_unidades += p.total_unidades;
      }
    }
    return Object.values(map).filter(p => p.total_unidades > 0).sort((a, b) => a.nombre.localeCompare(b.nombre));
  }, [escuelas, seleccionadas]);

  const itemsEscuelas = useMemo(() => {
    const items = escuelas.map(e => ({ key: e.nit, label: e.cantidad_alumnos > 0 ? `${e.nombre} (${e.cantidad_alumnos})` : e.nombre, _nombre: e.nombre, _alumnos: e.cantidad_alumnos }));
    if (ordenEscuelas === "alfa") return [...items].sort((a, b) => a._nombre.localeCompare(b._nombre, "es"));
    if (ordenEscuelas === "alumnos") return [...items].sort((a, b) => b._alumnos - a._alumnos);
    return items;
  }, [escuelas, ordenEscuelas]);

  const itemsProductos = useMemo(() => {
    const items = productosAgregados.map(p => ({ key: p.codigo, label: p.nombre }));
    if (ordenProductosAlfa) return [...items].sort((a, b) => a.label.localeCompare(b.label, "es"));
    return items;
  }, [productosAgregados, ordenProductosAlfa]);

  const productosMostrados = useMemo(
    () => productosAgregados.filter(p => productosSeleccionados.has(p.codigo)).filter(p => filtro === "Todos" || p.clasificacion === filtro),
    [productosAgregados, productosSeleccionados, filtro]
  );

  const totalAlumnosSeleccionados = useMemo(
    () => escuelas.filter(e => seleccionadas.has(e.nit)).reduce((a, e) => a + e.cantidad_alumnos, 0),
    [escuelas, seleccionadas]
  );
  const totalAlumnosGeneral = useMemo(
    () => escuelas.reduce((a, e) => a + e.cantidad_alumnos, 0),
    [escuelas]
  );

  function toggleEscuela(nit: string) {
    setSeleccionadas(prev => { const n = new Set(prev); n.has(nit) ? n.delete(nit) : n.add(nit); return n; });
  }
  function toggleTodasEscuelas() {
    setSeleccionadas(seleccionadas.size === escuelas.length ? new Set() : new Set(escuelas.map(e => e.nit)));
  }
  function toggleProducto(codigo: string) {
    setProductosSeleccionados(prev => { const n = new Set(prev); n.has(codigo) ? n.delete(codigo) : n.add(codigo); return n; });
  }
  function toggleTodosProductos() {
    const todosChecked = productosAgregados.every(p => productosSeleccionados.has(p.codigo));
    setProductosSeleccionados(todosChecked
      ? new Set([...productosSeleccionados].filter(c => !productosAgregados.find(p => p.codigo === c)))
      : new Set([...productosSeleccionados, ...productosAgregados.map(p => p.codigo)]));
  }

  return (
    <main className="min-h-screen bg-gray-100 flex flex-col">

      {/* Header azul */}
      <div className="w-full shadow-sm" style={{ backgroundColor: AZUL }}>
        <div className="max-w-[1400px] mx-auto px-8 py-4 flex items-center justify-between gap-6">
          <p className="font-bold text-white text-xl">Total de Productos por Entrega</p>
          <button onClick={() => router.push("/dashboard")}
            className="flex items-center gap-2 text-sm font-semibold text-white px-4 py-2 rounded-lg border border-white/30 transition-colors hover:bg-white/10 shrink-0">
            ← Regresar
          </button>
        </div>
        <div className="max-w-[1400px] mx-auto px-8 pb-4 flex items-center gap-3">
          <div className="flex items-center bg-white rounded-lg px-3 py-2 gap-2 w-72">
            <svg className="w-5 h-5 text-blue-500 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" strokeLinecap="round" />
            </svg>
            <input value={carpeta} onChange={e => setCarpeta(e.target.value)} onKeyDown={e => e.key === "Enter" && buscar()}
              placeholder="Nombre de entrega (ej: 32026)" className="flex-1 text-sm outline-none text-gray-700" />
          </div>
          <button onClick={buscar} disabled={!carpeta.trim() || cargando}
            className="px-6 py-2 text-sm font-semibold text-white rounded-lg border border-white/30 hover:bg-white/10 disabled:opacity-40 transition-colors">
            {cargando ? "Buscando..." : "Buscar"}
          </button>
          {escuelas.length > 0 && (
            <div className="flex gap-3 ml-2">
              <div className="bg-white/10 border border-white/20 rounded-xl px-4 py-2 flex items-center gap-2">
                <span className="text-sm font-semibold text-blue-100">Escuelas</span>
                <span className="text-lg font-bold text-white">{seleccionadas.size} / {escuelas.length}</span>
              </div>
              <div className="bg-white/10 border border-white/20 rounded-xl px-4 py-2 flex items-center gap-2">
                <span className="text-sm font-semibold text-blue-100">Productos</span>
                <span className="text-lg font-bold text-white">{productosAgregados.filter(p => productosSeleccionados.has(p.codigo)).length} / {productosAgregados.length}</span>
              </div>
              <div className="flex gap-2">
                {FILTROS.map(f => (
                  <button key={f.key} onClick={() => setFiltro(f.key)}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors"
                    style={filtro === f.key
                      ? { backgroundColor: "rgba(255,255,255,0.25)", color: "#fff", borderColor: "rgba(255,255,255,0.5)" }
                      : { backgroundColor: "transparent", color: "#bfdbfe", borderColor: "rgba(255,255,255,0.2)" }}>
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Contenido */}
      <div className="flex-1 p-6 max-w-[1400px] mx-auto w-full flex flex-col gap-4">
        {buscado && escuelas.length === 0 && (
          <p className="text-center text-gray-400 text-sm mt-10">No se encontraron datos para esta entrega.</p>
        )}

        {escuelas.length > 0 && (
          <div className="flex gap-4 flex-1">
            <ListaCheckbox titulo="Escuelas" items={itemsEscuelas} seleccionados={seleccionadas}
              onToggle={toggleEscuela} onToggleTodos={toggleTodasEscuelas}
              sortControls={
                <>
                  {(["alfa", "alumnos"] as const).map(tipo => (
                    <label key={tipo} className="flex items-center gap-1.5 cursor-pointer select-none">
                      <input type="checkbox" checked={ordenEscuelas === tipo} onChange={() => toggleOrdenEscuelas(tipo)} className="w-3 h-3 cursor-pointer accent-white" />
                      <span className="text-xs text-white font-medium">{tipo === "alfa" ? "A → Z" : "Mayor → Menor alumnos"}</span>
                    </label>
                  ))}
                </>
              }
            />

            <ListaCheckbox titulo="Productos" items={itemsProductos} seleccionados={productosSeleccionados}
              onToggle={toggleProducto} onToggleTodos={toggleTodosProductos}
              sortControls={
                <label className="flex items-center gap-1.5 cursor-pointer select-none">
                  <input type="checkbox" checked={ordenProductosAlfa} onChange={() => setOrdenProductosAlfa(v => !v)} className="w-3 h-3 cursor-pointer accent-white" />
                  <span className="text-xs text-white font-medium">A → Z</span>
                </label>
              }
            />

            {/* Tabla */}
            <div className="flex-1 rounded-2xl overflow-hidden border-2 self-start" style={{ borderColor: AZUL }}>
              <div className="grid grid-cols-4 text-white text-xs font-bold px-3 py-2" style={{ backgroundColor: AZUL }}>
                <span className="text-center">#</span>
                <span className="text-center">Nombre de Producto</span>
                <span className="text-center">Clasificacion</span>
                <span className="text-center">Total Unidades</span>
              </div>
              {productosMostrados.length === 0 ? (
                <p className="text-center text-gray-400 text-sm py-10">Sin productos</p>
              ) : (
                productosMostrados.map((p, i) => (
                  <div key={p.codigo} className="grid grid-cols-4 text-sm px-3 py-2 border-b items-center"
                    style={{ borderColor: "#e0eaf8", backgroundColor: i % 2 === 0 ? "#f0f6ff" : "#fff", color: "#1e3a5f" }}>
                    <span className="text-center font-medium">{i + 1}</span>
                    <span className="text-center">{p.nombre}</span>
                    <span className="text-center">
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
                        style={p.clasificacion === "Perecedero"
                          ? { backgroundColor: "#fef3c7", color: "#92400e" }
                          : { backgroundColor: "#dbeafe", color: "#1e40af" }}>
                        {p.clasificacion}
                      </span>
                    </span>
                    <span className="text-center font-semibold">{p.total_unidades.toLocaleString()}</span>
                  </div>
                ))
              )}
            </div>

            {/* Panel totales */}
            <div className="w-40 shrink-0 flex flex-col gap-3">
              <div className="rounded-2xl p-4 flex flex-col items-center gap-2 border-2" style={{ borderColor: AZUL, backgroundColor: "#e8f0fe" }}>
                <p className="text-xs font-bold text-center" style={{ color: AZUL }}>Escuelas activas</p>
                <p className="text-2xl font-bold" style={{ color: AZUL }}>{seleccionadas.size}</p>
                <p className="text-xs text-gray-500">de {escuelas.length}</p>
              </div>
              <div className="rounded-2xl p-4 flex flex-col items-center gap-2 border-2" style={{ borderColor: AZUL, backgroundColor: "#e8f0fe" }}>
                <p className="text-xs font-bold text-center" style={{ color: AZUL }}>Alumnos Seleccionados</p>
                <p className="text-2xl font-bold" style={{ color: AZUL }}>{totalAlumnosSeleccionados.toLocaleString()}</p>
                <p className="text-xs text-gray-500">de {totalAlumnosGeneral.toLocaleString()}</p>
              </div>
              <div className="rounded-2xl p-4 flex flex-col items-center gap-2 border-2" style={{ borderColor: AZUL, backgroundColor: "#e8f0fe" }}>
                <p className="text-xs font-bold text-center" style={{ color: AZUL }}>Productos visibles</p>
                <p className="text-2xl font-bold" style={{ color: AZUL }}>{productosAgregados.filter(p => productosSeleccionados.has(p.codigo)).length}</p>
                <p className="text-xs text-gray-500">de {productosAgregados.length}</p>
              </div>
            </div>
          </div>
        )}

        {!buscado && !cargando && (
          <p className="text-center text-gray-400 text-sm mt-20">Ingresa el nombre de la entrega y presiona Buscar</p>
        )}
      </div>

    </main>
  );
}
