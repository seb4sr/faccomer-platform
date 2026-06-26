"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import logo from "./images/logo_blass.png";

const AZUL = "#003F87";

export default function Home() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("http://localhost:5000/api/v1/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        localStorage.setItem("faccomer_usuario", username);
        router.push("/dashboard");
      } else {
        setError(data.message || "Error al iniciar sesión");
      }
    } catch {
      setError("No se pudo conectar con el servidor");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center relative overflow-hidden"
      style={{ backgroundColor: AZUL }}>

      {/* Círculos decorativos de fondo */}
      <div className="absolute top-[-120px] right-[-120px] w-[400px] h-[400px] rounded-full opacity-10"
        style={{ backgroundColor: "#ffffff" }} />
      <div className="absolute bottom-[-80px] left-[-80px] w-[300px] h-[300px] rounded-full opacity-10"
        style={{ backgroundColor: "#ffffff" }} />
      <div className="absolute top-1/2 left-[-60px] w-[200px] h-[200px] rounded-full opacity-5"
        style={{ backgroundColor: "#ffffff" }} />

      {/* Card */}
      <div className="relative z-10 bg-white rounded-3xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">

        {/* Franja superior azul con logo */}
        <div className="flex flex-col items-center py-8 px-8 gap-3" style={{ backgroundColor: AZUL }}>
          <div className="rounded-2xl overflow-hidden border-2 border-white/20 bg-white/10 p-2">
            <Image src={logo} alt="FacComer" width={72} height={72} className="object-contain" />
          </div>
          <div className="text-center">
            <p className="text-white font-extrabold text-3xl tracking-widest leading-none">FacComer</p>
            <p className="text-blue-200 text-xs font-semibold uppercase tracking-[0.2em] mt-1">
              Comercializadora Blass
            </p>
          </div>
        </div>

        {/* Formulario */}
        <div className="px-8 py-8 flex flex-col gap-6">

          <div className="text-center">
            <p className="text-gray-800 font-bold text-lg">Bienvenido</p>
            <p className="text-gray-400 text-sm mt-0.5">Ingresa tus credenciales para continuar</p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">

            {/* Usuario */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold uppercase tracking-widest text-gray-500" htmlFor="username">
                Usuario
              </label>
              <div className="flex items-center border-2 rounded-xl px-4 py-2.5 gap-3 transition-colors"
                style={{ borderColor: username ? AZUL : "#e5e7eb" }}>
                <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"
                  style={{ color: username ? AZUL : "#9ca3af" }}>
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" strokeLinecap="round" />
                </svg>
                <input id="username" type="text" value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder="Ingresa tu usuario" required
                  className="flex-1 text-sm text-gray-800 outline-none placeholder-gray-400 bg-transparent" />
              </div>
            </div>

            {/* Contraseña */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold uppercase tracking-widest text-gray-500" htmlFor="password">
                Contraseña
              </label>
              <div className="flex items-center border-2 rounded-xl px-4 py-2.5 gap-3 transition-colors"
                style={{ borderColor: password ? AZUL : "#e5e7eb" }}>
                <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"
                  style={{ color: password ? AZUL : "#9ca3af" }}>
                  <rect x="3" y="11" width="18" height="11" rx="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" strokeLinecap="round" />
                </svg>
                <input id="password" type={showPass ? "text" : "password"} value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Ingresa tu contraseña" required
                  className="flex-1 text-sm text-gray-800 outline-none placeholder-gray-400 bg-transparent" />
                <button type="button" onClick={() => setShowPass(v => !v)}
                  className="shrink-0 text-gray-400 hover:text-gray-600 transition-colors">
                  {showPass ? (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" strokeLinecap="round" />
                      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" strokeLinecap="round" />
                      <line x1="1" y1="1" x2="23" y2="23" strokeLinecap="round" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" strokeLinecap="round" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-50 border border-red-200">
                <svg className="w-4 h-4 text-red-500 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" strokeLinecap="round" />
                  <line x1="12" y1="16" x2="12.01" y2="16" strokeLinecap="round" />
                </svg>
                <p className="text-red-600 text-sm font-medium">{error}</p>
              </div>
            )}

            <button type="submit" disabled={loading}
              className="mt-2 w-full py-3 rounded-xl text-white font-bold text-sm tracking-wide transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              style={{ backgroundColor: AZUL }}
              onMouseEnter={e => { if (!loading) e.currentTarget.style.backgroundColor = "#002d63"; }}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = AZUL)}>
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  Iniciando sesión...
                </span>
              ) : "Iniciar sesión"}
            </button>
          </form>

          <p className="text-center text-xs text-gray-400">
            Sistema de gestión de distribución de alimentos escolares
          </p>
        </div>
      </div>
    </main>
  );
}
