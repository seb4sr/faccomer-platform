"use client";

const AZUL = "#003F87";

interface Props {
  mensaje: string;
  onConfirmar: () => void;
  onCancelar: () => void;
}

export default function ConfirmModal({ mensaje, onConfirmar, onCancelar }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ backgroundColor: "rgba(0,0,0,0.45)" }}
      onClick={onCancelar}>

      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 overflow-hidden"
        onClick={e => e.stopPropagation()}>

        {/* Header azul */}
        <div className="px-6 py-4 flex items-center gap-3" style={{ backgroundColor: AZUL }}>
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M10 11v6M14 11v6" strokeLinecap="round" />
            </svg>
          </div>
          <p className="text-white font-bold text-base">Confirmar eliminación</p>
        </div>

        {/* Cuerpo */}
        <div className="px-6 py-5 flex flex-col gap-5">
          <p className="text-gray-700 text-sm text-center leading-relaxed">{mensaje}</p>

          <div className="flex gap-3">
            <button onClick={onCancelar}
              className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors">
              Cancelar
            </button>
            <button onClick={onConfirmar}
              className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-red-500 hover:bg-red-600 transition-colors">
              Eliminar
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
