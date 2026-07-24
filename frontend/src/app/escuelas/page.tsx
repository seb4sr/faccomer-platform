"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ConfirmModal from "../components/ConfirmModal";

const AZUL = "#003F87";

interface Escuela { codigo: string; nombre: string; nit: string; nivel: string; }

export default function Escuelas() {
  const router = useRouter();
  const [form, setForm] = useState({ nombre: "", nit: "", nivel: "", codigo: "" });
  const [escuelas, setEscuelas] = useState<Escuela[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [error, setError] = useState("");
  const [editando, setEditando] = useState<string | null>(null);
  const [formEdit, setFormEdit] = useState({ nombre: "", nivel: "", codigo: "" });
  const [confirmarEliminar, setConfirmarEliminar] = useState<Escuela | null>(null);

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
    const res = await fetch(`http://localhost:5000/api/v1/escuelas/${nit}`, { method: "DELETE" });
    if (res.ok) setEscuelas(escuelas.filter(e => e.nit !== nit));
    setConfirmarEliminar(null);
  }

  function iniciarEdicion(esc: Escuela) {
    setEditando(esc.nit);
    setFormEdit({ nombre: esc.nombre, nivel: esc.nivel, codigo: esc.codigo });
  }

  async function guardarEdicion(nit: string) {
    const res = await fetch(`http://localhost:5000/api/v1/escuelas/${nit}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formEdit),
    });
    if (res.ok) {
      setEscuelas(prev => prev.map(e => e.nit === nit ? { ...e, ...formEdit } : e));
      setEditando(null);
    }
  }

  const filtradas = escuelas.filter(esc =>
    [esc.nombre, esc.nit, esc.codigo, esc.nivel].join(" ").toLowerCase().includes(busqueda.toLowerCase())
  );

  return (
    <main className="min-h-screen bg-gray-100 flex flex-col">
      {confirmarEliminar && (
        <ConfirmModal
          mensaje={`¿Eliminar la escuela "${confirmarEliminar.nombre}" (NIT: ${confirmarEliminar.nit})?`}
          onConfirmar={() => handleEliminar(confirmarEliminar.nit)}
          onCancelar={() => setConfirmarEliminar(null)}
        />
      )}

      {/* Header azul */}
      <div className="w-full shadow-sm" style={{ backgroundColor: AZUL }}>
        <div className="max-w-6xl mx-auto px-8 py-4 flex items-center justify-between">
          <p className="font-bold text-white text-xl">Registro de Escuelas</p>
          <button
            onClick={() => router.push("/dashboard")}
            className="flex items-center gap-2 text-sm font-semibold text-white px-4 py-2 rounded-lg border border-white/30 transition-colors hover:bg-white/10"
          >
            ← Regresar
          </button>
        </div>
      </div>

      {/* Contenido */}
      <div className="flex-1 p-6 max-w-6xl mx-auto w-full">
        <div className="bg-white rounded-2xl border border-gray-200 p-6 flex gap-6 min-h-[520px]">

          {/* Panel izquierdo — formulario */}
          <div className="w-72 border border-gray-400 rounded-2xl flex flex-col items-center p-6 gap-4 shrink-0">
            <p className="text-yellow-600 font-semibold text-base">Añadir escuela al registro</p>
            <form onSubmit={handleRegistrar} className="flex flex-col gap-3 w-full">
              <input name="nombre" value={form.nombre} onChange={handleChange} placeholder="Nombre"
                className="border border-gray-400 rounded-lg py-2 px-4 text-center text-yellow-600 placeholder-yellow-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 w-full" />
              <input name="nit" value={form.nit} onChange={handleChange} placeholder="Nit"
                className="border border-gray-400 rounded-lg py-2 px-4 text-center text-yellow-600 placeholder-yellow-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 w-full" />
              <select name="nivel" value={form.nivel} onChange={e => setForm({ ...form, nivel: e.target.value })}
                className="border border-gray-400 rounded-lg py-2 px-4 text-center text-yellow-600 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 w-full bg-white">
                <option value="" disabled>Nivel</option>
                <option value="Primaria">Primaria</option>
                <option value="Diversificado">Diversificado</option>
              </select>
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
          <div className="flex-1 flex flex-col gap-3">
            <p className="text-blue-600 font-semibold text-sm text-right">Listado de Escuelas Registradas</p>
            <div className="flex items-center border border-blue-400 rounded-lg px-3 py-2 gap-2">
              <svg className="w-5 h-5 text-blue-500 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" strokeLinecap="round" />
              </svg>
              <input value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Buscar..."
                className="flex-1 text-sm outline-none text-gray-700" />
            </div>
            <div className="grid grid-cols-6 text-blue-600 text-sm font-semibold px-2">
              <span className="text-center">#</span>
              <span className="text-center">Codigo</span>
              <span className="text-center">Nombre</span>
              <span className="text-center">Nit</span>
              <span className="text-center">Nivel</span>
              <span className="text-center">Acciones</span>
            </div>
            <div className="flex-1 border border-gray-300 rounded-2xl overflow-y-auto">
              {filtradas.length === 0 ? (
                <p className="text-center text-gray-400 text-sm mt-8">Sin registros</p>
              ) : (
                filtradas.map((esc, i) => {
                  const enEdicion = editando === esc.nit;
                  const inputCls = "w-full text-center text-xs border rounded px-1 py-0.5 focus:outline-none focus:ring-1 focus:ring-blue-400 text-gray-700";
                  return (
                    <div key={esc.nit} className="grid grid-cols-6 text-sm text-gray-700 px-2 py-2 border-b border-gray-100 hover:bg-gray-50 items-center gap-1">
                      <span className="text-center">{i + 1}</span>

                      {/* Codigo */}
                      {enEdicion
                        ? <input value={formEdit.codigo} onChange={e => setFormEdit({ ...formEdit, codigo: e.target.value })} className={inputCls} />
                        : <span className="text-center">{esc.codigo}</span>}

                      {/* Nombre */}
                      {enEdicion
                        ? <input value={formEdit.nombre} onChange={e => setFormEdit({ ...formEdit, nombre: e.target.value })} className={inputCls} />
                        : <span className="text-center">{esc.nombre}</span>}

                      {/* Nit — nunca editable */}
                      <span className="text-center">{esc.nit}</span>

                      {/* Nivel */}
                      {enEdicion
                        ? <select value={formEdit.nivel} onChange={e => setFormEdit({ ...formEdit, nivel: e.target.value })}
                            className="w-full text-center text-xs border rounded px-1 py-0.5 focus:outline-none focus:ring-1 focus:ring-blue-400 text-gray-700 bg-white">
                            <option value="Primaria">Primaria</option>
                            <option value="Diversificado">Diversificado</option>
                          </select>
                        : <span className="text-center">{esc.nivel}</span>}

                      {/* Acciones */}
                      <div className="flex items-center justify-center gap-1">
                        {enEdicion ? (
                          <>
                            <button onClick={() => guardarEdicion(esc.nit)}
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
                            <button onClick={() => iniciarEdicion(esc)}
                              className="text-xs text-white px-2 py-1 rounded-lg transition-colors"
                              style={{ backgroundColor: AZUL }}
                              onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#002d63")}
                              onMouseLeave={e => (e.currentTarget.style.backgroundColor = AZUL)}>
                              Editar
                            </button>
                            <button onClick={() => setConfirmarEliminar(esc)}
                              className="text-xs text-white px-2 py-1 rounded-lg bg-red-500 hover:bg-red-600 transition-colors">
                              Eliminar
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </div>
      </div>

    </main>
  );
}
