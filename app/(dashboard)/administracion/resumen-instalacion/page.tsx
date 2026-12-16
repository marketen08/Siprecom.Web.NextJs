"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Loader2, LayoutDashboard, Mail, FolderKanban, Users } from "lucide-react"
import { apiClient } from "@/lib/api-client"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"

interface Conteo {
  etiqueta: string
  cantidad: number
}

interface ResumenInstalacion {
  generadoUtc: string
  instalacion: string
  proyectosTotal: number
  proyectosAbiertos: number
  proyectosPorEstado: Conteo[]
  /** Los que hoy pueden entrar. Resta las bajas: no es un acumulado de altas. */
  usuariosTotal: number
  usuariosDadosDeBaja: number
  usuariosActivos30Dias: number
  usuariosPorRol: Conteo[]
  /** Null salvo para SuperAdmin: son datos de la relación comercial. */
  licenciasBase: number | null
  /** Null salvo para SuperAdmin. Ojo: 0 es un dato real (todavía no se muestreó), null es "no corresponde". */
  picoConcurrenciaMes: number | null
  mailSuperAdminActivo: boolean
  mailAdminGlobalActivo: boolean
  destinatariosDelSemanal: number
}

function fechaHora(iso: string): string {
  const d = new Date(iso)
  return isNaN(d.getTime())
    ? "—"
    : d.toLocaleString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })
}

function Dato({ valor, titulo, nota }: { valor: number; titulo: string; nota: string }) {
  return (
    <Card className="p-4">
      <p className="text-3xl font-bold text-gray-900">{valor}</p>
      <p className="mt-1 text-sm font-medium text-gray-700">{titulo}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{nota}</p>
    </Card>
  )
}

function Desglose({ titulo, items, icono: Icono }: { titulo: string; items: Conteo[]; icono: typeof Users }) {
  if (items.length === 0) return null
  return (
    <Card className="p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-gray-900">
        <Icono className="h-4 w-4 text-blue-700" /> {titulo}
      </p>
      <table className="mt-3 w-full text-sm">
        <tbody>
          {items.map((i) => (
            <tr key={i.etiqueta} className="border-t border-gray-100">
              <td className="py-1.5 text-gray-700">{i.etiqueta}</td>
              <td className="py-1.5 text-right font-semibold text-gray-900">{i.cantidad}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  )
}

export default function ResumenInstalacionPage() {
  const [enviando, setEnviando] = useState(false)
  const [resultado, setResultado] = useState<string | null>(null)
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null)

  const { data, isLoading, error } = useQuery({
    queryKey: ["resumen-instalacion"],
    queryFn: () => apiClient.get<ResumenInstalacion>("/api/resumen-instalacion"),
  })

  async function enviarAhora() {
    setErrorEnvio(null)
    setResultado(null)
    setEnviando(true)
    try {
      const r = await apiClient.post<{ enviadoA: string }>("/api/resumen-instalacion/enviar-prueba", {})
      setResultado(`Enviado a ${r.enviadoA}.`)
    } catch (e) {
      setErrorEnvio((e as Error).message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="max-w-4xl space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900">
            <LayoutDashboard className="h-6 w-6 text-blue-700" /> Resumen de la plataforma
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Proyectos y usuarios de {data?.instalacion ?? "esta instalación"}. Resumen de uso
            sobre la plataforma.
          </p>
        </div>
        <Button variant="outline" onClick={enviarAhora} disabled={enviando || isLoading}>
          {enviando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}
          Enviarme uno de prueba
        </Button>
      </div>

      {resultado && (
        <div className="rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">
          {resultado} Va sólo a tu dirección y no mueve la cadencia: el resumen semanal sigue
          saliendo cuando le toca.
        </div>
      )}
      {errorEnvio && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {errorEnvio}
        </div>
      )}

      {isLoading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Contando…
        </div>
      )}
      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          No se pudo cargar el resumen: {(error as Error).message}
        </div>
      )}

      {data && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Dato
              valor={data.proyectosAbiertos}
              titulo="Proyectos abiertos"
              nota="en preparación, en curso o en cierre"
            />
            <Dato
              valor={data.proyectosTotal}
              titulo="Proyectos cargados"
              nota="incluye completados y cancelados"
            />
            <Dato
              valor={data.usuariosActivos30Dias}
              titulo="Usuarios activos"
              nota="con actividad en los últimos 30 días"
            />
            {/* Los dados de baja van en la nota y no en una quinta tarjeta: el grid
                es de cuatro y una quinta queda sola en la fila de abajo. El número
                igual tiene que estar a la vista, porque explica por qué los
                habilitados pueden bajar de una semana a la otra. */}
            <Dato
              valor={data.usuariosTotal}
              titulo="Usuarios habilitados"
              nota={
                data.usuariosDadosDeBaja === 0
                  ? "con acceso a la plataforma"
                  : `con acceso — ${data.usuariosDadosDeBaja} ${
                      data.usuariosDadosDeBaja === 1 ? "dado" : "dados"
                    } de baja aparte`
              }
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Desglose titulo="Proyectos por estado" items={data.proyectosPorEstado} icono={FolderKanban} />
            <Desglose titulo="Usuarios por rol" items={data.usuariosPorRol} icono={Users} />
          </div>

          {/* La tarjeta de concurrencia sólo existe si el backend mandó los datos, y
              sólo se los manda al SuperAdmin. Se chequea contra null y no por
              falsy: un pico de 0 es un dato real y tiene que mostrarse. */}
          <div className="grid gap-3 sm:grid-cols-2">
            {data.picoConcurrenciaMes !== null && data.licenciasBase !== null && (
              <Card className="p-4">
                <p className="text-sm font-semibold text-gray-900">Concurrencia</p>
                <p className="mt-2 text-sm text-gray-700">
                  Pico del mes en curso:{" "}
                  <span className="font-semibold">{data.picoConcurrenciaMes}</span> sobre{" "}
                  <span className="font-semibold">{data.licenciasBase}</span> licencias base.
                </p>
              </Card>
            )}

            <Card className="p-4">
              <p className="text-sm font-semibold text-gray-900">Resumen semanal por mail</p>
              {!data.mailSuperAdminActivo && !data.mailAdminGlobalActivo ? (
                <p className="mt-2 text-sm text-gray-700">
                  Apagado. Se prende por rol desde Funcionalidades — SuperAdmin y AdminGlobal
                  son independientes.
                </p>
              ) : (
                <>
                  <p className="mt-2 text-sm text-gray-700">
                    Activo para{" "}
                    <span className="font-semibold">
                      {[
                        data.mailSuperAdminActivo && "SuperAdmin",
                        data.mailAdminGlobalActivo && "AdminGlobal",
                      ]
                        .filter(Boolean)
                        .join(" y ")}
                    </span>
                    .
                  </p>
                  <p className="mt-1 text-sm text-gray-700">
                    {data.destinatariosDelSemanal === 0 ? (
                      // Flag prendido y nadie detrás: se ve igual de bien que funcionando,
                      // y es la forma en que esto falla en silencio.
                      <span className="text-amber-700">
                        Pero no hay nadie con ese rol y email cargado, así que no sale ningún
                        correo.
                      </span>
                    ) : data.destinatariosDelSemanal === 1 ? (
                      "Le llega a 1 persona."
                    ) : (
                      `Le llega a ${data.destinatariosDelSemanal} personas.`
                    )}
                  </p>
                </>
              )}
            </Card>
          </div>

          <p className="text-xs text-muted-foreground">Datos al {fechaHora(data.generadoUtc)} (UTC).</p>
        </>
      )}
    </div>
  )
}
