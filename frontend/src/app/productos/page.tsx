"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface Producto {
  codigo: string;
  nombre: string;
  precio: string;
  clasificacion: string;
  unidad_medida: string;
}

type Filtro = "Perecedero" | "No Perecedero" | null;

export default function Productos() {
  const router = useRouter();
  const [form, setForm] = useState({ nombre: "", precio: "", clasificacion: "", unidad_medida: "", codigo: "" });
  const [productos, setProductos] = useState<Producto[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<Filtro>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("http://localhost:5000/api/v1/productos")
      .then(res => res.json())
      .then(data => setProductos(data));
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
      setForm({ nombre: "", precio: "", clasificacion: "", unidad_medida: "", codigo: "" });
    } else {
      setError(data.message || "Error al registrar");
    }
  }

  async function handleEliminar(codigo: string) {
    const res = await fetch(`http://localhost:5000/api/v1/productos/${codigo}`, { method: "DELETE" });
    if (res.ok) setProductos(productos.filter(p => p.codigo !== codigo));
  }

  function toggleFiltro(valor: Filtro) {
    setFiltro(filtro === valor ? null : valor);
  }

  const visibles = productos.filter(p => {
    const coincideBusqueda = [p.nombre, p.codigo, p.clasificacion, p.unidad_medida]
      .join(" ").toLowerCase().includes(busqueda.toLowerCase());
    const coincideFiltro = filtro ? p.clasificacion === filtro : true;
    return coincideBusqueda && coincideFiltro;
  });

  const btnFiltro = (label: string, valor: Filtro) => (
    <button
      onClick={() => toggleFiltro(valor)}
      className="px-4 py-1 rounded-lg text-sm font-semibold border transition-colors"
      style={filtro === valor
        ? { backgroundColor: "#003F87", color: "#fff", borderColor: "#003F87" }
        : { backgroundColor: "#fff", color: "#003F87", borderColor: "#003F87" }}
    >
      {label}
    </button>
  );

  return (
    <main className="min-h-screen bg-gray-100 flex items-center justify-center p-6">
      <div className="w-full max-w-6xl bg-white rounded-3xl border border-gray-300 p-8 flex flex-col gap-4 min-h-[520px]">

        {/* Botón regresar */}
        <div className="flex justify-end">
          <button
            onClick={() => router.push("/dashboard")}
            className="flex items-center gap-2 text-sm font-semibold text-white px-4 py-2 rounded-lg transition-colors"
            style={{ backgroundColor: "#003F87" }}
            onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#002d63")}
            onMouseLeave={e => (e.currentTarget.style.backgroundColor = "#003F87")}
          >
            ← Regresar
          </button>
        </div>

        <div className="flex gap-6 flex-1">

          {/* Panel izquierdo — formulario */}
          <div className="w-72 border border-gray-400 rounded-2xl flex flex-col items-center p-6 gap-4">
            <p className="text-yellow-600 font-semibold text-base">Registro de Producto</p>

            <form onSubmit={handleRegistrar} className="flex flex-col gap-3 w-full">
              <input
                name="nombre"
                value={form.nombre}
                onChange={handleChange}
                placeholder="Nombre"
                className="border border-gray-400 rounded-lg py-2 px-4 text-center text-yellow-600 placeholder-yellow-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 w-full"
              />
              <input
                name="precio"
                value={form.precio}
                onChange={handleChange}
                placeholder="Precio"
                type="number"
                min="0"
                step="0.01"
                className="border border-gray-400 rounded-lg py-2 px-4 text-center text-yellow-600 placeholder-yellow-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 w-full"
              />
              <select
                name="clasificacion"
                value={form.clasificacion}
                onChange={e => setForm({ ...form, clasificacion: e.target.value })}
                className="border border-gray-400 rounded-lg py-2 px-4 text-center text-yellow-600 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 w-full bg-white"
              >
                <option value="" disabled>Clasificación</option>
                <option value="Perecedero">Perecedero</option>
                <option value="No Perecedero">No Perecedero</option>
              </select>
              <input
                name="unidad_medida"
                value={form.unidad_medida}
                onChange={handleChange}
                placeholder="Unidad de Medida"
                className="border border-gray-400 rounded-lg py-2 px-4 text-center text-yellow-600 placeholder-yellow-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 w-full"
              />
              <input
                name="codigo"
                value={form.codigo}
                onChange={handleChange}
                placeholder="Codigo"
                className="border border-gray-400 rounded-lg py-2 px-4 text-center text-yellow-600 placeholder-yellow-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 w-full"
              />

              {error && <p className="text-red-500 text-xs text-center">{error}</p>}

              <button
                type="submit"
                className="mt-2 w-full rounded-lg py-2 text-white text-sm font-semibold transition-colors"
                style={{ backgroundColor: "#003F87" }}
                onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#002d63")}
                onMouseLeave={e => (e.currentTarget.style.backgroundColor = "#003F87")}
              >
                Registrar
              </button>
            </form>
          </div>

          {/* Panel derecho — listado */}
          <div className="flex-1 flex flex-col gap-3">

            {/* Título y filtros */}
            <div className="flex items-center justify-between">
              <div className="flex gap-2">
                {btnFiltro("Solo Perecederos", "Perecedero")}
                {btnFiltro("Solo No Perecederos", "No Perecedero")}
              </div>
              <p className="text-blue-600 font-semibold text-sm">Productos Registrados</p>
            </div>

            {/* Buscador */}
            <div className="flex items-center border border-blue-400 rounded-lg px-3 py-2 gap-2">
              <svg className="w-5 h-5 text-blue-500 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="8" />
                <path d="M21 21l-4.35-4.35" strokeLinecap="round" />
              </svg>
              <input
                value={busqueda}
                onChange={e => setBusqueda(e.target.value)}
                placeholder="Buscar..."
                className="flex-1 text-sm outline-none text-gray-700"
              />
            </div>

            {/* Encabezado tabla */}
            <div className="grid grid-cols-7 text-blue-600 text-sm font-semibold px-2">
              <span className="text-center">#</span>
              <span className="text-center">Codigo</span>
              <span className="text-center">Nombre</span>
              <span className="text-center">Precio</span>
              <span className="text-center">Unidad</span>
              <span className="text-center">Tipo</span>
              <span className="text-center">Acciones</span>
            </div>

            {/* Lista */}
            <div className="flex-1 border border-gray-300 rounded-2xl overflow-y-auto">
              {visibles.length === 0 ? (
                <p className="text-center text-gray-400 text-sm mt-8">Sin registros</p>
              ) : (
                visibles.map((prod, i) => (
                  <div
                    key={prod.codigo}
                    className="grid grid-cols-7 text-sm text-gray-700 px-4 py-2 border-b border-gray-100 hover:bg-gray-50 items-center"
                  >
                    <span className="text-center">{i + 1}</span>
                    <span className="text-center">{prod.codigo}</span>
                    <span className="text-center">{prod.nombre}</span>
                    <span className="text-center">Q{prod.precio}</span>
                    <span className="text-center">{prod.unidad_medida}</span>
                    <span className="text-center">{prod.clasificacion}</span>
                    <span className="flex gap-1 justify-center">
                      <button
                        onClick={() => router.push(`/productos/editar?codigo=${prod.codigo}`)}
                        className="text-xs text-white px-2 py-1 rounded-lg transition-colors"
                        style={{ backgroundColor: "#003F87" }}
                        onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#002d63")}
                        onMouseLeave={e => (e.currentTarget.style.backgroundColor = "#003F87")}
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => handleEliminar(prod.codigo)}
                        className="text-xs text-white px-2 py-1 rounded-lg bg-red-500 hover:bg-red-600 transition-colors"
                      >
                        Eliminar
                      </button>
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>
      </div>
    </main>
  );
}
