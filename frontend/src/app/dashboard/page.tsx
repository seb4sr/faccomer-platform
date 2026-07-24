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
      { label: "Registro de Escuelas", href: "/escuelas" },
      { label: "Gestión de Productos Perecederos y No Perecederos", href: "/productos" },
      { label: "Gestión de Opción de Bolsa de Alimentos", href: "/bolsa" },
    ],
  },
  {
    titulo: "Asignación",
    subtitulo: "Vinculación de escuelas con opciones",
    items: [
      { label: "Asignación de Escuela - Opción", href: "/asignacion" },
      { label: "Asignación de Alimentos Semanales - Escuela", href: "/asignacion-semanal" },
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
      { label: "Visualizar Surtido Semanal de Alimentos", href: "/visualizar-surtido" },
    ],
  },
  {
    titulo: "Facturación",
    subtitulo: "Generación y emisión de facturas",
    items: [
      { label: "Facturar", href: "/factura" },
      { label: "Factura Extraordinaria", href: "/factura-extraordinaria" },
      { label: "Consultar Factura", href: "/consultar-factura" },
      { label: "Anular Factura", href: "/anular-factura" },
    ],
  },
];

function IconoItem({ label }: { label: string }) {
  if (label === "Facturar") return (
    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="12" y1="12" x2="12" y2="17" strokeLinecap="round" />
      <line x1="9.5" y1="14.5" x2="14.5" y2="14.5" strokeLinecap="round" />
    </svg>
  );
  if (label === "Factura Extraordinaria") return (
    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <polygon points="12 11 13.2 13.8 16.2 14 14.1 15.8 14.9 18.7 12 17.1 9.1 18.7 9.9 15.8 7.8 14 10.8 13.8" strokeLinejoin="round" />
    </svg>
  );
  if (label === "Consultar Factura") return (
    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <circle cx="10.5" cy="10.5" r="6.5" />
      <line x1="15.5" y1="15.5" x2="21" y2="21" strokeLinecap="round" />
    </svg>
  );
  if (label === "Anular Factura") return (
    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="9" y1="12" x2="15" y2="18" strokeLinecap="round" />
      <line x1="15" y1="12" x2="9" y2="18" strokeLinecap="round" />
    </svg>
  );
  return null;
}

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
  const [usuario, setUsuario] = useState("");

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    setUsuario(localStorage.getItem("faccomer_usuario") || "admin");
  }, []);

  const fecha = now.toLocaleDateString("es-GT", {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
  });
  const hora = now.toLocaleTimeString("es-GT");

  return (
    <main className="min-h-screen bg-gray-100 flex flex-col">

      {/* ── Header superior ── */}
      <header className="w-full shadow-md" style={{ backgroundColor: AZUL }}>
        <div className="max-w-[1400px] mx-auto px-8 py-5 flex items-center justify-between gap-6">

          {/* Izquierda: logo + marca */}
          <div className="flex items-center gap-5">
            <div className="rounded-2xl overflow-hidden border-2 border-white/20 bg-white/10 p-1.5 shrink-0">
              <Image src={logo} alt="FacComer" width={80} height={80} className="object-contain" />
            </div>
            <div>
              <p className="text-white font-extrabold text-3xl tracking-widest leading-none">
                FacComer
              </p>
              <p className="text-blue-200 text-xs font-semibold uppercase tracking-[0.25em] mt-1">
                Platform · Comercializadora Blass
              </p>
            </div>
          </div>

          {/* Centro: reloj + fecha */}
          <div className="flex flex-col items-center">
            <p className="text-white font-bold text-2xl tabular-nums tracking-wide">{hora}</p>
            <p className="text-blue-200 text-xs font-medium capitalize mt-0.5">{fecha}</p>
          </div>

          {/* Derecha: usuario */}
          <div className="flex items-center gap-3">
            <div className="flex flex-col items-end">
              <p className="text-blue-200 text-xs font-semibold uppercase tracking-widest">Usuario</p>
              <p className="text-white font-bold text-base capitalize">{usuario}</p>
            </div>
            <div className="w-10 h-10 rounded-full border-2 border-white/30 flex items-center justify-center shrink-0"
              style={{ backgroundColor: "rgba(255,255,255,0.15)" }}>
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" strokeLinecap="round" />
              </svg>
            </div>
          </div>

        </div>
      </header>

      {/* ── Contenido: secciones ── */}
      <div className="flex-1 flex items-start justify-center p-8">
        <div className="w-full max-w-[1400px] grid grid-cols-2 gap-5">
          {secciones.map((sec) => (
            <div
              key={sec.titulo}
              className="flex flex-col rounded-2xl overflow-hidden border border-gray-200 shadow-sm bg-white"
            >
              {/* Encabezado sección */}
              <div className="px-5 py-4" style={{ backgroundColor: AZUL }}>
                <div className="flex items-center gap-2.5 text-white">
                  <IconoSeccion id={sec.titulo} />
                  <p className="font-bold text-base tracking-wide">{sec.titulo}</p>
                </div>
                <p className="text-blue-200 text-xs mt-1 pl-7">{sec.subtitulo}</p>
              </div>

              {/* Items */}
              <div className="flex flex-col flex-1 overflow-hidden rounded-b-2xl">
                {sec.items.map((item, idx) =>
                  sec.titulo === "Facturación" ? (
                    <button
                      key={item.label}
                      onClick={() => item.href && router.push(item.href)}
                      disabled={!item.href}
                      className="flex items-center justify-center gap-2.5 py-3 px-5 text-sm font-semibold text-white rounded-xl transition-colors disabled:opacity-50 mx-4 my-1.5"
                      style={{ backgroundColor: AZUL, width: "calc(100% - 2rem)" }}
                      onMouseEnter={e => { if (item.href) e.currentTarget.style.backgroundColor = AZUL_HOVER; }}
                      onMouseLeave={e => (e.currentTarget.style.backgroundColor = AZUL)}
                    >
                      <IconoItem label={item.label} />
                      {item.label}
                    </button>
                  ) : (
                    <button
                      key={item.label}
                      onClick={() => router.push(item.href)}
                      className="w-full text-left px-5 py-3 text-sm font-medium transition-colors"
                      style={{
                        backgroundColor: idx % 2 === 0 ? "#eef4ff" : "#ffffff",
                        color: "#1e3a5f",
                      }}
                      onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#dbeafe")}
                      onMouseLeave={e => (e.currentTarget.style.backgroundColor = idx % 2 === 0 ? "#eef4ff" : "#ffffff")}
                    >
                      {item.label}
                    </button>
                  )
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

    </main>
  );
}
