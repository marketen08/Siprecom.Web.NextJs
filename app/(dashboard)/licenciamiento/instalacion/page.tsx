"use client"

import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Loader2, Building2, Check } from "lucide-react"
import { apiClient } from "@/lib/api-client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"

interface InstalacionResponse {
  /** Lo que se configuró. Vacío si nadie lo configuró todavía. */
  nombre: string
  /** El que realmente se usa: el configurado, o el host del frontend como respaldo. */
  efectivo: string
}

export default function InstalacionPage() {
  const qc = useQueryClient()
  // Mismo criterio que Licencias: null mientras no se tocó el input, para no
  // sincronizar con setState-in-effect.
  const [edit, setEdit] = useState<string | null>(null)
  const [guardado, setGuardado] = useState(false)

  const { data, isLoading, error } = useQuery({
    queryKey: ["licenciamiento", "instalacion"],
    queryFn: () => apiClient.get<InstalacionResponse>("/api/licenciamiento/instalacion"),
  })

  const mutation = useMutation({
    mutationFn: (nombre: string) =>
      apiClient.put<InstalacionResponse>("/api/licenciamiento/instalacion", { nombre }),
    onSuccess: (res) => {
      qc.setQueryData(["licenciamiento", "instalacion"], res)
      setEdit(null)
      setGuardado(true)
      setTimeout(() => setGuardado(false), 2500)
    },
  })

  const valor = edit ?? data?.nombre ?? ""
  const limpio = valor.trim()
  const valido = limpio.length <= 100
  const cambiado = data != null && limpio !== (data.nombre ?? "")

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900">
          <Building2 className="h-6 w-6 text-blue-700" /> Instalación
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Cómo se llama esta instalación donde haya que nombrarla. Hoy: el asunto y el cuerpo del
          resumen semanal que reciben los administradores.
        </p>
      </div>

      <Card className="p-6">
        {isLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Cargando…
          </div>
        ) : error ? (
          <p className="text-sm text-destructive">No se pudo cargar la configuración.</p>
        ) : (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="nombreInstalacion" className="text-sm font-medium text-gray-800">
                Nombre de la instalación
              </label>
              <Input
                id="nombreInstalacion"
                value={valor}
                maxLength={100}
                placeholder={data?.efectivo ?? ""}
                onChange={(e) => setEdit(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                El nombre del cliente —&ldquo;YPF&rdquo;, &ldquo;Pluspetrol&rdquo;—, no el del
                producto. Si lo dejás vacío se usa{" "}
                <span className="font-medium text-gray-700">{data?.efectivo}</span>.
              </p>
              {!valido && (
                <p className="text-xs text-destructive">No puede superar los 100 caracteres.</p>
              )}
            </div>

            <div className="flex items-center gap-3">
              <Button
                onClick={() => mutation.mutate(limpio)}
                disabled={!valido || !cambiado || mutation.isPending}
              >
                {mutation.isPending && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
                Guardar
              </Button>
              {guardado && (
                <span className="flex items-center gap-1 text-sm text-green-700">
                  <Check className="h-4 w-4" /> Guardado
                </span>
              )}
              {mutation.isError && (
                <span className="text-sm text-destructive">
                  {(mutation.error as Error).message}
                </span>
              )}
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}
