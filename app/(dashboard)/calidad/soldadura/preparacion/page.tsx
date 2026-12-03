"use client"

import Link from "next/link"
import { CheckCircle2, ChevronRight, CircleAlert } from "lucide-react"

import { usePreparacion } from "@/features/soldadura/api/use-soldadura"
import { Encabezado } from "@/features/soldadura/components/comunes"

/** Cuántos faltantes se listan por punto antes de resumir el resto. */
const MAX_FALTANTES = 8

/**
 * Preparación del proyecto: lo que tiene que estar cargado antes de soldar, según el
 * proceso estándar (proveedores, soldadores, WPS, personal de END, matriz de END,
 * isométricos y catálogos). Cada punto dice lo que falta y lleva a la pantalla donde se
 * resuelve. No bloquea nada: es una lista de control.
 */
export default function PreparacionPage() {
  const { data, isLoading } = usePreparacion()
  const lista = data ?? []
  const listos = lista.filter((p) => p.ok).length

  return (
    <div className="space-y-4">
      <Encabezado
        titulo="Preparación del proyecto"
        descripcion="Lo que el proyecto tiene que tener cargado antes de empezar a soldar. Cada punto lleva a la pantalla donde se completa."
      />

      {!isLoading && lista.length > 0 && (
        <div className="max-w-3xl">
          <div className="flex items-center justify-between text-sm mb-1">
            <span className="font-medium">{listos === lista.length ? "El proyecto está listo para soldar." : `${listos} de ${lista.length} puntos completos`}</span>
          </div>
          <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
            <div className={`h-full ${listos === lista.length ? "bg-green-600" : "bg-amber-500"}`} style={{ width: `${(listos / lista.length) * 100}%` }} />
          </div>
        </div>
      )}

      <div className="space-y-2 max-w-3xl">
        {isLoading && <p className="text-sm text-muted-foreground">Cargando…</p>}
        {lista.map((p) => (
          <div key={p.clave} className={`rounded-lg border bg-white p-4 ${p.ok ? "" : "border-amber-200"}`}>
            <div className="flex items-start gap-3">
              {p.ok
                ? <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
                : <CircleAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium">{p.titulo}</p>
                  <Link href={p.pantalla} className="text-sm text-blue-700 hover:underline inline-flex items-center shrink-0">
                    Ir <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
                <p className="text-sm text-muted-foreground">{p.detalle}</p>
                {p.faltantes.length > 0 && (
                  <ul className="mt-2 text-sm text-amber-800 list-disc pl-5 space-y-0.5">
                    {p.faltantes.slice(0, MAX_FALTANTES).map((f) => <li key={f}>{f}</li>)}
                    {p.faltantes.length > MAX_FALTANTES && <li className="list-none -ml-5 text-muted-foreground">y {p.faltantes.length - MAX_FALTANTES} más.</li>}
                  </ul>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
