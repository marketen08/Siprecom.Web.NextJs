"use client"

import { useMemo, useState } from "react"
import { Pencil, Plus, Trash2 } from "lucide-react"

import { proveedores as api, useHabilitarProveedor } from "@/features/soldadura/api/use-soldadura"
import { tiposProveedor, type Proveedor } from "@/features/soldadura/types"
import {
  CLASE_SELECT, Campo, ConfirmarBorrado, Encabezado, ErrorTexto, FilaVacia, opcional, usePermisosSoldadura,
} from "@/features/soldadura/components/comunes"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

interface Form {
  id?: string
  nombre: string
  cuit: string
  esTaller: boolean
  esContratista: boolean
  esLaboratorio: boolean
  observaciones: string
}

const VACIO: Form = { nombre: "", cuit: "", esTaller: false, esContratista: true, esLaboratorio: false, observaciones: "" }

const FILTROS = [
  { valor: "habilitados", label: "Habilitados en el proyecto" },
  { valor: "todos", label: "Todo el padrón" },
] as const

/**
 * Padrón de proveedores: talleres de prefabricado, contratistas de soldadura y
 * laboratorios de END. El padrón es de la instalación —lo comparten todos los
 * proyectos—, y cada proyecto habilita los que le prestan servicio: son los únicos
 * que se ofrecen al cargar soldadores, personal de END o spools.
 */
