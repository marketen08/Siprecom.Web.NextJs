"use client"

import { Fragment, useState } from "react"
import { ChevronDown, ChevronRight, Gauge, Pencil, Plus, Trash2 } from "lucide-react"

import { testpacks as api, usePruebas, useRegistrarPrueba } from "@/features/soldadura/api/use-juntas"
import { fechaCorta } from "@/features/soldadura/types"
import { EstadoTestPack, ResultadoPrueba, type TestPack } from "@/features/soldadura/types-juntas"
import { CLASE_SELECT, Campo, ConfirmarBorrado, ErrorTexto, FilaVacia, numero, opcional, usePermisosSoldadura } from "@/features/soldadura/components/comunes"
import { DescargaRegistro } from "@/features/soldadura/components/descarga-registro"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

const hoy = () => new Date().toISOString().slice(0, 10)

interface FormPack { id?: string; codigo: string; descripcion: string }
interface FormPrueba { pack: TestPack; fecha: string; presion: string; duracion: string; medio: string; resultado: ResultadoPrueba; inspector: string; observaciones: string }

/**
 * TestPacks del proyecto: el paquete de prueba hidráulica de cada junta. Un pack está
 * listo cuando todas sus juntas están liberadas; la prueba aprobada lo libera, y ahí ya
 * no acepta juntas nuevas. Las pruebas rechazadas quedan en la historia.
 */
