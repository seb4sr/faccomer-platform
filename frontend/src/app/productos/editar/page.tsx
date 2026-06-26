"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";

interface Producto {
  codigo: string;
  nombre: string;
  precio: string;
  precio_compra: string;
  clasificacion: string;
  unidad_medida: string;
}

function EditarForm() {
  const router = useRouter();
  const params = useSearchParams();
  const codigoOriginal = params.get("codigo") ?? "";

  const [producto, setProducto] = useState<Producto | null>(null);
  const [form, setForm] = useState({ nombre: "", precio: "", precio_compra: "", unidad_medida: "", codigo: "" });
  const [error, setError] = useState("");
  const [guardado, setGuardado] = useState(false);

  useEffect(() => {
    fetch("http://localhost:5000/api/v1/productos")
      .then(res => res.json())
      .then((data: Producto[]) => {
        const encontrado = data.find(p => p.codigo === codigoOriginal) ?? null;
        setProducto(encontrado);
        if (encontrado) {
          setForm({ nombre: encontrado.nombre, precio: encontrado.precio, precio_compra: encontrado.precio_compra ?? "", unidad_medida: encontrado.unidad_medida, codigo: encontrado.codigo });
        }
      });
  }, [codigoOriginal]);

  async function handleConfirmar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    const res = await fetch(`http://localhost:5000/api/v1/productos/${codigoOriginal}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    const data = await res.json();

    if (res.ok) {
      setGuardado(true);
      setTimeout(() => router.push("/productos"), 800);
    } else {
      setError(data.message || "Error al editar");
    }
  }

  if (!producto) {
    return <p className="text-center text-gray-400 mt-20">Cargando producto...</p>;
  }

  return (
    <main className="min-h-screen bg-gray-100 flex items-center justify-center p-6">
      <div className="w-full max-w-lg bg-white rounded-3xl border border-gray-300 p-8 flex flex-col gap-5">

        {/* Cabecera */}
        <div className="flex justify-between items-center">
          <p className="text-yellow-600 font-semibold text-base">Edicion de Producto</p>
          <button
            onClick={() => router.push("/productos")}
            className="flex items-center gap-2 text-sm font-semibold text-white px-4 py-2 rounded-lg transition-colors"
            style={{ backgroundColor: "#003F87" }}
            onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#002d63")}
            onMouseLeave={e => (e.currentTarget.style.backgroundColor = "#003F87")}
          >
            ← Regresar
          </button>
        </div>

        <form onSubmit={handleConfirmar} className="flex flex-col gap-4">
          <input
            value={form.nombre}
            onChange={e => setForm({ ...form, nombre: e.target.value })}
            placeholder="Nombre"
            required
            className="border border-gray-400 rounded-lg py-2 px-4 text-center text-yellow-600 placeholder-yellow-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 w-full"
          />

          <input
            value={form.precio_compra}
            onChange={e => setForm({ ...form, precio_compra: e.target.value })}
            placeholder="Precio Compra"
            type="number"
            min="0"
            step="0.01"
            className="border border-gray-400 rounded-lg py-2 px-4 text-center text-gray-700 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 w-full"
          />
          <div className="flex flex-col gap-1">
            <input
              value={form.precio}
              onChange={e => setForm({ ...form, precio: e.target.value })}
              placeholder="Precio Venta"
              type="number"
              min="0"
              step="0.01"
              required
              className="border border-gray-400 rounded-lg py-2 px-4 text-center text-gray-700 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 w-full"
            />
            {form.precio_compra && (
              <p className="text-xs text-center text-blue-500 font-medium">
                Precio venta sugerido: Q{(Math.ceil(parseFloat(form.precio_compra) * 1.25 / 0.25) * 0.25).toFixed(2)}
              </p>
            )}
          </div>
          <input
            value={form.unidad_medida}
            onChange={e => setForm({ ...form, unidad_medida: e.target.value })}
            placeholder="Unidad de Medida"
            required
            className="border border-gray-400 rounded-lg py-2 px-4 text-center text-gray-700 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 w-full"
          />
          <input
            value={form.codigo}
            onChange={e => setForm({ ...form, codigo: e.target.value })}
            placeholder="Codigo"
            required
            className="border border-gray-400 rounded-lg py-2 px-4 text-center text-gray-700 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 w-full"
          />

          {error && <p className="text-red-500 text-xs text-center">{error}</p>}
          {guardado && <p className="text-green-600 text-xs text-center">Guardado correctamente</p>}

          <div className="flex justify-between mt-2">
            <button
              type="submit"
              className="px-6 py-2 rounded-lg text-white text-sm font-semibold transition-colors"
              style={{ backgroundColor: "#003F87" }}
              onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#002d63")}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = "#003F87")}
            >
              Confirmar Edicion
            </button>
            <button
              type="button"
              onClick={() => router.push("/productos")}
              className="px-6 py-2 rounded-lg text-sm font-semibold border border-gray-400 text-gray-600 hover:bg-gray-100 transition-colors"
            >
              Cancelar
            </button>
          </div>
        </form>

      </div>
    </main>
  );
}

export default function EditarProducto() {
  return (
    <Suspense>
      <EditarForm />
    </Suspense>
  );
}
