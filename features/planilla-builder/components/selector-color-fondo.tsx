"use client"

import type { ColorFondo } from "@/features/planillas/types"
import { COLOR_FONDO_LABEL, COLOR_FONDO_HEX } from "@/features/planillas/types"
import { Label } from "@/components/ui/label"

interface SelectorColorFondoProps {
  value: ColorFondo
  onChange: (value: ColorFondo) => void
  disabled?: boolean
  /** Texto del label. Default "Fondo". */
  etiqueta?: string
}

/**
 * Select del color de fondo de un bloque (Label / Nota / Espacio) o de la banda de
 * título de una sección.
 *
 * Reemplaza al checkbox "Fondo gris" que había en cada lugar. Va como componente y no
 * como tres copias del mismo `<select>` porque son tres pantallas distintas (la tarjeta
 * del campo, el alta de campo y el panel de secciones) y los colores tienen que ser los
 * mismos en las tres.
 *
 * La muestra de color va al lado y en estilo inline, con el hex de COLOR_FONDO_HEX: es
 * el mismo valor que imprime el PDF, así que lo que se elige acá es lo que sale en la
 * hoja. Con una clase de Tailwind serían dos colores parecidos pero distintos.
 */
export function SelectorColorFondo({
  value,
  onChange,
  disabled,
  etiqueta = "Fondo",
}: SelectorColorFondoProps) {
  const hex = COLOR_FONDO_HEX[value]

  return (
    <div className="flex items-center gap-2">
      <Label className="text-xs">{etiqueta}</Label>
      <select
        className="h-8 rounded-md border border-input bg-white px-2 text-sm"
        value={value}
        onChange={(e) => onChange(Number(e.target.value) as ColorFondo)}
        disabled={disabled}
      >
        {Object.entries(COLOR_FONDO_LABEL).map(([k, v]) => (
          <option key={k} value={k}>{v}</option>
        ))}
      </select>
      <span
        className="h-5 w-5 shrink-0 rounded border border-gray-300"
        style={{
          backgroundColor: hex,
          // Sin color, un cuadrito blanco no se distingue del fondo de la tarjeta:
          // la diagonal deja claro que la opción es "sin fondo" y no "blanco".
          backgroundImage: hex
            ? undefined
            : "linear-gradient(to top right, transparent 46%, #d1d5db 46%, #d1d5db 54%, transparent 54%)",
        }}
        aria-hidden
      />
    </div>
  )
}
