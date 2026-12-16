import { NextRequest } from "next/server"
import { backendFetch } from "@/lib/server/backend-fetch"

// GET /api/licenciamiento/instalacion → { nombre, efectivo }
export async function GET(request: NextRequest) {
  const res = await backendFetch(request, "/licenciamiento/instalacion")
  const data = await res.json()
  return Response.json(data, { status: res.status })
}

// PUT /api/licenciamiento/instalacion  Body: { nombre }
export async function PUT(request: NextRequest) {
  const body = await request.json()
  const res = await backendFetch(request, "/licenciamiento/instalacion", {
    method: "PUT",
    body: JSON.stringify(body),
  })
  const data = await res.json()
  return Response.json(data, { status: res.status })
}
