"use client"

import { Fragment, Suspense, useMemo, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { ChevronDown, ChevronRight, Pencil, Plus, Trash2 } from "lucide-react"

import { proveedores as apiProveedores } from "@/features/soldadura/api/use-soldadura"
import {
  camposAdicionales as apiCampos, isometricos as api, lineas as apiLineas, spools as apiSpools, tablasProyecto as apiTablas, useAreasModulos,
} from "@/features/soldadura/api/use-juntas"
import { CODIGO_HOJA, EntidadCampo, TablaProyecto, type Isometrico, type Spool } from "@/features/soldadura/types-juntas"
import { CamposAdicionalesForm } from "@/features/soldadura/components/campos-adicionales"
import {
  CLASE_SELECT, Campo, ConfirmarBorrado, Encabezado, ErrorTexto, FilaVacia, numero, opcional, usePermisosSoldadura,
} from "@/features/soldadura/components/comunes"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

interface FormHoja {
  id?: string
  tieneHijos: boolean
  lineaId: string
  codigo: string
  revision: string
  descripcion: string
  areaId: string
  moduloId: string
  subAreaId: string
  cuadernilloId: string
  datos: Record<string, string>
}

interface FormSpool {
  id?: string
  codigo?: string
  isometricoId: string
  numero: string
  ordenTrabajo: string
  proveedorId: string
}

/**
 * Hojas de isométrico: cada una con su código de cuatro letras (ABCC), colgada de una
 * línea. De la hoja salen los códigos de sus spools (ABCC-02) y de sus juntas (ABCC-001).
 * La línea elegida va en la URL (?linea=) para abrir directo desde Líneas.
 */
export default function IsometricosPage() {
  return (
    <Suspense fallback={null}>
      <Isometricos />
    </Suspense>
  )
}

function Isometricos() {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const lineaId = params.get("linea") ?? ""

  const { data, isLoading } = api.useList()
  const lineas = apiLineas.useList()
  const tablas = apiTablas.useList()
  const areasModulos = useAreasModulos()
  const spools = apiSpools.useList()
  const proveedores = apiProveedores.useList()
  const campos = apiCampos.useList()
  const crear = api.useCreate()
  const actualizar = api.useUpdate()
  const borrar = api.useDelete()
  const crearSpool = apiSpools.useCreate()
  const actualizarSpool = apiSpools.useUpdate()
  const borrarSpool = apiSpools.useDelete()
  const { parametros, padron } = usePermisosSoldadura()

  const [abiertas, setAbiertas] = useState<Set<string>>(new Set())
  const [buscar, setBuscar] = useState("")
  const [fh, setFh] = useState<FormHoja | null>(null)
  const [fs, setFs] = useState<FormSpool | null>(null)
  const [aBorrar, setABorrar] = useState<{ tipo: "hoja" | "spool"; id: string; texto: string } | null>(null)
  const [error, setError] = useState<string | null>(null)

  const lista = useMemo(() => {
    const q = buscar.trim().toLowerCase()
    return (data ?? []).filter((h) => (!lineaId || h.lineaId === lineaId)
      && (!q || [h.codigo, h.lineaCodigo, h.descripcion ?? ""].some((v) => v.toLowerCase().includes(q))))
  }, [data, lineaId, buscar])
  const subAreas = (tablas.data ?? []).filter((t) => t.tabla === TablaProyecto.SubArea)
  const cuadernillos = (tablas.data ?? []).filter((t) => t.tabla === TablaProyecto.Cuadernillo)
  const talleres = (proveedores.data ?? []).filter((p) => p.habilitado && p.esTaller)

  function alternar(id: string) {
    setAbiertas((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  }

  async function guardarHoja() {
    if (!fh) return
    setError(null)
    const payload = {
      lineaId: fh.lineaId, codigo: fh.codigo.trim().toUpperCase(), revision: opcional(fh.revision), descripcion: opcional(fh.descripcion),
      areaId: fh.areaId || null, moduloId: fh.moduloId || null, subAreaId: fh.subAreaId || null, cuadernilloId: fh.cuadernilloId || null,
      datosAdicionales: fh.datos,
    }
    try {
      if (fh.id) await actualizar.mutateAsync({ id: fh.id, ...payload })
      else await crear.mutateAsync(payload)
      setFh(null)
    } catch (e) { setError((e as Error).message) }
  }

  async function guardarSpool() {
    if (!fs) return
    setError(null)
    const payload = { isometricoId: fs.isometricoId, numero: numero(fs.numero), ordenTrabajo: opcional(fs.ordenTrabajo), proveedorId: fs.proveedorId || null }
    try {
      if (fs.id) await actualizarSpool.mutateAsync({ id: fs.id, ...payload })
      else await crearSpool.mutateAsync(payload)
      setFs(null)
    } catch (e) { setError((e as Error).message) }
  }

  function editarHoja(h: Isometrico) {
    setError(null)
    setFh({
      id: h.id, tieneHijos: h.juntas > 0 || h.spools > 0, lineaId: h.lineaId, codigo: h.codigo, revision: h.revision ?? "",
      descripcion: h.descripcion ?? "", areaId: h.areaId ?? "", moduloId: h.moduloId ?? "", subAreaId: h.subAreaId ?? "", cuadernilloId: h.cuadernilloId ?? "",
      datos: { ...(h.datosAdicionales ?? {}) },
    })
  }

  function editarSpool(s: Spool) {
    setError(null)
    setFs({ id: s.id, codigo: s.codigo, isometricoId: s.isometricoId, numero: String(s.numero), ordenTrabajo: s.ordenTrabajo ?? "", proveedorId: s.proveedorId ?? "" })
  }

  return (
    <div className="space-y-4">
      <Encabezado
        titulo="Isométricos"
        descripcion="Las hojas de isométrico de cada línea, con su código de cuatro letras. Los spools se numeran dentro de su hoja (ABCC-02) y las juntas también (ABCC-001). Un número anulado no se reutiliza."
      >
        <Button className="gap-2" disabled={!parametros || (lineas.data ?? []).length === 0}
          onClick={() => {
            setError(null)
            setFh({ tieneHijos: false, lineaId: lineaId || (lineas.data ?? [])[0]?.id || "", codigo: "", revision: "", descripcion: "", areaId: "", moduloId: "", subAreaId: "", cuadernilloId: "", datos: {} })
          }}>
          <Plus className="h-4 w-4" /> Nueva hoja
        </Button>
      </Encabezado>

      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="text-xs font-medium text-muted-foreground">Línea</label>
          <select value={lineaId} onChange={(e) => router.replace(e.target.value ? `${pathname}?linea=${e.target.value}` : pathname)} className={`${CLASE_SELECT} mt-0.5 w-72`}>
            <option value="">Todas</option>
            {(lineas.data ?? []).map((l) => <option key={l.id} value={l.id}>{l.codigo}</option>)}
          </select>
        </div>
        <Input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar hoja, línea o descripción" className="max-w-xs" />
      </div>

      {!fh && !fs && !aBorrar && <ErrorTexto error={error} />}

      <div className="rounded-lg border bg-white overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-8" />
              <TableHead className="w-28 font-semibold text-gray-700">Hoja</TableHead>
              <TableHead className="font-semibold text-gray-700">Línea</TableHead>
              <TableHead className="w-16 font-semibold text-gray-700">Rev.</TableHead>
              <TableHead className="font-semibold text-gray-700">Área / módulo</TableHead>
              <TableHead className="font-semibold text-gray-700">Subárea / cuadernillo</TableHead>
              <TableHead className="w-28 font-semibold text-gray-700 text-right">Juntas</TableHead>
              <TableHead className="w-36 font-semibold text-gray-700 text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading || lista.length === 0 ? (
              <FilaVacia columnas={8} cargando={isLoading} vacio={buscar || lineaId ? "Ninguna hoja coincide." : "No hay hojas de isométrico cargadas."} />
            ) : lista.map((h) => {
              const abierta = abiertas.has(h.id)
              const deHoja = (spools.data ?? []).filter((s) => s.isometricoId === h.id)
              return (
                <Fragment key={h.id}>
                  <TableRow className="cursor-pointer" onClick={() => alternar(h.id)}>
                    <TableCell>{abierta ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</TableCell>
                    <TableCell className="font-mono font-medium">{h.codigo}</TableCell>
                    <TableCell className="text-sm">
                      <span className="font-mono">{h.lineaCodigo}</span>
                      {h.descripcion && <span className="block text-xs text-muted-foreground">{h.descripcion}</span>}
                    </TableCell>
                    <TableCell className="text-sm">{h.revision ?? "—"}</TableCell>
                    <TableCell className="text-sm">{[h.areaCodigo, h.moduloCodigo].filter(Boolean).join(" / ") || "—"}</TableCell>
                    <TableCell className="text-sm">{[h.subAreaCodigo, h.cuadernilloCodigo].filter(Boolean).join(" / ") || "—"}</TableCell>
                    <TableCell className="text-right tabular-nums" onClick={(e) => e.stopPropagation()}>
                      <Link href={`/calidad/soldadura/juntas?linea=${h.lineaId}&hoja=${h.id}`} className="text-blue-700 hover:underline">{h.juntas}</Link>
                      <span className="block text-xs text-muted-foreground">{h.spools} spools</span>
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <Button size="icon" variant="ghost" className="h-8 w-8" disabled={!padron} title="Nuevo spool"
                        onClick={() => { setError(null); setFs({ isometricoId: h.id, numero: "", ordenTrabajo: "", proveedorId: "" }) }}>
                        <Plus className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8" disabled={!parametros} title="Editar" onClick={() => editarHoja(h)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8 text-red-600" disabled={!parametros || h.juntas > 0 || h.spools > 0}
                        title={h.juntas > 0 || h.spools > 0 ? "La hoja tiene juntas o spools." : "Eliminar"}
                        onClick={() => { setError(null); setABorrar({ tipo: "hoja", id: h.id, texto: `la hoja ${h.codigo}` }) }}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                  {abierta && (
                    <TableRow className="bg-gray-50/60 hover:bg-gray-50/60">
                      <TableCell />
                      <TableCell colSpan={7} className="py-3">
                        {deHoja.length === 0 ? (
                          <p className="text-sm text-muted-foreground">
                            Sin spools. {h.proximaJunta && <>La próxima junta va a ser <span className="font-mono">{h.proximaJunta}</span>.</>}
                          </p>
                        ) : (
                          <table className="w-full text-sm">
                            <thead className="text-xs text-muted-foreground">
                              <tr className="text-left">
                                <th className="py-1 font-medium">Spool</th>
                                <th className="py-1 font-medium">OT</th>
                                <th className="py-1 font-medium">Taller</th>
                                <th className="py-1 font-medium text-right">Juntas</th>
                                <th className="py-1" />
                              </tr>
                            </thead>
                            <tbody>
                              {deHoja.map((s) => (
                                <tr key={s.id} className="border-t">
                                  <td className="py-1.5 font-mono font-medium">{s.codigo}</td>
                                  <td className="py-1.5">{s.ordenTrabajo ?? "—"}</td>
                                  <td className="py-1.5">{s.proveedor ?? "—"}</td>
                                  <td className="py-1.5 text-right tabular-nums">{s.juntas}</td>
                                  <td className="py-1.5 text-right whitespace-nowrap">
                                    <Button size="icon" variant="ghost" className="h-8 w-8" disabled={!padron} title="Editar" onClick={() => editarSpool(s)}>
                                      <Pencil className="h-4 w-4" />
                                    </Button>
                                    <Button size="icon" variant="ghost" className="h-8 w-8 text-red-600" disabled={!padron || s.juntas > 0}
                                      title={s.juntas > 0 ? "Hay juntas de este spool." : "Anular"}
                                      onClick={() => { setError(null); setABorrar({ tipo: "spool", id: s.id, texto: `el spool ${s.codigo}` }) }}>
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </TableCell>
                    </TableRow>
                  )}
                </Fragment>
              )
            })}
          </TableBody>
        </Table>
      </div>
      <p className="text-sm text-muted-foreground">{lista.length} hojas</p>

      {/* ── Hoja ─────────────────────────────────────────────────────────── */}
      <Sheet open={fh !== null} onOpenChange={(v) => !v && setFh(null)}>
        <SheetContent className="w-full sm:max-w-md! overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{fh?.id ? `Editar hoja ${fh.codigo}` : "Nueva hoja de isométrico"}</SheetTitle>
            <SheetDescription>El código es la base de los códigos de sus spools y juntas. Una vez que la hoja tiene alguno, no cambia.</SheetDescription>
          </SheetHeader>
          {fh && (
            <div className="mt-6 px-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Campo label="Código" ayuda="Cuatro letras, único en el proyecto.">
                  <Input value={fh.codigo} disabled={fh.tieneHijos} maxLength={4} className="font-mono uppercase" placeholder="ABCC"
                    onChange={(e) => setFh({ ...fh, codigo: e.target.value.replace(/[^A-Za-z]/g, "") })} />
                </Campo>
                <Campo label="Revisión"><Input value={fh.revision} onChange={(e) => setFh({ ...fh, revision: e.target.value })} className="uppercase" /></Campo>
                <Campo label="Línea" className="col-span-2">
                  <select value={fh.lineaId} onChange={(e) => setFh({ ...fh, lineaId: e.target.value })} className={CLASE_SELECT}>
                    {(lineas.data ?? []).map((l) => <option key={l.id} value={l.id}>{l.codigo}</option>)}
                  </select>
                </Campo>
                <Campo label="Área">
                  <select value={fh.areaId} onChange={(e) => setFh({ ...fh, areaId: e.target.value })} className={CLASE_SELECT}>
                    <option value="">—</option>
                    {(areasModulos.data?.areas ?? []).map((a) => <option key={a.id} value={a.id}>{a.codigo}{a.nombre ? ` — ${a.nombre}` : ""}</option>)}
                  </select>
                </Campo>
                <Campo label="Módulo">
                  <select value={fh.moduloId} onChange={(e) => setFh({ ...fh, moduloId: e.target.value })} className={CLASE_SELECT}>
                    <option value="">—</option>
                    {(areasModulos.data?.modulos ?? []).map((m) => <option key={m.id} value={m.id}>{m.codigo}{m.nombre ? ` — ${m.nombre}` : ""}</option>)}
                  </select>
                </Campo>
                <Campo label="Subárea">
                  <select value={fh.subAreaId} onChange={(e) => setFh({ ...fh, subAreaId: e.target.value })} className={CLASE_SELECT}>
                    <option value="">—</option>
                    {subAreas.map((t) => <option key={t.id} value={t.id}>{t.codigo}</option>)}
                  </select>
                </Campo>
                <Campo label="Cuadernillo">
                  <select value={fh.cuadernilloId} onChange={(e) => setFh({ ...fh, cuadernilloId: e.target.value })} className={CLASE_SELECT}>
                    <option value="">—</option>
                    {cuadernillos.map((t) => <option key={t.id} value={t.id}>{t.codigo}</option>)}
                  </select>
                </Campo>
                <Campo label="Descripción" className="col-span-2"><Input value={fh.descripcion} onChange={(e) => setFh({ ...fh, descripcion: e.target.value })} /></Campo>
              </div>
              <CamposAdicionalesForm campos={campos.data ?? []} entidad={EntidadCampo.Isometrico} valores={fh.datos} onChange={(datos) => setFh({ ...fh, datos })} />
              <p className="text-xs text-muted-foreground">
                Subáreas y cuadernillos se cargan en <Link href="/calidad/soldadura/estructura" className="text-blue-700 underline">Estructura del proyecto</Link>.
              </p>
              <ErrorTexto error={error} />
              <div className="flex gap-2 pt-2">
                <Button className="flex-1" onClick={guardarHoja} disabled={!CODIGO_HOJA.test(fh.codigo) || !fh.lineaId || crear.isPending || actualizar.isPending}>
                  {crear.isPending || actualizar.isPending ? "Guardando..." : "Guardar"}
                </Button>
                <Button variant="outline" className="flex-1" onClick={() => setFh(null)}>Cancelar</Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* ── Spool ────────────────────────────────────────────────────────── */}
      <Sheet open={fs !== null} onOpenChange={(v) => !v && setFs(null)}>
        <SheetContent className="w-full sm:max-w-md! overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{fs?.id ? `Editar spool ${fs.codigo}` : "Nuevo spool"}</SheetTitle>
            <SheetDescription>
              {fs?.id ? "La hoja y el número del spool no cambian." : "Sin número toma el siguiente libre de la hoja."}
            </SheetDescription>
          </SheetHeader>
          {fs && (
            <div className="mt-6 px-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Campo label="Número" ayuda={fs.id ? undefined : "1 a 99. Vacío: el siguiente."}>
                  <Input value={fs.numero} disabled={!!fs.id} inputMode="numeric" className="font-mono"
                    onChange={(e) => setFs({ ...fs, numero: e.target.value.replace(/\D/g, "") })} />
                </Campo>
                <Campo label="Orden de trabajo"><Input value={fs.ordenTrabajo} onChange={(e) => setFs({ ...fs, ordenTrabajo: e.target.value })} /></Campo>
                <Campo label="Taller" className="col-span-2" ayuda={talleres.length === 0 ? "No hay talleres habilitados: se cargan en Proveedores." : undefined}>
                  <select value={fs.proveedorId} onChange={(e) => setFs({ ...fs, proveedorId: e.target.value })} className={CLASE_SELECT}>
                    <option value="">—</option>
                    {talleres.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
                  </select>
                </Campo>
              </div>
              <ErrorTexto error={error} />
              <div className="flex gap-2 pt-2">
                <Button className="flex-1" onClick={guardarSpool} disabled={crearSpool.isPending || actualizarSpool.isPending}>
                  {crearSpool.isPending || actualizarSpool.isPending ? "Guardando..." : "Guardar"}
                </Button>
                <Button variant="outline" className="flex-1" onClick={() => setFs(null)}>Cancelar</Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <ConfirmarBorrado
        abierto={aBorrar !== null}
        titulo={aBorrar?.tipo === "spool" ? "Anular spool" : "Eliminar hoja"}
        descripcion={<>¿{aBorrar?.tipo === "spool" ? "Anular" : "Eliminar"} {aBorrar?.texto}?{aBorrar?.tipo === "spool" ? " Su número no se va a reutilizar." : ""}</>}
        pendiente={borrar.isPending || borrarSpool.isPending}
        error={error}
        onCancelar={() => setABorrar(null)}
        onConfirmar={async () => {
          try {
            if (aBorrar!.tipo === "spool") await borrarSpool.mutateAsync(aBorrar!.id)
            else await borrar.mutateAsync(aBorrar!.id)
            setABorrar(null)
          } catch (e) { setError((e as Error).message) }
        }}
      />
    </div>
  )
}
