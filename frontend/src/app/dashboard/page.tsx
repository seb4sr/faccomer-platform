"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import logo from "../images/logo_blass.png";

const AZUL = "#003F87";
const AZUL_HOVER = "#002d63";

interface MenuItem { label: string; href: string; }
interface Seccion { titulo: string; subtitulo: string; items: MenuItem[]; }

const secciones: Seccion[] = [
  {
    titulo: "Gestión",
    subtitulo: "Administración de datos maestros",
    items: [
      { label: "Gestión de Escuelas", href: "/escuelas" },
      { label: "Gestión de Productos Perecederos y No Perecederos", href: "/productos" },
      { label: "Gestión de Opción de Bolsa de Alimentos", href: "/bolsa" },
    ],
  },
  {
    titulo: "Asignación",
    subtitulo: "Vinculación de escuelas con opciones",
    items: [
      { label: "Asignación de Escuela - Opción", href: "/asignacion" },
    ],
  },
  {
    titulo: "Visualización",
    subtitulo: "Consulta y análisis de entregas",
    items: [
      { label: "Visualizar Escuela Opción", href: "/visualizar" },
      { label: "Visualización Específica de Escuela Opción para Empacar", href: "/empacar" },
      { label: "Visualización General de Escuelas Opción para Empacar", href: "/listado-general" },
      { label: "Visualización de Opción para Proforma", href: "/proforma" },
      { label: "Total de Productos por Entrega", href: "/total-productos" },
    ],
  },
  {
    titulo: "Facturación",
    subtitulo: "Generación y emisión de facturas",
    items: [
      { label: "Facturar", href: "/factura" },
      { label: "Factura Extraordinaria", href: "/factura-extraordinaria" },
    ],
  },
];

function IconoSeccion({ id }: { id: string }) {
  if (id === "Gestión") return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14" strokeLinecap="round" />
    </svg>
  );
  if (id === "Asignación") return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" strokeLinecap="round" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" strokeLinecap="round" />
    </svg>
  );
  if (id === "Visualización") return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" strokeLinecap="round" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" strokeLinecap="round" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <line x1="10" y1="9" x2="8" y2="9" />
    </svg>
  );
}

export default function Dashboard() {
  const router = useRouter();
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const fecha = now.toLocaleDateString("es-GT", {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
  });
  const hora = now.toLocaleTimeString("es-GT");

  return (
    <main className="min-h-screen bg-gray-100 flex items-center justify-center p-8">
      <div className="w-full max-w-[1200px] bg-white rounded-3xl border border-gray-200 p-10 flex gap-8 shadow-md">

        {/* Panel izquierdo — secciones */}
        <div className="flex-1 grid grid-cols-2 gap-5">
          {secciones.map((sec) => (
            <div
              key={sec.titulo}
              className="flex flex-col rounded-2xl overflow-hidden border border-gray-200 shadow-sm"
            >
              {/* Encabezado */}
              <div className="px-5 py-4" style={{ backgroundColor: AZUL }}>
                <div className="flex items-center gap-2.5 text-white">
                  <IconoSeccion id={sec.titulo} />
                  <p className="font-bold text-base tracking-wide">{sec.titulo}</p>
                </div>
                <p className="text-blue-200 text-xs mt-1 pl-7">{sec.subtitulo}</p>
              </div>

              {/* Items */}
              <div className="flex flex-col gap-1.5 p-4 bg-white flex-1">
                {sec.items.map((item) =>
                  sec.titulo === "Facturación" ? (
                    <button
                      key={item.label}
                      onClick={() => item.href && router.push(item.href)}
                      disabled={!item.href}
                      className="w-full py-3 px-5 text-sm font-semibold text-white rounded-xl transition-colors disabled:opacity-50"
                      style={{ backgroundColor: AZUL }}
                      onMouseEnter={e => { if (item.href) e.currentTarget.style.backgroundColor = AZUL_HOVER; }}
                      onMouseLeave={e => (e.currentTarget.style.backgroundColor = AZUL)}
                    >
                      {item.label}
                    </button>
                  ) : (
                    <button
                      key={item.label}
                      onClick={() => router.push(item.href)}
                      className="w-full text-left px-4 py-3 text-sm rounded-xl text-gray-700 font-medium transition-colors border border-transparent hover:border-blue-100 hover:bg-blue-50 hover:text-blue-800"
                    >
                      {item.label}
                    </button>
                  )
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Panel derecho — marca */}
        <div
          className="w-64 shrink-0 rounded-2xl flex flex-col items-center justify-between py-8 px-6 border-2"
          style={{ borderColor: AZUL, background: "linear-gradient(160deg, #f0f6ff 0%, #ffffff 60%, #e8f0fe 100%)" }}
        >
          {/* Nombre plataforma */}
          <div className="w-full text-center">
            <div
              className="inline-block px-5 py-2 rounded-xl mb-1"
              style={{ backgroundColor: AZUL }}
            >
              <p className="text-white font-bold text-lg tracking-widest">FacComer</p>
            </div>
            <p className="text-xs font-semibold uppercase tracking-widest mt-2" style={{ color: AZUL }}>
              Platform
            </p>
            <div className="mt-2 h-px w-12 mx-auto rounded" style={{ backgroundColor: AZUL, opacity: 0.3 }} />
          </div>

          {/* Logo */}
          <div
            className="rounded-2xl p-3 shadow-sm border"
            style={{ borderColor: "#c7d8f0", backgroundColor: "#fff" }}
          >
            <Image
              src={logo}
              alt="FacComer Logo"
              width={190}
              height={190}
              className="object-contain"
            />
          </div>

          {/* Reloj y fecha */}
          <div className="w-full text-center">
            <div className="h-px w-12 mx-auto rounded mb-3" style={{ backgroundColor: AZUL, opacity: 0.3 }} />
            <p
              className="text-2xl font-bold tabular-nums"
              style={{ color: AZUL }}
            >
              {hora}
            </p>
            <p className="text-xs font-medium mt-1 capitalize" style={{ color: "#b45309" }}>
              {fecha}
            </p>
          </div>
        </div>

      </div>
    </main>
  );
}
