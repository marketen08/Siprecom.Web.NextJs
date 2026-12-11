"use client"

import { Badge } from "@/components/ui/badge"
import { ConfirmActionDialog } from "@/components/ui/confirm-action-dialog"
import { useUpdateProyectoEstado } from "../api/use-update-proyecto-estado"
import { ESTADO_PROYECTO, type EstadoProyecto, type Proyecto } from "../types"

/**
 * Cambio de estado del proyecto, fuera del form de edición.
 *
 * Está aparte porque el PUT de edición no acepta `estado`: se saca a propósito desde
 * HF-010 del pentest, donde por ese body se podía revertir un proyecto CERRADO a
 * EN_CURSO y volver editables registros que ya eran evidencia auditable. Mientras el
 * select estuvo dentro del form, el estado viajaba igual en el body, el binder lo
 * descartaba y la pantalla contestaba 200 sin cambiar nada — un proyecto no se podía
 * cancelar y no había error que lo explicara.
 *
 * Los destinos los manda el backend en `estadosPosibles` (misma matriz que valida el
 * PATCH), así que la tabla de transiciones no está duplicada acá. Un botón por destino
 * en vez de un select: son dos a cuatro opciones y así se ve qué se puede hacer sin
 * abrir nada.
 */
export function CambiarEstadoProyecto({ proyecto }: { proyecto: Proyecto }) {
  const mutation = useUpdateProyectoEstado(proyecto.id)

  // undefined y [] NO son lo mismo, y confundirlos muestra algo falso: [] es un
  // estado final de verdad, undefined es un backend que todavía no manda el campo
  // —el front de un sitio puede deployarse antes que su API—. Tratando undefined
  // como [] la pantalla le diría "es un estado final" a todos los proyectos.
  const destinos = proyecto.estadosPosibles
  const backendSinSoporte = destinos === undefined

  return (
    <div className="rounded-lg border p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="space-y-0.5">
          <p className="text-sm font-medium">Estado</p>
          <p className="text-xs text-muted-foreground">
            Se cambia por separado de los datos del proyecto.
          </p>
        </div>
        <Badge variant="secondary">{ESTADO_PROYECTO[proyecto.estado] ?? proyecto.estado}</Badge>
      </div>

      {backendSinSoporte ? (
        <p className="text-xs text-muted-foreground">
          El cambio de estado todavía no está disponible en este servidor.
        </p>
      ) : destinos.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Un proyecto {ESTADO_PROYECTO[proyecto.estado] ?? proyecto.estado} no cambia de
          estado: es un estado final.
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {destinos.map((destino) => (
            <BotonCambioEstado
              key={destino}
              destino={destino}
              desde={proyecto.estado}
              nombre={proyecto.nombre}
              onConfirm={() => mutation.mutateAsync(destino)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

/**
 * Un diálogo por destino. Los que no tienen vuelta —CERRADO— van en rojo y avisan que
 * no se revierte; el resto es una confirmación común.
 */
function BotonCambioEstado({
  destino,
  desde,
  nombre,
  onConfirm,
}: {
  destino: EstadoProyecto
  desde: EstadoProyecto
  nombre: string
  onConfirm: () => Promise<unknown>
}) {
  const label = ESTADO_PROYECTO[destino] ?? String(destino)
  const esFinal = destino === 7 // CERRADO: no tiene salida en la matriz.

  return (
    <ConfirmActionDialog
      trigger={<span>Pasar a {label}</span>}
      triggerClassName={
        esFinal
          ? "inline-flex items-center justify-center h-8 rounded-md border border-destructive/40 px-3 text-xs font-medium text-destructive hover:bg-destructive/10"
          : "inline-flex items-center justify-center h-8 rounded-md border px-3 text-xs font-medium hover:bg-accent"
      }
      title={`¿Pasar el proyecto a ${label}?`}
      description={
        esFinal
          ? `"${nombre}" pasa de ${ESTADO_PROYECTO[desde]} a ${label}. Cerrado es un estado final: desde la aplicación no se puede volver atrás, porque los registros del proyecto quedan como evidencia auditable.`
          : `"${nombre}" pasa de ${ESTADO_PROYECTO[desde]} a ${label}.`
      }
      confirmText={`Pasar a ${label}`}
      pendingText="Cambiando..."
      variant={esFinal ? "destructive" : "default"}
      confirmPhrase={esFinal ? "CERRAR" : undefined}
      onConfirm={onConfirm}
    />
  )
}
