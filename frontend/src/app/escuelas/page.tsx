"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface Escuela {
  codigo: string;
  nombre: string;
  nit: string;
  nivel: string;
}

export default function Escuelas() {
  const router = useRouter();
  const [form, setForm] = useState({ nombre: "", nit: "", nivel: "", codigo: "" });
  const [escuelas, setEscuelas] = useState<Escuela[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("http://localhost:5000/api/v1/escuelas")
      .then(res => res.json())
      .then(data => setEscuelas(data));
  }, []);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleRegistrar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    const res = await fetch("http://localhost:5000/api/v1/escuelas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    const data = await res.json();

    if (res.ok) {
      setEscuelas([...escuelas, { ...form }]);
      setForm({ nombre: "", nit: "", nivel: "", codigo: "" });
    } else {
      setError(data.message || "Error al registrar");
    }
  }

  async function handleEliminar(nit: string) {
    const res = await fetch(`http://localhost:5000/api/v1/escuelas/${nit}`, {
      method: "DELETE",
    });

    if (res.ok) {
      setEscuelas(escuelas.filter(e => e.nit !== nit));
    }
  }

  const filtradas = escuelas.filter(esc =>
    [esc.nombre, esc.nit, esc.codigo, esc.nivel]
      .join(" ")
      .toLowerCase()
      .includes(busqueda.toLowerCase())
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
            <p className="text-yellow-600 font-semibold text-base">Registro de Escuela</p>

            <form onSubmit={handleRegistrar} className="flex flex-col gap-3 w-full">
              <input
                name="nombre"
                value={form.nombre}
                onChange={handleChange}
                placeholder="Nombre"
                className="border border-gray-400 rounded-lg py-2 px-4 text-center text-yellow-600 placeholder-yellow-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 w-full"
              />
              <input
                name="nit"
                value={form.nit}
                onChange={handleChange}
                placeholder="Nit"
                className="border border-gray-400 rounded-lg py-2 px-4 text-center text-yellow-600 placeholder-yellow-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 w-full"
              />
              <select
                name="nivel"
                value={form.nivel}
                onChange={e => setForm({ ...form, nivel: e.target.value })}
                className="border border-gray-400 rounded-lg py-2 px-4 text-center text-yellow-600 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 w-full bg-white"
              >
                <option value="" disabled>Nivel</option>
                <option value="Primaria">Primaria</option>
                <option value="Diversificado">Diversificado</option>
              </select>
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
            <p className="text-blue-600 font-semibold text-sm text-right">
              Listado de Escuelas Registradas
            </p>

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
            <div className="grid grid-cols-6 text-blue-600 text-sm font-semibold px-2">
              <span className="text-center">#</span>
              <span className="text-center">Codigo</span>
              <span className="text-center">Nombre</span>
              <span className="text-center">Nit</span>
              <span className="text-center">Nivel</span>
              <span className="text-center">Acciones</span>
            </div>

            {/* Lista */}
            <div className="flex-1 border border-gray-300 rounded-2xl overflow-y-auto">
              {filtradas.length === 0 ? (
                <p className="text-center text-gray-400 text-sm mt-8">Sin registros</p>
              ) : (
                filtradas.map((esc, i) => (
                  <div
                    key={esc.nit}
                    className="grid grid-cols-6 text-sm text-gray-700 px-4 py-2 border-b border-gray-100 hover:bg-gray-50 items-center"
                  >
                    <span className="text-center">{i + 1}</span>
                    <span className="text-center">{esc.codigo}</span>
                    <span className="text-center">{esc.nombre}</span>
                    <span className="text-center">{esc.nit}</span>
                    <span className="text-center">{esc.nivel}</span>
                    <span className="text-center">
                      <button
                        onClick={() => handleEliminar(esc.nit)}
                        className="text-xs text-white px-3 py-1 rounded-lg bg-red-500 hover:bg-red-600 transition-colors"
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
