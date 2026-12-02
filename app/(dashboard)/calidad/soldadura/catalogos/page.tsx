"use client"

import { useMemo, useState } from "react"
import { Download, Pencil, Plus, Trash2 } from "lucide-react"

import { catalogoItems as api, useCargarCatalogosBase, useCatalogos } from "@/features/soldadura/api/use-soldadura"
import { CATALOGOS, Catalogo, type CatalogoItem } from "@/features/soldadura/types"
import {
  CLASE_SELECT, Campo, ConfirmarBorrado, Encabezado, ErrorTexto, FilaVacia, numero, opcional, texto, usePermisosSoldadura,
} from "@/features/soldadura/components/comunes"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

interface Form {
  id?: string
  catalogo: Catalogo
  codigo: string
  descripcion: string
  padreId: string
  valor: string
  orden: string
}

/** "END" no es un catálogo editable: es la pestaña de solo lectura con los métodos de la plataforma. */
type Pestania = Catalogo | "END"

/**
 * Catálogos generales: los valores que admiten las "columnas naranjas" de líneas,
 * isométricos y soldaduras. Son de la instalación —todos los proyectos usan los
 * mismos— y las juntas guardan el código, así que un valor en uso no se borra ni
 * cambia de código.
 */
export default function CatalogosPage() {
  const { data, isLoading } = useCatalogos()
  const crear = api.useCreate()
  const actualizar = api.useUpdate()
  const borrar = api.useDelete()
  const cargarBase = useCargarCatalogosBase()
  const { parametros } = usePermisosSoldadura()

  const [pestania, setPestania] = useState<Pestania>(Catalogo.TipoSoldadura)
  const [form, setForm] = useState<Form | null>(null)
  const [aBorrar, setABorrar] = useState<CatalogoItem | null>(null)
  const [error, setError] = useState<string | null>(null)

  const items = useMemo(() => data?.items ?? [], [data])
  const tipos = useMemo(() => items.filter((i) => i.catalogo === Catalogo.TipoSoldadura), [items])
  const lista = pestania === "END" ? [] : items.filter((i) => i.catalogo === pestania)
  const info = CATALOGOS.find((c) => c.valor === pestania)
  const esSubtipo = pestania === Catalogo.SubtipoSoldadura
  const esDiametro = pestania === Catalogo.Diametro

  function nuevo() {
    if (pestania === "END") return
    setError(null)
    setForm({ catalogo: pestania, codigo: "", descripcion: "", padreId: tipos[0]?.id ?? "", valor: "", orden: "" })
  }

  async function guardar() {
    if (!form) return
    setError(null)
    const payload = {
      catalogo: form.catalogo,
      codigo: form.codigo.trim(),
      descripcion: opcional(form.descripcion),
      padreId: form.catalogo === Catalogo.SubtipoSoldadura ? form.padreId || null : null,
      valor: form.catalogo === Catalogo.Diametro ? numero(form.valor) : null,
      orden: numero(form.orden) ?? 0,
    }
    try {
      if (form.id) await actualizar.mutateAsync({ id: form.id, ...payload })
      else await crear.mutateAsync(payload)
      setForm(null)
    } catch (e) { setError((e as Error).message) }
  }

  const columnas = 4 + (esSubtipo ? 1 : 0) + (esDiametro ? 1 : 0)

  return (
    <div className="space-y-4">
      <Encabezado
        titulo="Catálogos"
        descripcion="Los valores que se pueden elegir en las columnas de tipo, subtipo, lugar, material, diámetro y SCH. Los comparten todos los proyectos. Un valor que usa alguna junta no se puede borrar ni cambiar de código."
      >
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2" disabled={!parametros || cargarBase.isPending}
            title="Agrega los valores del programa actual del cliente que falten. No pisa nada."
            onClick={async () => { setError(null); try { await cargarBase.mutateAsync() } catch (e) { setError((e as Error).message) } }}>
            <Download className="h-4 w-4" /> {cargarBase.isPending ? "Cargando..." : "Cargar valores base"}
          </Button>
          <Button className="gap-2" disabled={!parametros || pestania === "END" || (esSubtipo && tipos.length === 0)} onClick={nuevo}>
            <Plus className="h-4 w-4" /> Nuevo valor
          </Button>
        </div>
      </Encabezado>

      <div className="flex flex-wrap gap-1 border-b">
        {[...CATALOGOS.map((c) => ({ valor: c.valor as Pestania, label: c.label })), { valor: "END" as Pestania, label: "END" }].map((c) => (
          <button key={String(c.valor)} type="button" onClick={() => setPestania(c.valor)}
            className={`px-3 py-2 text-sm -mb-px border-b-2 ${pestania === c.valor ? "border-blue-600 font-medium text-blue-700" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
            {c.label}
            {c.valor !== "END" && (
              <span className="ml-1.5 text-xs text-muted-foreground tabular-nums">{items.filter((i) => i.catalogo === c.valor).length}</span>
            )}
          </button>
        ))}
      </div>

      <p className="text-sm text-muted-foreground">
        {pestania === "END"
          ? "Los métodos de END los fija la plataforma, porque el proceso depende de ellos. La inspección visual (VT) se exige siempre al 100% y no entra en la matriz de END."
          : info?.ayuda}
      </p>

      {!form && !aBorrar && <ErrorTexto error={error} />}

      <div className="rounded-lg border bg-white overflow-hidden">
        {pestania === "END" ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-28 font-semibold text-gray-700">Código</TableHead>
                <TableHead className="font-semibold text-gray-700">Método</TableHead>
                <TableHead className="w-56 font-semibold text-gray-700">Alcance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data?.metodosEnd ?? []).map((m) => (
                <TableRow key={m.metodo}>
                  <TableCell className="font-mono font-medium">{m.codigo}</TableCell>
                  <TableCell>{m.descripcion}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{m.siempre100 ? "Siempre al 100%" : "Según la matriz de END"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                {esSubtipo && <TableHead className="w-28 font-semibold text-gray-700">Tipo</TableHead>}
                <TableHead className="w-32 font-semibold text-gray-700">Código</TableHead>
                {esDiametro && <TableHead className="w-28 font-semibold text-gray-700 text-right">Pulgadas</TableHead>}
                <TableHead className="font-semibold text-gray-700">Descripción</TableHead>
                <TableHead className="w-24 font-semibold text-gray-700">En uso</TableHead>
                <TableHead className="w-28 font-semibold text-gray-700 text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading || lista.length === 0 ? (
                <FilaVacia columnas={columnas} cargando={isLoading}
                  vacio={esSubtipo && tipos.length === 0 ? "Cargá primero los tipos de soldadura." : "No hay valores cargados. Podés empezar con «Cargar valores base»."} />
              ) : (
                lista.map((i) => (
                  <TableRow key={i.id}>
                    {esSubtipo && <TableCell className="font-mono text-sm">{i.padreCodigo}</TableCell>}
                    <TableCell className="font-mono font-medium">{esSubtipo ? `${i.padreCodigo}-${i.codigo}` : i.codigo}</TableCell>
                    {esDiametro && <TableCell className="text-right tabular-nums">{texto(i.valor)}</TableCell>}
                    <TableCell className="text-sm">{i.descripcion || "—"}</TableCell>
                    <TableCell className="text-sm">{i.enUso ? "Sí" : <span className="text-muted-foreground">No</span>}</TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <Button size="icon" variant="ghost" className="h-8 w-8" disabled={!parametros} title="Editar"
                        onClick={() => {
                          setError(null)
                          setForm({
                            id: i.id, catalogo: i.catalogo, codigo: i.codigo, descripcion: i.descripcion ?? "",
                            padreId: i.padreId ?? "", valor: texto(i.valor), orden: i.orden ? String(i.orden) : "",
                          })
                        }}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8 text-red-600" disabled={!parametros || i.enUso}
                        title={i.enUso ? "Hay juntas que lo usan" : "Eliminar"}
                        onClick={() => { setError(null); setABorrar(i) }}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </div>

      <Sheet open={form !== null} onOpenChange={(v) => !v && setForm(null)}>
        <SheetContent className="w-full sm:max-w-md! overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{form?.id ? "Editar valor" : "Nuevo valor"}</SheetTitle>
            <SheetDescription>{CATALOGOS.find((c) => c.valor === form?.catalogo)?.label}. Lo ven todos los proyectos.</SheetDescription>
          </SheetHeader>
          {form && (
            <div className="mt-6 px-4 space-y-3">
              {form.catalogo === Catalogo.SubtipoSoldadura && (
                <Campo label="Tipo">
                  <select value={form.padreId} onChange={(e) => setForm({ ...form, padreId: e.target.value })} className={CLASE_SELECT}>
                    {tipos.map((t) => <option key={t.id} value={t.id}>{t.codigo}{t.descripcion ? ` — ${t.descripcion}` : ""}</option>)}
                  </select>
                </Campo>
              )}
              <div className="grid grid-cols-2 gap-3">
                <Campo label="Código"><Input value={form.codigo} onChange={(e) => setForm({ ...form, codigo: e.target.value })} /></Campo>
                {form.catalogo === Catalogo.Diametro
                  ? <Campo label="Pulgadas"><Input value={form.valor} onChange={(e) => setForm({ ...form, valor: e.target.value })} inputMode="decimal" placeholder="2" /></Campo>
                  : <Campo label="Orden" ayuda="Para la lista. Vacío = por código."><Input value={form.orden} onChange={(e) => setForm({ ...form, orden: e.target.value })} inputMode="numeric" /></Campo>}
              </div>
              <Campo label="Descripción"><Input value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} /></Campo>
              <ErrorTexto error={error} />
              <div className="flex gap-2 pt-2">
                <Button className="flex-1" onClick={guardar}
                  disabled={!form.codigo.trim() || (form.catalogo === Catalogo.Diametro && numero(form.valor) == null) || crear.isPending || actualizar.isPending}>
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
        titulo="Eliminar valor"
        descripcion={<>¿Eliminar <strong>{aBorrar?.codigo}</strong> del catálogo? Deja de ofrecerse en todos los proyectos.</>}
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
