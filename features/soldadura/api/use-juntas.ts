import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { apiClient } from "@/lib/api-client"
import type { ApiResponse, ImportPreview, ImportResultado } from "@/features/soldadura/types"
import type {
  Habilitacion, Isometrico, IsometricoWrite, Junta, JuntaWrite, Linea, LineaWrite, Lote, LoteWrite, Opcion, Pieza, PiezaWrite,
  CampoAdicional, CampoAdicionalWrite, PruebaHidraulica, PruebaHidraulicaWrite, Spool, SpoolWrite, TablaProyectoItem, TablaProyectoWrite, TestPack, TestPackWrite, ValidarSoldador,
} from "@/features/soldadura/types-juntas"

/**
 * Hooks de la Fase 1: líneas, piezas, lotes de aporte, juntas, validación del
 * soldador, trazabilidad e importación de juntas. Mismo proxy y mismo criterio de
 * invalidación que `use-soldadura.ts`: guardar una junta mueve los contadores de su
 * línea, el uso de los lotes y —porque soldar mantiene viva la calificación— el tablero
 * de vencimientos y la lista de soldadores.
 */

const BASE = "/api/soldadura"
const K = {
  lineas: ["soldadura", "lineas"] as const,
  piezas: ["soldadura", "piezas"] as const,
  lotes: ["soldadura", "consumibles"] as const,
  juntas: ["soldadura", "juntas"] as const,
  isometricos: ["soldadura", "isometricos"] as const,
  spools: ["soldadura", "spools"] as const,
  testpacks: ["soldadura", "testpacks"] as const,
  tablas: ["soldadura", "tablas"] as const,
  areasModulos: ["soldadura", "areas-modulos"] as const,
  campos: ["soldadura", "campos-adicionales"] as const,
  vencimientos: ["soldadura", "vencimientos"] as const,
  soldadores: ["soldadura", "soldadores"] as const,
}

function useInvalidar(...claves: (readonly string[])[]) {
  const qc = useQueryClient()
  return () => claves.forEach((k) => void qc.invalidateQueries({ queryKey: k }))
}

function crud<TDto, TWrite>(ruta: string, clave: readonly string[], afecta: (readonly string[])[] = []) {
  return {
    useList: () =>
      useQuery({
        queryKey: clave,
        queryFn: async () => (await apiClient.get<ApiResponse<TDto[]>>(`${BASE}/${ruta}`)).data,
      }),
    useCreate: () => {
      const invalidar = useInvalidar(clave, ...afecta)
      return useMutation({
        mutationFn: (data: TWrite) => apiClient.post<ApiResponse<TDto>>(`${BASE}/${ruta}`, data),
        onSuccess: invalidar,
      })
    },
    useUpdate: () => {
      const invalidar = useInvalidar(clave, ...afecta)
      return useMutation({
        mutationFn: ({ id, ...data }: TWrite & { id: string }) => apiClient.put<ApiResponse<TDto>>(`${BASE}/${ruta}/${id}`, data),
        onSuccess: invalidar,
      })
    },
    useDelete: () => {
      const invalidar = useInvalidar(clave, ...afecta)
      return useMutation({
        mutationFn: (id: string) => apiClient.delete(`${BASE}/${ruta}/${id}`),
        onSuccess: invalidar,
      })
    },
  }
}

export const lineas = crud<Linea, LineaWrite>("lineas", K.lineas, [K.juntas, K.isometricos])
// La hoja cambia los contadores de su línea; el spool, los de su hoja; los dos se ven en la junta.
export const isometricos = crud<Isometrico, IsometricoWrite>("isometricos", K.isometricos, [K.lineas, K.juntas])
export const spools = crud<Spool, SpoolWrite>("spools", K.spools, [K.isometricos, K.juntas])
export const testpacks = crud<TestPack, TestPackWrite>("testpacks", K.testpacks, [K.juntas])
export const camposAdicionales = crud<CampoAdicional, CampoAdicionalWrite>("campos-adicionales", K.campos, [K.isometricos, K.juntas])
export const tablasProyecto = crud<TablaProyectoItem, TablaProyectoWrite>("tablas", K.tablas, [K.isometricos])

/** Historial de pruebas hidráulicas de un pack. */
export function usePruebas(testPackId: string | null) {
  return useQuery({
    queryKey: [...K.testpacks, testPackId, "pruebas"],
    queryFn: async () => (await apiClient.get<ApiResponse<PruebaHidraulica[]>>(`${BASE}/testpacks/${testPackId}/pruebas`)).data,
    enabled: !!testPackId,
  })
}

