import { useMutation, useQueryClient } from "@tanstack/react-query"
import { apiClient } from "@/lib/api-client"
import type { EstadoProyecto } from "../types"

/**
 * Cambia el estado del proyecto. Separado del update de metadatos a propósito: el
 * PUT de edición no acepta `estado` (HF-010 del pentest — por ahí se reabría un
 * proyecto CERRADO) y el backend valida la transición.
 *
 * Un 400 de transición no permitida llega como Error con el motivo del backend; el
 * ConfirmActionDialog lo muestra adentro del diálogo y no cierra.
 */
export function useUpdateProyectoEstado(id: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (estado: EstadoProyecto) =>
      apiClient.patch(`/api/proyectos/${id}/estado`, { estado }),
    onSuccess: () => {
      // Alcanza con el prefijo: el detalle es ["proyectos", id].
      queryClient.invalidateQueries({ queryKey: ["proyectos"] })
    },
  })
}
