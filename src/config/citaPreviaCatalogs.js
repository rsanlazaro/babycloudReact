// frontend/src/config/citaPreviaCatalogs.js
// Sort_GESCA → Cita previa: catalogs and rules shared by the register page
// (SortGes.js) and the list (SortGesList.js → Att. Previa).
// Each sub-tab (Iniciales, Tratamiento previo, Prepa/Transfer, Pre Natal,
// Materno Fetal) has a "Citas" block and a "Laboratorios" block.
// Values are stored as short keys; labels can be edited here freely.

export const CITA_TIPOS = {
  cita:        { label: 'Citas',        singular: 'cita' },
  laboratorio: { label: 'Laboratorios', singular: 'laboratorio' },
};

// ── Incidencia categories — what the tables show ─────────────────────────────
export const INCIDENCIA_CATEGORIAS = {
  si_tratable:      { label: 'Si tratable',      color: 'success' },
  posible_descarte: { label: 'Posible descarte', color: 'danger'  },
};

// ── Motivos ──────────────────────────────────────────────────────────────────
// Citas — Iniciales: exactly these 3 citas, one of each (no Laboratorios block).
// The first two keep the keys of the old list, so citas already saved keep their motivo.
export const MOTIVOS_CITAS_INICIALES = [
  { value: 'valoracion_medica',     label: 'Cita de Valoración Inicial' },
  { value: 'cita_laboratorios',     label: 'Laboratorio de Análisis Clínicos' },
  { value: 'cultivos_laboratorios', label: 'Cultivos de Laboratorios' },
];
// Citas — Consultas / Tratamiento previo. "Otro (especificar)" opens a text box (motivo_otro).
export const MOTIVO_OTRO_ESPECIFICAR = 'otro_especificar';
const MOTIVOS_CITAS_TRATAMIENTO_PREVIO = [
  { value: 'ginecologia_general', label: 'Ginecología General' },
  { value: 'nutricion',           label: 'Nutrición' },
  { value: 'endocrinologia',      label: 'Endocrinología' },
  { value: 'gastroenterologia',   label: 'Gastroenterología' },
  { value: 'urologia',            label: 'Urología' },
  { value: MOTIVO_OTRO_ESPECIFICAR, label: 'Otro (especificar)' },
];
// Most citas the Citas block of each sub-tab accepts (no entry = no limit)
export const MAX_CITAS_POR_SUBTAB = { tratamiento_previo: 15 };

// "Tipo de cita" — only in Consultas / Tratamiento previo
export const TIPOS_CITA_TRATAMIENTO_PREVIO = [
  { value: 'tratamiento_previo',  label: 'Tratamiento previo' },
  { value: 'revision',            label: 'Revisión' },
  { value: 'especialidad_medica', label: 'Especialidad médica' },
];
export const tieneTipoCita = (subTab, tipo) => subTab === 'tratamiento_previo' && tipo !== 'laboratorio';

// Old Iniciales motivo, kept only so saved citas still show their label
const MOTIVOS_INICIALES_ANTERIORES = [
  { value: 'evaluacion_psicologica', label: 'Evaluación psicológica' },
];

