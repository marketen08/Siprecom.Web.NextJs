"use client"

import { proveedores as apiProveedores } from "@/features/soldadura/api/use-soldadura"
import { CLASE_SELECT } from "@/features/soldadura/components/comunes"

import { Input } from "@/components/ui/input"

export interface Laboratorio {
  /** Laboratorio del padrón, habilitado en el proyecto. */
  proveedorId: string
  /** Texto libre, para uno que no está en el padrón. Solo vale sin proveedor. */
  texto: string
}

const OTRO = "__otro__"

/**
 * El laboratorio de un pedido o un informe de END: uno de los habilitados en el proyecto
 * o, para uno que no está en el padrón, "Otro" con el nombre escrito.
 */
export function SelectorLaboratorio({ valor, onChange, otro, onOtro }: {
  valor: Laboratorio
  onChange: (v: Laboratorio) => void
  /** Si está elegido "Otro" (lo maneja quien lo usa, porque el texto puede estar vacío). */
  otro: boolean
  onOtro: (v: boolean) => void
}) {
  const { data } = apiProveedores.useList()
  const labs = (data ?? []).filter((p) => p.habilitado && p.esLaboratorio)
  const seleccion = otro ? OTRO : valor.proveedorId

  return (
    <div className="space-y-1.5">
      <select value={seleccion} className={CLASE_SELECT}
        onChange={(e) => {
          if (e.target.value === OTRO) { onOtro(true); onChange({ proveedorId: "", texto: valor.texto }) }
          else { onOtro(false); onChange({ proveedorId: e.target.value, texto: "" }) }
        }}>
        <option value="">—</option>
        {labs.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}
        <option value={OTRO}>Otro (no está en el padrón)…</option>
      </select>
      {otro && <Input value={valor.texto} onChange={(e) => onChange({ proveedorId: "", texto: e.target.value })} placeholder="Nombre del laboratorio" />}
    </div>
  )
}