/** Registra la prueba hidráulica. Aprobada, libera el pack: cambia su estado y lo que acepta la junta. */
export function useRegistrarPrueba() {
  const invalidar = useInvalidar(K.testpacks, K.juntas)
  return useMutation({
    mutationFn: ({ testPackId, ...data }: PruebaHidraulicaWrite & { testPackId: string }) =>
      apiClient.post<ApiResponse<TestPack>>(`${BASE}/testpacks/${testPackId}/pruebas`, data),
    onSuccess: invalidar,
  })
}

/** Áreas y módulos de la plataforma en el proyecto, para elegirlos en la hoja. */
export function useAreasModulos() {
  return useQuery({
    queryKey: K.areasModulos,
    queryFn: async () => (await apiClient.get<ApiResponse<{ areas: Opcion[]; modulos: Opcion[] }>>(`${BASE}/areas-modulos`)).data,
  })
}
export const piezas = crud<Pieza, PiezaWrite>("piezas", K.piezas, [K.juntas])
export const lotes = crud<Lote, LoteWrite>("consumibles", K.lotes, [K.juntas])

const AFECTA_JUNTA = [K.lineas, K.lotes, K.piezas, K.vencimientos, K.soldadores, K.isometricos, K.spools, K.testpacks]

export function useJuntas(lineaId: string | null, isometricoId: string | null = null, incluirAnuladas = false) {
  const params: Record<string, string> = {}
  if (lineaId) params.lineaId = lineaId
  if (isometricoId) params.isometricoId = isometricoId
  if (incluirAnuladas) params.incluirAnuladas = "true"
  return useQuery({
    queryKey: [...K.juntas, lineaId ?? "todas", isometricoId ?? "todas", incluirAnuladas],
    queryFn: async () =>
      (await apiClient.get<ApiResponse<Junta[]>>(`${BASE}/juntas`, Object.keys(params).length ? params : undefined)).data,
  })
}

export function useCreateJunta() {
  const invalidar = useInvalidar(K.juntas, ...AFECTA_JUNTA)
  return useMutation({
    mutationFn: (data: JuntaWrite) => apiClient.post<ApiResponse<Junta>>(`${BASE}/juntas`, data),
    onSuccess: invalidar,
  })
}

export function useUpdateJunta() {
  const invalidar = useInvalidar(K.juntas, ...AFECTA_JUNTA)
  return useMutation({
    mutationFn: ({ id, ...data }: JuntaWrite & { id: string }) => apiClient.put<ApiResponse<Junta>>(`${BASE}/juntas/${id}`, data),
    onSuccess: invalidar,
  })
}

/** Anula la junta con su motivo. No se borra: queda visible con las anuladas. */
export function useAnularJunta() {
  const invalidar = useInvalidar(K.juntas, ...AFECTA_JUNTA)
  return useMutation({
    mutationFn: ({ id, motivo }: { id: string; motivo: string }) => apiClient.post(`${BASE}/juntas/${id}/anular`, { motivo }),
    onSuccess: invalidar,
  })
}

export function useValidarSoldador() {
  return useMutation({
    mutationFn: async (data: ValidarSoldador) =>
      (await apiClient.post<ApiResponse<Habilitacion>>(`${BASE}/juntas/validar-soldador`, data)).data,
  })
}

// ─── Importación de juntas ──────────────────────────────────────────────

async function postExcel<T>(ruta: string, archivo: File): Promise<T> {
  const fd = new FormData()
  fd.append("archivo", archivo)
  const res = await fetch(`${BASE}/importacion-juntas/${ruta}`, { method: "POST", body: fd })
  const json = await res.json().catch(() => null)
  if (json?.data) return json.data as T
  if (!res.ok) throw new Error(json?.message ?? `Error ${res.status}`)
  return json as T
}

export function useImportJuntasPreview() {
  return useMutation({ mutationFn: (archivo: File) => postExcel<ImportPreview>("preview", archivo) })
}

export function useImportJuntasApply() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (archivo: File) => postExcel<ImportResultado>("apply", archivo),
    onSuccess: (r) => { if (r.aplicado) void qc.invalidateQueries({ queryKey: ["soldadura"] }) },
  })
}

export function descargarPlantillaJuntas() {
  const a = document.createElement("a")
  a.href = `${BASE}/importacion-juntas/plantilla`
  a.download = "soldadura-juntas.xlsx"
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}