// Laboratorios — Pre Natal. `protocolo` = green (always), `adicionales` = orange
// (taken only if needed).
// ⚠ The source list didn't mark colors in text: where a line ends with the
// repeated "Prueba de función hepática, Examen general de orina", that part was
// taken as additional. Adjust protocolo/adicionales here if needed.
export const LABS_PRENATAL = [
  { value: 'sdg8',  label: 'SDG 8 – Laboratorios de primer trimestre',
    protocolo: 'BH, química sanguínea 35 elementos, cultivo vaginal, urocultivo y mycoplasma', adicionales: '' },
  { value: 'sdg10', label: 'SDG 10', protocolo: '', adicionales: '' },
  { value: 'sdg12', label: 'SDG 12 (Materno Fetal) – DNA fetal', protocolo: 'DNA fetal', adicionales: '' },
  { value: 'sdg16', label: 'SDG 16 – Laboratorios de segundo trimestre',
    protocolo: 'BH, química sanguínea 35 elementos, cultivo vaginal, urocultivo y mycoplasma',
    adicionales: 'Prueba de función hepática, examen general de orina' },
  { value: 'sdg20', label: 'SDG 20', protocolo: 'Mycoplasma', adicionales: 'Prueba de función hepática' },
  { value: 'sdg22', label: 'SDG 22 (Materno Fetal)', protocolo: '',
    adicionales: 'Prueba de función hepática, examen general de orina' },
  { value: 'sdg24', label: 'SDG 24', protocolo: '',
    adicionales: 'Prueba de función hepática, examen general de orina' },
  { value: 'sdg26', label: 'SDG 26', protocolo: 'Curva de tolerancia a la glucosa, química sanguínea y BH',
    adicionales: 'Prueba de función hepática, examen general de orina' },
  { value: 'sdg30', label: 'SDG 30 – Laboratorios de tercer trimestre',
    protocolo: 'BH, química sanguínea 35 elementos, cultivo vaginal, urocultivo, mycoplasma',
    adicionales: 'Prueba de función hepática, examen general de orina' },
  { value: 'sdg32', label: 'SDG 32 (Materno Fetal)', protocolo: '',
    adicionales: 'Prueba de función hepática, examen general de orina' },
  { value: 'sdg34', label: 'SDG 34', protocolo: '',
    adicionales: 'Prueba de función hepática, examen general de orina' },
  { value: 'sdg35', label: 'SDG 35', protocolo: '',
    adicionales: 'Prueba de función hepática, examen general de orina' },
  { value: 'sdg36', label: 'SDG 36 – Preoperatorio', protocolo: 'BH, tiempos de coagulación, cultivo vaginal',
    adicionales: 'Prueba de función hepática, examen general de orina' },
  { value: 'sdg37', label: 'SDG 37', protocolo: '',
    adicionales: 'Prueba de función hepática, examen general de orina' },
  { value: 'puerperio', label: 'Puerperio',
    protocolo: 'Perfil preeclámptico, BH, urea, creatinina, perfil hepático, proteínas totales en orina, glucosa, curva de tolerancia sin carga de glucosa',
    adicionales: '' },
];

// Fallbacks for sub-tabs whose lists haven't been defined yet
const MOTIVOS_CITAS_DEFAULT = [
  { value: 'cita_inicial',         label: 'Cita inicial' },
  { value: 'seg_sdg',              label: 'Seg SDG' },
  { value: 'tratamiento_previo',   label: 'Tratamiento previo' },
  { value: 'nutricion',            label: 'Nutrición' },
  { value: 'cultivos_laboratorio', label: 'Cultivos/Laboratorio' },
  { value: 'materno_fetal',        label: 'Materno Fetal' },
  { value: 'otro',                 label: 'Otro' },
];
const MOTIVOS_LABS_DEFAULT = [
  { value: 'laboratorios_generales', label: 'Laboratorios generales' },
  { value: 'otro_lab',               label: 'Otro' },
];

// Offered in every Laboratorios Motivo list (all sub-tabs; not in Citas)
const MOTIVOS_LABS_COMUNES = [
  { value: 'analisis_clinicos',       label: 'Análisis clínicos' },
  { value: 'cultivos_de_laboratorio', label: 'Cultivos de laboratorio' },
];

// sub-tab → motivos, per tipo
const MOTIVOS = {
  cita:        { iniciales: MOTIVOS_CITAS_INICIALES, tratamiento_previo: MOTIVOS_CITAS_TRATAMIENTO_PREVIO },
  laboratorio: { pre_natal: LABS_PRENATAL },
};