export default function ProveedoresPage() {
  const { data, isLoading } = api.useList()
  const crear = api.useCreate()
  const actualizar = api.useUpdate()
  const borrar = api.useDelete()
  const habilitar = useHabilitarProveedor()
  const { parametros } = usePermisosSoldadura()

  const [filtro, setFiltro] = useState<(typeof FILTROS)[number]["valor"]>("habilitados")
  const [form, setForm] = useState<Form | null>(null)
  const [aBorrar, setABorrar] = useState<Proveedor | null>(null)
  const [error, setError] = useState<string | null>(null)

  const lista = useMemo(
    () => (data ?? []).filter((p) => filtro === "todos" || p.habilitado),
    [data, filtro],
  )

  async function guardar() {
    if (!form) return
    setError(null)
    const payload = {
      nombre: form.nombre.trim(),
      cuit: opcional(form.cuit),
      esTaller: form.esTaller,
      esContratista: form.esContratista,
      esLaboratorio: form.esLaboratorio,
      observaciones: opcional(form.observaciones),
    }
    try {
      if (form.id) await actualizar.mutateAsync({ id: form.id, ...payload })
      else await crear.mutateAsync(payload)
      setForm(null)
    } catch (e) { setError((e as Error).message) }
  }

  async function cambiarHabilitacion(p: Proveedor) {
    setError(null)
    try { await habilitar.mutateAsync({ id: p.id, habilitar: !p.habilitado }) } catch (e) { setError((e as Error).message) }
  }

  return (
    <div className="space-y-4">
      <Encabezado
        titulo="Proveedores"
        descripcion="Talleres, contratistas y laboratorios. El padrón lo comparten todos los proyectos; cada proyecto habilita los que trabajan en su obra, y solo esos se ofrecen al cargar."
      >
        <Button className="gap-2" disabled={!parametros} onClick={() => { setError(null); setForm({ ...VACIO }) }}>
          <Plus className="h-4 w-4" /> Nuevo proveedor
        </Button>
      </Encabezado>

      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="text-xs font-medium text-muted-foreground">Mostrar</label>
          <select value={filtro} onChange={(e) => setFiltro(e.target.value as typeof filtro)} className={`${CLASE_SELECT} mt-0.5 w-60`}>
            {FILTROS.map((f) => <option key={f.valor} value={f.valor}>{f.label}</option>)}
          </select>
        </div>
      </div>

      {!form && !aBorrar && <ErrorTexto error={error} />}

      <div className="rounded-lg border bg-white overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="font-semibold text-gray-700">Proveedor</TableHead>
              <TableHead className="font-semibold text-gray-700">Tipo</TableHead>
              <TableHead className="w-36 font-semibold text-gray-700">CUIT</TableHead>
              <TableHead className="w-44 font-semibold text-gray-700">En este proyecto</TableHead>
              <TableHead className="w-28 font-semibold text-gray-700 text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading || lista.length === 0 ? (
              <FilaVacia
                columnas={5}
                cargando={isLoading}
                vacio={filtro === "habilitados" ? "No hay proveedores habilitados en el proyecto. Mirá todo el padrón o cargá uno nuevo." : "El padrón de proveedores está vacío."}
              />
            ) : (
              lista.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">
                    {p.nombre}
                    {p.observaciones && <span className="block text-xs text-muted-foreground">{p.observaciones}</span>}
                  </TableCell>
                  <TableCell className="text-sm">{tiposProveedor(p)}</TableCell>
                  <TableCell className="text-sm tabular-nums">{p.cuit || "—"}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {p.habilitado
                        ? <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Habilitado</Badge>
                        : <span className="text-xs text-muted-foreground">No habilitado</span>}
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" disabled={!parametros || habilitar.isPending}
                        onClick={() => cambiarHabilitacion(p)}>
                        {p.habilitado ? "Quitar" : "Habilitar"}
                      </Button>
                    </div>
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <Button size="icon" variant="ghost" className="h-8 w-8" disabled={!parametros} title="Editar"
                      onClick={() => {
                        setError(null)
                        setForm({
                          id: p.id, nombre: p.nombre, cuit: p.cuit ?? "", esTaller: p.esTaller, esContratista: p.esContratista,
                          esLaboratorio: p.esLaboratorio, observaciones: p.observaciones ?? "",
                        })
                      }}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8 text-red-600" disabled={!parametros || p.enUso}
                      title={p.enUso ? "Tiene soldadores o personal de END asignados" : "Eliminar del padrón"}
                      onClick={() => { setError(null); setABorrar(p) }}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Sheet open={form !== null} onOpenChange={(v) => !v && setForm(null)}>
        <SheetContent className="w-full sm:max-w-md! overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{form?.id ? "Editar proveedor" : "Nuevo proveedor"}</SheetTitle>
            <SheetDescription>
              {form?.id
                ? "El padrón es compartido: el cambio se ve en todos los proyectos."
                : "Queda en el padrón y habilitado en este proyecto."}
            </SheetDescription>
          </SheetHeader>
          {form && (
            <div className="mt-6 px-4 space-y-3">
              <Campo label="Nombre"><Input value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} /></Campo>
              <Campo label="CUIT"><Input value={form.cuit} onChange={(e) => setForm({ ...form, cuit: e.target.value })} placeholder="30-00000000-0" /></Campo>
              <Campo label="Tipo" ayuda="Puede ser más de uno.">
                <div className="flex flex-col gap-1.5 pt-1 text-sm">
                  {([
                    ["esTaller", "Taller de prefabricado"],
                    ["esContratista", "Contratista de soldadura"],
                    ["esLaboratorio", "Laboratorio de END"],
                  ] as const).map(([k, label]) => (
                    <label key={k} className="flex items-center gap-2">
                      <input type="checkbox" checked={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.checked })} />
                      {label}
                    </label>
                  ))}
                </div>
              </Campo>
              <Campo label="Observaciones"><Input value={form.observaciones} onChange={(e) => setForm({ ...form, observaciones: e.target.value })} /></Campo>
              <ErrorTexto error={error} />
              <div className="flex gap-2 pt-2">
                <Button className="flex-1" onClick={guardar}
                  disabled={!form.nombre.trim() || !(form.esTaller || form.esContratista || form.esLaboratorio) || crear.isPending || actualizar.isPending}>
                  {crear.isPending || actualizar.isPending ? "Guardando..." : "Guardar"}
                </Button>
                <Button variant="outline" className="flex-1" onClick={() => setForm(null)}>Cancelar</Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <ConfirmarBorrado
        abierto={aBorrar !== null}
        titulo="Eliminar proveedor"
        descripcion={<>¿Eliminar a <strong>{aBorrar?.nombre}</strong> del padrón? Deja de estar habilitado en todos los proyectos.</>}
        pendiente={borrar.isPending}
        error={error}
        onCancelar={() => setABorrar(null)}
        onConfirmar={async () => {
          try { await borrar.mutateAsync(aBorrar!.id); setABorrar(null) } catch (e) { setError((e as Error).message) }
        }}
      />
    </div>
  )
}
