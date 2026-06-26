"use client";

import { useRouter } from "next/navigation";

const AZUL = "#003F87";

export default function Bolsa() {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-gray-100 flex flex-col">

      {/* Header azul */}
      <div className="w-full shadow-sm" style={{ backgroundColor: AZUL }}>
        <div className="max-w-5xl mx-auto px-8 py-4 flex items-center justify-between">
          <p className="font-bold text-white text-xl">Gestión de Opción de Bolsa de Alimentos</p>
          <button
            onClick={() => router.push("/dashboard")}
            className="flex items-center gap-2 text-sm font-semibold text-white px-4 py-2 rounded-lg border border-white/30 transition-colors hover:bg-white/10 shrink-0"
          >
            ← Regresar
          </button>
        </div>
      </div>

      {/* Contenido */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-6 w-72">
          <button
            onClick={() => router.push("/bolsa/primaria")}
            className="w-full border-2 rounded-xl py-4 px-6 text-center font-semibold text-white transition-colors text-sm"
            style={{ backgroundColor: AZUL, borderColor: AZUL }}
            onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#002d63")}
            onMouseLeave={e => (e.currentTarget.style.backgroundColor = AZUL)}
          >
            Gestión de Opciones de Primaria
          </button>
          <button
            onClick={() => router.push("/bolsa/diversificado")}
            className="w-full border-2 rounded-xl py-4 px-6 text-center font-semibold text-white transition-colors text-sm"
            style={{ backgroundColor: AZUL, borderColor: AZUL }}
            onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#002d63")}
            onMouseLeave={e => (e.currentTarget.style.backgroundColor = AZUL)}
          >
            Gestión de Opciones de Diversificado
          </button>
        </div>
      </div>

    </main>
  );
}
