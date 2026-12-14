import { NextRequest } from "next/server"
import { backendFetch } from "@/lib/server/backend-fetch"

// POST /api/resumen-instalacion/enviar-prueba → manda el resumen ahora, sin esperar al semanal
export async function POST(request: NextRequest) {
  const res = await backendFetch(request, "/resumen-instalacion/enviar-prueba", {
    method: "POST",
  })
  const data = await res.json()
  return Response.json(data, { status: res.status })
}
