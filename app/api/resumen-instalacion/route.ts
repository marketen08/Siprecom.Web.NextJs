import { NextRequest } from "next/server"
import { backendFetch } from "@/lib/server/backend-fetch"

// GET /api/resumen-instalacion → conteo de proyectos y usuarios de esta instalación
export async function GET(request: NextRequest) {
  const res = await backendFetch(request, "/resumen-instalacion")
  const data = await res.json()
  return Response.json(data, { status: res.status })
}
