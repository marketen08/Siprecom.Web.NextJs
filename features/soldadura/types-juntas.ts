/**
 * Tipos de la Fase 1 del control de soldadura: líneas, piezas, lotes de aporte y
 * juntas. Espejo de `Core/DTOs/Soldadura/SoldaduraJuntasDTOs.cs`. Los enums viajan
 * como número.
 */

export enum TipoLinea {
  Piping = 0,
  Ducto = 1,
  Estructura = 2,
  Recipiente = 3,
}

export const TIPO_LINEA_LABEL: Record<TipoLinea, string> = {
  [TipoLinea.Piping]: "Piping",
  [TipoLinea.Ducto]: "Ducto",
  [TipoLinea.Estructura]: "Estructura",
  [TipoLinea.Recipiente]: "Recipiente",
}

/** De dónde sale la junta. */
export enum OrigenJunta {
  Nueva = 0,
  Corte = 1,
  Ingenieria = 2,
}

export const ORIGEN_JUNTA_LABEL: Record<OrigenJunta, string> = {
  [OrigenJunta.Nueva]: "Nueva",
  [OrigenJunta.Corte]: "Corte",
  [OrigenJunta.Ingenieria]: "Ingeniería",
}

export enum EstadoJunta {
  Registrada = 0,
  Soldada = 1,
  VisualAprobada = 2,
  EnsayoPendiente = 3,
  Aceptada = 4,
  Rechazada = 5,
  Liberada = 6,
}