// "Otro" always goes last
const isOtro = (m) => m.value === 'otro' || m.value === 'otro_lab';
export const getMotivos = (tipo, subTab) => {
  const list = [
    ...(MOTIVOS[tipo]?.[subTab] || (tipo === 'laboratorio' ? MOTIVOS_LABS_DEFAULT : MOTIVOS_CITAS_DEFAULT)),
    ...(tipo === 'laboratorio' ? MOTIVOS_LABS_COMUNES : []),
  ];
  return [...list.filter(m => !isOtro(m)), ...list.filter(isOtro)];
};

const ALL_MOTIVOS = [
  ...MOTIVOS_CITAS_INICIALES, ...MOTIVOS_INICIALES_ANTERIORES, ...MOTIVOS_CITAS_TRATAMIENTO_PREVIO, ...LABS_PRENATAL, ...MOTIVOS_CITAS_DEFAULT, ...MOTIVOS_LABS_DEFAULT, ...MOTIVOS_LABS_COMUNES,
];
export const getMotivoLabel = (value) => ALL_MOTIVOS.find(m => m.value === value)?.label || '';
/** Label for a cita's motivo: "Otro (especificar)" shows the text typed for it */
export const getCitaMotivoLabel = (cita) =>
  cita?.motivo === MOTIVO_OTRO_ESPECIFICAR
    ? (cita.motivo_otro ? `Otro: ${cita.motivo_otro}` : 'Otro (especificar)')
    : getMotivoLabel(cita?.motivo);
export const getPrenatalLab = (value) => LABS_PRENATAL.find(l => l.value === value) || null;

// ── Incidencias ──────────────────────────────────────────────────────────────
const INCIDENCIAS_CITA_INICIAL = [
  { value: 'obesidad',               label: 'Obesidad – Nutrición',                         categoria: 'si_tratable' },
  { value: 'miomatosis_uterina',     label: 'Miomatosis uterina',                           categoria: 'posible_descarte' },
  { value: 'quiste',                 label: 'Quiste',                                       categoria: 'si_tratable' },
  { value: 'antecedente_obstetrico', label: 'Antecedente obstétrico no favorable (hemorragia uterina, parto pretérmino, restricción de crecimiento, preeclampsia, complicaciones fetales)', categoria: 'posible_descarte' },
  { value: 'toxicomanias',           label: 'Toxicomanías (tabaquismo, alcoholismo)',       categoria: 'posible_descarte' },
  { value: 'implante_dispositivo',   label: 'Implante o dispositivo – Enfermería',          categoria: 'si_tratable' },
  { value: 'multigesta',             label: 'Multigesta',                                   categoria: 'posible_descarte' },
  { value: 'cesarea_iterativa',      label: 'Cesárea iterativa',                            categoria: 'posible_descarte' },
  { value: 'sindrome_asherman',      label: 'Síndrome de Asherman (sinequias uterinas)',    categoria: 'posible_descarte' },
  { value: 'edad_no_favorable',      label: 'Edad no favorable para programa (38 años)',    categoria: 'posible_descarte' },
  { value: 'istmocele',              label: 'Istmocele',                                    categoria: 'posible_descarte' },
];

const INCIDENCIAS_LABORATORIO = [
  { value: 'ivu',                    label: 'Infección de vías urinarias',       categoria: 'si_tratable' },
  { value: 'infeccion_vaginal',      label: 'Infección vaginal',                 categoria: 'si_tratable' },
  { value: 'funciones_hepaticas',    label: 'Funciones hepáticas',               categoria: 'si_tratable' },
  { value: 'vph',                    label: 'VPH',                               categoria: 'posible_descarte' },
  { value: 'papanicolaou_malignas',  label: 'Papanicolaou con células malignas', categoria: 'posible_descarte' },
  { value: 'hipertension',           label: 'Hipertensión',                      categoria: 'posible_descarte' },
  { value: 'diabetes',               label: 'Diabetes',                          categoria: 'posible_descarte' },
  { value: 'hipotiroidismo',         label: 'Hipotiroidismo',                    categoria: 'si_tratable' },
  { value: 'hepatitis_b',            label: 'Hepatitis B',                       categoria: 'posible_descarte' },
  { value: 'micoplasma',             label: 'Micoplasma',                        categoria: 'si_tratable' },
  { value: 'ureaplasma',             label: 'Ureaplasma',                        categoria: 'si_tratable' },
  { value: 'anemia',                 label: 'Anemia',                            categoria: 'si_tratable' },
  { value: 'ets',                    label: 'ETS',                               categoria: 'si_tratable' },
  { value: 'gardnerella',            label: 'Gardnerella',                       categoria: 'si_tratable' },
  { value: 'vaginosis_bacteriana',   label: 'Vaginosis bacteriana',              categoria: 'si_tratable' },
];

