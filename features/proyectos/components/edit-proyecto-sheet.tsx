"use client"

import { useOpenProyecto } from "../hooks/use-open-proyecto"
import { useGetProyecto } from "../api/use-get-proyecto"
import { useUpdateProyecto } from "../api/use-update-proyecto"
import { ProyectoForm } from "./proyecto-form"
import { CambiarEstadoProyecto } from "./cambiar-estado-proyecto"
import type { ProyectoFormValues } from "../schema"

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"

export function EditProyectoSheet() {
  const { id, isOpen, close } = useOpenProyecto()
  const { data, isLoading } = useGetProyecto(id)
  const mutation = useUpdateProyecto(id ?? "")

  const proyecto = data?.data

  const onSubmit = (values: ProyectoFormValues) => {
    mutation.mutate(
      {
        nombre: values.nombre,
        // Sin trim ni mayúsculas acá: lo normaliza el backend, que es el único que
        // además valida la unicidad contra el mismo valor normalizado.
        codigo: values.codigo ?? null,
        clienteId: values.clienteId,
        contratistaId: values.contratistaId,
        observaciones: values.observaciones,
      },
      { onSuccess: close }
    )
  }

  return (
    <Sheet open={isOpen} onOpenChange={close}>
      <SheetContent className="w-full sm:max-w-lg! overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Editar proyecto</SheetTitle>
          <SheetDescription>
            Modificá los datos del proyecto.
          </SheetDescription>
        </SheetHeader>
        <div className="mt-6 px-4 pb-6">
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Cargando...</p>
          ) : proyecto ? (
            <div className="space-y-6">
              {/* Aparte del form: el estado no viaja en el PUT de edición. */}
              <CambiarEstadoProyecto proyecto={proyecto} />
              <ProyectoForm
                defaultValues={proyecto}
                onSubmit={onSubmit}
                isPending={mutation.isPending}
                onCancel={close}
                mostrarEstado={false}
              />
            </div>
          ) : (
            <p className="text-sm text-destructive">No se pudo cargar el proyecto.</p>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