export function TestPacksAdmin() {
  const { data, isLoading } = api.useList()
  const crear = api.useCreate()
  const actualizar = api.useUpdate()
  const borrar = api.useDelete()
  const registrar = useRegistrarPrueba()
  const { padron } = usePermisosSoldadura()

  const [abierto, setAbierto] = useState<string | null>(null)
  const [fp, setFp] = useState<FormPack | null>(null)
  const [fr, setFr] = useState<FormPrueba | null>(null)
  const [aBorrar, setABorrar] = useState<TestPack | null>(null)
  const [error, setError] = useState<string | null>(null)
  const lista = data ?? []

  async function guardarPack() {
    if (!fp) return
    setError(null)
    const payload = { codigo: fp.codigo.trim(), descripcion: opcional(fp.descripcion) }
    try {
      if (fp.id) await actualizar.mutateAsync({ id: fp.id, ...payload })
      else await crear.mutateAsync(payload)
      setFp(null)
    } catch (e) { setError((e as Error).message) }
  }

  async function guardarPrueba() {
    if (!fr) return
    setError(null)
    try {
      await registrar.mutateAsync({
        testPackId: fr.pack.id, fecha: fr.fecha, presion: numero(fr.presion), duracionMinutos: numero(fr.duracion),
        medio: opcional(fr.medio), resultado: fr.resultado, inspector: opcional(fr.inspector), observaciones: opcional(fr.observaciones),
      })
      setAbierto(fr.pack.id)
      setFr(null)
    } catch (e) { setError((e as Error).message) }
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button className="gap-2" disabled={!padron} onClick={() => { setError(null); setFp({ codigo: "", descripcion: "" }) }}>
          <Plus className="h-4 w-4" /> Nuevo TestPack
        </Button>
      </div>
      {!fp && !fr && !aBorrar && <ErrorTexto error={error} />}
      <div className="rounded-lg border bg-white overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-8" />
              <TableHead className="w-32 font-semibold text-gray-700">TestPack</TableHead>
              <TableHead className="font-semibold text-gray-700">Descripción</TableHead>
              <TableHead className="w-36 font-semibold text-gray-700">Juntas liberadas</TableHead>
              <TableHead className="w-40 font-semibold text-gray-700">Estado</TableHead>
              <TableHead className="w-48 font-semibold text-gray-700 text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading || lista.length === 0 ? (
              <FilaVacia columnas={6} cargando={isLoading} vacio="No hay TestPacks." />
            ) : lista.map((t) => (
              <Fragment key={t.id}>
                <TableRow className="cursor-pointer" onClick={() => setAbierto(abierto === t.id ? null : t.id)}>
                  <TableCell>{abierto === t.id ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</TableCell>
                  <TableCell className="font-mono font-medium">{t.codigo}</TableCell>
                  <TableCell className="text-sm">{t.descripcion || "—"}</TableCell>
                  <TableCell className="text-sm tabular-nums">{t.juntasLiberadas} / {t.juntas}</TableCell>
                  <TableCell>
                    {t.estado === EstadoTestPack.Liberado
                      ? <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Liberado {t.fechaLiberacion ? fechaCorta(t.fechaLiberacion) : ""}</Badge>
                      : t.listo
                        ? <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">Listo para la prueba</Badge>
                        : <span className="text-xs text-muted-foreground">{t.juntas === 0 ? "Sin juntas" : "Liberando juntas"}</span>}
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                    <Button size="icon" variant="ghost" className="h-8 w-8" title={t.listo ? "Registrar prueba hidráulica" : "El pack todavía no está listo"}
                      disabled={!padron || !t.listo || t.estado === EstadoTestPack.Liberado}
                      onClick={() => { setError(null); setFr({ pack: t, fecha: hoy(), presion: "", duracion: "", medio: "Agua", resultado: ResultadoPrueba.Aprobada, inspector: "", observaciones: "" }) }}>
                      <Gauge className="h-4 w-4" />
                    </Button>
                    <DescargaRegistro ruta={`testpacks/${t.id}/protocolo`} titulo="Protocolo de prueba hidráulica" />
                    <Button size="icon" variant="ghost" className="h-8 w-8" disabled={!padron} title="Editar"
                      onClick={() => { setError(null); setFp({ id: t.id, codigo: t.codigo, descripcion: t.descripcion ?? "" }) }}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8 text-red-600" disabled={!padron || t.juntas > 0}
                      title={t.juntas > 0 ? "Tiene juntas." : "Eliminar"} onClick={() => { setError(null); setABorrar(t) }}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
                {abierto === t.id && (
                  <TableRow className="bg-gray-50/60 hover:bg-gray-50/60">
                    <TableCell />
                    <TableCell colSpan={5} className="py-3"><Pruebas testPackId={t.id} /></TableCell>
                  </TableRow>
                )}
              </Fragment>
            ))}
          </TableBody>
        </Table>
      </div>

      <Sheet open={fp !== null} onOpenChange={(v) => !v && setFp(null)}>
        <SheetContent className="w-full sm:max-w-md! overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{fp?.id ? "Editar TestPack" : "Nuevo TestPack"}</SheetTitle>
            <SheetDescription>Las juntas se asignan al pack desde su ficha o desde el Excel.</SheetDescription>
          </SheetHeader>
          {fp && (
            <div className="mt-6 px-4 space-y-3">
              <Campo label="Código"><Input value={fp.codigo} onChange={(e) => setFp({ ...fp, codigo: e.target.value })} className="font-mono uppercase" /></Campo>
              <Campo label="Descripción"><Input value={fp.descripcion} onChange={(e) => setFp({ ...fp, descripcion: e.target.value })} /></Campo>
              <ErrorTexto error={error} />
              <div className="flex gap-2 pt-2">
                <Button className="flex-1" onClick={guardarPack} disabled={!fp.codigo.trim() || crear.isPending || actualizar.isPending}>Guardar</Button>
                <Button variant="outline" className="flex-1" onClick={() => setFp(null)}>Cancelar</Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <Sheet open={fr !== null} onOpenChange={(v) => !v && setFr(null)}>
        <SheetContent className="w-full sm:max-w-md! overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Prueba hidráulica · {fr?.pack.codigo}</SheetTitle>
            <SheetDescription>Aprobada, libera el pack: ya no acepta juntas nuevas. Rechazada, queda en la historia y se puede repetir.</SheetDescription>
          </SheetHeader>
          {fr && (
            <div className="mt-6 px-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Campo label="Fecha"><Input type="date" value={fr.fecha} onChange={(e) => setFr({ ...fr, fecha: e.target.value })} /></Campo>
                <Campo label="Resultado">
                  <select value={fr.resultado} onChange={(e) => setFr({ ...fr, resultado: Number(e.target.value) as ResultadoPrueba })} className={CLASE_SELECT}>
                    <option value={ResultadoPrueba.Aprobada}>Aprobada</option>
                    <option value={ResultadoPrueba.Rechazada}>Rechazada</option>
                  </select>
                </Campo>
                <Campo label="Presión (bar)"><Input value={fr.presion} inputMode="decimal" onChange={(e) => setFr({ ...fr, presion: e.target.value })} /></Campo>
                <Campo label="Duración (min)"><Input value={fr.duracion} inputMode="numeric" onChange={(e) => setFr({ ...fr, duracion: e.target.value.replace(/\D/g, "") })} /></Campo>
                <Campo label="Medio"><Input value={fr.medio} onChange={(e) => setFr({ ...fr, medio: e.target.value })} /></Campo>
                <Campo label="Inspector"><Input value={fr.inspector} onChange={(e) => setFr({ ...fr, inspector: e.target.value })} /></Campo>
                <Campo label="Observaciones" className="col-span-2"><Input value={fr.observaciones} onChange={(e) => setFr({ ...fr, observaciones: e.target.value })} /></Campo>
              </div>
              <ErrorTexto error={error} />
              <div className="flex gap-2 pt-2">
                <Button className="flex-1" onClick={guardarPrueba} disabled={!fr.fecha || registrar.isPending}>{registrar.isPending ? "Guardando..." : "Registrar prueba"}</Button>
                <Button variant="outline" className="flex-1" onClick={() => setFr(null)}>Cancelar</Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <ConfirmarBorrado
        abierto={aBorrar !== null}
        titulo="Eliminar TestPack"
        descripcion={<>¿Eliminar el TestPack <strong>{aBorrar?.codigo}</strong>?</>}
        pendiente={borrar.isPending}
        error={error}
        onCancelar={() => setABorrar(null)}
        onConfirmar={async () => { try { await borrar.mutateAsync(aBorrar!.id); setABorrar(null) } catch (e) { setError((e as Error).message) } }}
      />
    </div>
  )
}

function Pruebas({ testPackId }: { testPackId: string }) {
  const { data, isLoading } = usePruebas(testPackId)
  if (isLoading) return <p className="text-sm text-muted-foreground">Cargando…</p>
  if (!data || data.length === 0) return <p className="text-sm text-muted-foreground">Sin pruebas hidráulicas registradas.</p>
  return (
    <table className="w-full text-sm">
      <thead className="text-xs text-muted-foreground">
        <tr className="text-left">
          <th className="py-1 font-medium">Fecha</th>
          <th className="py-1 font-medium">Resultado</th>
          <th className="py-1 font-medium">Presión</th>
          <th className="py-1 font-medium">Duración</th>
          <th className="py-1 font-medium">Medio</th>
          <th className="py-1 font-medium">Inspector</th>
          <th className="py-1 font-medium">Observaciones</th>
        </tr>
      </thead>
      <tbody>
        {data.map((p) => (
          <tr key={p.id} className="border-t">
            <td className="py-1.5 tabular-nums">{fechaCorta(p.fecha)}</td>
            <td className={`py-1.5 font-medium ${p.resultado === ResultadoPrueba.Aprobada ? "text-green-700" : "text-red-700"}`}>
              {p.resultado === ResultadoPrueba.Aprobada ? "Aprobada" : "Rechazada"}
            </td>
            <td className="py-1.5 tabular-nums">{p.presion != null ? `${p.presion} bar` : "—"}</td>
            <td className="py-1.5 tabular-nums">{p.duracionMinutos != null ? `${p.duracionMinutos} min` : "—"}</td>
            <td className="py-1.5">{p.medio ?? "—"}</td>
            <td className="py-1.5">{p.inspector ?? "—"}</td>
            <td className="py-1.5">{p.observaciones ?? "—"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
