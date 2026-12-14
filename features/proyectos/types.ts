export const ESTADO_PROYECTO = {
  1: "Preparación",
  2: "En curso",
  3: "Pausado",
  4: "Completado",
  5: "Cancelado",
  6: "En cierre",
  7: "Cerrado",
} as const

export type EstadoProyecto = keyof typeof ESTADO_PROYECTO

export interface Proyecto {
  id: string
  nombre: string
  /**
   * Código corto del proyecto ("C-5064"). Opcional y único entre los proyectos activos.
   * Null = sin código: todo lo que lo muestra cae al nombre.
   */
  codigo: string | null
  clienteId: string
  clienteNombre: string | null
  contratistaId: string
  contratistaNombre: string | null
  estado: EstadoProyecto
  estadoTexto: string
  /**
   * Estados a los que este proyecto puede pasar hoy, calculados por el backend desde
   * la misma matriz que valida el PATCH. La UI del cambio de estado se arma con esto
   * para no repetir la tabla de transiciones acá. Vacío = estado final (Cerrado).
   */
  estadosPosibles?: EstadoProyecto[]
  observaciones: string
  /**
   * Equipo de administración del que el proyecto toma su catálogo de planillas (las de ese
   * equipo + las globales). Null = sin equipo: manda la configuración de colecciones de planillas.
   * No tiene relación con quién administra el proyecto, que es la asignación de usuarios.
   */
  equipoId?: string | null
  equipoNombre?: string | null
  /** @deprecated Espejo de `funcionalidadesEfectivas.AVANCE_SIN_REGISTRO`, que es la
   *  fuente de verdad. Lo sigue mandando el backend solo para las builds instaladas
   *  de la app mobile; en la web leé el mapa. Viene en false en los listados. */
  permitirAvanceSinRegistro: boolean
  permitirDescargarPlanillas: boolean
  // permitirDescargarProcedimientos, nivelesSecuenciales y avanceSinRegistro viven en
  // `funcionalidadesEfectivas` (claves DESCARGAR_PROCEDIMIENTOS, NIVELES_SECUENCIALES
  // y AVANCE_SIN_REGISTRO).
  permitirDescargarRegistros: boolean
  permitirTestFuncional: boolean
  permitirRegistroFisico: boolean
  permitirRegistroDigital: boolean

  /** Si está activo, las firmas electrónicas de registros físicos se pintan superpuestas en el recuadro de firmas del escaneo (además de la página de certificado al final). Sólo aplica si permitirRegistroFisico = true. */
  renderizarFirmasDigitalesEnRecuadro: boolean
  /** Si está en false, ningún registro del proyecto acepta adjuntos. Default true. */
  permiteAdjuntos: boolean
  /** Calendario laboral: lun-vie son siempre laborables. Estos flags habilitan sábado y/o domingo. */
  incluirSabado: boolean
  incluirDomingo: boolean
  /**
   * Lista CSV de property names a probar como TAG al procesar archivos APS
   * (NWD/RVT). Solo aplica si el proyecto importó un modelo Plant 3D. Si está
   * vacío, el extractor usa el default: "AutoCad.Tag,CADWorx.Line Number,AutoCad.Line Number".
   */
  apsTagProperties: string | null
  /**
   * URL canónica del logo combinado del proyecto. Cuando está seteado, el PDF
   * de planillas muestra solo esta imagen en el header (reemplaza al par
   * cliente+contratista). Null = comportamiento default.
   */
  urlLogoHeader: string | null
  /**
   * Nivel del catálogo que representa "Mechanical Completion" en este proyecto.
   * Cuando es null, el certificado MC queda en "no aplica" en todo el proyecto.
   */
  nivelMcId: string | null
  /** Área de seguimiento que el alta de un informe de calidad propone por defecto. */
  calidadGrupoSeguimientoId: string | null
  nivelMcNombre: string | null
  /**
   * Estado efectivo (global AND proyecto) de cada funcionalidad toggleable, por
   * clave del catálogo. Ej: { MAQUETA_3D: true }. Solo viene en el detalle del
   * proyecto (GET /proyectos/{id}).
   */
  funcionalidadesEfectivas?: Record<string, boolean>
  createdAt: string
  createdByNombre: string
  updatedAt: string
  updatedByNombre: string
  isActive: boolean
}

export interface ProyectoClonOptions {
  tareas: boolean
  flags: boolean
  firmas: boolean
  acceso: boolean
  estructura: boolean
  funcionalidades: boolean
}

export interface ProyectoCreateInput {
  nombre: string
  codigo?: string | null
  clienteId: string
  contratistaId: string
  estado: EstadoProyecto
  observaciones: string
  proyectoPlantillaId?: string
  clonar?: ProyectoClonOptions
  /** Plantillas de PIE (QA/QC) a copiar al proyecto; con alguna se habilita CALIDAD_PIE. */
  piePlantillaIds?: string[]
}

/**
 * Body del PUT de edición. NO lleva `estado`: el backend no lo acepta y la transición
 * va por PATCH /proyectos/{id}/estado (ver useUpdateProyectoEstado). Mandarlo acá no
 * fallaba, simplemente se descartaba en silencio — por eso un proyecto no se podía
 * cancelar y la pantalla contestaba 200.
 */
export interface ProyectoUpdateInput {
  nombre: string
  /** Vacío o null borra el código. */
  codigo?: string | null
  clienteId: string
  contratistaId: string
  observaciones: string
  apsTagProperties?: string | null
}

export interface PagedResponse<T> {
  data: T[]
  total: number
  page?: number
  pageSize?: number
  hasNextPage: boolean
}

export interface ApiResponse<T> {
  data: T
  message: string
  success: boolean
}

export interface ProyectoBoolUpdateInput {
  campo: string
  valor: boolean
}

/** Espejo del enum TipoFirmaConfig del backend. */
export const TIPO_FIRMA_CONFIG = {
  DIGITAL: 1,
  FISICA: 2,
} as const

export type TipoFirmaConfig = (typeof TIPO_FIRMA_CONFIG)[keyof typeof TIPO_FIRMA_CONFIG]

export const TIPO_FIRMA_CONFIG_LABEL: Record<number, string> = {
  1: "Digital",
  2: "En papel",
}

export interface FirmaConfigItem {
  id?: string
  orden: number
  rolNombre: string
  descripcion: string
  esObligatorio: boolean
  /** Digital (1, default) = firma electrónica en la app. Fisica (2) = firma manuscrita en el papel. */
  tipoFirma: TipoFirmaConfig
  /**
   * Si quien firma con este rol puede hacerlo en lote (/ejecucion/firmas/lote).
   *
   * Va por rol de firma y no por rol del sistema porque la autoridad para firmar
   * sale sólo de los roles del proyecto — Admin no otorga nada. Así se habilita al
   * supervisor y queda afuera el rol de quien ejecuta. Default false: la
   * funcionalidad prendida en el proyecto NO alcanza.
   */
  permiteFirmaMasiva: boolean
}

export interface ProyectoUsuarioRol {
  id: string
  userId: string
  userName: string
  email: string
  rolNombre: string
}

export interface AsignarUsuarioRolInput {
  userId: string
  rolNombre: string
}
