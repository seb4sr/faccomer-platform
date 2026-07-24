"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ConfirmModal from "../components/ConfirmModal";

const AZUL = "#003F87";

interface Producto { codigo: string; nombre: string; precio: string | number; precio_compra: string | number; clasificacion: string; unidad_medida: string; }
type Filtro = "Perecedero" | "No Perecedero" | null;

export default function Productos() {
  const router = useRouter();
  const [form, setForm] = useState({ nombre: "", precio: "", precio_compra: "", clasificacion: "", unidad_medida: "", codigo: "" });
  const [productos, setProductos] = useState<Producto[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<Filtro>(null);
  const [error, setError] = useState("");

  const [confirmarEliminar, setConfirmarEliminar] = useState<Producto | null>(null);

  // Edición inline
  const [editando, setEditando] = useState<string | null>(null);
  const [formEdit, setFormEdit] = useState({ nombre: "", precio: "", precio_compra: "", clasificacion: "", unidad_medida: "" });

  useEffect(() => {
    fetch("http://localhost:5000/api/v1/productos").then(res => res.json()).then(setProductos);
  }, []);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleRegistrar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const res = await fetch("http://localhost:5000/api/v1/productos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (res.ok) {
      setProductos([...productos, { ...form }]);
      setForm({ nombre: "", precio: "", precio_compra: "", clasificacion: "", unidad_medida: "", codigo: "" });
    } else {
      setError(data.message || "Error al registrar");
    }
  }

  async function handleEliminar(codigo: string) {
    const res = await fetch(`http://localhost:5000/api/v1/productos/${codigo}`, { method: "DELETE" });
    if (res.ok) setProductos(productos.filter(p => p.codigo !== codigo));
    setConfirmarEliminar(null);
  }

  function iniciarEdicion(p: Producto) {
    setEditando(p.codigo);
    setFormEdit({
      nombre: String(p.nombre),
      precio: String(p.precio),
      precio_compra: String(p.precio_compra ?? ""),
      clasificacion: String(p.clasificacion),
      unidad_medida: String(p.unidad_medida),
    });
  }

  async function guardarEdicion(codigo: string) {
    const res = await fetch(`http://localhost:5000/api/v1/productos/${codigo}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...formEdit, codigo }),
    });
    if (res.ok) {
      setProductos(prev => prev.map(p => p.codigo === codigo ? { ...p, ...formEdit } : p));
      setEditando(null);
    }
  }

  function toggleFiltro(valor: Filtro) {
    setFiltro(filtro === valor ? null : valor);
  }

  const visibles = productos.filter(p => {
    const coincideBusqueda = [p.nombre, p.codigo, p.clasificacion, p.unidad_medida].join(" ").toLowerCase().includes(busqueda.toLowerCase());
    const coincideFiltro = filtro ? p.clasificacion === filtro : true;
    return coincideBusqueda && coincideFiltro;
  });

  const btnFiltro = (label: string, valor: Filtro) => (
    <button onClick={() => toggleFiltro(valor)}
      className="px-4 py-1.5 rounded-lg text-sm font-semibold border transition-colors"
      style={filtro === valor
        ? { backgroundColor: "rgba(255,255,255,0.2)", color: "#fff", borderColor: "rgba(255,255,255,0.4)" }
        : { backgroundColor: "transparent", color: "#bfdbfe", borderColor: "rgba(255,255,255,0.25)" }}>
      {label}
    </button>
  );

  const inputCls = (habilitado: boolean) =>
    `w-full text-center text-xs border rounded px-1 py-0.5 focus:outline-none transition-colors ${
      habilitado
        ? "border-blue-400 bg-white text-gray-800 focus:ring-1 focus:ring-blue-400"
        : "border-transparent bg-transparent text-gray-700 cursor-default"
    }`;

  return (
    <main className="min-h-screen bg-gray-100 flex flex-col">
      {confirmarEliminar && (
        <ConfirmModal
          mensaje={`¿Eliminar el producto "${confirmarEliminar.nombre}" (${confirmarEliminar.codigo})?`}
          onConfirmar={() => handleEliminar(String(confirmarEliminar.codigo))}
          onCancelar={() => setConfirmarEliminar(null)}
        />
      )}

      {/* Header azul */}
      <div className="w-full shadow-sm" style={{ backgroundColor: AZUL }}>
        <div className="max-w-[1500px] mx-auto px-8 py-4 flex items-center justify-between gap-6">
          <p className="font-bold text-white text-xl">Gestión de Productos</p>
          <button onClick={() => router.push("/dashboard")}
            className="flex items-center gap-2 text-sm font-semibold text-white px-4 py-2 rounded-lg border border-white/30 transition-colors hover:bg-white/10 shrink-0">
            ← Regresar
          </button>
        </div>
        <div className="max-w-[1500px] mx-auto px-8 pb-4 flex items-center gap-3 flex-wrap">
          {btnFiltro("Solo Perecederos", "Perecedero")}
          {btnFiltro("Solo No Perecederos", "No Perecedero")}
          <div className="flex items-center bg-white rounded-lg px-3 py-2 gap-2 flex-1 max-w-xs ml-2">
            <svg className="w-5 h-5 text-blue-500 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" strokeLinecap="round" />
            </svg>
            <input value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Buscar..."
              className="flex-1 text-sm outline-none text-gray-700" />
          </div>
        </div>
      </div>

      {/* Contenido */}
      <div className="flex-1 p-6 max-w-[1500px] mx-auto w-full">
        <div className="bg-white rounded-2xl border border-gray-200 p-6 flex gap-6 min-h-[520px]">

          {/* Panel izquierdo — formulario */}
          <div className="w-72 border border-gray-400 rounded-2xl flex flex-col items-center p-6 gap-4 shrink-0">
            <p className="text-yellow-600 font-semibold text-base">Registro de Producto</p>
            <form onSubmit={handleRegistrar} className="flex flex-col gap-3 w-full">
              <input name="nombre" value={form.nombre} onChange={handleChange} placeholder="Nombre"
                className="border border-gray-400 rounded-lg py-2 px-4 text-center text-yellow-600 placeholder-yellow-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 w-full" />
              <input name="precio_compra" value={form.precio_compra} onChange={handleChange} placeholder="Precio Compra" type="number" min="0" step="0.01"
                className="border border-gray-400 rounded-lg py-2 px-4 text-center text-yellow-600 placeholder-yellow-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 w-full" />
              <div className="flex flex-col gap-1">
                <input name="precio" value={form.precio} onChange={handleChange} placeholder="Precio Venta" type="number" min="0" step="0.01"
                  className="border border-gray-400 rounded-lg py-2 px-4 text-center text-yellow-600 placeholder-yellow-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 w-full" />
                {form.precio_compra && (
                  <p className="text-xs text-center text-blue-500 font-medium">
                    Precio venta sugerido: Q{(Math.ceil(parseFloat(form.precio_compra) * 1.25 / 0.25) * 0.25).toFixed(2)}
                  </p>
                )}
              </div>
              <select name="clasificacion" value={form.clasificacion} onChange={e => setForm({ ...form, clasificacion: e.target.value })}
                className="border border-gray-400 rounded-lg py-2 px-4 text-center text-yellow-600 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 w-full bg-white">
                <option value="" disabled>Clasificación</option>
                <option value="Perecedero">Perecedero</option>
                <option value="No Perecedero">No Perecedero</option>
              </select>
              <input name="unidad_medida" value={form.unidad_medida} onChange={handleChange} placeholder="Unidad de Medida"
                className="border border-gray-400 rounded-lg py-2 px-4 text-center text-yellow-600 placeholder-yellow-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 w-full" />
              <input name="codigo" value={form.codigo} onChange={handleChange} placeholder="Codigo"
                className="border border-gray-400 rounded-lg py-2 px-4 text-center text-yellow-600 placeholder-yellow-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 w-full" />
              {error && <p className="text-red-500 text-xs text-center">{error}</p>}
              <button type="submit" className="mt-2 w-full rounded-lg py-2 text-white text-sm font-semibold transition-colors"
                style={{ backgroundColor: AZUL }}
                onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#002d63")}
                onMouseLeave={e => (e.currentTarget.style.backgroundColor = AZUL)}>
                Registrar
              </button>
            </form>
          </div>

          {/* Panel derecho — listado */}
          <div className="flex-1 flex flex-col gap-3 min-w-0">
            <p className="text-blue-600 font-semibold text-sm text-right">Productos Registrados</p>
            <div className="grid grid-cols-9 text-blue-600 text-sm font-semibold px-2">
              <span className="text-center">#</span>
              <span className="text-center">Codigo</span>
              <span className="text-center col-span-2">Nombre</span>
              <span className="text-center">Precio Venta</span>
              <span className="text-center">Precio Compra</span>
              <span className="text-center">Unidad</span>
              <span className="text-center">Tipo</span>
              <span className="text-center">Acciones</span>
            </div>
            <div className="flex-1 border border-gray-300 rounded-2xl overflow-y-auto">
              {visibles.length === 0 ? (
                <p className="text-center text-gray-400 text-sm mt-8">Sin registros</p>
              ) : visibles.map((prod, i) => {
                const enEdicion = editando === prod.codigo;
                const bg = i % 2 === 0 ? "#f0f6ff" : "#fff";
                return (
                  <div key={prod.codigo}
                    className="grid grid-cols-9 text-sm px-2 py-1.5 border-b border-gray-100 items-center gap-1"
                    style={{ backgroundColor: bg }}>
                    <span className="text-center text-gray-700">{i + 1}</span>

                    {/* Código — nunca editable */}
                    <span className="text-center text-xs font-medium text-blue-600">{prod.codigo}</span>

                    {/* Nombre */}
                    <div className="col-span-2 px-1">
                      {enEdicion ? (
                        <input
                          value={formEdit.nombre}
                          onChange={e => setFormEdit({ ...formEdit, nombre: e.target.value })}
                          className={inputCls(true)} />
                      ) : (
                        <p className="text-xs text-gray-700 text-left leading-snug break-words" title={String(prod.nombre)}>
                          {String(prod.nombre)}
                        </p>
                      )}
                    </div>

                    {/* Precio Venta */}
                    <div className="px-1">
                      <input type="number" min="0" step="0.01"
                        value={enEdicion ? formEdit.precio : String(prod.precio)}
                        onChange={e => setFormEdit({ ...formEdit, precio: e.target.value })}
                        disabled={!enEdicion}
                        className={inputCls(enEdicion)} />
                    </div>

                    {/* Precio Compra */}
                    <div className="px-1">
                      <input type="number" min="0" step="0.01"
                        value={enEdicion ? formEdit.precio_compra : String(prod.precio_compra ?? "")}
                        onChange={e => setFormEdit({ ...formEdit, precio_compra: e.target.value })}
                        disabled={!enEdicion}
                        placeholder="—"
                        className={inputCls(enEdicion)} />
                    </div>

                    {/* Unidad */}
                    <div className="px-1">
                      <input
                        value={enEdicion ? formEdit.unidad_medida : String(prod.unidad_medida)}
                        onChange={e => setFormEdit({ ...formEdit, unidad_medida: e.target.value })}
                        disabled={!enEdicion}
                        className={inputCls(enEdicion)} />
                    </div>

                    {/* Clasificación */}
                    <div className="px-1">
                      {enEdicion ? (
                        <select value={formEdit.clasificacion}
                          onChange={e => setFormEdit({ ...formEdit, clasificacion: e.target.value })}
                          className="w-full text-center text-xs border border-blue-400 rounded px-1 py-0.5 bg-white text-gray-800 focus:outline-none focus:ring-1 focus:ring-blue-400">
                          <option value="Perecedero">Perecedero</option>
                          <option value="No Perecedero">No Perecedero</option>
                        </select>
                      ) : (
                        <input value={String(prod.clasificacion)} disabled className={inputCls(false)} />
                      )}
                    </div>

                    {/* Acciones */}
                    <div className="flex items-center justify-center gap-1">
                      {enEdicion ? (
                        <>
                          <button onClick={() => guardarEdicion(prod.codigo)}
                            className="text-xs text-white px-2 py-1 rounded-lg transition-colors"
                            style={{ backgroundColor: "#16a34a" }}
                            onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#15803d")}
                            onMouseLeave={e => (e.currentTarget.style.backgroundColor = "#16a34a")}>
                            Guardar
                          </button>
                          <button onClick={() => setEditando(null)}
                            className="text-xs text-white px-2 py-1 rounded-lg bg-gray-400 hover:bg-gray-500 transition-colors">
                            Cancelar
                          </button>
                        </>
                      ) : (
                        <>
                          <button onClick={() => iniciarEdicion(prod)}
                            className="text-xs text-white px-2 py-1 rounded-lg transition-colors"
                            style={{ backgroundColor: AZUL }}
                            onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#002d63")}
                            onMouseLeave={e => (e.currentTarget.style.backgroundColor = AZUL)}>
                            Editar
                          </button>
                          <button onClick={() => setConfirmarEliminar(prod as Producto)}
                            className="text-xs text-white px-2 py-1 rounded-lg bg-red-500 hover:bg-red-600 transition-colors">
                            Eliminar
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      </div>

    </main>
  );
}
