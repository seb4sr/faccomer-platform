"use client";

import { useRouter } from "next/navigation";

export default function Bolsa() {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-gray-100 flex items-center justify-center p-6">
      <div className="w-full max-w-5xl bg-white rounded-3xl border border-gray-300 p-8 flex flex-col min-h-[520px]">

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

        {/* Contenido centrado */}
        <div className="flex-1 flex flex-col items-center justify-center gap-6">
          <p className="text-blue-600 font-semibold text-lg text-center">
            Gestion de Opcion de Bolsa de Alimentos
          </p>

          <div className="flex flex-col gap-4 w-72">
            <button
              onClick={() => router.push("/bolsa/primaria")}
              className="w-full border border-gray-800 rounded-lg py-3 px-6 text-center text-gray-800 hover:bg-gray-100 transition-colors text-sm font-medium"
            >
              Gestion de Opciones de Primaria
            </button>
            <button
              onClick={() => router.push("/bolsa/diversificado")}
              className="w-full border border-gray-800 rounded-lg py-3 px-6 text-center text-gray-800 hover:bg-gray-100 transition-colors text-sm font-medium"
            >
              Gestion de Opciones de Diversificado
            </button>
          </div>
        </div>

      </div>
    </main>
  );
}
