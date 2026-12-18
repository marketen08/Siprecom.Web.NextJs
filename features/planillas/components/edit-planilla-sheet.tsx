"use client"

import { useOpenPlanilla } from "../hooks/use-open-planilla"
import { useGetPlanilla } from "../api/use-get-planilla"
import { useUpdatePlanilla } from "../api/use-update-planilla"
import { useAsignarEquipoPlanilla } from "@/features/equipos/api/use-equipos"
import { PlanillaForm } from "./planilla-form"
import { PlanillaColecciones } from "./planilla-colecciones"
import { PlanillaRevision } from "./planilla-revision"
import {
  FUNCIONALIDAD,
  useFuncionalidadPlataforma,
} from "@/features/funcionalidades/api/use-funcionalidades-plataforma"
import type { PlanillaFormValues } from "../schema"
import type { ApiError } from "@/lib/api-client"

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"

export function EditPlanillaSheet() {
  const { id, isOpen, close } = useOpenPlanilla()
  const { data: planillaResult, isLoading } = useGetPlanilla(id)
  const planilla = (planillaResult as any)?.data ?? planillaResult
  const mutation = useUpdatePlanilla()
  const mover = useAsignarEquipoPlanilla()
  const hayColecciones = useFuncionalidadPlataforma(FUNCIONALIDAD.coleccionesPlanillas)

  /**
   * Guardar son hasta DOS llamadas, porque el equipo dueño no viaja en el update.
   *
   * `PlanillaUpdateDTO` no tiene `EquipoId` y el mapeo lo ignora explícitamente: así un
   * body armado a mano no puede mudar una planilla a un equipo ajeno de paso, mientras
   * edita el nombre. Mover de equipo tiene endpoint propio (`PUT /planillas/{id}/equipo`,
   * solo AdminGlobal), y hasta acá nadie lo llamaba — de ahí que el selector pareciera
   * guardar y la planilla siguiera en su equipo de siempre.
   *
   * El movimiento va PRIMERO para que un rechazo deje todo como estaba en vez de guardar
   * la mitad. Si el que falla es el update de atrás, reintentar es inofensivo: el equipo
   * ya coincide y la primera llamada se saltea sola.
   */
  const onSubmit = async (values: PlanillaFormValues) => {
    const destino = values.equipoId ?? null
    if (destino !== (planilla?.equipoId ?? null)) {
      try {
        await mover.mutateAsync({ planillaId: id!, equipoId: destino })
      } catch {
        return // el banner de abajo muestra el motivo
      }
    }
    mutation.mutate({ ...values, id: id! }, { onSuccess: close })
  }

  return (
    <Sheet open={isOpen} onOpenChange={close}>
      <SheetContent className="w-full sm:max-w-lg! overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Editar planilla</SheetTitle>
          <SheetDescription>
            Modificá los datos de la planilla.
          </SheetDescription>
        </SheetHeader>
        <div className="mt-6 px-4 pb-6">
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Cargando...</p>
          ) : planilla ? (
            <>
              <div className="mb-4">
                <PlanillaRevision planilla={planilla} />
              </div>
              <PlanillaForm
                defaultValues={planilla}
                onSubmit={onSubmit}
                isPending={mutation.isPending || mover.isPending}
                onCancel={close}
                serverErrors={(mutation.error as ApiError | null)?.body?.errors}
                opcionesAvanzadas={
                  hayColecciones && planilla.puedeEditar !== false
                    ? <PlanillaColecciones planilla={planilla} />
                    : undefined
                }
              />
              {(mutation.isError || mover.isError) && (
                <div className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 whitespace-pre-line">
                  {(mover.error as Error)?.message
                    ?? (mutation.error as Error)?.message
                    ?? "Error al guardar la planilla."}
                </div>
              )}
            </>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  )
}