export const ESTADO_JUNTA: Record<EstadoJunta, { label: string; clase: string }> = {
  [EstadoJunta.Registrada]: { label: "Registrada", clase: "bg-gray-100 text-gray-700 border-gray-200" },
  [EstadoJunta.Soldada]: { label: "Soldada", clase: "bg-blue-50 text-blue-700 border-blue-200" },
  [EstadoJunta.VisualAprobada]: { label: "Visual OK", clase: "bg-sky-50 text-sky-700 border-sky-200" },
  [EstadoJunta.EnsayoPendiente]: { label: "Ensayo pendiente", clase: "bg-amber-50 text-amber-800 border-amber-200" },
  [EstadoJunta.Aceptada]: { label: "Aceptada", clase: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  [EstadoJunta.Rechazada]: { label: "Rechazada", clase: "bg-red-50 text-red-700 border-red-200" },
  [EstadoJunta.Liberada]: { label: "Liberada", clase: "bg-green-100 text-green-800 border-green-300" },
}

export enum OrigenWps {
  SinAsignar = 0,
  Matriz = 1,
  Manual = 2,
}

export enum PasadaJunta {
  Raiz = 0,
  RellenoTerminacion = 1,
  Completa = 2,
}

export const PASADA_LABEL: Record<PasadaJunta, string> = {
  [PasadaJunta.Raiz]: "Raíz",
  [PasadaJunta.RellenoTerminacion]: "Relleno y terminación",
  [PasadaJunta.Completa]: "Completa",
}

export enum ResultadoHabilitacion {
  Habilitado = 0,
  ConAdvertencia = 1,
  NoHabilitado = 2,
}

export enum TipoPieza {
  /** Obsoleto: los spools tienen su propia tabla. Se conserva para no renumerar. */
  Spool = 0,
  Tubo = 1,
  Niple = 2,
  Accesorio = 3,
  Plancha = 4,
  Perfil = 5,
  Otro = 6,
}

export const TIPO_PIEZA_LABEL: Record<TipoPieza, string> = {
  [TipoPieza.Spool]: "Spool",
  [TipoPieza.Tubo]: "Tubo",
  [TipoPieza.Niple]: "Niple",
  [TipoPieza.Accesorio]: "Accesorio",
  [TipoPieza.Plancha]: "Plancha",
  [TipoPieza.Perfil]: "Perfil",
  [TipoPieza.Otro]: "Otro",
}

export enum EstadoLote {
  Liberado = 0,
  Segregado = 1,
}

export interface LineaWrite {
  tipo: TipoLinea
  codigo: string
  descripcion?: string | null
  claseId?: string | null
  elementoId?: string | null
}

export interface Linea extends LineaWrite {
  id: string
  claseCodigo: string | null
  elementoTag: string | null
  /** Códigos de sus hojas de isométrico. */
  isometricos: string[]
  juntas: number
  soldadas: number
}

export interface PiezaWrite {
  tipo: TipoPieza
  codigo: string
  descripcion?: string | null
  material?: string | null
  diametro?: number | null
  serieSchedule?: string | null
  espesor?: number | null
  colada?: string | null
  certificado?: string | null
  piezaOrigenId?: string | null
}

export interface Pieza extends PiezaWrite {
  id: string
  piezaOrigenCodigo: string | null
  coladaEfectiva: string | null
  certificadoEfectivo: string | null
  heredada: boolean
}

export interface LoteWrite {
  clasificacion: string
  fabricante?: string | null
  lote: string
  diametro?: number | null
  certificado?: string | null
  fechaRecepcion?: string | null
  estado: EstadoLote
}

export interface Lote extends LoteWrite {
  id: string
  juntasQueLoUsan: number
}

export interface JuntaSoldadorWrite {
  soldadorProyectoId: string
  pasada: PasadaJunta
  proceso?: string | null
  forzar: boolean
  motivoForzado?: string | null
}

export interface JuntaSoldador extends JuntaSoldadorWrite {
  id: string
  ciclo: number
  cuno: string | null
  nombre: string | null
  resultado: ResultadoHabilitacion
  detalle: string | null
  calificacionId: string | null
}

export interface JuntaWrite {
  /** La hoja. La línea sale de ella. */
  isometricoId: string
  /** 1 a 999. Vacío al crear = el siguiente libre de la hoja. Al editar no cambia. */
  numero?: number | null
  origen: OrigenJunta
  tipoJunta?: string | null
  subtipo?: string | null
  lugar?: string | null
  spoolId?: string | null
  testPackId?: string | null
  diametro?: number | null
  schedule?: string | null
  espesor?: number | null
  material?: string | null
  progresiva?: string | null
  claseId?: string | null
  wpsId?: string | null
  piezaAId?: string | null
  piezaBId?: string | null
  fechaSoldadura?: string | null
  observaciones?: string | null
  soldadores?: JuntaSoldadorWrite[] | null
  loteIds?: string[] | null
  /** Null = no tocarlos. */
  datosAdicionales?: Record<string, string> | null
}

export interface Junta {
  id: string
  lineaId: string
  lineaCodigo: string
  identificacion: string
  isometricoId: string
  isometricoCodigo: string | null
  revisionIsometrico: string | null
  numero: number
  origen: OrigenJunta
  tipoJunta: string | null
  subtipo: string | null
  lugar: string | null
  spoolId: string | null
  spoolCodigo: string | null
  testPackId: string | null
  testPackCodigo: string | null
  diametro: number | null
  schedule: string | null
  espesor: number | null
  material: string | null
  progresiva: string | null
  claseId: string | null
  claseCodigo: string | null
  wpsId: string | null
  wpsTexto: string | null
  origenWps: OrigenWps
  wpsDifiereDeMatriz: boolean
  wpsObservacion: string | null
  piezaAId: string | null
  piezaACodigo: string | null
  piezaBId: string | null
  piezaBCodigo: string | null
  fechaSoldadura: string | null
  estado: EstadoJunta
  cicloActual: number
  observaciones: string | null
  soldadores: JuntaSoldador[]
  lotes: { id: string; texto: string }[]
  datosAdicionales: Record<string, string>
  /** Anulada (corte, cambio de ingeniería): fuera del proceso, nunca borrada. */
  anulada: boolean
  motivoAnulacion: string | null
  fechaAnulacion: string | null
  /** Se anuló ya soldada: alerta. */
  anuladaSoldada: boolean
  habilitacion: ResultadoHabilitacion | null
}

export interface ValidarSoldador {
  soldadorProyectoId: string
  pasada: PasadaJunta
  proceso?: string | null
  wpsId?: string | null
  diametro?: number | null
  espesor?: number | null
  fecha?: string | null
  juntaId?: string | null
}

export interface Habilitacion {
  resultado: ResultadoHabilitacion
  proceso: string | null
  calificacionId: string | null
  detalle: string
}

// ─── Estructura del programa: tablas del proyecto, hojas, spools y TestPacks ───

export enum TablaProyecto {
  SubArea = 0,
  Cuadernillo = 1,
}

export const TABLA_PROYECTO_LABEL: Record<TablaProyecto, string> = {
  [TablaProyecto.SubArea]: "Subárea",
  [TablaProyecto.Cuadernillo]: "Cuadernillo",
}

export interface TablaProyectoWrite {
  tabla: TablaProyecto
  codigo: string
  descripcion?: string | null
}

export interface TablaProyectoItem extends TablaProyectoWrite {
  id: string
  enUso: boolean
}

/** Área o módulo de la plataforma. */
export interface Opcion {
  id: string
  codigo: string
  nombre: string | null
}

export interface IsometricoWrite {
  lineaId: string
  /** Cuatro letras, único en el proyecto (ABCC). */
  codigo: string
  revision?: string | null
  descripcion?: string | null
  areaId?: string | null
  moduloId?: string | null
  subAreaId?: string | null
  cuadernilloId?: string | null
  /** Null = no tocarlos. */
  datosAdicionales?: Record<string, string> | null
}

export interface Isometrico extends IsometricoWrite {
  id: string
  lineaCodigo: string
  areaCodigo: string | null
  moduloCodigo: string | null
  subAreaCodigo: string | null
  cuadernilloCodigo: string | null
  spools: number
  juntas: number
  /** El código que tomaría la próxima junta (ABCC-015). Null si la hoja está llena. */
  proximaJunta: string | null
}

export interface SpoolWrite {
  isometricoId: string
  /** 1 a 99. Vacío = el siguiente libre de la hoja. */
  numero?: number | null
  ordenTrabajo?: string | null
  /** Taller habilitado en el proyecto. */
  proveedorId?: string | null
}

export interface Spool extends SpoolWrite {
  id: string
  codigo: string
  isometricoCodigo: string
  proveedor: string | null
  juntas: number
}

export interface TestPackWrite {
  codigo: string
  descripcion?: string | null
}

export enum EstadoTestPack {
  Abierto = 0,
  Liberado = 1,
}

export enum ResultadoPrueba {
  Aprobada = 0,
  Rechazada = 1,
}

export interface TestPack extends TestPackWrite {
  id: string
  juntas: number
  juntasLiberadas: number
  estado: EstadoTestPack
  /** Todas sus juntas liberadas: se puede hacer la prueba hidráulica. */
  listo: boolean
  fechaLiberacion: string | null
  pruebas: number
}

export interface PruebaHidraulicaWrite {
  fecha: string
  /** bar */
  presion?: number | null
  duracionMinutos?: number | null
  medio?: string | null
  resultado: ResultadoPrueba
  inspector?: string | null
  observaciones?: string | null
}

export interface PruebaHidraulica extends PruebaHidraulicaWrite {
  id: string
}

/** Valida el código de hoja como el backend: cuatro letras. */
export const CODIGO_HOJA = /^[A-Za-z]{4}$/

// ─── Campos adicionales (Data1..N) ──────────────────────────────────────

export enum EntidadCampo {
  Isometrico = 0,
  Junta = 1,
}

export enum TipoCampo {
  Texto = 0,
  Numero = 1,
  Fecha = 2,
  Lista = 3,
}

export const TIPO_CAMPO_LABEL: Record<TipoCampo, string> = {
  [TipoCampo.Texto]: "Texto",
  [TipoCampo.Numero]: "Número",
  [TipoCampo.Fecha]: "Fecha",
  [TipoCampo.Lista]: "Lista",
}

export interface CampoAdicionalWrite {
  entidad: EntidadCampo
  orden: number
  nombre: string
  tipo: TipoCampo
  opciones: string[]
  obligatorio: boolean
}

export interface CampoAdicional extends CampoAdicionalWrite {
  id: string
}

/** Valores de campos adicionales por id del campo. */
export type DatosAdicionales = Record<string, string>