// Citas: per sub-tab (only Iniciales defined so far). Laboratorios: same list everywhere.
const INCIDENCIAS = {
  cita:        { iniciales: INCIDENCIAS_CITA_INICIAL },
  laboratorio: { default: INCIDENCIAS_LABORATORIO },
};

export const getIncidencias = (tipo, subTab) =>
  INCIDENCIAS[tipo]?.[subTab] || INCIDENCIAS[tipo]?.default || [];

const ALL_INCIDENCIAS = [...INCIDENCIAS_CITA_INICIAL, ...INCIDENCIAS_LABORATORIO];
export const getIncidencia = (value) => ALL_INCIDENCIAS.find(i => i.value === value) || null;
/** { label, color } of an incidencia's category, or null */
export const getIncidenciaCategoria = (value) =>
  INCIDENCIA_CATEGORIAS[getIncidencia(value)?.categoria] || null;

// ── Resolución and Status cita ───────────────────────────────────────────────
export const RESOLUCION_OPTIONS = [
  { value: 'alerta',            label: 'Alerta' },
  { value: 'alerta_incidencia', label: 'Alerta incidencia' },
  { value: 'no_apta',           label: 'No apta' },
];
// Iniciales has its own options (they decide access to the next sub-tabs)
export const RESOLUCION_OPTIONS_INICIALES = [
  { value: 'apta',         label: 'Apta' },
  { value: 'con_reservas', label: 'Con reservas' },
  { value: 'no_apta',      label: 'No apta' },
];
// Consultas / Tratamiento previo uses the same Apta / Con reservas / No apta
export const getResolucionOptions = (subTab) =>
  ['iniciales', 'tratamiento_previo'].includes(subTab) ? RESOLUCION_OPTIONS_INICIALES : RESOLUCION_OPTIONS;

// ── Iniciales → access to the next sub-tabs ──────────────────────────────────
// The next sub-tabs (Tratamiento previo onwards) open only when the 3 Iniciales
// citas exist and each has Resolución "Apta" or "Con reservas".
// Any "No apta" blocks them for good (a posible descarte is suggested).
// Returns { ok, reason: '' | 'no_apta' | 'pendiente', noAptas: [labels], pendientes: [labels] }.
export const getInicialesAcceso = (citasIniciales = []) => {
  const citas = citasIniciales.filter(c => (c.tipo || 'cita') !== 'laboratorio');
  const noAptas = [];
  const pendientes = [];
  MOTIVOS_CITAS_INICIALES.forEach(m => {
    const cita = citas.find(c => c.motivo === m.value);
    if (cita?.resolucion === 'no_apta') noAptas.push(m.label);
    else if (!cita || !['apta', 'con_reservas'].includes(cita.resolucion)) pendientes.push(m.label);
  });
  if (noAptas.length) return { ok: false, reason: 'no_apta', noAptas, pendientes };
  if (pendientes.length) return { ok: false, reason: 'pendiente', noAptas, pendientes };
  return { ok: true, reason: '', noAptas, pendientes };
};

// "Cita confirmada por WhatsApp" checkbox → stored in `status`:
//   'confirmado' = checked, '' = not checked.
// 'completado' comes from the old "Status cita" select (Completada): it is
// still read as confirmed (and as attended, whatever the date).
export const CITA_CONFIRMADA = 'confirmado';
export const isCitaConfirmada = (cita) => cita?.status === 'confirmado' || cita?.status === 'completado';

