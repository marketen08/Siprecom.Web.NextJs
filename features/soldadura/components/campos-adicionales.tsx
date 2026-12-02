"use client"

import { CLASE_SELECT, Campo } from "@/features/soldadura/components/comunes"
import { TipoCampo, type CampoAdicional, type EntidadCampo } from "@/features/soldadura/types-juntas"

import { Input } from "@/components/ui/input"

/**
 * Los campos adicionales del proyecto (Data1..N) de una entidad, como inputs según su
 * tipo. Los valores van por id del campo; el backend valida y normaliza (número con
 * punto, fecha yyyy-MM-dd), así que acá solo se ayuda a cargar.
 */
export function CamposAdicionalesForm({ campos, entidad, valores, onChange }: {
  campos: CampoAdicional[]
  entidad: EntidadCampo
  valores: Record<string, string>
  onChange: (v: Record<string, string>) => void
}) {
  const deEntidad = campos.filter((c) => c.entidad === entidad)
  if (deEntidad.length === 0) return null
  const set = (id: string, v: string) => onChange({ ...valores, [id]: v })

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">Campos adicionales</p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {deEntidad.map((c) => (
          <Campo key={c.id} label={`${c.nombre}${c.obligatorio ? " *" : ""}`}>
            {c.tipo === TipoCampo.Lista ? (
              <select value={valores[c.id] ?? ""} onChange={(e) => set(c.id, e.target.value)} className={CLASE_SELECT}>
                <option value="">—</option>
                {c.opciones.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            ) : (
              <Input value={valores[c.id] ?? ""} onChange={(e) => set(c.id, e.target.value)}
                type={c.tipo === TipoCampo.Fecha ? "date" : "text"}
                inputMode={c.tipo === TipoCampo.Numero ? "decimal" : undefined} />
            )}
          </Campo>
        ))}
      </div>
    </div>
  )
}
