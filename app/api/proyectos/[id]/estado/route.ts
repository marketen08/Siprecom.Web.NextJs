import { NextRequest } from "next/server"
import { backendFetch } from "@/lib/server/backend-fetch"

// PATCH /api/proyectos/[id]/estado — mueve el estado del proyecto.
// Es el único camino: el PUT de edición no acepta `estado` (HF-010 del pentest).
// El backend valida la transición contra la matriz y devuelve 400 con el motivo.
export async function PATCH(
  request: NextRequest,
  context: RouteContext<"/api/proyectos/[id]/estado">,
) {
  const { id } = await context.params
  const body = await request.text()
  const res = await backendFetch(request, `/proyectos/${id}/estado`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body,
  })
  const data = await res.json().catch(() => ({ message: "Error" }))
  return Response.json(data, { status: res.status })
}
