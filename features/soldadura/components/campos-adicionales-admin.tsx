"use client"

import { useState } from "react"
import { Pencil, Plus, Trash2 } from "lucide-react"

import { camposAdicionales as api } from "@/features/soldadura/api/use-juntas"
import { EntidadCampo, TIPO_CAMPO_LABEL, TipoCampo, type CampoAdicional } from "@/features/soldadura/types-juntas"
import { CLASE_SELECT, Campo, ConfirmarBorrado, ErrorTexto, FilaVacia, numero, usePermisosSoldadura } from "@/features/soldadura/components/comunes"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

interface Form {
  id?: string
  entidad: EntidadCampo
  orden: string
  nombre: string
  tipo: TipoCampo
  opciones: string
  obligatorio: boolean
}

const ENTIDAD_LABEL: Record<EntidadCampo, string> = {
  [EntidadCampo.Isometrico]: "Isométricos",
  [EntidadCampo.Junta]: "Juntas",
}

/**
 * Los campos adicionales del proyecto (Data1, Data2…), en isométricos o en juntas.
 * Aparecen en las fichas y como columnas al final de la hoja correspondiente del Excel
 * de juntas, con su nombre.
 */
export function CamposAdicionalesAdmin() {
  const { data, isLoading } = api.useList()
  const crear = api.useCreate()
  const actualizar = api.useUpdate()
  const borrar = api.useDelete()
  const { parametros } = usePermisosSoldadura()

  const [form, setForm] = useState<Form | null>(null)
  const [aBorrar, setABorrar] = useState<CampoAdicional | null>(null)
  const [error, setError] = useState<string | null>(null)
  const lista = data ?? []

  async function guardar() {
    if (!form) return
    setError(null)
    const payload = {
      entidad: form.entidad, orden: numero(form.orden) ?? 0, nombre: form.nombre.trim(), tipo: form.tipo,
      opciones: form.tipo === TipoCampo.Lista ? form.opciones.split("\n").map((o) => o.trim()).filter(Boolean) : [],
      obligatorio: form.obligatorio,
    }
    try {
      if (form.id) await actualizar.mutateAsync({ id: form.id, ...payload })
      else await crear.mutateAsync(payload)
      setForm(null)
    } catch (e) { setError((e as Error).message) }
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button className="gap-2" disabled={!parametros}
          onClick={() => { setError(null); setForm({ entidad: EntidadCampo.Junta, orden: String(lista.length + 1), nombre: "", tipo: TipoCampo.Texto, opciones: "", obligatorio: false }) }}>
          <Plus className="h-4 w-4" /> Nuevo campo
        </Button>
      </div>
      {!form && !aBorrar && <ErrorTexto error={error} />}
      <div className="rounded-lg border bg-white overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-32 font-semibold text-gray-700">En</TableHead>
              <TableHead className="w-16 font-semibold text-gray-700 text-right">Orden</TableHead>
              <TableHead className="font-semibold text-gray-700">Nombre</TableHead>
              <TableHead className="w-28 font-semibold text-gray-700">Tipo</TableHead>
              <TableHead className="font-semibold text-gray-700">Opciones</TableHead>
              <TableHead className="w-28 font-semibold text-gray-700">Obligatorio</TableHead>
              <TableHead className="w-28 font-semibold text-gray-700 text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading || lista.length === 0 ? (
              <FilaVacia columnas={7} cargando={isLoading} vacio="No hay campos adicionales." />
            ) : lista.map((c) => (
              <TableRow key={c.id}>
                <TableCell className="text-sm">{ENTIDAD_LABEL[c.entidad]}</TableCell>
                <TableCell className="text-right tabular-nums">{c.orden}</TableCell>
                <TableCell className="font-medium">{c.nombre}</TableCell>
                <TableCell className="text-sm">{TIPO_CAMPO_LABEL[c.tipo]}</TableCell>
                <TableCell className="text-sm">{c.opciones.join(", ") || "—"}</TableCell>
                <TableCell className="text-sm">{c.obligatorio ? "Sí" : "No"}</TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  <Button size="icon" variant="ghost" className="h-8 w-8" disabled={!parametros} title="Editar"
                    onClick={() => { setError(null); setForm({ id: c.id, entidad: c.entidad, orden: String(c.orden), nombre: c.nombre, tipo: c.tipo, opciones: c.opciones.join("\n"), obligatorio: c.obligatorio }) }}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8 text-red-600" disabled={!parametros} title="Eliminar"
                    onClick={() => { setError(null); setABorrar(c) }}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Sheet open={form !== null} onOpenChange={(v) => !v && setForm(null)}>
        <SheetContent className="w-full sm:max-w-md! overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{form?.id ? "Editar campo" : "Nuevo campo adicional"}</SheetTitle>
            <SheetDescription>El nombre es también el de la columna en el Excel de juntas.</SheetDescription>
          </SheetHeader>
          {form && (
            <div className="mt-6 px-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Campo label="En">
                  <select value={form.entidad} disabled={!!form.id} onChange={(e) => setForm({ ...form, entidad: Number(e.target.value) as EntidadCampo })} className={CLASE_SELECT}>
                    {Object.entries(ENTIDAD_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </Campo>
                <Campo label="Orden"><Input value={form.orden} inputMode="numeric" onChange={(e) => setForm({ ...form, orden: e.target.value.replace(/\D/g, "") })} /></Campo>
                <Campo label="Nombre" className="col-span-2"><Input value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} placeholder="Circuito PH" /></Campo>
                <Campo label="Tipo">
                  <select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: Number(e.target.value) as TipoCampo })} className={CLASE_SELECT}>
                    {Object.entries(TIPO_CAMPO_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </Campo>
                <Campo label="Obligatorio">
                  <label className="flex items-center gap-2 h-9 text-sm">
                    <input type="checkbox" checked={form.obligatorio} onChange={(e) => setForm({ ...form, obligatorio: e.target.checked })} /> Sí
                  </label>
                </Campo>
                {form.tipo === TipoCampo.Lista && (
                  <Campo label="Opciones" className="col-span-2" ayuda="Una por línea.">
                    <textarea rows={4} value={form.opciones} onChange={(e) => setForm({ ...form, opciones: e.target.value })}
                      className="w-full rounded-md border border-input bg-white px-2 py-1.5 text-sm" />
                  </Campo>
                )}
              </div>
              <ErrorTexto error={error} />
              <div className="flex gap-2 pt-2">
                <Button className="flex-1" onClick={guardar} disabled={!form.nombre.trim() || crear.isPending || actualizar.isPending}>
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
        titulo="Eliminar campo"
        descripcion={<>¿Eliminar el campo <strong>{aBorrar?.nombre}</strong>? Los valores cargados quedan guardados pero dejan de mostrarse.</>}
        pendiente={borrar.isPending}
        error={error}
        onCancelar={() => setABorrar(null)}
        onConfirmar={async () => { try { await borrar.mutateAsync(aBorrar!.id); setABorrar(null) } catch (e) { setError((e as Error).message) } }}
      />
    </div>
  )
}