const todayYmd = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** The cita took place: confirmed and its date has passed (or the old "Completada"). */
// "No Asistió" / "Realizar" buttons (attendance, not the WhatsApp confirmation) → `asistencia`
export const ASISTENCIA = { asistio: 'asistio', no_asistio: 'no_asistio' };

export const isCitaAtendida = (cita) => {
  if (cita?.asistencia === 'asistio') return true;
  if (cita?.asistencia === 'no_asistio') return false;
  if (cita?.status === 'completado') return true;
  const fecha = String(cita?.fecha_cita || '').slice(0, 10);
  return cita?.status === 'confirmado' && !!fecha && fecha < todayYmd();
};

// ── "Status" (automatic) ─────────────────────────────────────────────────────
// Change the rules only here (used by the Cita Previa form and the Sort_GESCA list).
// First rule that applies wins:
//   Resolución "No apta"                          → Posible descarte
//   an Incidencia selected                        → Alerta incidencia
//   "No Asistió" pressed                          → No asistió
//   "Realizar" pressed (attendance)               → Realizada
//   date passed and not confirmed                 → Revisar
//   confirmed by WhatsApp (with a date)           → Confirmada
//   date set after "Reagendar"                    → Reagendada
//   date set                                      → Programada
//   no date                                       → Programar (default)
// "Reagendar" moves the date to the history, clears it, the confirmation and the attendance,
// so a new date (and a new confirmation) can be set. A cita is "reagendada"
// when its history has at least one entry.
// Returns { key, label, color, date (always ''), reagendada }.
export const CITA_STATUS = {
  posible_descarte:  { label: 'Posible descarte',  color: 'danger'    },
  alerta_incidencia: { label: 'Alerta incidencia', color: 'warning'   },
  no_asistio:        { label: 'No asistió',        color: 'danger'    },
  asistio:           { label: 'Realizada',         color: 'success'   },
  revisar:           { label: 'Revisar',           color: 'danger'    },
  confirmada:        { label: 'Confirmada',        color: 'success'   },
  reagendada:        { label: 'Reagendada',        color: 'info'      },
  programada:        { label: 'Programada',        color: 'primary'   },
  programar:         { label: 'Programar',         color: 'secondary' },
};
export const computeCitaStatus = (cita) => {
  const reagendada = parseNoAcudio(cita?.no_acudio).length > 0;
  const fecha = String(cita?.fecha_cita || '').slice(0, 10);
  const confirmada = isCitaConfirmada(cita);
  let key;
  if (cita?.resolucion === 'no_apta')                       key = 'posible_descarte';
  else if (cita?.incidencia)                                key = 'alerta_incidencia';
  else if (cita?.asistencia === 'no_asistio')               key = 'no_asistio';
  else if (cita?.asistencia === 'asistio')                  key = 'asistio';
  else if (fecha && fecha < todayYmd() && !confirmada)      key = 'revisar';
  else if (fecha && confirmada)                             key = 'confirmada';
  else if (fecha && reagendada)                             key = 'reagendada';
  else if (fecha)                                           key = 'programada';
  else                                                      key = 'programar';
  return { key, ...CITA_STATUS[key], date: '', reagendada };
};

// ── "Reagendar" ──────────────────────────────────────────────────────────────
// (stored in `no_acudio`, the field of the old "No acudió" button)
// The reagenda that reaches this many asks first: after it the cita is blocked
// and the only way forward is "Solicitar descarte".
export const NO_ACUDIO_LIMIT = 3;
export { todayYmd };

/** Parses the stored history (JSON text or array) into [{ fecha_cita, remarcada }] */
export const parseNoAcudio = (v) => {
  if (Array.isArray(v)) return v;
  if (!v) return [];
  try { const a = JSON.parse(v); return Array.isArray(a) ? a : []; } catch { return []; }
};