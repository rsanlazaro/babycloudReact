// src/views/pages/sortGes/sortGes.js
import React, { useState, useEffect, useRef } from 'react';
import {
  CCard,
  CCardBody,
  CCardHeader,
  CCol,
  CContainer,
  CRow,
  CNav,
  CNavItem,
  CNavLink,
  CTabContent,
  CTabPane,
  CFormInput,
  CFormSelect,
  CFormCheck,
  CFormLabel,
  CFormTextarea,
  CButton,
  CSpinner,
  CAlert,
  CAvatar,
  CBadge,
  CInputGroup,
  CInputGroupText,
  CModal,
  CModalHeader,
  CModalTitle,
  CModalBody,
  CModalFooter,
  CTable,
  CTableHead,
  CTableRow,
  CTableHeaderCell,
  CTableBody,
  CTableDataCell,
  CProgress,
} from '@coreui/react';
import CIcon from '@coreui/icons-react';
import {
  cilArrowLeft,
  cilSave,
  cilFile,
  cilCalendar,
  cilUser,
  cilShieldAlt,
  cilMedicalCross,
  cilHeart,
  cilPeople,
  cilClipboard,
  cilCloudUpload,
  cilVideo,
  cilX,
  cilXCircle,
  cilLockLocked,
  cilLockUnlocked,
  cilPlus,
  cilTrash,
  cilPencil,
  cilCamera,
  cilWarning,
  cilFolder,
  cilFolderOpen,
  cilCash,
  cilExternalLink,
  cilLoopCircular,
  cilChevronBottom,
  cilChevronTop,
  cilCheckAlt,
} from '@coreui/icons';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import usePermissions from '../../../hooks/usePermissions';
import { useUser } from '../../../context/AuthContext';
import PERMISSIONS from '../../../config/permissions';
import { computeBriefingStatus } from '../../../config/briefing';
import './sortGesButtons.css';   // one button style for all of Sort_GESCA
import {
  TIPO_PAGO_CONFIG, buildPagos, computeVidaVencimiento, formatFechaDMY,
} from '../../../utils/seguroPagos';
// Seguro de Gastos Médicos Mayores — same form as Baby site → Listado de seguros
import SeguroFormFields, {
  SEGURO_EMPTY, policyToForm, willRebuildPagos, validateSeguro,
} from '../../../components/seguros/SeguroFormFields';
import {
  CITA_TIPOS, getMotivos, getMotivoLabel, getPrenatalLab, getIncidencias, getIncidenciaCategoria,
  getResolucionOptions, getInicialesAcceso, MOTIVOS_CITAS_INICIALES,
  TIPO_CITA_TRANSFERENCIA, PRUEBAS_TRANSFER, ACCIONES_PRUEBA, esResultadoPositivo, esResultadoNegativo, parsePruebas, computeTransferRegistroStatus,
  STATUS_HEX, esPreparacion, TIPO_CITA_PREPARACION, MAX_CITAS_CONTROL, MAX_REAGENDAS_CONTROL, CLINICAS_PREPA, parseTransferencia, computeTransferStatus,
  getCitaMotivoLabel, CITA_STATUS, semanaCubre, ETAPA_PSICO_ABRIR, ETAPAS_PSICO, getEtapaPsico, MOTIVOS_PSICO, motivoPsicoDeEtapa, COMPLEMENTOS_PSICO, INCIDENCIAS_PSICO, psicoStatusDesdePrenatal, TIPO_CITA_ABRIR_PREVIA, MOTIVO_PRE_NATAL, MOTIVOS_ABRIR_PREVIA, ESPECIALIDADES, ESPECIALIDAD_OTRO, getEspecialidadLabel, CALENDARIO_PRENATAL, sugerirSemanaPrenatal, semanasPermitidas, semanaLabel, semanaOrden, ultimaSemanaPrenatal, RESOLUCION_OPTIONS_PRENATAL, MOTIVO_OTRO_ESPECIFICAR, ASISTENCIA, MAX_CITAS_POR_SUBTAB, TIPOS_CITA_TRATAMIENTO_PREVIO, tieneTipoCita, computeCitaStatus, CITA_CONFIRMADA, isCitaConfirmada,
  NO_ACUDIO_LIMIT, todayYmd, parseNoAcudio,
} from '../../../config/citaPreviaCatalogs';

// CURP links this candidate with Listado de pagos (payments_gest). Same rule as the
// backend (services/curp.js): 10–18 letters or digits — length varies in practice.
const CURP_MIN_LENGTH = 10;
const CURP_MAX_LENGTH = 18;
const CURP_REGEX = new RegExp(`^[A-Z0-9]{${CURP_MIN_LENGTH},${CURP_MAX_LENGTH}}$`);
const normalizeCurp = (v) => String(v || '').replace(/\s+/g, '').toUpperCase();
const isValidCurp = (v) => CURP_REGEX.test(normalizeCurp(v));
import api from '../../../services/api';

// Seguros dates are shown as día-mes-año (same display as Listado de seguros)
const formatFechaSeguro = formatFechaDMY;

// Tab configuration with colors and icons
const TAB_CONFIG = [
  { id: 'alta-gesca',  label: 'ALTA GESCA',  color: '#d97ea1', icon: cilUser      },
  { id: 'checklist',  label: 'CHECK LIST',   color: '#0071b8', icon: cilClipboard },
  { id: 'seguro-med', label: 'SEGURO MED',   color: '#899973', icon: cilShieldAlt },
  { id: 'psico-social', label: 'PSICO SOCIAL', color: '#0098b3', icon: cilPeople  },
  { id: 'cita-previa', label: 'CITA PREVIA', color: '#a14567', icon: cilCalendar  },
];

// Sub-tabs inside CITA PREVIA — each holds its own independent list of
// "citas" (see citasPorTab state in the component).
// "All": extra sub-tab listing the citas of the sections below (not a section itself)
// that have one of these statuses
const STATUS_EN_ALL = ['confirmada', 'programada', 'revisar', 'posible_descarte', 'alerta_incidencia'];
const TAB_TODAS = 'todas';
// Sub-tabs without a Laboratorios block
const SIN_LABORATORIOS = ['pre_natal'];
const CITA_PREVIA_TABS = [
  { id: 'iniciales',           label: 'Iniciales'           },
  { id: 'tratamiento_previo',  label: 'Consultas / Tratamiento previo' },
  { id: 'prepa_transfer',      label: 'Prepa/Transfer'      },
  { id: 'pre_natal',           label: 'Pre Natal'           },
];

// "R" next to a cita date that was reagendada (after "Reagendar")
const CitaR = () => (
  <span title="Fecha reagendada" aria-label="reagendada"
    style={{ marginLeft: 6, color: '#0b2e6f', fontWeight: 800, fontStyle: 'normal' }}>R</span>
);

// Cita Previa row header: text color of each automatic status (computeCitaStatus key)
const CITA_STATUS_TEXT_COLOR = STATUS_HEX;   // colors of the design (config/citaPreviaCatalogs.js)

// Cita Previa → Dr tratante: these doctors, or "Otro" with the name typed
const DR_TRATANTES = ['Alfredo Cervantes', 'Miguel Piña', 'Alan Villavicencio'];
const DR_OTRO = '__otro';
// Sub-tabs with their own doctor list and "Otro" label
const DR_TRATANTES_POR_SUBTAB = {
  tratamiento_previo: {
    doctores: ['Dr. Alfredo Cervantes', 'Dr. Allan Villavicencio', 'Dr. Miguel Piña'],
    otroLabel: 'Otro (especificar)',
    // names saved with the general list → the same doctor in this list
    alias: { 'Alfredo Cervantes': 'Dr. Alfredo Cervantes', 'Alan Villavicencio': 'Dr. Allan Villavicencio', 'Miguel Piña': 'Dr. Miguel Piña' },
  },
  pre_natal: {
    doctores: ['Dr. Alfredo Cervantes', 'Dr. Allan Villavicencio', 'Dr. Miguel Piña'],
    otroLabel: 'Otro (Especificar)',
    alias: { 'Alfredo Cervantes': 'Dr. Alfredo Cervantes', 'Alan Villavicencio': 'Dr. Allan Villavicencio', 'Miguel Piña': 'Dr. Miguel Piña' },
  },
  prepa_transfer: {
    doctores: ['Dr. Alfredo Cervantes', 'Dr. Allan Villavicencio', 'Dr. Mario Cristo'],
    otroLabel: 'Otro (Especificar)',
    alias: { 'Alfredo Cervantes': 'Dr. Alfredo Cervantes', 'Alan Villavicencio': 'Dr. Allan Villavicencio' },
  },
};
const getDrConfig = (subTab) => DR_TRATANTES_POR_SUBTAB[subTab] || { doctores: DR_TRATANTES, otroLabel: 'Otro', alias: {} };

// Status General / Contra Status — calculated by the backend
// (backend/services/gescaStatus.js); both always have a value.
// Mirrors SortGesList.js's CANDIDATE_STATUS_OPTIONS.
const CANDIDATE_STATUS_OPTIONS = {
  admision:          { label: 'Admisión',          bg: '#7b6fb8' },
  // Contra Status when there is no second stage: how the admission is going
  incompleto:        { label: 'Incompleto',        bg: '#fd7e14' },
  completo:          { label: 'Completo',          bg: '#2e7d32' },
  atn_previa:       { label: 'Atn Previa',       bg: '#a14567' },
  seguros:          { label: 'Seguros',          bg: '#0d6efd' },
  liberada:         { label: 'Liberada',         bg: '#198754' },
  posible_descarte: { label: 'Posible descarte', bg: '#dc3545' },
};

// Native <input type="date"> requires a strict "YYYY-MM-DD" value — but
// MySQL DATE columns often come back through the API as full ISO datetime
// strings (e.g. "1990-05-14T00:00:00.000Z"), which the date input silently
// refuses to display (renders blank) even though the value itself is
// non-empty and parses fine elsewhere (e.g. for the Edad calculation).
const toDateInputValue = (v) => {
  if (!v) return '';
  const s = String(v);
  return s.includes('T') ? s.split('T')[0] : s;
};

// "2026-02-10" → "10/02/2026"
const formatYmdShort = (v) => {
  const [y, m, d] = String(v || '').slice(0, 10).split('-');
  return y && m && d ? `${d}/${m}/${y}` : '—';
};

// Comparable text form of a field value (same idea as backend services/concurrency.js)
const normForCompare = (v) => {
  if (v === null || v === undefined) return '';
  if (typeof v === 'boolean') return v ? '1' : '0';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
  const s = String(v).trim();
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) return s.slice(0, 10);
  if (/^-?\d+(\.\d+)?$/.test(s)) return String(Number(s));
  return s;
};

// Checklist tab → the shape the backend expects
const checklistPayload = (documentos, consentimientos) => ({
  certificado_nacimiento_url: documentos.certificado_nacimiento?.name || null,
  curp_url:                   documentos.curp?.name                   || null,
  comprobante_domicilio_url:  documentos.comprobante_domicilio?.name  || null,
  poliza_seguro_url:          documentos.poliza_seguro?.name          || null,
  ine_url:                    documentos.ine?.name                    || null,
  rfc_url:                    documentos.rfc?.name                    || null,
  cita_entrega:               documentos.cita_entrega                 || null,
  cita_firma:                 consentimientos.cita_firma              || null,
  consentimiento_informado:     !!consentimientos.consentimiento_informado,
  consentimiento_transferencia: !!consentimientos.consentimiento_transferencia,
  aviso_privacidad:             !!consentimientos.aviso_privacidad,
  informacion_personal:         !!consentimientos.informacion_personal,
  regular:                      !!consentimientos.regular,
  hiv:                          !!consentimientos.hiv,
  gemelar:                      !!consentimientos.gemelar,
  full_consent:                 !!consentimientos.full,
});

// API row → cita as kept on screen (Cita previa). Used on load and on create.
const mapCita = (c) => ({
  id:                    c.id,
  tipo:                  c.tipo === 'laboratorio' ? 'laboratorio' : 'cita',
  motivo:                c.motivo                || '',
  sdg:                   c.sdg                   || '',
  inicio_tratamiento:    toDateInputValue(c.inicio_tratamiento),
  final:                 toDateInputValue(c.final),
  diagnostico:           c.diagnostico ? 'true' : 'false',
  fecha_cita:            toDateInputValue(c.fecha_cita),
  dr_tratante:           c.dr_tratante           || '',
  status:                c.status                || '',
  comentario_solicitud:  c.comentario_solicitud  || '',
  entrega_resultados:    toDateInputValue(c.entrega_resultados),
  reportes:              c.reportes              || '',
  status_resultados:     c.status_resultados     || '',
  observaciones:         c.observaciones         || '',
  tipo_cita:             c.tipo_cita             || '',
  motivo_otro:           c.motivo_otro           || '',
  diagnostico_texto:     c.diagnostico_texto     || '',
  tratamiento:           c.tratamiento           || '',
  recordatorio:          c.recordatorio          || '',
  tratamiento_bloqueado: Number(c.tratamiento_bloqueado) === 1 || c.tratamiento_bloqueado === true,
  asistencia:            c.asistencia            || '',
  numero_preparacion:    c.numero_preparacion    || '',
  clinica:               c.clinica               || '',
  transferencia:         parseTransferencia(c.transferencia),
  preparacion_id:        c.preparacion_id        || '',
  pruebas:               parsePruebas(c.pruebas),
  ip_asignado_id:        c.ip_asignado_id        || '',
  especialidad:          c.especialidad          || '',
  semana_prenatal:       c.semana_prenatal       || '',
  nota_medica_url:       c.nota_medica_url       || '',
  reporte_cita_url:      c.reporte_cita_url      || '',
  historial:             parseNoAcudio(c.historial),   // same JSON-array parsing
  incidencia_previa:     c.incidencia_previa     || '',
  video_presentacion_url: c.video_presentacion_url || '',
  video_evidencia_url:   c.video_evidencia_url   || '',
  resolucion:            c.resolucion            || '',
  incidencia:            c.incidencia            || '',
  no_acudio:             parseNoAcudio(c.no_acudio),
});

// ─────────────────────────────────────────────────────────────
// Presentational wrappers — defined OUTSIDE SortGes on purpose.
// A component defined inside SortGes is a brand-new component type on every
// render, so React remounts it (and every input inside it) on each keystroke
// and the cursor jumps out of the field.
// ─────────────────────────────────────────────────────────────
// Static (non-collapsible) section with a gray title bar
// accent / icon / subtitle / right are optional: without them the section looks
// as before (gray header). With an accent the section gets a colored left bar,
// a tinted header and a colored title, so neighbouring sections are easy to tell apart.
const StaticSection = ({ title, children, accent, icon, subtitle, right }) => (
  <div
    className="border rounded mb-3 overflow-hidden"
    style={accent ? { borderColor: `${accent}66`, borderLeft: `5px solid ${accent}` } : undefined}
  >
    <div
      className="px-3 py-2 d-flex align-items-center justify-content-between flex-wrap gap-2"
      style={{
        backgroundColor: accent ? `${accent}1a` : '#f8f9fa',
        borderBottom: `1px solid ${accent ? `${accent}55` : '#dee2e6'}`,
      }}
    >
      <div className="d-flex align-items-center gap-2">
        {icon && (
          <span
            className="d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
            style={{ width: 28, height: 28, backgroundColor: accent || '#6c757d', color: '#fff' }}
          >
            <CIcon icon={icon} size="sm" />
          </span>
        )}
        <div>
          <strong style={accent ? { color: accent, fontSize: '1.02rem' } : undefined}>{title}</strong>
          {subtitle && <div className="text-muted" style={{ fontSize: '0.75rem', lineHeight: 1.2 }}>{subtitle}</div>}
        </div>
      </div>
      {right}
    </div>
    <div className="p-3">
      {children}
    </div>
  </div>
);

// SEGURO MED: one color per insurance type
const SEGURO_GMM_COLOR  = '#2e86c1'; // azul   — Seguro de Gastos Médicos Mayores
const SEGURO_VIDA_COLOR = '#8e44ad'; // morado — Seguro de Vida

const CitaDiagnosticoToggle = ({ locked, onClick }) => (
  <CButton
    type="button"
    color={locked ? 'warning' : 'secondary'}
    variant="outline"
    size="sm"
    onClick={onClick}
    title={locked ? 'Diagnóstico bloqueado — clic para desbloquear' : 'Diagnóstico desbloqueado — clic para bloquear'}
  >
    <CIcon icon={locked ? cilLockLocked : cilLockUnlocked} className="me-1" />
    {locked ? 'Bloqueado' : 'Desbloqueado'}
  </CButton>
);

// Register created from the form the GESCA filled herself (Baby Cloud → Recluta):
// what she wrote that has no field in Alta Gesca (the rest was copied there).
const FormularioGescaInfo = ({ candidate }) => {
  const f = candidate.formulario || {};
  const fecha = candidate.formulario_fecha ? new Date(candidate.formulario_fecha) : null;
  const contacto = f.contacto === 'Reclutadora' ? `Reclutadora${f.reclutador ? ` · ${f.reclutador}` : ''}`
    : f.contacto === 'Recomendación' ? `Recomendación${f.recomendado_por ? ` · ${f.recomendado_por}` : ''}`
    : f.contacto;
  const rows = [
    ['Llenado por', candidate.formulario_recluta ? `La GESCA, desde la cuenta de ${candidate.formulario_recluta}` : 'La GESCA'],
    ['Fecha', fecha && !isNaN(fecha) ? fecha.toLocaleDateString('es-MX') : null],
    ['Abortos', f.abortos],
    ['Complicaciones', f.complicaciones],
    ['Tipo de sangre (según el formulario)', f.tipo_sangre],
    ['Método anticonceptivo (según el formulario)', f.metodo_anticonceptivo],
    ['Cita en oficina', [f.disponibilidad_dia, f.disponibilidad_horario].filter(Boolean).join(' · ')],
    ['Contacto', contacto],
  ].filter(([, v]) => v);
  return (
    <div className="my-2 p-2 small rounded" style={{ border: '1px solid #d97ea1', backgroundColor: '#fdf2f6', maxWidth: 520 }}>
      <div className="fw-semibold mb-1" style={{ color: '#b85a80' }}>
        Información del formulario llenado por la propia GESCA
      </div>
      {rows.map(([k, v]) => <div key={k}><span className="text-muted">{k}:</span> {v}</div>)}
    </div>
  );
};

const SortGes = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const permisosRol = usePermissions();
  const { user: usuarioActual } = useUser();

  const location = useLocation();
  // Other pages can open a specific tab, e.g. Listado de seguros → { state: { tab: 'seguro-med' } }
  const [activeTab, setActiveTab] = useState(location.state?.tab || 'alta-gesca');
  const [candidate, setCandidate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [alert, setAlert] = useState({ show: false, type: '', message: '' });

  // ── Posible descarte — Status General / Contra Status ────────
  const [registeringDescarte, setRegisteringDescarte] = useState(false);
  const [showDescarteModal, setShowDescarteModal] = useState(false);

  // ── Candidate photo upload ────────────────────────────────────
  const [fotoFile, setFotoFile]             = useState(null);
  const [fotoPreview, setFotoPreview]       = useState(null);
  const [uploadingFoto, setUploadingFoto]   = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fotoInputRef                        = useRef(null);
  // Values as last loaded/saved from the server (see saveAltaGesca / saveChecklist)
  const baselineRef = useRef({ alta: null, checklist: null, locks: {} });
  // Payment scheme linked by CURP (Listado de pagos)
  const [paymentScheme, setPaymentScheme]         = useState(null);   // { id, gesca } | null
  const [paymentSchemeChecking, setPaymentSchemeChecking] = useState(false);
  const [generatingScheme, setGeneratingScheme]   = useState(false);
  const [showSchemeConfirm, setShowSchemeConfirm] = useState(false);
  // Photo source: "Seleccionar archivo" or "Tomar foto" (live camera)
  const [fotoMenuOpen, setFotoMenuOpen]     = useState(false);
  const fotoMenuRef                         = useRef(null);
  const fotoCaptureInputRef                 = useRef(null); // fallback: native camera on phones
  const [showCamera, setShowCamera]         = useState(false);
  const [cameraFacing, setCameraFacing]     = useState('user'); // 'user' | 'environment'
  const [cameraCount, setCameraCount]       = useState(0);
  const [cameraReady, setCameraReady]       = useState(false);
  const [cameraError, setCameraError]       = useState('');
  const videoRef                            = useRef(null);
  const streamRef                           = useRef(null);

  // Field locking
  const [lockedFields, setLockedFields] = useState({});
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [pendingFieldLock, setPendingFieldLock] = useState({ section: null, field: null, value: null });
  const [fieldToUnlock, setFieldToUnlock] = useState({ section: null, field: null });
  const [unlockPassword, setUnlockPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const activeEditingFieldRef = useRef({ section: null, field: null, initialValue: null });
  const pendingBlurRef        = useRef({ section: null, field: null, initialValue: null });
  const UNLOCK_PASSWORD = '26213256';

  // Historial gate — password-protected visibility per seguimiento
  const [historialUnlocked, setHistorialUnlocked] = useState({}); // { [segId]: true }
  const [showHistorialModal, setShowHistorialModal] = useState(false);
  const [historialTargetId, setHistorialTargetId] = useState(null);
  const [historialPassword, setHistorialPassword] = useState('');
  const [historialPasswordError, setHistorialPasswordError] = useState('');

  // ─────────────────────────────────────────────────────────────
  // ALTA GESCA state
  // ─────────────────────────────────────────────────────────────
  const [registroInicial, setRegistroInicial] = useState({
    nombre_completo: '', curp: '', rfc: '', esquema_ofrecido: '$400,000.00',
    tel_1: '', tel_2: '', email: '', estado_civil: '', rni: '',
    fecha_nacimiento: '', edad: '', banco: '', clabe_interbancaria: '',
    direccion: '', numero: '', postal: '', alcaldia_municipio: '',
    estado: '', ocupacion: '',
  });

  const [datosSalud, setDatosSalud] = useState({
    tipo_sangre: '', peso: '', fumador: false, metodo_aco: '',
    embarazos: '', cesareas: '', partos: '', abortos: '', altura: '',
    imc: '', imc_clasificacion: '', fumador_desde: '',
    tiempo_metodo_aco: '', fecha_ultima_menstruacion: '',
    hijos: '', ultima_cesarea: '',
  });

  // ─────────────────────────────────────────────────────────────
  // CHECK LIST state
  // ─────────────────────────────────────────────────────────────
  const [documentos, setDocumentos] = useState({
    certificado_nacimiento: null, curp: null,
    comprobante_domicilio: null, poliza_seguro: null, ine: null, rfc: null, cita_entrega: '',
  });

  const [consentimientos, setConsentimientos] = useState({
    cita_firma: '', consentimiento_informado: false,
    consentimiento_transferencia: false, aviso_privacidad: false,
    informacion_personal: false, regular: false, hiv: false,
    gemelar: false, full: false,
  });

  // ─────────────────────────────────────────────────────────────
  // SEGURO MED — Seguro de Vida
  // Each entry: { id, fecha_alta, aseguradora, gestor, cuotas, valor, vencimiento,
  //               pago_monto, pago_fecha }
  // cuotas is ALWAYS 1 — fixed, never user-editable
  // ─────────────────────────────────────────────────────────────
  const [segurosVida, setSegurosVida] = useState([]);
  // Modal: 'new' | 'pago' | null
  const [modalVida, setModalVida] = useState(null);
  const [editingVidaId, setEditingVidaId] = useState(null);
  const VIDA_EMPTY = { fecha_alta: '', aseguradora: '', gestor: '', cuotas: '1', valor: '', vencimiento: '', pago_monto: '', pago_fecha: '' };
  const [formVida, setFormVida] = useState(VIDA_EMPTY);
  const [detailVida, setDetailVida] = useState(null); // which record to show detail for
  // SEGURO MED filters: 'todos' | 'proximos' | 'avisos' (one per section)
  const [filtroMat, setFiltroMat]   = useState('todos');
  const [filtroVida, setFiltroVida] = useState('todos');
  const [deleteVidaTarget, setDeleteVidaTarget] = useState(null); // confirmation before deleting
  const [deletingVida, setDeletingVida] = useState(false);

  // Edit-password gate for Seguro de Vida
  const [showVidaEditModal, setShowVidaEditModal] = useState(false);
  const [vidaEditTarget, setVidaEditTarget] = useState(null); // the seg object to edit after password
  const [vidaEditPassword, setVidaEditPassword] = useState('');
  const [vidaEditPasswordError, setVidaEditPasswordError] = useState('');

  // Payment-only edit gate (separate from general info edit)
  const [showVidaPagoEditModal, setShowVidaPagoEditModal] = useState(false);
  const [vidaPagoEditTarget, setVidaPagoEditTarget] = useState(null);
  const [vidaPagoEditPassword, setVidaPagoEditPassword] = useState('');
  const [vidaPagoEditPasswordError, setVidaPagoEditPasswordError] = useState('');
  const [editingPagoVidaId, setEditingPagoVidaId] = useState(null); // segId whose payment is being edited

  // Staged (unsaved) payment inputs per segId: { [segId]: { monto, fecha } }
  const [pendingPagoVida, setPendingPagoVida] = useState({});

  // ─────────────────────────────────────────────────────────────
  // SEGURO MED — Seguro de Gastos Médicos Mayores (internal names still say 'mat')
  // Each policy: { id, gestor, tipo_pago, valor_cuota, fecha_alta,
  //               fecha_liberacion, fecha_vencimiento, aseguradora, numero_poliza,
  //               pagos: [{ cuota_num, total, vencimiento, fecha_pago, status }] }
  // ─────────────────────────────────────────────────────────────
  const [segurosMat, setSegurosMat] = useState([]);
  // Modal: 'new' | 'pago' | null
  const [modalMat, setModalMat] = useState(null);
  const [editingMatId, setEditingMatId] = useState(null);
  const [formMat, setFormMat] = useState(SEGURO_EMPTY);
  const [matFormError, setMatFormError] = useState('');
  const [savingMat, setSavingMat] = useState(false);
  // Computed columns of Listado de seguros for this gestante, keyed by policy id
  // ({ solicitud, status_gral, start_poliza, prox_pago, pago, liquidado, anio })
  const [seguroStatus, setSeguroStatus] = useState({});
  // Delete confirmation (same as Listado de seguros)
  const [deleteMatTarget, setDeleteMatTarget] = useState(null);
  const [deletingMat, setDeletingMat] = useState(false);
  // For "Añadir pago" modal: which policy + which cuota row
  const [pagoTarget, setPagoTarget] = useState({ polizaId: null, cuotaNum: null, valorSugerido: '' });
  const [fechaPagoInput, setFechaPagoInput] = useState('');
  const [montoPagoInput, setMontoPagoInput] = useState('');
  const [conceptoPagoInput, setConceptoPagoInput] = useState('');

  const [savingSeguro, setSavingSeguro] = useState(false);

  // ─────────────────────────────────────────────────────────────
  // PSICO SOCIAL state
  // ─────────────────────────────────────────────────────────────

  // Psico Inicial — fixed 7 rows, each editable
  const PSICO_INICIAL_ETAPAS = [
    'Entrevista admisión',
    'Psicométrico',
    'Estudios Socio Económicos',
    'HIM 1',
    'HIM 2',
    'HIM 3',
    'HIM 4',
  ];
  const [psicoInicial, setPsicoInicial] = useState(
    PSICO_INICIAL_ETAPAS.map((etapa, i) => ({
      id: i + 1,
      etapa,
      fecha: '',
      estado: '',
      recomendacion: '',
    }))
  );

  // Seguimiento Psicológico — dynamic list, each is an accordion item
  const SEG_EMPTY = {
    etapa: '',
    motivo: '',
    complemento: '',
    complemento2: '',
    programar: '',                  // Fecha de cita
    status: 'sin_dts',
    asistencia: '',                 // 'asistio' = Cita concluida
    informe: '',
    incidencia: '',
    historial: '',                  // protected notes (password)
    confirmada: false,              // Confirmar WhatsApp
    no_acudio: [],                  // reagendas
    entrega_reporte: '',
    resolucion: '',
    observaciones: '',
    eventos: [],                    // [{ fecha, evento, usuario }]
  };
  const [seguimientos, setSeguimientos] = useState([]);
  // Track which seguimiento accordion items are open (by id)
  const [seguimientoOpen, setSeguimientoOpen] = useState([]);

  // ─────────────────────────────────────────────────────────────
  // CITA PREVIA state
  // Persisted via /api/sort-ges/:id/cita-previa (see fetchCandidate,
  // addCita, updateCita, deleteCita). Grouped by sub-tab id (see
  // CITA_PREVIA_TABS) client-side — the backend returns one flat list per
  // candidate, tagged with sub_tab.
  // ─────────────────────────────────────────────────────────────
  const CITA_EMPTY = {
    motivo: '',
    sdg: '',
    inicio_tratamiento: '',
    final: '',
    diagnostico: '',
    fecha_cita: '',
    dr_tratante: '',
    status: '',              // "Status cita" in the UI — the appointment's own status
    comentario_solicitud: '',
    entrega_resultados: '',
    reportes: '',
    // Second, distinct "status" field (between Entrega resultados/Reportes
    // and Observaciones) — not the same as "Status cita" above. Uses its
    // own catalog, citaStatusResultadosOpts (En curso / Repetición / Completado).
    status_resultados: '',
    observaciones: '',
    // Redesigned form (Citas / Laboratorios)
    tipo: 'cita',            // 'cita' | 'laboratorio'
    resolucion: '',
    incidencia: '',
    no_acudio: [],           // [{ fecha_cita, remarcada, confirmada }]
    tipo_cita: '',           // Consultas / Tratamiento previo only
    motivo_otro: '',         // text for motivo "Otro (especificar)"
    // Tipo de cita "Tratamiento previo" (with inicio_tratamiento / final)
    diagnostico_texto: '',
    tratamiento: '',
    recordatorio: '',
    tratamiento_bloqueado: false,   // lock next to Diagnóstico → blocks Prepa/Transfer
    asistencia: '',                 // "No Asistió" / "Confirmar": 'no_asistio' | 'asistio'
    // Prepa/Transfer → Preparación
    numero_preparacion: '',
    clinica: '',
    transferencia: null,            // { fecha, whatsapp, estado, historial }
    // Transferencia register (tipo_cita 'transferencia')
    preparacion_id: '',
    pruebas: null,                  // { casera, beta, repeticion_beta, saco, latido }
    ip_asignado_id: '',             // IP the GES is linked to (sort_ip_candidates.id)
    especialidad: '',               // Pre Natal → "Abrir Cita Previa": Especialidad
    semana_prenatal: '',            // Pre Natal → Tipo de cita: calendar key or off-calendar week
    nota_medica_url: '',
    reporte_cita_url: '',
    historial: [],                  // [{ fecha, evento, usuario }]
    incidencia_previa: '',          // Pre Natal → "Abrir Cita Previa": Incidencia previa
    video_presentacion_url: '',
    video_evidencia_url: '',
  };
  const [citaPreviaActiveTab, setCitaPreviaActiveTab] = useState(CITA_PREVIA_TABS[0].id);
  const [citasPorTab, setCitasPorTab] = useState(
    CITA_PREVIA_TABS.reduce((acc, tab) => ({ ...acc, [tab.id]: [] }), {})
  );

  // ─────────────────────────────────────────────────────────────
  // Select options
  // ─────────────────────────────────────────────────────────────
  const esquemaOptions = [
    { value: '$375,000.00', label: '$375,000.00' },
    { value: '$400,000.00', label: '$400,000.00' },
    { value: '$450,000.00', label: '$450,000.00' },
    { value: '$475,000.00', label: '$475,000.00' },
  ];
  const tipoSangreOptions = [
    { value: '', label: 'Seleccionar...' },
    { value: 'A+', label: 'A+' }, { value: 'A-', label: 'A-' },
    { value: 'B+', label: 'B+' }, { value: 'B-', label: 'B-' },
    { value: 'AB+', label: 'AB+' }, { value: 'AB-', label: 'AB-' },
    { value: 'O+', label: 'O+' }, { value: 'O-', label: 'O-' },
  ];
  const metodoAcoOptions = [
    { value: '', label: 'Seleccionar...' },
    { value: 'implante', label: 'Implante' },
    { value: 'diu_cobre', label: 'DIU Cobre' },
    { value: 'diu_plata', label: 'DIU Plata' },
    { value: 'diu_mirena', label: 'DIU Mirena' },
    { value: 'pastillas', label: 'Pastillas' },
    { value: 'preservativo', label: 'Preservativo' },
    { value: 'otros', label: 'Otros' },
  ];
  const estadoCivilOptions = [
    { value: '', label: 'Seleccionar...' },
    { value: 'soltera', label: 'Soltera' },
    { value: 'casada', label: 'Casada' },
    { value: 'divorciada', label: 'Divorciada' },
    { value: 'viuda', label: 'Viuda' },
    { value: 'union_libre', label: 'Unión Libre' },
  ];
  // ── Psico Inicial selects ────────────────────────────────────
  const estadoPsicoOpts = [
    { value: '', label: 'Seleccionar...' },
    { value: 'concluido',  label: 'Concluido'  },
    { value: 'agendado',   label: 'Agendado'   },
    { value: 'programar',  label: 'Programar'  },
  ];
  // Recomendación / condición options for the Psico Inicial rows — these
  // vary by etapa (stage), not a single shared catalog:
  //   - Entrevista admisión, Estudios Socio Económicos, HIM 1-4 →
  //     Recomendable (Re) / Con reservas (CR) / No recomendable (NR) /
  //     Sin datos (s/d)
  //   - Psicométrico → Apta (A) / Con reservas (CR) / No recomendable (NR) /
  //     Sin datos (s/d)
  const RECOMENDACION_RE_CR_NR = [
    { value: '', label: 'Seleccionar...' },
    { value: 'recomendable',    label: 'Recomendable (Re)'    },
    { value: 'con_reservas',    label: 'Con reservas (CR)'    },
    { value: 'no_recomendable', label: 'No recomendable (NR)' },
    { value: 'sin_datos',       label: 'Sin datos (s/d)'      },
  ];
  const RECOMENDACION_APTA_CR_NR = [
    { value: '', label: 'Seleccionar...' },
    { value: 'apta',             label: 'Apta (A)'             },
    { value: 'con_reservas',     label: 'Con reservas (CR)'    },
    { value: 'no_recomendable',  label: 'No recomendable (NR)' },
    { value: 'sin_datos',        label: 'Sin datos (s/d)'      },
  ];
  const RECOMENDACION_OPTS_BY_ETAPA = {
    'Entrevista admisión':       RECOMENDACION_RE_CR_NR,
    'Psicométrico':              RECOMENDACION_APTA_CR_NR,
    'Estudios Socio Económicos': RECOMENDACION_RE_CR_NR,
    'HIM 1':                     RECOMENDACION_RE_CR_NR,
    'HIM 2':                     RECOMENDACION_RE_CR_NR,
    'HIM 3':                     RECOMENDACION_RE_CR_NR,
    'HIM 4':                     RECOMENDACION_RE_CR_NR,
  };
  // ── Seguimiento Psicológico selects ─────────────────────────
  const motivoOpts = [
    { value: '', label: 'Seleccionar...' },
    { value: 'him',              label: 'HIM'                },
    { value: 'cita_psicologica', label: 'Cita psicológica'   },
    { value: 'psicometria',      label: 'Psicometría'        },
    { value: 'otro',             label: 'Otro'               },
  ];
  // (Complemento 2 was removed from Seguimiento psicológico; its saved value is kept as is)
  const incidenciaOpts = [
    { value: '', label: 'Seleccionar...' },
    { value: 'sin_incidencias',     label: 'Sin incidencias'     },
    { value: 'situacion_emocional', label: 'Situación emocional' },
    { value: 'situacion_parental',  label: 'Situación parental'  },
    { value: 'situacion_medica',    label: 'Situación médica'    },
    { value: 'administrativa',      label: 'Administrativa'      },
    { value: 'inconformidad',       label: 'Inconformidad'       },
  ];

  // ── Cita Previa selects ──────────────────────────────────────
  const citaMotivoOpts = [
    { value: '', label: 'Seleccionar...' },
    { value: 'cita_inicial',         label: 'Cita inicial'         },
    { value: 'seg_sdg',              label: 'Seg SDG'              },
    { value: 'tratamiento_previo',   label: 'Tratamiento previo'   },
    { value: 'nutricion',            label: 'Nutrición'            },
    { value: 'cultivos_laboratorio', label: 'Cultivos/Laboratorio' },
    { value: 'materno_fetal',        label: 'Materno Fetal'        },
    { value: 'otro',                 label: 'Otro'                 },
  ];
  const citaStatusOpts = [
    { value: '', label: 'Seleccionar...' },
    { value: 'informar_resolucion', label: 'Informar resolución'  },
    { value: 'agendar',             label: 'Agendar'               },
    { value: 'programado',          label: 'Programado'            },
    { value: 'confirmado',          label: 'Confirmado'            },
    { value: 'remarcar',            label: 'Remarcar'              },
    { value: 'no_acudio',           label: 'No acudió / revisar'   },
    { value: 'completado',          label: 'Completado'            },
  ];
  const CITA_SDG_WEEKS = ['6', '8', '10', '12', '16', '20', '22', '26', '32', '34', '35', '36', '37', '38', '39', '40'];
  const citaSdgOpts = [
    { value: '', label: 'Seleccionar...' },
    ...CITA_SDG_WEEKS.map((week) => ({ value: week, label: week })),
  ];
  // The second "Status" field (next to Entrega resultados/Reportes) has its
  // own, smaller catalog — distinct from citaStatusOpts used by "Status cita".
  const citaStatusResultadosOpts = [
    { value: '', label: 'Seleccionar...' },
    { value: 'en_curso',   label: 'En curso'   },
    { value: 'repeticion', label: 'Repetición' },
    { value: 'completado', label: 'Completado' },
  ];

  // Vida status derived from vencimiento date
  const getVidaStatus = (vencimiento) => {
    if (!vencimiento) return { label: 'Sin datos', color: 'secondary' };
    const hoy = new Date(); hoy.setHours(0,0,0,0);
    const venc = new Date(vencimiento);
    if (venc < hoy) return { label: 'Vencido', color: 'danger' };
    const diff = Math.ceil((venc - hoy) / 86400000);
    if (diff <= 30) return { label: 'Por vencer', color: 'warning' };
    return { label: 'Asegurada', color: 'success' };
  };

  // Gastos Médicos Mayores cuota status derived from vencimiento + whether payment registered
  const getCuotaStatus = (cuota) => {
    if (cuota.status === 'cancelado') return { label: 'Cancelado', color: 'dark' };
    if (cuota.fecha_pago) return { label: 'Abonado', color: 'success' };
    if (!cuota.vencimiento) return { label: 'Sin datos', color: 'secondary' };
    const hoy = new Date(); hoy.setHours(0,0,0,0);
    const venc = new Date(cuota.vencimiento);
    const diff = Math.ceil((venc - hoy) / 86400000);
    if (diff >= 10) return { label: 'Esperando pago', color: 'info' };
    if (venc < hoy) return { label: 'Carencia', color: 'danger' };
    return { label: 'Esperando pago', color: 'info' };
  };


  // ── SEGURO MED filters ──────────────────────────────────────
  // Gastos Médicos Mayores (per register, looking at its pending cuotas):
  //   Pagos próximos → a pending cuota is due in the next 30 days
  //   Avisos de pago → a pending cuota is overdue or due in 10 days or less
  //                    (same 10-day window as the cuota status)
  // Seguro de Vida:
  //   Pagos próximos → coverage ends in the next 30 days (renewal payment)
  //   Avisos de pago → no payment registered, payment incomplete, or coverage expired
  const DIAS_PROXIMOS = 30;
  const DIAS_AVISO = 10;
  const diasHasta = (fecha) => {
    const m = String(fecha || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    return Math.round((new Date(+m[1], +m[2] - 1, +m[3]) - hoy) / 86400000);
  };
  const cuotaPendiente = (c) => c.status !== 'cancelado' && !c.fecha_pago;
  const esCuotaProxima = (c) => {
    const d = diasHasta(c.vencimiento);
    return cuotaPendiente(c) && d !== null && d >= 0 && d <= DIAS_PROXIMOS;
  };
  const esCuotaAviso = (c) => {
    const d = diasHasta(c.vencimiento);
    return cuotaPendiente(c) && d !== null && d <= DIAS_AVISO;
  };
  const matCoincide = (poliza, filtro) =>
    filtro === 'todos' || (poliza.pagos || []).some(filtro === 'proximos' ? esCuotaProxima : esCuotaAviso);
  const cuotaResaltada = (cuota, filtro) =>
    (filtro === 'proximos' && esCuotaProxima(cuota)) || (filtro === 'avisos' && esCuotaAviso(cuota));

  const esVidaProxima = (seg) => {
    const d = diasHasta(seg.vencimiento);
    return d !== null && d >= 0 && d <= DIAS_PROXIMOS;
  };
  const esVidaAviso = (seg) => {
    const valor = parseFloat(seg.valor) || 0;
    const pagado = parseFloat(seg.pago_monto) || 0;
    const d = diasHasta(seg.vencimiento);
    return !seg.pago_fecha || (valor > 0 && pagado < valor) || (d !== null && d < 0);
  };
  const vidaCoincide = (seg, filtro) =>
    filtro === 'todos' || (filtro === 'proximos' ? esVidaProxima(seg) : esVidaAviso(seg));

  // Filter buttons with counts (one bar per section)
  const renderFiltroPagos = (filtro, setFiltro, counts, ayuda) => (
    <div className="d-flex align-items-center flex-wrap gap-2 mb-3">
      <span className="text-muted small fw-semibold">Filtrar:</span>
      {[
        ['todos', 'Todos', 'secondary'],
        ['proximos', 'Pagos próximos', 'info'],
        ['avisos', 'Avisos de pago', 'warning'],
      ].map(([key, label, color]) => (
        <CButton
          key={key}
          size="sm"
          color={color}
          variant={filtro === key ? undefined : 'outline'}
          className={filtro === key && color !== 'secondary' ? 'text-white' : ''}
          onClick={() => setFiltro(key)}
          aria-pressed={filtro === key}
        >
          {label} <CBadge color="light" textColor="dark" className="ms-1">{counts[key]}</CBadge>
        </CButton>
      ))}
      <span className="text-muted" style={{ fontSize: '0.72rem' }}>{ayuda[filtro]}</span>
    </div>
  );

  // Compute total estimate label for the modal
  const computeMatTotal = (tipoPago, valorCuota) => {
    const cfg = TIPO_PAGO_CONFIG[tipoPago];
    if (!cfg || !valorCuota) return null;
    const total = cfg.cuotas * parseFloat(valorCuota);
    return { cuotas: cfg.cuotas, total };
  };

  // ─────────────────────────────────────────────────────────────
  // Effects
  // ─────────────────────────────────────────────────────────────
  useEffect(() => { if (id) fetchCandidate(); }, [id]);

  useEffect(() => {
    const peso = parseFloat(datosSalud.peso);
    const altura = parseFloat(datosSalud.altura);
    if (peso > 0 && altura > 0) {
      const imc = peso / (altura * altura);
      const imcRounded = imc.toFixed(1);
      let clasificacion = '';
      if (imc < 18.5) clasificacion = 'Bajo peso';
      else if (imc < 23) clasificacion = 'Peso normal';
      else if (imc < 25) clasificacion = 'Riesgo de sobrepeso';
      else if (imc < 30) clasificacion = 'Sobrepeso';
      else clasificacion = 'Obesidad';
      setDatosSalud(prev => ({ ...prev, imc: imcRounded, imc_clasificacion: clasificacion }));
    }
  }, [datosSalud.peso, datosSalud.altura]);

  useEffect(() => {
    if (registroInicial.fecha_nacimiento) {
      const today = new Date();
      const birthDate = new Date(registroInicial.fecha_nacimiento);
      let age = today.getFullYear() - birthDate.getFullYear();
      const m = today.getMonth() - birthDate.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
      setRegistroInicial(prev => ({ ...prev, edad: age.toString() }));
    }
  }, [registroInicial.fecha_nacimiento]);

  useEffect(() => {
    if (getDocumentosStatus().label === 'Completado' && !documentos.cita_entrega) {
      const today = new Date().toISOString().split('T')[0];
      setDocumentos(prev => ({ ...prev, cita_entrega: today }));
      saveChecklistField('cita_entrega', today);
    }
  }, [documentos.certificado_nacimiento, documentos.curp, documentos.comprobante_domicilio, documentos.poliza_seguro, documentos.ine, documentos.rfc]);

  useEffect(() => {
    if (getConsentimientosStatus().label === 'Completado' && !consentimientos.cita_firma) {
      const today = new Date().toISOString().split('T')[0];
      setConsentimientos(prev => ({ ...prev, cita_firma: today }));
      saveChecklistField('cita_firma', today);
    }
  }, [
    consentimientos.consentimiento_informado, consentimientos.consentimiento_transferencia,
    consentimientos.aviso_privacidad, consentimientos.informacion_personal,
    consentimientos.regular, consentimientos.hiv, consentimientos.gemelar, consentimientos.full,
  ]);

  // ─────────────────────────────────────────────────────────────
  // Fetch candidate
  // ─────────────────────────────────────────────────────────────
  const fetchCandidate = async () => {
    try {
      setLoading(true);

      // Load candidate + all tabs in parallel
      const [candidateRes, altaRes, checklistRes, vidaRes, matRes, psicoRes, segRes, citaPreviaRes] =
        await Promise.all([
          api.get(`/api/sort-ges/${id}`,               { withCredentials: true }),
          api.get(`/api/sort-ges/${id}/alta-gesca`,    { withCredentials: true }),
          api.get(`/api/sort-ges/${id}/checklist`,     { withCredentials: true }),
          api.get(`/api/sort-ges/${id}/seguro-vida`,   { withCredentials: true }),
          api.get(`/api/sort-ges/${id}/seguro-mat`,    { withCredentials: true }),
          api.get(`/api/sort-ges/${id}/psico-inicial`, { withCredentials: true }),
          api.get(`/api/sort-ges/${id}/seguimiento`,   { withCredentials: true }),
          api.get(`/api/sort-ges/${id}/cita-previa`,   { withCredentials: true }),
        ]);

      // ── Candidate master ─────────────────────────────────────
      setCandidate(candidateRes.data);

      // ── Alta GESCA ───────────────────────────────────────────
      const a = altaRes.data || {};
      const riLoaded = {
        nombre_completo:     a.nombre_completo     || '',
        curp:                a.curp                || '',
        rfc:                 a.rfc                 || '',
        esquema_ofrecido:    a.esquema_ofrecido    || '$400,000.00',
        tel_1:               a.tel_1               || '',
        tel_2:               a.tel_2               || '',
        email:               a.email               || '',
        estado_civil:        a.estado_civil        || '',
        rni:                 a.rni                 || '',
        fecha_nacimiento:    toDateInputValue(a.fecha_nacimiento),
        edad:                '',
        banco:               a.banco               || '',
        clabe_interbancaria: a.clabe_interbancaria || '',
        direccion:           a.direccion           || '',
        numero:              a.numero              || '',
        postal:              a.postal              || '',
        alcaldia_municipio:  a.alcaldia_municipio  || '',
        estado:              a.estado              || '',
        ocupacion:           a.ocupacion           || '',
      };
      setRegistroInicial(riLoaded);
      const dsLoaded = {
        tipo_sangre:               a.tipo_sangre               || '',
        peso:                      a.peso                      || '',
        fumador:                   !!a.fumador,
        metodo_aco:                a.metodo_aco                || '',
        embarazos:                 a.embarazos                 || '',
        cesareas:                  a.cesareas                  || '',
        partos:                    a.partos                    || '',
        abortos:                   a.abortos                   || '',
        altura:                    a.altura                    || '',
        imc:                       '',
        imc_clasificacion:         '',
        fumador_desde:             toDateInputValue(a.fumador_desde),
        tiempo_metodo_aco:         toDateInputValue(a.tiempo_metodo_aco),
        fecha_ultima_menstruacion: toDateInputValue(a.fecha_ultima_menstruacion),
        hijos:                     a.hijos                     || '',
        ultima_cesarea:            toDateInputValue(a.ultima_cesarea),
      };
      setDatosSalud(dsLoaded);
      // Restore field lock state persisted in DB
      // These 4 fields are captured (and validated — required + duplicate
      // phone check) in the "Nuevo candidato" popup at creation time. Once
      // they have a value, they're auto-locked here so the extended register
      // can't be used to accidentally overwrite them or put the wrong kind
      // of data in the wrong field (e.g. a phone number typed into Email).
      const ALWAYS_LOCK_IF_SET = ['nombre_completo', 'fecha_nacimiento', 'tel_1', 'email', 'esquema_ofrecido'];
      if (a.locked_fields) {
        try {
          const parsed = typeof a.locked_fields === 'string'
            ? JSON.parse(a.locked_fields) : a.locked_fields;
          const locks = parsed || {};
          ALWAYS_LOCK_IF_SET.forEach(field => {
            if (a[field]) locks[`registroInicial.${field}`] = true;
          });
          setLockedFields(locks);
          baselineRef.current.locks = { ...(parsed || {}) };   // as stored in DB
        } catch (_) {}
      } else {
        // No locked_fields in DB yet — still lock these fields if they exist
        const locks = {};
        ALWAYS_LOCK_IF_SET.forEach(field => {
          if (a[field]) locks[`registroInicial.${field}`] = true;
        });
        setLockedFields(locks);
        baselineRef.current.locks = {};
      }
      baselineRef.current.alta = { ...riLoaded, ...dsLoaded };

      // ── Checklist ────────────────────────────────────────────
      const cl = checklistRes.data || {};
      const docLoaded = {
        certificado_nacimiento: cl.certificado_nacimiento_url ? { name: cl.certificado_nacimiento_url } : null,
        curp:                   cl.curp_url                   ? { name: cl.curp_url }                   : null,
        comprobante_domicilio:  cl.comprobante_domicilio_url  ? { name: cl.comprobante_domicilio_url }  : null,
        poliza_seguro:          cl.poliza_seguro_url          ? { name: cl.poliza_seguro_url }          : null,
        ine:                    cl.ine_url                    ? { name: cl.ine_url }                    : null,
        rfc:                    cl.rfc_url                    ? { name: cl.rfc_url }                    : null,
        cita_entrega:           cl.cita_entrega               || '',
      };
      setDocumentos(docLoaded);
      const consLoaded = {
        cita_firma:                   cl.cita_firma                      || '',
        consentimiento_informado:     !!cl.consentimiento_informado,
        consentimiento_transferencia: !!cl.consentimiento_transferencia,
        aviso_privacidad:             !!cl.aviso_privacidad,
        informacion_personal:         !!cl.informacion_personal,
        regular:                      !!cl.regular,
        hiv:                          !!cl.hiv,
        gemelar:                      !!cl.gemelar,
        full:                         !!cl.full_consent,
      };
      setConsentimientos(consLoaded);
      baselineRef.current.checklist = checklistPayload(docLoaded, consLoaded);

      // ── Seguro de Vida ───────────────────────────────────────
      setSegurosVida((vidaRes.data || []).map(v => ({
        id:          v.id,
        fecha_alta:  v.fecha_alta  || '',
        aseguradora: v.aseguradora || '',
        gestor:      v.gestor      || '',
        cuotas:      '1',
        valor:       v.valor       || '',
        vencimiento: v.vencimiento || '',
        pago_monto:  v.pago_monto  || '',
        pago_fecha:  v.fecha_pago  || '',
      })));

      // ── Seguro de Gastos Médicos Mayores ─────────────────────
      setSegurosMat((matRes.data || []).map(mapPolizaMat));
      refreshSeguroStatus();

      // ── Psico Inicial ────────────────────────────────────────
      const psicoRows = psicoRes.data || [];
      if (psicoRows.length > 0) {
        setPsicoInicial(psicoRows.map(r => ({
          id:           r.etapa_orden,
          etapa:        r.etapa,
          fecha:        r.fecha         || '',
          estado:       r.estado        || '',
          recomendacion:r.recomendacion || '',
        })));
      }

      // ── Seguimientos ─────────────────────────────────────────
      setSeguimientos((segRes.data || []).map(s => ({
        id:          s.id,
        etapa:       s.etapa        || '',
        motivo:      s.motivo       || '',
        complemento: s.complemento  || '',
        complemento2:s.complemento2 || '',
        programar:   toDateInputValue(s.programar),
        status:      'sin_dts',      // always re-derived client-side from date
        asistencia:  s.asistencia   || '',
        informe:     s.informe      || '',
        incidencia:  s.incidencia   || '',
        historial:   s.historial    || '',
        confirmada:  !!Number(s.confirmada),
        no_acudio:   parseNoAcudio(s.no_acudio),
        entrega_reporte: toDateInputValue(s.entrega_reporte),
        resolucion:  s.resolucion   || '',
        observaciones: s.observaciones || '',
        eventos:     parseNoAcudio(s.eventos),   // same JSON-array parsing
      })));

      // ── Cita Previa ──────────────────────────────────────────
      // One flat list from the backend, grouped here into citasPorTab by
      // each row's sub_tab (iniciales / tratamiento_previo / prepa_transfer /
      // pre_natal / materno_fetal).
      const grouped = CITA_PREVIA_TABS.reduce((acc, tab) => ({ ...acc, [tab.id]: [] }), {});
      (citaPreviaRes.data || []).forEach((c) => {
        // A sub-tab that no longer exists (e.g. Materno Fetal): left as it is in the
        // database, not shown (re-bucketing would move it on its next save)
        if (c.sub_tab && !grouped[c.sub_tab]) return;
        const bucket = grouped[c.sub_tab] ? c.sub_tab : CITA_PREVIA_TABS[0].id;
        grouped[bucket].push(mapCita(c));
      });
      setCitasPorTab(grouped);
      ensureCitasIniciales(grouped.iniciales);
      ensureNumerosPreparacion(grouped.prepa_transfer);
      fetchBriefing();   // on its own: the page still loads if it fails
      fetchCitasControl();
      fetchIps();

      setError(null);
    } catch (err) {
      console.error('Error fetching candidate:', err);
      setError('Error al cargar los datos del candidato');
    } finally {
      setLoading(false);
    }
  };

  // ─────────────────────────────────────────────────────────────
  // Notifications
  // ─────────────────────────────────────────────────────────────
  const showNotification = (type, message) => {
    setAlert({ show: true, type, message });
    setTimeout(() => setAlert({ show: false, type: '', message: '' }), 5000);
  };

  // ── Posible descarte — shown as the Contra Status ───────────
  // Registers "Posible descarte" against the candidate. The backend answers
  // with both calculated statuses (Status General / Contra Status).
  const requestIndicarDescarte = () => {
    setShowDescarteModal(true);
  };

  const confirmIndicarDescarte = async () => {
    try {
      setRegisteringDescarte(true);
      const res = await api.put(
        `/api/sort-ges/${id}/status`,
        { status: 'posible_descarte' },
        { withCredentials: true }
      );
      const { status_general, contra_status } = res.data;
      setCandidate(prev => ({ ...prev, status_general, contra_status }));
      showNotification('success', 'Posible descarte registrado en Contra Status');
    } catch (err) {
      console.error('Error registering posible descarte:', err);
      showNotification('danger', 'Error al registrar el status');
    } finally {
      setRegisteringDescarte(false);
      setShowDescarteModal(false);
    }
  };

  const cancelIndicarDescarte = () => {
    setShowDescarteModal(false);
  };

  // Small reusable button — dropped into each of the 5 tabs
  // Render function (not a component) — see note above StaticSection
  const renderIndicarDescarteButton = () => (
    <div className="mb-3 d-flex justify-content-end">
      <CButton
        color="danger"
        variant="outline"
        size="sm"
        onClick={requestIndicarDescarte}
      >
        <CIcon icon={cilWarning} className="me-1" />Indicar posible descarte
      </CButton>
    </div>
  );

  // "Accordion" sections across every tab are permanently expanded now (no
  // collapse toggle) per product requirement — this replaces CoreUI's
  // collapsible CAccordion/CAccordionItem/CAccordionHeader/CAccordionBody
  // with a static equivalent that keeps the same visual style but can't be
  // closed by the user.

  // ── Candidate photo: pick from file OR take with the camera ──────
  // Shared validation for both sources; the upload itself is unchanged.
  const handleFotoSelected = (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showNotification('danger', 'Por favor seleccione una imagen');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showNotification('danger', 'La imagen no debe superar 5MB');
      return;
    }
    if (fotoPreview) URL.revokeObjectURL(fotoPreview);
    setFotoFile(file);
    setFotoPreview(URL.createObjectURL(file));
  };

  // Close the small photo menu when clicking outside it
  useEffect(() => {
    if (!fotoMenuOpen) return;
    const onDown = (e) => {
      if (fotoMenuRef.current && !fotoMenuRef.current.contains(e.target)) setFotoMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
    };
  }, [fotoMenuOpen]);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraReady(false);
  };

  // Start/restart the camera while the modal is open (and when switching front/back)
  useEffect(() => {
    if (!showCamera) return undefined;
    let cancelled = false;
    (async () => {
      setCameraError('');
      stopCamera(); // release the previous camera first (needed on many phones)
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: cameraFacing, width: { ideal: 1280 }, height: { ideal: 960 } },
          audio: false,
        });
        if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraReady(true);
        // Labels/devices are only fully listed after permission is granted
        const devices = await navigator.mediaDevices.enumerateDevices();
        if (!cancelled) setCameraCount(devices.filter((d) => d.kind === 'videoinput').length);
      } catch (err) {
        console.error('Camera error:', err);
        if (cancelled) return;
        setCameraError(
          err?.name === 'NotAllowedError'
            ? 'Permiso de cámara denegado. Habilítalo en la configuración del navegador.'
            : err?.name === 'NotFoundError'
              ? 'No se encontró ninguna cámara en este dispositivo.'
              : 'No se pudo abrir la cámara.'
        );
      }
    })();
    return () => { cancelled = true; };
  }, [showCamera, cameraFacing]);

  // Always release the camera when leaving the page
  useEffect(() => () => stopCamera(), []);

  const openFilePicker = () => {
    setFotoMenuOpen(false);
    fotoInputRef.current?.click();
  };

  const openCamera = () => {
    setFotoMenuOpen(false);
    // Camera API needs HTTPS (or localhost); if unavailable, use the phone's native camera
    if (!navigator.mediaDevices?.getUserMedia || !window.isSecureContext) {
      fotoCaptureInputRef.current?.click();
      return;
    }
    setShowCamera(true);
  };

  const closeCamera = () => {
    stopCamera();
    setShowCamera(false);
    setCameraError('');
  };

  const takePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) {
        showNotification('danger', 'No se pudo capturar la foto');
        return;
      }
      handleFotoSelected(new File([blob], `foto-candidato-${id}-${Date.now()}.jpg`, { type: 'image/jpeg' }));
      closeCamera();
    }, 'image/jpeg', 0.9);
  };

  // ── Candidate photo upload (mirrors Profile.js uploadToCloudinary) ──
  // Returns true when the photo is stored in Cloudinary AND saved on the candidate.
  // `fromMainSave`: called by "Guardar cambios" — lets that flow word the error.
  const uploadCandidateFoto = async (fromMainSave = false) => {
    if (!fotoFile) return true;
    try {
      setUploadingFoto(true);
      setUploadProgress(0);

      const sigRes = await api.get('/api/upload/candidate-cloudinary-signature',
        { params: { candidateId: id }, withCredentials: true });
      const { timestamp, signature, publicId, assetFolder, cloudName, apiKey } = sigRes.data;

      const fd = new FormData();
      fd.append('file',         fotoFile);
      fd.append('api_key',      apiKey);
      fd.append('timestamp',    timestamp);
      fd.append('signature',    signature);
      fd.append('public_id',    publicId);
      fd.append('asset_folder', assetFolder);
      fd.append('overwrite',    'true');
      fd.append('transformation', 'c_fill,w_300,h_300,g_face');

      await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`);
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) setUploadProgress(Math.round(e.loaded * 100 / e.total));
        };
        xhr.onload = async () => {
          try {
            if (xhr.status !== 200) throw new Error(`Cloudinary upload failed (${xhr.status})`);
            const { secure_url } = JSON.parse(xhr.responseText);
            // Persist URL to DB
            await api.put(`/api/sort-ges/${id}/foto`, { fotoUrl: secure_url }, { withCredentials: true });
            setCandidate(prev => ({ ...prev, foto_url: secure_url }));
            if (fotoPreview) URL.revokeObjectURL(fotoPreview);
            setFotoPreview(null);
            setFotoFile(null);
            setUploadingFoto(false);
            setUploadProgress(0);
            showNotification('success', 'Foto actualizada correctamente');
            resolve();
          } catch (e) {
            reject(e); // includes a failed DB save — no longer hangs the spinner
          }
        };
        xhr.onerror = () => reject(new Error('Network error uploading to Cloudinary'));
        xhr.send(fd);
      });
      return true;
    } catch (err) {
      console.error('Error uploading foto:', err);
      setUploadingFoto(false);
      setUploadProgress(0);
      // Keep fotoFile/preview so the user can retry with "Guardar foto"
      if (!fromMainSave) {
        showNotification('danger', 'Error al guardar la foto. Intenta de nuevo con "Guardar foto".');
      }
      return false;
    }
  };

  // Don't silently drop a photo that was taken/selected but not saved yet
  const goBackToList = () => {
    if (fotoFile && !window.confirm('Hay una foto nueva sin guardar. ¿Salir sin guardarla?')) return;
    navigate('/babysite/sortGes');
  };

  const cancelFotoChange = () => {
    if (fotoPreview) URL.revokeObjectURL(fotoPreview);
    setFotoFile(null);
    setFotoPreview(null);
  };

  // ─────────────────────────────────────────────────────────────
  // Field change handlers
  // ─────────────────────────────────────────────────────────────
  // Only digits, spaces, +, -, ( and ) while typing a phone number — keeps
  // someone from typing letters or other text into Tel 1 / Tel 2.
  const sanitizePhoneField = (value) => value.replace(/[^0-9+\-\s()]/g, '');

  const handleRegistroInicialChange = (e) => {
    const { name, value } = e.target;
    if (isFieldLocked('registroInicial', name)) return;
    const sanitized = (name === 'tel_1' || name === 'tel_2') ? sanitizePhoneField(value)
      : name === 'curp' ? normalizeCurp(value)
      : value;
    setRegistroInicial(prev => ({ ...prev, [name]: sanitized }));
  };

  const handleDatosSaludChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (!isFieldLocked('datosSalud', name))
      setDatosSalud(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  // ── Seguro de Vida CRUD ──────────────────────────────────────


  const openNuevoVida = () => {
    setFormVida(VIDA_EMPTY);
    setEditingVidaId(null);
    setModalVida('new');
  };

  // Password gate — user clicks "Editar" → password modal → then openEditVida
  const requestEditVida = (seg) => {
    setVidaEditTarget(seg);
    setVidaEditPassword('');
    setVidaEditPasswordError('');
    setShowVidaEditModal(true);
  };
  const confirmVidaEdit = () => {
    if (vidaEditPassword === UNLOCK_PASSWORD) {
      setFormVida({
        fecha_alta: vidaEditTarget.fecha_alta,
        aseguradora: vidaEditTarget.aseguradora,
        gestor: vidaEditTarget.gestor,
        cuotas: '1',
        valor: vidaEditTarget.valor,
        vencimiento: vidaEditTarget.vencimiento,
        pago_monto: vidaEditTarget.pago_monto || '',
        pago_fecha: vidaEditTarget.pago_fecha || '',
      });
      setEditingVidaId(vidaEditTarget.id);
      setShowVidaEditModal(false);
      setVidaEditTarget(null);
      setVidaEditPassword('');
      setVidaEditPasswordError('');
      setModalVida('new');
    } else {
      setVidaEditPasswordError('Contraseña incorrecta');
    }
  };
  const cancelVidaEdit = () => {
    setShowVidaEditModal(false);
    setVidaEditTarget(null);
    setVidaEditPassword('');
    setVidaEditPasswordError('');
  };

  // Payment-only edit gate
  const requestEditPagoVida = (seg) => {
    setVidaPagoEditTarget(seg);
    setVidaPagoEditPassword('');
    setVidaPagoEditPasswordError('');
    setShowVidaPagoEditModal(true);
  };
  const confirmVidaPagoEdit = () => {
    if (vidaPagoEditPassword === UNLOCK_PASSWORD) {
      // Pre-fill pending with current saved values so inputs are not empty
      setPendingPagoVida(prev => ({
        ...prev,
        [vidaPagoEditTarget.id]: {
          monto: vidaPagoEditTarget.pago_monto || '',
          fecha: vidaPagoEditTarget.pago_fecha || new Date().toISOString().split('T')[0],
        },
      }));
      setEditingPagoVidaId(vidaPagoEditTarget.id);
      setShowVidaPagoEditModal(false);
      setVidaPagoEditTarget(null);
      setVidaPagoEditPassword('');
      setVidaPagoEditPasswordError('');
    } else {
      setVidaPagoEditPasswordError('Contraseña incorrecta');
    }
  };
  const cancelVidaPagoEdit = () => {
    setShowVidaPagoEditModal(false);
    setVidaPagoEditTarget(null);
    setVidaPagoEditPassword('');
    setVidaPagoEditPasswordError('');
  };

  // Commit staged payment to the record
  const saveVidaPago = async (segId) => {
    const p = pendingPagoVida[segId];
    if (!p) return;
    try {
      await api.put(
        `/api/sort-ges/${id}/seguro-vida/${segId}/pago`,
        { monto: p.monto, fecha_pago: p.fecha },
        { withCredentials: true }
      );
      setSegurosVida(prev => prev.map(s =>
        s.id === segId ? { ...s, pago_monto: p.monto, pago_fecha: p.fecha } : s
      ));
      setPendingPagoVida(prev => { const n = { ...prev }; delete n[segId]; return n; });
      setEditingPagoVidaId(null);
      showNotification('success', 'Pago guardado correctamente');
    } catch (err) {
      showNotification('danger', 'Error al guardar el pago');
    }
  };

  const saveVida = async () => {
    try {
      const payload = { ...formVida, cuotas: 1 };
      if (editingVidaId !== null) {
        await api.put(`/api/sort-ges/${id}/seguro-vida/${editingVidaId}`, payload, { withCredentials: true });
        setSegurosVida(prev => prev.map(s => s.id === editingVidaId ? { ...s, ...payload } : s));
        showNotification('success', 'Seguro actualizado');
      } else {
        const res = await api.post(`/api/sort-ges/${id}/seguro-vida`, payload, { withCredentials: true });
        setSegurosVida(prev => [...prev, {
          id:          res.data.id,
          fecha_alta:  res.data.fecha_alta  || '',
          aseguradora: res.data.aseguradora || '',
          gestor:      res.data.gestor      || '',
          cuotas:      '1',
          valor:       res.data.valor       || '',
          vencimiento: res.data.vencimiento || '',
          pago_monto:  '',
          pago_fecha:  '',
        }]);
        showNotification('success', 'Seguro de vida registrado');
      }
    } catch (err) {
      console.error(err);
      showNotification('danger', 'Error al guardar el seguro de vida');
    }
    setModalVida(null);
  };

  // Called from the confirmation modal (deleteVidaTarget)
  const deleteVida = async () => {
    const segId = deleteVidaTarget?.id;
    if (!segId) return;
    try {
      setDeletingVida(true);
      await api.delete(`/api/sort-ges/${id}/seguro-vida/${segId}`, { withCredentials: true });
      setSegurosVida(prev => prev.filter(s => s.id !== segId));
      if (detailVida === segId) setDetailVida(null);
      showNotification('info', 'Seguro de vida eliminado');
    } catch (err) {
      showNotification('danger', 'Error al eliminar el seguro');
    } finally {
      setDeletingVida(false);
      setDeleteVidaTarget(null);
    }
  };

  // ── Seguro de Gastos Médicos Mayores CRUD ─────────────────────
  // Same registers as Baby site → Listado de seguros (table sort_ges_seguro_mat):
  // whatever is created/edited/deleted here shows up there, and vice versa.
  const mapPolizaMat = (p) => ({
    id: p.id,
    ...policyToForm(p),
    pagos: (p.pagos || []).map(c => ({
      cuota_num:  c.cuota_num,
      total:      c.total_cuotas,
      vencimiento:c.vencimiento || '',
      fecha_pago: c.fecha_pago  || '',
      monto_pago: c.monto_pago  || '',
      status:     c.status      || 'pendiente',
      comprobante_url: c.comprobante_url || '',
      concepto_pago: c.concepto_pago || '',
    })),
  });

  // Listado de seguros columns (Solicitud, Status Gral, Prox pgto...) — computed by the backend
  const refreshSeguroStatus = async () => {
    try {
      const res = await api.get('/api/sort-ges/seguros', { params: { candidate_id: id }, withCredentials: true });
      setSeguroStatus(Object.fromEntries((res.data || []).map(r => [r.id, r])));
    } catch (err) {
      console.error('Error loading seguro status:', err);
    }
  };

  const reloadSegurosMat = async () => {
    const res = await api.get(`/api/sort-ges/${id}/seguro-mat`, { withCredentials: true });
    setSegurosMat((res.data || []).map(mapPolizaMat));
    refreshSeguroStatus();
  };

  const closeMatModal = () => { setModalMat(null); setEditingMatId(null); setMatFormError(''); };

  const openNuevoMat = () => {
    setFormMat({ ...SEGURO_EMPTY, fecha_solicitud: new Date().toLocaleDateString('en-CA') });
    setEditingMatId(null);
    setMatFormError('');
    setModalMat('new');
  };
  const openEditMat = (poliza) => {
    setFormMat(policyToForm(poliza));
    setEditingMatId(poliza.id);
    setMatFormError('');
    setModalMat('new');
  };
  const editingMatOriginal = editingMatId !== null ? segurosMat.find(p => p.id === editingMatId) : null;

  const saveMat = async () => {
    const invalid = validateSeguro(formMat);
    if (invalid) { setMatFormError(invalid); return; }
    try {
      setSavingMat(true);
      setMatFormError('');
      const pagos = buildPagos(formMat.tipo_pago, formMat.valor_cuota, formMat.fecha_alta);
      if (editingMatId !== null) {
        const rebuildPagos = willRebuildPagos(formMat, editingMatOriginal);
        await api.put(
          `/api/sort-ges/${id}/seguro-mat/${editingMatId}`,
          { ...formMat, rebuildPagos, pagos: rebuildPagos ? pagos : [] },
          { withCredentials: true }
        );
        showNotification('success', 'Registro de seguro actualizado');
      } else {
        await api.post(`/api/sort-ges/${id}/seguro-mat`, { ...formMat, pagos }, { withCredentials: true });
        showNotification('success', 'Registro de seguro creado. También aparece en Seguros.');
      }
      closeMatModal();
      await reloadSegurosMat();
    } catch (err) {
      console.error(err);
      // Keep the modal open so nothing typed is lost
      setMatFormError(err.response?.data?.message || 'Error al guardar el registro de seguro');
    } finally {
      setSavingMat(false);
    }
  };

  // "Asignar" — shown only when the insurance is liberado. What it does is still to be defined.
  const asignarMat = (poliza) => {
    showNotification('info', `Asignar (${poliza.aseguradora || 'registro de seguro'}): esta acción aún no tiene una función definida.`);
  };

  const deleteMat = async () => {
    try {
      setDeletingMat(true);
      await api.delete(`/api/sort-ges/${id}/seguro-mat/${deleteMatTarget.id}`, { withCredentials: true });
      setSegurosMat(prev => prev.filter(p => p.id !== deleteMatTarget.id));
      refreshSeguroStatus();
      showNotification('info', 'Registro de seguro eliminado');
    } catch (err) {
      showNotification('danger', err.response?.data?.message || 'Error al eliminar el registro de seguro');
    } finally {
      setDeletingMat(false);
      setDeleteMatTarget(null);
    }
  };

  // Password gate for editing/removing a cuota payment
  const [showMatPagoEditModal, setShowMatPagoEditModal] = useState(false);
  const [matPagoEditAction, setMatPagoEditAction] = useState(null); // { type: 'edit'|'remove', polizaId, cuotaNum, valorSugerido }
  const [matPagoEditPassword, setMatPagoEditPassword] = useState('');
  const [matPagoEditPasswordError, setMatPagoEditPasswordError] = useState('');

  const requestMatPagoAction = (type, polizaId, cuotaNum, valorSugerido) => {
    setMatPagoEditAction({ type, polizaId, cuotaNum, valorSugerido });
    setMatPagoEditPassword('');
    setMatPagoEditPasswordError('');
    setShowMatPagoEditModal(true);
  };
  const confirmMatPagoAction = async () => {
    if (matPagoEditPassword !== UNLOCK_PASSWORD) {
      setMatPagoEditPasswordError('Contraseña incorrecta');
      return;
    }
    const { type, polizaId, cuotaNum, valorSugerido } = matPagoEditAction;
    if (type === 'edit') {
      openPagoModal(polizaId, cuotaNum, valorSugerido);
    } else if (type === 'remove-doc') {
      await deleteComprobante(polizaId, cuotaNum);
    } else if (type === 'remove') {
      try {
        await api.delete(
          `/api/sort-ges/${id}/seguro-mat/${polizaId}/cuotas/${cuotaNum}/pago`,
          { withCredentials: true }
        );
        setSegurosMat(prev => prev.map(p => {
          if (p.id !== polizaId) return p;
          return {
            ...p,
            pagos: p.pagos.map(c =>
              c.cuota_num === cuotaNum
                ? { ...c, fecha_pago: '', monto_pago: '', status: 'pendiente', comprobante_url: '', concepto_pago: '' }
                : c
            ),
          };
        }));
        refreshSeguroStatus();
        showNotification('info', 'Pago eliminado');
      } catch (err) {
        showNotification('danger', 'Error al eliminar el pago');
      }
    }
    setShowMatPagoEditModal(false);
    setMatPagoEditAction(null);
    setMatPagoEditPassword('');
    setMatPagoEditPasswordError('');
  };
  const cancelMatPagoAction = () => {
    setShowMatPagoEditModal(false);
    setMatPagoEditAction(null);
    setMatPagoEditPassword('');
    setMatPagoEditPasswordError('');
  };

  // Open "Pagar" modal for a specific cuota — pre-fill amount and today's date
  // ── Comprobante (PDF) of each registered payment ────────────
  // Stored on Cloudinary in sort-ges-seguros/gestante_<id>/poliza_<id>/ (see
  // backend/services/seguroComprobantes.js); opened through the backend.
  const [pagoFile, setPagoFile] = useState(null);             // optional PDF in "Registrar pago"
  const [comprobanteProgress, setComprobanteProgress] = useState({}); // { 'polizaId-cuota': 0-100 }
  const comprobanteInputRefs = useRef({});
  const cuotaKey = (polizaId, cuotaNum) => `${polizaId}-${cuotaNum}`;

  const checkPdf = (file) => {
    if (!file) return false;
    if (file.type !== 'application/pdf') { showNotification('danger', 'Por favor seleccione un archivo PDF'); return false; }
    if (file.size > 10 * 1024 * 1024) { showNotification('danger', 'El PDF no debe superar 10MB'); return false; }
    return true;
  };

  const setComprobanteUrl = (polizaId, cuotaNum, url) =>
    setSegurosMat(prev => prev.map(p => p.id !== polizaId ? p : {
      ...p,
      pagos: p.pagos.map(c => c.cuota_num === cuotaNum ? { ...c, comprobante_url: url } : c),
    }));

  const uploadComprobante = async (polizaId, cuotaNum, file) => {
    if (!checkPdf(file)) return;
    const key = cuotaKey(polizaId, cuotaNum);
    try {
      setComprobanteProgress(prev => ({ ...prev, [key]: 0 }));
      // 1. Signed params (backend decides folder and name from the payment)
      const sigRes = await api.get('/api/upload/seguro-pago-signature', {
        params: { polizaId, cuotaNum }, withCredentials: true,
      });
      const { timestamp, signature, publicId, assetFolder, cloudName, apiKey } = sigRes.data;
      const fd = new FormData();
      fd.append('file',          file);
      fd.append('api_key',       apiKey);
      fd.append('timestamp',     timestamp);
      fd.append('signature',     signature);
      fd.append('public_id',     publicId);
      fd.append('asset_folder',  assetFolder);
      fd.append('overwrite',     'true');
      fd.append('resource_type', 'raw');
      // 2. Upload straight to Cloudinary (with progress)
      const secureUrl = await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', `https://api.cloudinary.com/v1_1/${cloudName}/raw/upload`);
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) setComprobanteProgress(prev => ({ ...prev, [key]: Math.round(e.loaded * 100 / e.total) }));
        };
        xhr.onload = () => (xhr.status === 200
          ? resolve(JSON.parse(xhr.responseText).secure_url)
          : reject(new Error('Upload failed')));
        xhr.onerror = () => reject(new Error('Upload failed'));
        xhr.send(fd);
      });
      // 3. Save the URL on the payment
      await api.put('/api/upload/seguro-pago-doc', { polizaId, cuotaNum, url: secureUrl }, { withCredentials: true });
      setComprobanteUrl(polizaId, cuotaNum, secureUrl);
      showNotification('success', `Comprobante "${file.name}" subido`);
    } catch (err) {
      console.error('Error uploading comprobante:', err);
      showNotification('danger', err.response?.data?.message || 'Error al subir el comprobante');
    } finally {
      setComprobanteProgress(prev => { const n = { ...prev }; delete n[key]; return n; });
    }
  };

  const handleComprobanteInput = (polizaId, cuotaNum, event) => {
    const file = event.target.files[0];
    event.target.value = '';   // same file can be chosen again
    if (file) uploadComprobante(polizaId, cuotaNum, file);
  };

  // "Ver PDF" → preview inside the app (no new tab, so no popup blocking).
  // The PDF is downloaded with the session like every other API call; if it
  // fails, the preview shows the reason sent by the backend.
  const [pdfPreview, setPdfPreview] = useState(null); // { title, loading, url, error }
  const [videoPreview, setVideoPreview] = useState(null); // { title, url }

  const closePdfPreview = () => {
    if (pdfPreview?.url) URL.revokeObjectURL(pdfPreview.url);
    setPdfPreview(null);
  };

  const verComprobante = async (polizaId, cuotaNum) => {
    const title = `Comprobante — cuota ${cuotaNum}`;
    setPdfPreview({ title, loading: true, url: null, error: '' });
    try {
      const res = await api.get('/api/upload/seguro-pago-stream', {
        params: { polizaId, cuotaNum }, responseType: 'blob', withCredentials: true,
      });
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      setPdfPreview({ title, loading: false, url, error: '' });
    } catch (err) {
      let message = err.response
        ? `No se pudo abrir el comprobante (error ${err.response.status})`
        : 'No se pudo conectar con el servidor para abrir el comprobante';
      const data = err.response?.data;
      if (data instanceof Blob) {
        try { message = JSON.parse(await data.text()).message || message; } catch (_) { /* not JSON */ }
      }
      console.error('Error opening comprobante:', err);
      setPdfPreview({ title, loading: false, url: null, error: message });
    }
  };

  const deleteComprobante = async (polizaId, cuotaNum) => {
    try {
      await api.delete('/api/upload/seguro-pago-doc', { params: { polizaId, cuotaNum }, withCredentials: true });
      setComprobanteUrl(polizaId, cuotaNum, '');
      showNotification('info', 'Comprobante eliminado');
    } catch (err) {
      showNotification('danger', err.response?.data?.message || 'Error al eliminar el comprobante');
    }
  };

  const openPagoModal = (polizaId, cuotaNum, valorSugerido) => {
    setPagoFile(null);
    // Editing a registered payment keeps its concepto; a new payment starts empty
    const cuotaActual = segurosMat.find(p => p.id === polizaId)?.pagos.find(c => c.cuota_num === cuotaNum);
    setConceptoPagoInput(cuotaActual?.concepto_pago || '');
    setPagoTarget({ polizaId, cuotaNum, valorSugerido });
    setFechaPagoInput(new Date().toISOString().split('T')[0]);
    setMontoPagoInput(valorSugerido ? String(valorSugerido) : '');
    setModalMat('pago');
  };
  const savePago = async () => {
    try {
      await api.put(
        `/api/sort-ges/${id}/seguro-mat/${pagoTarget.polizaId}/cuotas/${pagoTarget.cuotaNum}`,
        { monto_pago: montoPagoInput, fecha_pago: fechaPagoInput, status: 'abonado', concepto_pago: conceptoPagoInput.trim() },
        { withCredentials: true }
      );
      setSegurosMat(prev => prev.map(p => {
        if (p.id !== pagoTarget.polizaId) return p;
        return {
          ...p,
          pagos: p.pagos.map(c =>
            c.cuota_num === pagoTarget.cuotaNum
              ? { ...c, fecha_pago: fechaPagoInput, monto_pago: montoPagoInput, status: 'abonado', concepto_pago: conceptoPagoInput.trim() }
              : c
          ),
        };
      }));
      setModalMat(null);
      refreshSeguroStatus();
      showNotification('success', 'Pago registrado');
      // Optional PDF attached in the modal — uploaded once the payment exists
      if (pagoFile) uploadComprobante(pagoTarget.polizaId, pagoTarget.cuotaNum, pagoFile);
    } catch (err) {
      showNotification('danger', 'Error al registrar el pago');
    }
  };
  const anularCuota = (polizaId, cuotaNum) => {
    setSegurosMat(prev => prev.map(p => {
      if (p.id !== polizaId) return p;
      return {
        ...p,
        pagos: p.pagos.map(c =>
          c.cuota_num === cuotaNum ? { ...c, status: 'cancelado', fecha_pago: '' } : c
        ),
      };
    }));
  };

  // ── Psico Inicial handlers ───────────────────────────────────
  const handlePsicoInicialChange = async (rowId, field, value) => {
    setPsicoInicial(prev => prev.map(r => r.id === rowId ? { ...r, [field]: value } : r));
    try {
      const row = psicoInicial.find(r => r.id === rowId);
      await api.put(
        `/api/sort-ges/${id}/psico-inicial/${rowId}`,
        { fecha: row.fecha, estado: row.estado, recomendacion: row.recomendacion, [field]: value },
        { withCredentials: true }
      );
    } catch (err) {
      console.error('Error saving psico inicial:', err);
    }
  };

  // ── Seguimiento Psicológico handlers ────────────────────────
  // "Nuevo seguimiento": preselects the first SDG etapa already opened by its Pre Natal
  // cita and not registered yet (else empty); `preset` overrides it
  const addSeguimiento = async (preset = null) => {
    const usadas = new Set(seguimientos.map(s => s.etapa));
    const sugerida = preset ? null : ETAPAS_PSICO.find(e =>
      e.semana != null && !usadas.has(e.key) && psicoStatusDesdePrenatal(prenatalDeSemana(e.semana)));
    const nuevo = {
      ...SEG_EMPTY,
      ...(sugerida ? { etapa: sugerida.key, motivo: motivoPsicoDeEtapa(sugerida.key) } : {}),
      ...(preset || {}),
    };
    try {
      const res = await api.post(`/api/sort-ges/${id}/seguimiento`, nuevo, { withCredentials: true });
      const newId = res.data.id;
      setSeguimientos(prev => [...prev, { id: newId, ...nuevo }]);
      if (!preset) setSeguimientoOpen(prev => [...prev, newId]);
      return newId;
    } catch (err) {
      showNotification('danger', 'Error al crear el seguimiento');
      return null;
    }
  };
  // Pre Natal → when a cita gets its Fecha (Programada), the Seguimiento psicológico
  // citas of that week are generated with their etapa preselected (once per etapa)
  const generarSeguimientosPsico = async (semanaPrenatal) => {
    if (!semanaPrenatal) return;
    const usadas = new Set(seguimientos.map(s => s.etapa));
    const etapas = ETAPAS_PSICO.filter(e => e.semana != null && !usadas.has(e.key) && semanaCubre(semanaPrenatal, e.semana));
    for (const e of etapas) {
      // eslint-disable-next-line no-await-in-loop
      await addSeguimiento({
        etapa: e.key, motivo: motivoPsicoDeEtapa(e.key),
        eventos: [{ fecha: todayYmd(), evento: `Generada desde Pre Natal (${semanaLabel(semanaPrenatal)})`, usuario: usuarioActual?.username || '' }],
      });
    }
    if (etapas.length) {
      showNotification('info', `Seguimiento psicológico: ${etapas.map(e => e.label).join(', ')} ${etapas.length > 1 ? 'generadas' : 'generada'}`);
    }
  };

  const updateSeguimiento = async (segId, field, value) => {
    setSeguimientos(prev => prev.map(s => s.id === segId ? { ...s, [field]: value } : s));
    try {
      const seg = seguimientos.find(s => s.id === segId);
      await api.put(
        `/api/sort-ges/${id}/seguimiento/${segId}`,
        { ...seg, [field]: value },
        { withCredentials: true }
      );
    } catch (err) {
      console.error('Error saving seguimiento:', err);
    }
  };

  // Several fields at once (full-row save, like updateSeguimiento)
  const updateSegFields = async (segId, changes) => {
    const seg = seguimientos.find(s => s.id === segId);
    if (!seg) return;
    setSeguimientos(prev => prev.map(s => s.id === segId ? { ...s, ...changes } : s));
    try {
      await api.put(`/api/sort-ges/${id}/seguimiento/${segId}`, { ...seg, ...changes }, { withCredentials: true });
    } catch (err) {
      console.error('Error saving seguimiento:', err);
      showNotification('danger', 'Error al guardar el seguimiento');
    }
  };
  const segConEvento = (seg, evento) => [
    ...(seg.eventos || []), { fecha: todayYmd(), evento, usuario: usuarioActual?.username || '' },
  ];

  // ── Seguimiento psicológico ↔ Pre Natal ─────────────────────
  // The Pre Natal cita of an SDG (the one whose Tipo de cita covers that week)
  const prenatalDeSemana = (w) => {
    const citas = (citasPorTab.pre_natal || []).filter(c => (c.tipo || 'cita') === 'cita' && c.semana_prenatal && semanaCubre(c.semana_prenatal, w));
    return citas.find(c => c.fecha_cita) || citas[0] || null;
  };
  // Status of a seguimiento: its own once it has a Fecha de cita; before that, the
  // one taken from its Pre Natal cita (Programar / Revisar) — "Abrir Cita Previa": Programar
  const segStatus = (seg) => {
    if (seg.programar) {
      const st = computeCitaStatus({
        fecha_cita: seg.programar, status: seg.confirmada ? CITA_CONFIRMADA : '',
        asistencia: seg.asistencia === 'asistio' ? 'asistio' : '', no_acudio: seg.no_acudio, resolucion: seg.resolucion,
        incidencia: seg.incidencia && seg.incidencia !== 'sin_incidencias' ? seg.incidencia : '',
      });
      return { key: st.key, label: st.key === 'asistio' ? 'Concluida' : st.label, hex: CITA_STATUS_TEXT_COLOR[st.key] || '#6c757d', reagendada: st.reagendada };
    }
    const etapa = getEtapaPsico(seg.etapa);
    const desde = etapa?.semana != null ? psicoStatusDesdePrenatal(prenatalDeSemana(etapa.semana)) : 'programar';
    const key = desde || 'programar';
    return { key, label: CITA_STATUS[key].label, hex: CITA_STATUS_TEXT_COLOR[key] || '#6c757d', reagendada: false };
  };

  const deleteSeguimiento = async (segId) => {
    try {
      await api.delete(`/api/sort-ges/${id}/seguimiento/${segId}`, { withCredentials: true });
      setSeguimientos(prev => prev.filter(s => s.id !== segId));
      setSeguimientoOpen(prev => prev.filter(openId => openId !== segId));
    } catch (err) {
      showNotification('danger', 'Error al eliminar el seguimiento');
    }
  };

  const toggleSeguimientoOpen = (segId) => {
    setSeguimientoOpen(prev =>
      prev.includes(segId) ? prev.filter(id => id !== segId) : [...prev, segId]
    );
  };

  // Auto-derive status from programar date

  // Status General / Contra Status are calculated by the backend from the
  // Cita Previa rows (and the seguro): reload them after a cita changes
  const refreshStatus = async () => {
    try {
      const res = await api.get(`/api/sort-ges/${id}`, { withCredentials: true });
      setCandidate(prev => (prev ? { ...prev, status_general: res.data.status_general, contra_status: res.data.contra_status } : prev));
    } catch (err) {
      console.error('Error refreshing status:', err);
    }
  };

  // ── Cita Previa handlers ─────────────────────────────────────
  // Iniciales always has its 3 citas from the start: the missing ones are created
  // (in catalog order) when the register loads. The ref avoids creating them twice
  // if the load runs again while the first creation is still going.
  const creandoInicialesRef = useRef(false);
  const ensureCitasIniciales = async (inicialesLoaded = []) => {
    const faltan = MOTIVOS_CITAS_INICIALES.filter(m =>
      !inicialesLoaded.some(c => (c.tipo || 'cita') === 'cita' && c.motivo === m.value));
    if (!faltan.length || creandoInicialesRef.current) return;
    creandoInicialesRef.current = true;
    try {
      const nuevas = [];
      for (const m of faltan) {
        const res = await api.post(
          `/api/sort-ges/${id}/cita-previa`,
          { sub_tab: 'iniciales', ...CITA_EMPTY, tipo: 'cita', motivo: m.value },
          { withCredentials: true }
        );
        nuevas.push(mapCita(res.data));
      }
      setCitasPorTab(prev => ({ ...prev, iniciales: [...(prev.iniciales || []), ...nuevas] }));
      refreshStatus();
    } catch (err) {
      console.error('Error creating Iniciales citas:', err);
      showNotification('danger', 'Error al crear las citas de Iniciales');
    } finally {
      creandoInicialesRef.current = false;
    }
  };

  // Prepa/Transfer: every Preparación has a number. Those without one (created
  // before numbering existed) get the next numbers, in creation order, on load.
  // New ones get "highest + 1" when created; the number stays editable.
  const ensureNumerosPreparacion = async (prepaLoaded = []) => {
    const preps = prepaLoaded.filter(c => (c.tipo || 'cita') !== 'laboratorio' && c.tipo_cita !== TIPO_CITA_TRANSFERENCIA);
    const sinNumero = preps.filter(c => !Number(c.numero_preparacion)).sort((a, b) => a.id - b.id);
    if (!sinNumero.length) return;
    let siguiente = Math.max(0, ...preps.map(c => Number(c.numero_preparacion) || 0));
    const asignados = {};
    sinNumero.forEach(c => { siguiente += 1; asignados[c.id] = siguiente; });
    setCitasPorTab(prev => ({
      ...prev,
      prepa_transfer: (prev.prepa_transfer || []).map(c => asignados[c.id] ? { ...c, numero_preparacion: asignados[c.id] } : c),
    }));
    try {
      await Promise.all(sinNumero.map(c => api.put(
        `/api/sort-ges/${id}/cita-previa/${c.id}`,
        { sub_tab: 'prepa_transfer', ...c, tipo_cita: c.tipo_cita || TIPO_CITA_PREPARACION, numero_preparacion: asignados[c.id] },
        { withCredentials: true }
      )));
    } catch (err) {
      console.error('Error numbering preparaciones:', err);
    }
  };

  const addCita = async (tabId, tipo = 'cita', preset = {}) => {
    try {
      const res = await api.post(
        `/api/sort-ges/${id}/cita-previa`,
        { sub_tab: tabId, ...CITA_EMPTY, tipo, ...preset },
        { withCredentials: true }
      );
      const nueva = mapCita(res.data);
      // A preset value the server didn't keep (e.g. Número de preparación) stays
      // on screen and is saved again
      const perdidos = Object.keys(preset).filter(k => preset[k] && !nueva[k]);
      if (perdidos.length) {
        perdidos.forEach(k => { nueva[k] = preset[k]; });
        api.put(`/api/sort-ges/${id}/cita-previa/${nueva.id}`, { sub_tab: tabId, ...nueva }, { withCredentials: true })
          .catch(err => console.error('Error saving new cita fields:', err));
      }
      setCitasPorTab(prev => ({ ...prev, [tabId]: [...prev[tabId], nueva] }));
      setCitasAbiertas(prev => ({ ...prev, [nueva.id]: true }));
      refreshStatus();
    } catch (err) {
      console.error('Error creating cita:', err);
      showNotification('danger', tipo === 'laboratorio' ? 'Error al crear el laboratorio' : 'Error al crear la cita');
    }
  };

  // Several fields at once (used by "Reagendar"), same full-row save as updateCita
  const updateCitaFields = async (tabId, citaId, changes) => {
    const current = citasPorTab[tabId].find(c => c.id === citaId);
    const updated = { ...current, ...changes };
    setCitasPorTab(prev => ({
      ...prev,
      [tabId]: prev[tabId].map(c => c.id === citaId ? { ...c, ...changes } : c),
    }));
    try {
      await api.put(
        `/api/sort-ges/${id}/cita-previa/${citaId}`,
        { sub_tab: tabId, ...updated },
        { withCredentials: true }
      );
      refreshStatus();
      return true;
    } catch (err) {
      console.error('Error saving cita:', err);
      showNotification('danger', 'Error al guardar la cita');
      return false;
    }
  };

  // ── "Reagendar" ─────────────────────────────────────────────
  // Adds { fecha_cita, remarcada: today } to the cita's history (no_acudio) and
  // clears the date and the WhatsApp confirmation so a new date is set
  // (status → "Programar", then "Reagendada" once the new date is chosen).
  // The reagenda that reaches NO_ACUDIO_LIMIT (3) asks first: after
  // it the cita is BLOCKED (no new date, no new citas in that sub-tab) and the
  // only way forward is "Solicitar descarte".
  const [noAcudioPrompt, setNoAcudioPrompt] = useState(null); // { tabId, citaId }
  // Dr tratante → "Otro" chosen but the name not typed yet (per cita)
  const [drOtro, setDrOtro] = useState({});

  // ── Prepa/Transfer → Clínica · Citas de control · Transferencia ──
  const [clinicaOtro, setClinicaOtro] = useState({});            // "Otro (Especificar)" chosen, name not typed yet
  const [controlesPorCita, setControlesPorCita] = useState({});  // { citaId: [control, …] } in number order
  const [transferConfirm, setTransferConfirm] = useState(null);  // { tabId, citaId, accion: 'confirmar' | 'anular' }

  const mapControl = (r) => ({
    id: r.id, cita_id: r.cita_id, numero: r.numero,
    observaciones: r.observaciones || '', fecha: r.fecha || '',
    status: r.status || '', asistencia: r.asistencia || '',
    no_acudio: parseNoAcudio(r.no_acudio),
  });
  const fetchCitasControl = async () => {
    try {
      const res = await api.get(`/api/sort-ges/${id}/citas-control`, { withCredentials: true });
      const by = {};
      (res.data || []).forEach(r => { (by[r.cita_id] = by[r.cita_id] || []).push(mapControl(r)); });
      setControlesPorCita(by);
    } catch (err) {
      console.error('Error loading citas de control:', err);
    }
  };
  const addCitaControl = async (citaId) => {
    try {
      const res = await api.post(`/api/sort-ges/${id}/citas-control`, { cita_id: citaId }, { withCredentials: true });
      setControlesPorCita(prev => ({ ...prev, [citaId]: [...(prev[citaId] || []), mapControl(res.data)] }));
    } catch (err) {
      console.error('Error creating cita de control:', err);
      const st = err.response?.status;
      showNotification(st === 409 ? 'warning' : 'danger',
        st === 404 && !err.response?.data?.message
          ? 'El servidor todavía no tiene las citas de control: hay que reiniciar el backend'
          : err.response?.data?.message || 'Error al crear la cita de control');
    }
  };
  // Full-row save (like updateCita)
  const updateControl = async (citaId, controlId, changes) => {
    const current = (controlesPorCita[citaId] || []).find(c => c.id === controlId);
    if (!current) return;
    const updated = { ...current, ...changes };
    setControlesPorCita(prev => ({
      ...prev, [citaId]: (prev[citaId] || []).map(c => c.id === controlId ? updated : c),
    }));
    try {
      await api.put(`/api/sort-ges/${id}/citas-control/${controlId}`, updated, { withCredentials: true });
    } catch (err) {
      console.error('Error saving cita de control:', err);
      showNotification('danger', 'Error al guardar la cita de control');
    }
  };
  // Reagendar: the date goes to the history (with its WhatsApp / Completada state) and is cleared
  const reagendarControl = (citaId, ctrl) => {
    const total = (controlesPorCita[citaId] || []).reduce((n, c) => n + (c.no_acudio || []).length, 0);
    if (total >= MAX_REAGENDAS_CONTROL) {
      showNotification('warning', `Las citas de control solo se pueden reagendar ${MAX_REAGENDAS_CONTROL} veces en total`);
      return;
    }
    return updateControl(citaId, ctrl.id, {
    no_acudio: [...(ctrl.no_acudio || []), {
      fecha_cita: ctrl.fecha, remarcada: todayYmd(), confirmada: ctrl.status === 'confirmado',
      ...(ctrl.asistencia ? { asistencia: ctrl.asistencia } : {}),
    }],
    fecha: '', status: '', asistencia: '',
    });
  };

  // Transferencia of a preparación (JSON in the cita's `transferencia`)
  const updateTransfer = (tabId, cita, changes) =>
    updateCita(tabId, cita.id, 'transferencia', { ...parseTransferencia(cita.transferencia), ...changes });
  // "Confirmar Transfer" opens the Transferencia register of that preparación
  // (once): its date, Dr tratante and Clínica are copied, then editable there.
  const abrirTransferencia = async (tabId, prep) => {
    const ya = (citasPorTab[tabId] || []).find(c => c.tipo_cita === TIPO_CITA_TRANSFERENCIA && String(c.preparacion_id) === String(prep.id));
    if (ya) { setCitasAbiertas(prev => ({ ...prev, [ya.id]: true })); return; }
    await addCita(tabId, 'cita', {
      tipo_cita: TIPO_CITA_TRANSFERENCIA,
      preparacion_id: prep.id,
      numero_preparacion: prep.numero_preparacion || null,
      fecha_cita: parseTransferencia(prep.transferencia).fecha || '',
      dr_tratante: prep.dr_tratante || '',
      clinica: prep.clinica || '',
      ip_asignado_id: prep.ip_asignado_id || '',
    });
    showNotification('success', 'Transferencia abierta');
  };

  // The Transferencia register carries its preparación's number:
  // changing the number of the preparación renumbers its Transferencia too.
  const cambiarNumeroPreparacion = (tabId, prep, valor) => {
    updateCita(tabId, prep.id, 'numero_preparacion', valor);
    (citasPorTab[tabId] || [])
      .filter(c => c.tipo_cita === TIPO_CITA_TRANSFERENCIA && String(c.preparacion_id) === String(prep.id))
      .forEach(t => updateCita(tabId, t.id, 'numero_preparacion', valor));
  };
  // Number shown for a Transferencia: its preparación's current one (falls back to the stored copy)
  const numeroTransferencia = (tabId, transfer) => {
    const prep = (citasPorTab[tabId] || []).find(c => String(c.id) === String(transfer.preparacion_id));
    return (prep && prep.numero_preparacion) || transfer.numero_preparacion || '';
  };

  // ── Transferencia register → IP asignado + videos ───────────
  const [ipsList, setIpsList] = useState([]);   // [{ id, nombre_completo }] for "IP asignado"
  const fetchIps = async () => {
    try {
      const res = await api.get('/api/sort-ip', { withCredentials: true });
      setIpsList((res.data || []).map(r => ({ id: r.id, nombre: r.nombre_completo || `IP #${r.id}` }))
        .sort((a, b) => a.nombre.localeCompare(b.nombre)));
    } catch (err) {
      console.error('Error loading IPs:', err);
    }
  };
  const TRANSFER_VIDEOS = [
    { key: 'presentacion', field: 'video_presentacion_url', label: 'Video de presentación' },
    { key: 'evidencia',    field: 'video_evidencia_url',    label: 'Video Evidencia Transferencia' },
  ];
  const MAX_VIDEO_MB = 100;
  const [videoUploading, setVideoUploading] = useState({});   // { `${citaId}_${key}`: progress }
  const uploadTransferVideo = async (tabId, cita, video, file) => {
    if (!file) return;
    if (!file.type.startsWith('video/')) { showNotification('warning', 'Selecciona un archivo de video'); return; }
    if (file.size > MAX_VIDEO_MB * 1024 * 1024) { showNotification('warning', `El video no puede pesar más de ${MAX_VIDEO_MB}MB`); return; }
    const k = `${cita.id}_${video.key}`;
    try {
      setVideoUploading(prev => ({ ...prev, [k]: 0 }));
      const sigRes = await api.get('/api/upload/transfer-video-signature', {
        params: { citaId: cita.id, video: video.key }, withCredentials: true,
      });
      const { timestamp, signature, publicId, assetFolder, cloudName, apiKey } = sigRes.data;
      const fd = new FormData();
      fd.append('file', file);
      fd.append('api_key', apiKey);
      fd.append('timestamp', timestamp);
      fd.append('signature', signature);
      fd.append('public_id', publicId);
      fd.append('asset_folder', assetFolder);
      fd.append('overwrite', 'true');
      const secureUrl = await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', `https://api.cloudinary.com/v1_1/${cloudName}/video/upload`);
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) setVideoUploading(prev => ({ ...prev, [k]: Math.round(e.loaded * 100 / e.total) }));
        };
        xhr.onload = () => (xhr.status === 200 ? resolve(JSON.parse(xhr.responseText).secure_url) : reject(new Error('Upload failed')));
        xhr.onerror = () => reject(new Error('Upload failed'));
        xhr.send(fd);
      });
      updateCita(tabId, cita.id, video.field, secureUrl);
      showNotification('success', `Video "${file.name}" subido`);
    } catch (err) {
      console.error('Error uploading transfer video:', err);
      showNotification('danger', err.response?.status === 404 && !err.response?.data?.message
        ? 'El servidor todavía no tiene la subida de videos: hay que reiniciar el backend'
        : err.response?.data?.message || 'Error al subir el video');
    } finally {
      setVideoUploading(prev => { const n = { ...prev }; delete n[k]; return n; });
    }
  };

  // "IP asignado" picker (Preparación and Transferencia): a select; once chosen, the IP's
  // name links to its register, and ✕ clears it to pick another.
  const renderIpAsignado = (tabId, cita) => {
    const ip = ipsList.find(x => String(x.id) === String(cita.ip_asignado_id));
    return cita.ip_asignado_id ? (
      <>
        <a href={`/babysite/ips/${cita.ip_asignado_id}`} className="fst-italic small"
          onClick={(e) => { e.preventDefault(); navigate(`/babysite/ips/${cita.ip_asignado_id}`); }}
          title="Abrir el registro de la IP">
          {ip ? ip.nombre : `IP #${cita.ip_asignado_id}`}
        </a>
        <CButton size="sm" color="secondary" variant="ghost" className="py-0 px-1"
          onClick={() => updateCita(tabId, cita.id, 'ip_asignado_id', '')}
          title="Quitar / cambiar la IP asignada" aria-label="Quitar IP asignada">
          <CIcon icon={cilX} size="sm" />
        </CButton>
      </>
    ) : (
      <CFormSelect size="sm" style={{ maxWidth: 260 }} value="" aria-label="IP asignado"
        onChange={(e) => e.target.value && updateCita(tabId, cita.id, 'ip_asignado_id', e.target.value)}>
        <option value="">Seleccionar IP…</option>
        {ipsList.map(x => <option key={x.id} value={x.id}>{x.nombre}</option>)}
      </CFormSelect>
    );
  };

  // Changing an already chosen result (asks first). The ACO / descarte action
  // belonged to the old result, so it's cleared.
  const [resultadoCambio, setResultadoCambio] = useState(null);

  // Preparación 5, 6, 7 → admin permission (admin password, verified by the backend)
  const PREPAS_LIBRES = 4;
  // Roles: "Abrir más de 4 Preparaciones sin contraseña" (access_97) at "Ver y editar" skips the password
  const sinPermisoPrepas = !permisosRol.canEdit(PERMISSIONS.SORT_GES_PREPAS_EXTRA);
  const [prepaPermiso, setPrepaPermiso] = useState(null);   // { tabId, tipo, preset }
  const [prepaPermisoPwd, setPrepaPermisoPwd] = useState('');
  const [prepaPermisoError, setPrepaPermisoError] = useState('');
  const cerrarPrepaPermiso = () => { setPrepaPermiso(null); setPrepaPermisoPwd(''); setPrepaPermisoError(''); };
  // The admin password is checked by the backend
  const confirmarPrepaPermiso = async () => {
    try {
      const res = await api.post('/api/sort-ges/admin-permission', { password: prepaPermisoPwd }, { withCredentials: true });
      if (!res.data?.ok) { setPrepaPermisoError('Contraseña incorrecta'); return; }
    } catch (err) {
      setPrepaPermisoError(err.response?.status === 404
        ? 'El servidor todavía no tiene esta verificación: hay que reiniciar el backend'
        : 'No se pudo verificar la contraseña');
      return;
    }
    const pp = prepaPermiso;
    cerrarPrepaPermiso();
    if (pp) addCita(pp.tabId, pp.tipo, pp.preset);
  };   // { tabId, cita, prueba, valor }

  // ── Transferencia register → pruebas ─────────────────────────
  const updatePrueba = (tabId, cita, key, changes) => {
    const pruebas = parsePruebas(cita.pruebas);
    updateCita(tabId, cita.id, 'pruebas', { ...pruebas, [key]: { ...pruebas[key], ...changes } });
  };
  const reagendarPrueba = (tabId, cita, key) => {
    const p = parsePruebas(cita.pruebas)[key];
    updatePrueba(tabId, cita, key, {
      historial: [...p.historial, { fecha_anterior: p.fecha, remarcada: todayYmd(), whatsapp: !!p.whatsapp }],
      fecha: '', whatsapp: false,
    });
  };
  const [pruebaUploading, setPruebaUploading] = useState({});   // { `${citaId}_${key}`: progress }
  const uploadPruebaPdf = async (tabId, cita, key, file) => {
    if (!checkPdf(file)) return;
    const k = `${cita.id}_${key}`;
    try {
      setPruebaUploading(prev => ({ ...prev, [k]: 0 }));
      const sigRes = await api.get('/api/upload/transfer-prueba-signature', {
        params: { citaId: cita.id, prueba: key }, withCredentials: true,
      });
      const { timestamp, signature, publicId, assetFolder, cloudName, apiKey } = sigRes.data;
      const fd = new FormData();
      fd.append('file', file);
      fd.append('api_key', apiKey);
      fd.append('timestamp', timestamp);
      fd.append('signature', signature);
      fd.append('public_id', publicId);
      fd.append('asset_folder', assetFolder);
      fd.append('overwrite', 'true');
      fd.append('resource_type', 'raw');
      const secureUrl = await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', `https://api.cloudinary.com/v1_1/${cloudName}/raw/upload`);
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) setPruebaUploading(prev => ({ ...prev, [k]: Math.round(e.loaded * 100 / e.total) }));
        };
        xhr.onload = () => (xhr.status === 200 ? resolve(JSON.parse(xhr.responseText).secure_url) : reject(new Error('Upload failed')));
        xhr.onerror = () => reject(new Error('Upload failed'));
        xhr.send(fd);
      });
      updatePrueba(tabId, cita, key, { pdf_url: secureUrl });
      showNotification('success', `PDF "${file.name}" subido`);
    } catch (err) {
      console.error('Error uploading prueba PDF:', err);
      showNotification('danger', err.response?.data?.message || 'Error al subir el PDF');
    } finally {
      setPruebaUploading(prev => { const n = { ...prev }; delete n[k]; return n; });
    }
  };
  const verPruebaPdf = async (cita, prueba) => {
    const title = `${prueba.label.replace('Fecha ', '')} — Transferencia ${numeroTransferencia('prepa_transfer', cita)}`;
    setPdfPreview({ title, loading: true, url: null, error: '' });
    try {
      const res = await api.get('/api/upload/transfer-prueba-stream', {
        params: { citaId: cita.id, prueba: prueba.key }, responseType: 'blob', withCredentials: true,
      });
      setPdfPreview({ title, loading: false, url: URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' })), error: '' });
    } catch (err) {
      let message = err.response ? `No se pudo abrir el PDF (error ${err.response.status})` : 'No se pudo conectar con el servidor';
      const data = err.response?.data;
      if (data instanceof Blob) { try { message = JSON.parse(await data.text()).message || message; } catch (_) { /* not JSON */ } }
      setPdfPreview({ title, loading: false, url: null, error: message });
    }
  };

  const reagendarTransfer = (tabId, cita) => {
    const t = parseTransferencia(cita.transferencia);
    updateTransfer(tabId, cita, {
      historial: [...t.historial, { fecha_anterior: t.fecha, remarcada: todayYmd(), whatsapp: !!t.whatsapp }],
      fecha: '', whatsapp: false,
    });
  };
  // ── Alta Gesca → Briefing (Plática inicial) ─────────────────
  // Saved on its own (PUT /briefing with one action); the backend checks each
  // action and adds it to the history with the date and the user.
  const BRIEFING_EMPTY = { fecha: '', asistencia: '', resultado: '', reagendas: 0, historial: [] };
  const [briefing, setBriefing] = useState(BRIEFING_EMPTY);
  const [briefingBusy, setBriefingBusy] = useState(false);
  const [briefingConfirm, setBriefingConfirm] = useState(null);   // 'confirmar_entrada' | 'descartar'
  const fetchBriefing = async () => {
    try {
      const res = await api.get(`/api/sort-ges/${id}/briefing`, { withCredentials: true });
      setBriefing({ ...BRIEFING_EMPTY, ...(res.data || {}) });
    } catch (err) {
      console.error('Error loading briefing:', err);
    }
  };
  const briefingAccion = async (accion, extra = {}) => {
    if (briefingBusy) return;
    setBriefingBusy(true);
    try {
      const res = await api.put(`/api/sort-ges/${id}/briefing`, { accion, ...extra }, { withCredentials: true });
      setBriefing({ ...BRIEFING_EMPTY, ...res.data });
    } catch (err) {
      console.error('Error saving briefing:', err);
      if (err.response?.data?.briefing) setBriefing({ ...BRIEFING_EMPTY, ...err.response.data.briefing });
      showNotification(err.response?.status === 409 ? 'warning' : 'danger',
        err.response?.data?.message || 'Error al guardar el briefing');
    } finally {
      setBriefingBusy(false);
    }
  };

  // Cita Previa cards opened by the user (collapsed by default; a new one opens)
  const [citasAbiertas, setCitasAbiertas] = useState({});

  const toggleCita = (citaId) => setCitasAbiertas(prev => ({ ...prev, [citaId]: !prev[citaId] }));

  const registerNoAcudio = async (tabId, citaId) => {
    const cita = citasPorTab[tabId].find(c => c.id === citaId);
    if (!cita?.fecha_cita) {
      showNotification('warning', 'La cita no tiene fecha que reagendar');
      return false;
    }
    // Each entry also records whether that date had been confirmed by WhatsApp
    // and its attendance ("No Asistió" / "Confirmar"), both cleared for the new date
    const history = [...(cita.no_acudio || []), {
      fecha_cita: cita.fecha_cita, remarcada: todayYmd(), confirmada: isCitaConfirmada(cita),
      ...(cita.asistencia ? { asistencia: cita.asistencia } : {}),
    }];
    const ok = await updateCitaFields(tabId, citaId, {
      no_acudio: history, fecha_cita: '', status: '', asistencia: '', historial: conEvento(cita, 'Reagendada'),
    });
    // Unlock "Fecha cita" so the new date can be selected (lock state is saved with Alta Gesca)
    const lockKey = `cita_${tabId}_${citaId}.fecha_cita`;
    if (ok && lockedFields[lockKey]) {
      const locks = { ...lockedFields };
      delete locks[lockKey];
      setLockedFields(locks);
      try {
        await saveAltaGesca(locks);
      } catch (err) {
        if (!handleSaveConflict(err)) console.error('Error saving locks after reagendar:', err);
      }
    }
    return ok;
  };

  const handleNoAcudioClick = (tabId, cita) => {
    const n = (cita.no_acudio || []).length;
    if (n >= NO_ACUDIO_LIMIT) return;   // already blocked: only descarte
    if (n + 1 >= NO_ACUDIO_LIMIT) {
      setNoAcudioPrompt({ tabId, citaId: cita.id });
      return;
    }
    registerNoAcudio(tabId, cita.id);
  };

  const resolveNoAcudioPrompt = async (choice) => {
    const prompt = noAcudioPrompt;
    setNoAcudioPrompt(null);
    if (!prompt) return;
    const ok = await registerNoAcudio(prompt.tabId, prompt.citaId);
    if (!ok) return;
    if (choice === 'descarte') {
      requestIndicarDescarte();   // same flow as "Indicar posible descarte"
    } else {
      showNotification('warning', `La cita se reagendó ${NO_ACUDIO_LIMIT} veces: queda bloqueada, solo se puede solicitar el descarte`);
    }
  };

  // Mirrors updateSeguimiento: sends the FULL row on every field change
  // (not a partial update), since that's what the backend's
  // updateCitaPrevia expects.
  const updateCita = async (tabId, citaId, field, value) => {
    setCitasPorTab(prev => ({
      ...prev,
      [tabId]: prev[tabId].map(c => c.id === citaId ? { ...c, [field]: value } : c),
    }));
    try {
      const current = citasPorTab[tabId].find(c => c.id === citaId);
      const updated = { ...current, [field]: value };
      await api.put(
        `/api/sort-ges/${id}/cita-previa/${citaId}`,
        { sub_tab: tabId, ...updated },
        { withCredentials: true }
      );
      if (field === 'status' || field === 'status_resultados') refreshStatus();
    } catch (err) {
      console.error('Error saving cita:', err);
      showNotification('danger', 'Error al guardar la cita');
    }
  };

  const deleteCita = async (tabId, citaId) => {
    try {
      await api.delete(`/api/sort-ges/${id}/cita-previa/${citaId}`, { withCredentials: true });
      setCitasPorTab(prev => ({
        ...prev,
        [tabId]: prev[tabId].filter(c => c.id !== citaId),
      }));
      refreshStatus();
    } catch (err) {
      console.error('Error deleting cita:', err);
      showNotification('danger', 'Error al eliminar la cita');
    }
  };

  // ── Historial gate handlers ──────────────────────────────────
  const requestHistorialUnlock = (segId) => {
    setHistorialTargetId(segId);
    setHistorialPassword('');
    setHistorialPasswordError('');
    setShowHistorialModal(true);
  };

  const confirmHistorialUnlock = () => {
    if (historialPassword === UNLOCK_PASSWORD) {
      setHistorialUnlocked(prev => ({ ...prev, [historialTargetId]: true }));
      setShowHistorialModal(false);
      setHistorialTargetId(null);
      setHistorialPassword('');
      setHistorialPasswordError('');
    } else {
      setHistorialPasswordError('Contraseña incorrecta');
    }
  };

  const cancelHistorialUnlock = () => {
    setShowHistorialModal(false);
    setHistorialTargetId(null);
    setHistorialPassword('');
    setHistorialPasswordError('');
  };

  // ─────────────────────────────────────────────────────────────
  // Unified field locking — works for ALL tabs
  // Key format: "section.field"  (section can be any string, e.g. "psico.1.fecha")
  // ─────────────────────────────────────────────────────────────
  const isFieldLocked = (section, field) => lockedFields[`${section}.${field}`] === true;

  const lockField = (section, field) => {
    setLockedFields(prev => ({ ...prev, [`${section}.${field}`]: true }));
  };

  // Two refs to solve the click-to-next-field race:
  // activeEditingFieldRef  — set on focus, tracks which field is "live"
  // pendingBlurRef         — snapshot of the field that WILL blur, captured on focus of the NEXT field
  //                          so blur can always read the right context even after activeEditingFieldRef changed

  const handleFieldFocus = (section, field, currentValue) => {
    // Don't touch refs if the confirm modal is already showing — user is mid-decision
    if (showConfirmModal) return;

    // Before switching focus to this new field, snapshot the currently active field into pendingBlurRef
    // so its onBlur handler (which fires after this onFocus) can still read the right context.
    if (
      activeEditingFieldRef.current.section &&
      (activeEditingFieldRef.current.section !== section || activeEditingFieldRef.current.field !== field)
    ) {
      pendingBlurRef.current = { ...activeEditingFieldRef.current };
    }
    activeEditingFieldRef.current = { section, field, initialValue: currentValue || '' };
  };

  const handleFieldBlur = (section, field, currentValue) => {
    // Don't fire if the confirm modal is already showing
    if (showConfirmModal) return;

    const fromActive  = activeEditingFieldRef.current.section === section &&
                        activeEditingFieldRef.current.field   === field;
    const fromPending = pendingBlurRef.current.section === section &&
                        pendingBlurRef.current.field   === field;

    if (!fromActive && !fromPending) return;

    if (fromActive)  activeEditingFieldRef.current = { section: null, field: null, initialValue: null };
    if (fromPending) pendingBlurRef.current        = { section: null, field: null, initialValue: null };

    if (!currentValue || currentValue === '' || isFieldLocked(section, field)) return;
    if (field === 'edad' || field === 'imc' || field === 'imc_clasificacion') return;

    setPendingFieldLock({ section, field, value: currentValue });
    setShowConfirmModal(true);
  };

  const confirmFieldLock = async () => {
    const { section, field } = pendingFieldLock;
    lockField(section, field);
    setShowConfirmModal(false);
    setPendingFieldLock({ section: null, field: null, value: null });
    // Auto-save immediately (only changed fields + this lock) so data persists to DB
    try {
      await Promise.all([
        saveAltaGesca({ ...lockedFields, [`${section}.${field}`]: true }),
        saveChecklist(),
      ]);
      showNotification('success', 'Campo guardado y bloqueado');
    } catch (err) {
      if (handleSaveConflict(err)) return;
      console.error('Error auto-saving on lock:', err);
      showNotification('warning', 'Campo bloqueado pero error al guardar — usa "Guardar cambios"');
    }
  };

  const cancelFieldLock = () => {
    setShowConfirmModal(false);
    setPendingFieldLock({ section: null, field: null, value: null });
  };

  const requestUnlock = (section, field) => {
    setFieldToUnlock({ section, field });
    setUnlockPassword('');
    setPasswordError('');
    setShowPasswordModal(true);
  };

  const verifyPasswordAndUnlock = () => {
    if (unlockPassword === UNLOCK_PASSWORD) {
      const { section, field } = fieldToUnlock;
      setLockedFields(prev => {
        const n = { ...prev };
        delete n[`${section}.${field}`];
        return n;
      });
      setShowPasswordModal(false);
      setFieldToUnlock({ section: null, field: null });
      setUnlockPassword('');
      setPasswordError('');
      showNotification('success', 'Campo desbloqueado para edición');
    } else {
      setPasswordError('Contraseña incorrecta');
    }
  };

  const cancelUnlock = () => {
    setShowPasswordModal(false);
    setFieldToUnlock({ section: null, field: null });
    setUnlockPassword('');
    setPasswordError('');
  };

  // ─────────────────────────────────────────────────────────────
  // Lockable field renderers
  // ─────────────────────────────────────────────────────────────

  // Lock icon button — reused in all renderers
  // Render function (not a component) — see note above StaticSection
  const renderLockBtn = (section, field) => (
    <CButton
      color="warning" variant="outline" size="sm"
      onClick={() => requestUnlock(section, field)}
      title="Editar campo"
      style={{ borderRadius: '0 4px 4px 0', whiteSpace: 'nowrap' }}
    >
      <CIcon icon={cilLockLocked} />
    </CButton>
  );

  // ── Standard input (Alta GESCA, Checklist) ───────────────────
  const renderLockableInput = (section, field, value, onChange, props = {}) => {
    const locked = isFieldLocked(section, field);
    const { type = 'text', placeholder = '', disabled: propsDisabled, ...restProps } = props;
    // Date inputs don't reliably fire onBlur after a value is picked from
    // the native calendar widget in every browser — that was silently
    // skipping the save-and-lock prompt (and therefore the actual save) for
    // dates specifically. Mirrors what renderLockableSelect already does on
    // onChange for selects, which never had this problem.
    const isDate = type === 'date';
    const handleChange = locked ? undefined : (e) => {
      onChange(e);
      if (!isDate) return;
      const currentValue = e.target.value;
      const initialValue = activeEditingFieldRef.current.initialValue;
      if (currentValue && currentValue !== '' && currentValue !== initialValue) {
        setPendingFieldLock({ section, field, value: currentValue });
        setShowConfirmModal(true);
        activeEditingFieldRef.current = { section: null, field: null, initialValue: null };
      }
    };
    return (
      <CInputGroup>
        <CFormInput
          type={type} name={field} value={value || ''}
          onChange={handleChange}
          onFocus={locked ? undefined : (e) => handleFieldFocus(section, field, e.target.value)}
          onBlur={locked ? undefined : (e) => handleFieldBlur(section, field, e.target.value)}
          onKeyDown={locked ? undefined : (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } }}
          placeholder={placeholder}
          disabled={locked || propsDisabled}
          readOnly={locked}
          style={locked ? { backgroundColor: '#e9ecef', color: '#6c757d', pointerEvents: 'none' } : {}}
          {...restProps}
        />
        {locked
          ? renderLockBtn(section, field)
          : value
            ? <CInputGroupText style={{ backgroundColor: 'transparent', border: 'none' }}>
                <CIcon icon={cilLockUnlocked} className="text-muted" style={{ opacity: 0.4 }} />
              </CInputGroupText>
            : null
        }
      </CInputGroup>
    );
  };

  // ── Standard select (Alta GESCA, Checklist) ──────────────────
  const renderLockableSelect = (section, field, value, onChange, options, props = {}) => {
    const locked = isFieldLocked(section, field);
    const handleChange = locked ? undefined : (e) => {
      onChange(e);
      const currentValue = e.target.value;
      const initialValue = activeEditingFieldRef.current.initialValue;
      if (currentValue && currentValue !== '' && currentValue !== initialValue) {
        setPendingFieldLock({ section, field, value: currentValue });
        setShowConfirmModal(true);
        activeEditingFieldRef.current = { section: null, field: null, initialValue: null };
      }
    };
    return (
      <CInputGroup>
        <CFormSelect
          name={field} value={value || ''}
          onChange={handleChange}
          onFocus={locked ? undefined : (e) => handleFieldFocus(section, field, e.target.value)}
          onBlur={locked ? undefined : (e) => handleFieldBlur(section, field, e.target.value)}
          disabled={locked}
          style={locked ? { backgroundColor: '#e9ecef', color: '#6c757d', pointerEvents: 'none' } : {}}
          {...props}
        >
          {options.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
        </CFormSelect>
        {locked
          ? renderLockBtn(section, field)
          : value
            ? <CInputGroupText style={{ backgroundColor: 'transparent', border: 'none' }}>
                <CIcon icon={cilLockUnlocked} className="text-muted" style={{ opacity: 0.4 }} />
              </CInputGroupText>
            : null
        }
      </CInputGroup>
    );
  };

  // ── Table cell input (Psico Inicial) ─────────────────────────
  const renderTableInput = (section, field, value, onChange, type = 'text') => {
    const locked = isFieldLocked(section, field);
    // See renderLockableInput's comment — date fields trigger the
    // save-and-lock check on change too, not only on blur.
    const isDate = type === 'date';
    const handleChange = locked ? undefined : (e) => {
      onChange(e);
      if (!isDate) return;
      const currentValue = e.target.value;
      const initialValue = activeEditingFieldRef.current.initialValue;
      if (currentValue && currentValue !== '' && currentValue !== initialValue) {
        setPendingFieldLock({ section, field, value: currentValue });
        setShowConfirmModal(true);
        activeEditingFieldRef.current = { section: null, field: null, initialValue: null };
      }
    };
    return (
      <CInputGroup size="sm">
        <CFormInput
          type={type}
          size="sm"
          value={value || ''}
          onChange={handleChange}
          onFocus={locked ? undefined : () => handleFieldFocus(section, field, value)}
          onBlur={locked ? undefined : (e) => handleFieldBlur(section, field, e.target.value)}
          onKeyDown={locked ? undefined : (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } }}
          disabled={locked}
          readOnly={locked}
          style={locked ? { backgroundColor: '#e9ecef', color: '#6c757d', pointerEvents: 'none' } : {}}
        />
        {locked && renderLockBtn(section, field)}
      </CInputGroup>
    );
  };

  // ── Table cell select (Psico Inicial) ────────────────────────
  const renderTableSelect = (section, field, value, onChange, options) => {
    const locked = isFieldLocked(section, field);
    const handleChange = locked ? undefined : (e) => {
      onChange(e);
      const cv = e.target.value;
      const init = activeEditingFieldRef.current.initialValue;
      if (cv && cv !== '' && cv !== init) {
        setPendingFieldLock({ section, field, value: cv });
        setShowConfirmModal(true);
        activeEditingFieldRef.current = { section: null, field: null, initialValue: null };
      }
    };
    return (
      <CInputGroup size="sm">
        <CFormSelect
          size="sm"
          value={value || ''}
          onChange={handleChange}
          onFocus={locked ? undefined : () => handleFieldFocus(section, field, value)}
          onBlur={locked ? undefined : (e) => handleFieldBlur(section, field, e.target.value)}
          disabled={locked}
          style={locked ? { backgroundColor: '#e9ecef', color: '#6c757d', pointerEvents: 'none' } : {}}
        >
          {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </CFormSelect>
        {locked && renderLockBtn(section, field)}
      </CInputGroup>
    );
  };

  // ── Seguimiento input (scoped by segId) ──────────────────────

  // ── Seguimiento select (scoped by segId) ─────────────────────

  // ── Cita Previa input (scoped by tabId + citaId) ─────────────
  const renderCitaInput = (tabId, citaId, field, value, type = 'text', placeholder = '') => {
    const section = `cita_${tabId}_${citaId}`;
    const locked = isFieldLocked(section, field);
    // See renderLockableInput's comment — date fields trigger the
    // save-and-lock check on change too, not only on blur.
    const isDate = type === 'date';
    const handleChange = locked ? undefined : (e) => {
      updateCita(tabId, citaId, field, e.target.value);
      if (!isDate) return;
      const currentValue = e.target.value;
      const initialValue = activeEditingFieldRef.current.initialValue;
      if (currentValue && currentValue !== '' && currentValue !== initialValue) {
        setPendingFieldLock({ section, field, value: currentValue });
        setShowConfirmModal(true);
        activeEditingFieldRef.current = { section: null, field: null, initialValue: null };
      }
    };
    return (
      <CInputGroup size="sm">
        <CFormInput
          type={type}
          size="sm"
          value={value || ''}
          placeholder={placeholder}
          onChange={handleChange}
          onFocus={locked ? undefined : () => handleFieldFocus(section, field, value)}
          onBlur={locked ? undefined : (e) => handleFieldBlur(section, field, e.target.value)}
          onKeyDown={locked ? undefined : (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } }}
          disabled={locked}
          readOnly={locked}
          style={locked ? { backgroundColor: '#e9ecef', color: '#6c757d', pointerEvents: 'none' } : {}}
        />
        {locked
          ? renderLockBtn(section, field)
          : value
            ? <CInputGroupText style={{ backgroundColor: 'transparent', border: 'none' }}>
                <CIcon icon={cilLockUnlocked} className="text-muted" style={{ opacity: 0.4 }} />
              </CInputGroupText>
            : null
        }
      </CInputGroup>
    );
  };

  // ── Cita previa: one block (Citas or Laboratorios) of a sub-tab ─────────
  // Row layout per cita (design):
  //   1. Motivo de la cita · Dr tratante (Citas) / Dr solicitante (Laboratorios)
  //   2. Fecha cita · Status (automatic) · Historial de reagendas
  //   3. "Reagendar" · "Confirmar por WhatsApp" buttons
  //   4. Resolución
  //   5. Incidencia (+ Si tratable / Posible descarte)
  //   6. Observaciones
  // ── Briefing (Plática inicial) — Alta Gesca ─────────────────
  // Status (first rule that applies):
  //   Descartar → Descartada · Confirmar entrada → Entrada confirmada ·
  //   Confirmar → Concluida · No Asistió → No asistió · date passed → Revisar ·
  //   date after Reagendar → Reagendada · date → Programada · no date → Programar
  const briefingStatus = computeBriefingStatus(briefing);

  const renderBriefing = () => {
    const b = briefing;
    const cerrado = !!b.resultado;
    const pill = { borderRadius: 999, fontWeight: 700, fontStyle: 'italic', color: '#fff', minWidth: 110 };
    // done: the chosen (locked) option — keeps its full color
    const btn = (texto, color, onClick, disabled, title, extraStyle, done = false) => (
      <span title={title} style={{ display: 'inline-block' }}>
        <CButton size="sm" color={color} disabled={disabled || briefingBusy} onClick={onClick}
          className={done ? 'is-done' : undefined}
          style={{ ...pill, ...extraStyle }}>
          {texto}
        </CButton>
      </span>
    );
    const sinFecha = !b.fecha;
    const motivoAsistencia = cerrado ? 'El briefing está cerrado'
      : sinFecha ? 'Primero selecciona la fecha del briefing'
      : b.asistencia ? 'La asistencia ya está registrada: usa "Reagendar" para cambiarla' : undefined;

    return (
      <div className="rounded mb-3 p-3" style={{ backgroundColor: '#ddeefa', border: '1px solid #b9d9f0' }}>
        <div className="d-flex align-items-center gap-3 mb-3 flex-wrap">
          <span style={{ color: '#7a72b0', fontSize: '1.2rem' }}>Briefing (Plática Inicial)</span>
          <span className="fw-bold fst-italic" style={{ color: briefingStatus.hex, fontSize: '1.1rem' }}>{briefingStatus.label}</span>
        </div>
        <CRow className="g-3 align-items-start">
          {/* Fecha + No Asistió · Reagendar · Confirmar */}
          <CCol lg={5}>
            <div className="d-flex align-items-center gap-3 mb-3 flex-wrap">
              <CFormLabel className="mb-0" style={{ color: '#7a72b0', fontSize: '1.05rem' }}>Fecha Briefing</CFormLabel>
              <CFormInput type="date" size="sm" style={{ maxWidth: 170, backgroundColor: b.fecha || cerrado ? '#f3f3f3' : undefined }}
                value={b.fecha || ''}
                readOnly={!!b.fecha || cerrado} disabled={cerrado || briefingBusy}
                title={b.fecha ? 'Para cambiar la fecha usa "Reagendar"' : undefined}
                aria-label="Fecha Briefing"
                onChange={(e) => { if (!b.fecha && e.target.value) briefingAccion('fecha', { fecha: e.target.value }); }} />
            </div>
            <div className="d-flex gap-2 flex-wrap">
              {btn(b.asistencia === 'no_asistio' ? 'No asistió ✓' : 'No Asistió', 'danger',
                () => briefingAccion('no_asistio'), !!motivoAsistencia, motivoAsistencia || 'Registrar que no asistió al briefing',
                undefined, b.asistencia === 'no_asistio')}
              {btn('Reagendar', 'warning', () => briefingAccion('reagendar'), cerrado || sinFecha,
                cerrado ? 'El briefing está cerrado' : sinFecha ? 'El briefing no tiene fecha que reagendar' : 'Borra la fecha para seleccionar una nueva')}
              {btn(b.asistencia === 'concluida' ? 'Concluida ✓' : 'Confirmar', 'success',
                () => briefingAccion('concluir'), !!motivoAsistencia, motivoAsistencia || 'Confirmar que el briefing se realizó',
                undefined, b.asistencia === 'concluida')}
            </div>
          </CCol>

          {/* Historial */}
          <CCol lg={4}>
            {b.historial.length === 0 ? (
              <div className="text-muted small">Sin movimientos</div>
            ) : (
              <ul className="list-unstyled mb-0" style={{ fontSize: '0.9rem', lineHeight: 1.5 }}>
                {b.historial.map((h, i) => (
                  <li key={i}>{formatYmdShort(h.fecha)} - {h.evento}{h.usuario ? ` - ${h.usuario}` : ''}</li>
                ))}
              </ul>
            )}
          </CCol>

          {/* Confirmar entrada · Descartar */}
          <CCol lg={3} className="d-flex flex-column align-items-lg-end gap-2">
            {btn('Confirmar entrada', 'success', () => setBriefingConfirm('confirmar_entrada'),
              cerrado || b.asistencia !== 'concluida',
              cerrado ? 'El briefing está cerrado' : b.asistencia !== 'concluida' ? 'Primero confirma que el briefing se realizó' : 'Confirmar la entrada de la candidata',
              { minWidth: 170 })}
            {btn('Descartar', 'danger', () => setBriefingConfirm('descartar'), cerrado,
              cerrado ? 'El briefing está cerrado' : 'Descartar a la candidata en el briefing', { minWidth: 170 })}
          </CCol>
        </CRow>

        {/* Confirm the two closing actions (they can't be undone) */}
        <CModal className="sortges-page" visible={!!briefingConfirm} onClose={() => setBriefingConfirm(null)} alignment="center">
          <CModalHeader>
            <CModalTitle>{briefingConfirm === 'descartar' ? 'Descartar en el briefing' : 'Confirmar entrada'}</CModalTitle>
          </CModalHeader>
          <CModalBody>
            {briefingConfirm === 'descartar'
              ? 'La candidata quedará descartada en el briefing.'
              : 'Se confirmará la entrada de la candidata.'}{' '}
            Después ya no se podrá cambiar el briefing.
          </CModalBody>
          <CModalFooter>
            <CButton color="secondary" variant="outline" onClick={() => setBriefingConfirm(null)}>Cancelar</CButton>
            <CButton color={briefingConfirm === 'descartar' ? 'danger' : 'success'} className="text-white"
              onClick={() => { const a = briefingConfirm; setBriefingConfirm(null); briefingAccion(a); }}>
              {briefingConfirm === 'descartar' ? 'Descartar' : 'Confirmar entrada'}
            </CButton>
          </CModalFooter>
        </CModal>
      </div>
    );
  };

  // ── Iniciales → access to the next sub-tabs ─────────────────
  const inicialesAcceso = getInicialesAcceso(citasPorTab.iniciales || []);
  const renderInicialesAviso = () => (
    inicialesAcceso.reason === 'no_apta' ? (
      <CAlert color="danger" className="d-flex align-items-start gap-3 flex-wrap">
        <CIcon icon={cilWarning} size="xl" className="flex-shrink-0 mt-1" />
        <div className="flex-grow-1">
          <div className="fw-bold mb-1">No se puede continuar con las siguientes secciones</div>
          <div>
            {inicialesAcceso.noAptas.length === 1 ? 'La cita' : 'Las citas'} <strong>{inicialesAcceso.noAptas.join(', ')}</strong>{' '}
            de Iniciales {inicialesAcceso.noAptas.length === 1 ? 'tiene' : 'tienen'} Resolución <strong>No apta</strong>.
            Se sugiere registrar un posible descarte de la candidata.
          </div>
        </div>
        <CButton color="danger" className="text-white align-self-center" onClick={requestIndicarDescarte}>
          Indicar posible descarte
        </CButton>
      </CAlert>
    ) : (
      <CAlert color="warning" className="d-flex align-items-start gap-3">
        <CIcon icon={cilLockLocked} size="xl" className="flex-shrink-0 mt-1" />
        <div>
          <div className="fw-bold mb-1">Sección bloqueada</div>
          <div>
            Para continuar, las {MOTIVOS_CITAS_INICIALES.length} citas de <strong>Iniciales</strong> deben tener
            Resolución <strong>Apta</strong> o <strong>Con reservas</strong>.
            Pendientes: <strong>{inicialesAcceso.pendientes.join(', ')}</strong>.
          </div>
          <CButton size="sm" color="warning" variant="outline" className="mt-2" onClick={() => setCitaPreviaActiveTab('iniciales')}>
            Ir a Iniciales
          </CButton>
        </div>
      </CAlert>
    )
  );

  // ── Tratamientos previos activos → Prepa/Transfer blocked ────
  // A cita of Consultas / Tratamiento previo with Tipo "Tratamiento previo" and
  // its lock (next to Diagnóstico) active keeps Prepa/Transfer closed.
  const tratamientosActivos = (citasPorTab.tratamiento_previo || []).filter(c =>
    (c.tipo || 'cita') !== 'laboratorio' && c.tipo_cita === 'tratamiento_previo' && c.tratamiento_bloqueado);
  const renderTratamientoAviso = () => (
    <CAlert color="warning" className="d-flex align-items-start gap-3">
      <CIcon icon={cilLockLocked} size="xl" className="flex-shrink-0 mt-1" />
      <div>
        <div className="fw-bold mb-1">Prepa/Transfer bloqueado</div>
        <div>
          Hay {tratamientosActivos.length === 1 ? 'un tratamiento previo activo' : `${tratamientosActivos.length} tratamientos previos activos`}{' '}
          (bloqueado{tratamientosActivos.length === 1 ? '' : 's'}):{' '}
          <strong>{tratamientosActivos.map(c => getCitaMotivoLabel(c) || 'Sin motivo').join(', ')}</strong>.
          No se pueden abrir citas de Prepa/Transfer hasta desbloquear todos los tratamientos previos.
        </div>
        <CButton size="sm" color="warning" variant="outline" className="mt-2" onClick={() => setCitaPreviaActiveTab('tratamiento_previo')}>
          Ir a Consultas / Tratamiento previo
        </CButton>
      </div>
    </CAlert>
  );

  // enAll: inside the "All" sub-tab — nothing when the block is empty, no "+" button
  const renderCitaBlock = (tab, tipo, { enAll = false } = {}) => {
    let items = (citasPorTab[tab.id] || []).filter(c => (c.tipo || 'cita') === tipo);
    // Iniciales: only its 3 citas, always in catalog order; citas without one of
    // those motivos (e.g. created empty) are not shown and don't count
    const ordenInicial = (c) => MOTIVOS_CITAS_INICIALES.findIndex(m => m.value === c.motivo);
    if (tab.id === 'iniciales') {
      items = items
        .filter((c, i, all) => ordenInicial(c) >= 0 && all.findIndex(o => o.motivo === c.motivo) === i)   // one per motivo
        .sort((x, y) => ordenInicial(x) - ordenInicial(y));
    }
    // Prepa/Transfer: the Transferencia registers have their own block
    if (tab.id === 'prepa_transfer') items = items.filter(c => c.tipo_cita !== TIPO_CITA_TRANSFERENCIA);
    // Pre Natal → Citas: ordered by week (SDG), following the programmed calendar
    const esPrenatalCitas = tab.id === 'pre_natal' && tipo === 'cita';
    if (esPrenatalCitas) {
      items = [...items].sort((x, y) =>
        (semanaOrden(x.semana_prenatal) ?? 999) - (semanaOrden(y.semana_prenatal) ?? 999) || x.id - y.id);
    }
    const ultimaSemana = esPrenatalCitas ? ultimaSemanaPrenatal(items.map(c => c.semana_prenatal)) : null;
    const tipoInfo = CITA_TIPOS[tipo];
    // A cita of this sub-tab reagendada NO_ACUDIO_LIMIT times blocks new entries here
    const subTabBloqueado = (citasPorTab[tab.id] || []).some(c => (c.no_acudio || []).length >= NO_ACUDIO_LIMIT);
    const motivoOpts = [{ value: '', label: 'Seleccionar...' }, ...getMotivos(tipo, tab.id).map(m => ({ value: m.value, label: m.label }))];
    // Iniciales: its 3 citas are fixed (created on load) → no "+", no delete,
    // Motivo shown as plain text (no select, no lock)
    const esIniciales = tab.id === 'iniciales';
    // Most citas this block accepts (Consultas / Tratamiento previo: 15)
    const maxCitas = tipo === 'cita' ? MAX_CITAS_POR_SUBTAB[tab.id] : undefined;
    const limiteAlcanzado = !!maxCitas && items.length >= maxCitas;
    const conTipoCita = tieneTipoCita(tab.id, tipo);
    // Prepa/Transfer: each cita is a numbered "Preparación", shown in number order
    const esPrepa = esPreparacion(tab.id, tipo);
    if (esPrepa) {
      items = [...items].sort((x, y) => (Number(x.numero_preparacion) || 999) - (Number(y.numero_preparacion) || 999) || x.id - y.id);
    }
    const siguienteNumeroPrepa = esPrepa
      ? Math.max(0, ...items.map(c => Number(c.numero_preparacion) || 0)) + 1
      : null;
    const tipoCitaOpts = [{ value: '', label: 'Seleccionar...' }, ...TIPOS_CITA_TRATAMIENTO_PREVIO];
    const incidencias = getIncidencias(tipo, tab.id);
    const incidenciaOpts = [
      { value: '', label: incidencias.length ? 'Seleccionar...' : 'Opciones por definir' },
      ...incidencias.map(i => ({ value: i.value, label: i.label })),
    ];
    const resolucionOpts = [{ value: '', label: 'Seleccionar...' }, ...getResolucionOptions(tab.id, tipo)];
    const label = (text) => <CFormLabel className="fw-semibold small text-muted">{text}</CFormLabel>;
    // Laboratorios: the doctor is the one who requests the study
    const drLabel = tipo === 'laboratorio' ? 'Dr solicitante' : 'Dr tratante';

    // Row colors per block (design): Citas light blue, Laboratorios grey
    const rowBg = tipo === 'laboratorio' ? '#dcdcdc' : '#bfe3f2';

    // "All" shows only the citas that need attention (STATUS_EN_ALL)
    if (enAll) items = items.filter(c => STATUS_EN_ALL.includes(computeCitaStatus(c).key));
    if (enAll && items.length === 0) return null;
    return (
      <div key={tipo} className="mb-2">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <span className="fw-bold" style={{ color: '#a14567', fontSize: '1.05rem' }}>
            {tipoInfo.label}
            {maxCitas && <span className="ms-2 small fw-normal text-muted">{items.length} / {maxCitas}</span>}
          </span>
          {/* Iniciales: its 3 citas always exist → no "+" */}
          {!esIniciales && !enAll && <CButton
            onClick={() => {
              const preset = esPrepa ? { tipo_cita: TIPO_CITA_PREPARACION, numero_preparacion: siguienteNumeroPrepa }
                // Pre Natal: suggests the next calendar week after the last registered one
                : esPrenatalCitas && sugerirSemanaPrenatal(ultimaSemana) != null
                  ? { semana_prenatal: sugerirSemanaPrenatal(ultimaSemana), motivo: MOTIVO_PRE_NATAL }
                : {};
              // Preparaciones: the first PREPAS_LIBRES are free; the 5th and later need an admin password
              if (esPrepa && items.length >= PREPAS_LIBRES && sinPermisoPrepas) setPrepaPermiso({ tabId: tab.id, tipo, preset });
              else addCita(tab.id, tipo, preset);
            }}
            disabled={subTabBloqueado || limiteAlcanzado}
            style={{ backgroundColor: '#a14567', borderColor: '#a14567', color: '#fff', borderRadius: '50%', width: '28px', height: '28px', padding: 0 }}
            title={subTabBloqueado
              ? `Una cita de esta sección se reagendó ${NO_ACUDIO_LIMIT} veces: solo se puede solicitar el descarte`
              : limiteAlcanzado
                ? `Máximo ${maxCitas} citas en esta sección`
                : `Nuevo ${tipoInfo.singular}`}
          >
            <CIcon icon={cilPlus} />
          </CButton>}
        </div>

        <div>
          {items.length === 0 && (
            <p className="text-muted small mb-0 px-2">
              {tipo === 'cita' ? 'Sin cita previa' : `No hay ${tipoInfo.label.toLowerCase()} registrados.`}
            </p>
          )}

          {items.map((cita) => {
            const status = computeCitaStatus(cita);
            const categoria = getIncidenciaCategoria(cita.incidencia);
            const history = cita.no_acudio || [];
            // Reagendada NO_ACUDIO_LIMIT times → blocked: no new date, only descarte
            const bloqueada = history.length >= NO_ACUDIO_LIMIT;
            // Motivo "Cultivos/Laboratorio" → Motivo fixed and Dr tratante does not apply
            const cultivos = cita.motivo === 'cultivos_laboratorio';
            const abierta = !!citasAbiertas[cita.id];
            const lab = tipo === 'laboratorio' ? getPrenatalLab(cita.motivo) : null;
            const motivoLocked = isFieldLocked(`cita_${tab.id}_${cita.id}`, 'motivo');

            return (
              <div key={cita.id} className="mb-1">
                {/* Header summary — click to open / close the cita.
                    Columns: Motivo (+ lock) · Fecha · Dr · Resolución · Status · delete · chevron */}
                <div className="cita-row"
                  role="button" tabIndex={0} aria-expanded={abierta}
                  onClick={() => toggleCita(cita.id)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleCita(cita.id); } }}
                  title={abierta ? 'Contraer' : 'Expandir'}
                  style={{ backgroundColor: rowBg }}>
                  <div className="cita-row__cell">
                    <span className="cita-row__value cita-row__motivo">
                      {esPrepa
                        ? `Preparación ${cita.numero_preparacion || '?'}${cita.clinica ? ` · ${cita.clinica}` : ''}`
                        : esPrenatalCitas
                          ? prenatalTitulo(cita)
                          : (getCitaMotivoLabel(cita) || 'Sin motivo')}
                    </span>
                    {cita.motivo && !esIniciales && (
                      <CIcon icon={motivoLocked ? cilLockLocked : cilLockUnlocked} className="ms-2 flex-shrink-0"
                        style={{ color: '#222', opacity: motivoLocked ? 1 : 0.7 }} />
                    )}
                  </div>
                  <div className="cita-row__cell">
                    <span className="cita-row__label">Fecha</span>
                    <span className="cita-row__value">{cita.fecha_cita ? formatYmdShort(cita.fecha_cita) : '—'}</span>
                    {cita.fecha_cita && status.reagendada && <CitaR />}
                  </div>
                  <div className="cita-row__cell">
                    <span className="cita-row__label">{tipo === 'laboratorio' ? 'Dr. Solicitante' : 'Dr. Tratante'}</span>
                    <span className="cita-row__value">{cita.dr_tratante || ''}</span>
                  </div>
                  {/* Preparaciones have no Resolución: show their Clínica instead */}
                  <div className="cita-row__cell">
                    <span className="cita-row__label">{esPrepa ? 'Clínica' : 'Resolución'}</span>
                    <span className="cita-row__value">
                      {esPrepa
                        ? (cita.clinica || '—')
                        : (resolucionOpts.find(o => o.value && o.value === cita.resolucion)?.label || '—')}
                    </span>
                  </div>
                  <div className="cita-row__cell">
                    <span className="cita-row__label">Status</span>
                    <span className="cita-row__status" style={{ color: CITA_STATUS_TEXT_COLOR[status.key] || '#6c757d' }}>
                      {status.label}
                    </span>
                  </div>
                  <div className="d-flex align-items-center gap-1 justify-content-end">
                    {/* No delete for the fixed Iniciales citas nor for Preparaciones */}
                    {!esIniciales && !esPrepa && (
                      <CButton size="sm" color="danger" variant="ghost" className="py-0"
                        onClick={(e) => { e.stopPropagation(); deleteCita(tab.id, cita.id); }}
                        onKeyDown={(e) => e.stopPropagation()}
                        title={`Eliminar ${tipoInfo.singular}`}>
                        <CIcon icon={cilTrash} />
                      </CButton>
                    )}
                    <CIcon icon={abierta ? cilChevronTop : cilChevronBottom} style={{ color: '#444' }} />
                  </div>
                </div>

                {abierta && (
                <div className="p-3 bg-white" style={{ border: `2px solid ${rowBg}`, borderTop: 'none' }}>
                  {/* 1. [Tipo de cita] · Motivo de la cita · Dr tratante (Citas) / Dr solicitante (Laboratorios) */}
                  <CRow>
                    {esPrepa ? (
                      <>
                        {/* Prepa/Transfer: Tipo de cita (fixed) · No. de preparación · Dr tratante · Clínica */}
                        <CCol md={3} className="mb-3">
                          {label('Tipo de cita:')}
                          <CFormInput size="sm" value="Preparación" readOnly aria-label="Tipo de cita" style={{ backgroundColor: '#e9ecef' }} />
                        </CCol>
                        <CCol md={2} className="mb-3">
                          {label('No. de preparación:')}
                          <CFormInput type="number" min="1" size="sm" value={cita.numero_preparacion || ''}
                            aria-label="Número de preparación"
                            onChange={(e) => cambiarNumeroPreparacion(tab.id, cita, e.target.value)} />
                          {cita.numero_preparacion && items.some(o => o.id !== cita.id && String(o.numero_preparacion) === String(cita.numero_preparacion)) && (
                            <div className="small mt-1" style={{ color: '#b35c00' }}>Otra preparación ya tiene este número</div>
                          )}
                        </CCol>
                        <CCol md={4} className="mb-3">
                          {label(`${drLabel}:`)}
                          {renderDrTratante(tab.id, cita, drLabel)}
                        </CCol>
                        <CCol md={3} className="mb-3">
                          {label('Clínica:')}
                          {renderClinica(tab.id, cita)}
                        </CCol>
                        {/* Second line, below Tipo de cita: the IP this preparación is for */}
                        <CCol md={5} className="mb-3">
                          {label('IP asignado:')}
                          <div className="d-flex align-items-center gap-2">{renderIpAsignado(tab.id, cita)}</div>
                        </CCol>
                      </>
                    ) : esPrenatalCitas ? (
                      renderPrenatalCampos(tab, cita, items)
                    ) : (<>
                    {conTipoCita && (
                      <CCol md={4} className="mb-3">
                        {label('Tipo de cita:')}
                        {renderCitaSelect(tab.id, cita.id, 'tipo_cita', cita.tipo_cita, tipoCitaOpts)}
                      </CCol>
                    )}
                    <CCol md={conTipoCita ? 4 : 6} className="mb-3">
                      {label('Motivo de la cita:')}
                      {esIniciales ? (
                        <CFormInput size="sm" value={getMotivoLabel(cita.motivo)} readOnly aria-label="Motivo de la cita"
                          style={{ backgroundColor: '#e9ecef' }} />
                      ) : cultivos ? (
                        <CInputGroup size="sm">
                          <CFormSelect size="sm" value={cita.motivo} disabled aria-label="Motivo de la cita"
                            style={{ backgroundColor: '#e9ecef', color: '#6c757d' }}>
                            {motivoOpts.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                          </CFormSelect>
                          <CInputGroupText title="Bloqueado: Cultivos/Laboratorio">
                            <CIcon icon={cilLockLocked} className="text-muted" />
                          </CInputGroupText>
                        </CInputGroup>
                      ) : renderCitaSelect(tab.id, cita.id, 'motivo', cita.motivo, motivoOpts)}
                      {/* "Otro (especificar)" → which one */}
                      {cita.motivo === MOTIVO_OTRO_ESPECIFICAR && (
                        <div className="mt-2">
                          {renderCitaInput(tab.id, cita.id, 'motivo_otro', cita.motivo_otro, 'text', 'Especifica el motivo')}
                        </div>
                      )}
                      {lab && (lab.protocolo || lab.adicionales) && (
                        <div className="small mt-1">
                          {lab.protocolo && <div style={{ color: '#198754' }}><strong>Protocolo:</strong> {lab.protocolo}</div>}
                          {lab.adicionales && <div style={{ color: '#fd7e14' }}><strong>Adicionales (si es necesario):</strong> {lab.adicionales}</div>}
                        </div>
                      )}
                    </CCol>
                    <CCol md={conTipoCita ? 4 : 6} className="mb-3">
                      {label(`${drLabel}:`)}
                      {cultivos ? (
                        <CInputGroup size="sm">
                          <CFormInput size="sm" value="No aplica (Cultivos/Laboratorio)" disabled aria-label={drLabel}
                            style={{ backgroundColor: '#e9ecef', color: '#6c757d' }} />
                          <CInputGroupText title="Bloqueado: Cultivos/Laboratorio">
                            <CIcon icon={cilLockLocked} className="text-muted" />
                          </CInputGroupText>
                        </CInputGroup>
                      ) : renderDrTratante(tab.id, cita, drLabel)}
                    </CCol>
                    </>)}
                  </CRow>

                  {/* 1b. Tipo de cita "Tratamiento previo":
                        Diagnóstico (+ lock) · Tratamiento
                        Inicio del tratamiento · Fin del tratamiento · Recordatorio
                      The lock ONLY blocks the Prepa/Transfer sub-tab (until every
                      tratamiento previo is unlocked).
                      "Bloquear diagnóstico" (button under Diagnóstico) blocks Prepa/Transfer;
                      every field stays editable. Setting Fin del tratamiento turns it off
                      (treatment finished → Prepa/Transfer opens again). */}
                  {conTipoCita && cita.tipo_cita === 'tratamiento_previo' && (() => {
                    const tLocked = !!cita.tratamiento_bloqueado;
                    // The lock can be turned on only with Resolución Apta / Con reservas
                    // and a Fecha cita. (It can always be unlocked.)
                    const faltaParaBloquear = [
                      !['apta', 'con_reservas'].includes(cita.resolucion) && 'Resolución Apta o Con reservas',
                      !cita.fecha_cita && 'Fecha cita',
                    ].filter(Boolean);
                    const puedeBloquear = faltaParaBloquear.length === 0;
                    // needsLock: disabled while the lock is off
                    // All fields stay editable; "Bloquear diagnóstico" only blocks Prepa/Transfer
                    const txt = (field, placeholder) => (
                      <CFormInput size="sm" value={cita[field] || ''} placeholder={placeholder}
                        onChange={(e) => updateCita(tab.id, cita.id, field, e.target.value)} />
                    );
                    const fecha = (field, aria, onChange) => (
                      <CFormInput type="date" size="sm" value={cita[field] || ''} aria-label={aria}
                        onChange={onChange || ((e) => updateCita(tab.id, cita.id, field, e.target.value))} />
                    );
                    return (
                      <div className="rounded p-3 mb-3" style={{ backgroundColor: '#f5f9fc', border: '1px solid #d6e9f5' }}>
                        <CRow>
                          <CCol md={4} className="mb-3">
                            {label('Diagnóstico:')}
                            {txt('diagnostico_texto', 'Diagnóstico')}
                            {/* "Bloquear diagnóstico": while active, Prepa/Transfer can't be opened */}
                            <div className="d-flex align-items-center gap-2 flex-wrap mt-2">
                              <span title={tLocked
                                ? 'Prepa/Transfer bloqueado hasta desbloquear todos los diagnósticos. Clic para desbloquear.'
                                : puedeBloquear
                                  ? 'Bloquea continuar a Prepa/Transfer'
                                  : `Para bloquear falta: ${faltaParaBloquear.join(', ')}`}
                                style={{ display: 'inline-block' }}>
                                <CButton size="sm" color="danger"
                                  className={tLocked ? 'is-done' : undefined}
                                  disabled={!tLocked && !puedeBloquear}
                                  aria-pressed={tLocked}
                                  onClick={() => updateCita(tab.id, cita.id, 'tratamiento_bloqueado', !tLocked)}>
                                  <CIcon icon={tLocked ? cilLockLocked : cilLockUnlocked} className="me-1" />
                                  {tLocked ? 'Diagnóstico bloqueado' : 'Bloquear diagnóstico'}
                                </CButton>
                              </span>
                              {tLocked && <span className="small text-danger">Prepa/Transfer bloqueado · clic para desbloquear</span>}
                            </div>
                            {!tLocked && !puedeBloquear && (
                              <div className="small text-muted mt-1">Para bloquear falta: {faltaParaBloquear.join(', ')}</div>
                            )}
                          </CCol>
                          <CCol md={8} className="mb-3">
                            {label('Tratamiento:')}
                            {txt('tratamiento', 'Tratamiento')}
                          </CCol>
                        </CRow>
                        <CRow>
                          <CCol md={4} className="mb-3 mb-md-0">
                            {label('Inicio del tratamiento:')}
                            {fecha('inicio_tratamiento', 'Inicio del tratamiento')}
                          </CCol>
                          <CCol md={4} className="mb-3 mb-md-0">
                            {label('Fin del tratamiento:')}
                            {/* Setting the end date finishes the treatment → lock off */}
                            {fecha('final', 'Fin del tratamiento', (e) => {
                              const v = e.target.value;
                              if (v) {
                                updateCitaFields(tab.id, cita.id, { final: v, tratamiento_bloqueado: false });
                                showNotification('success', 'Fin del tratamiento definido: candado desactivado, Prepa/Transfer disponible');
                              } else {
                                updateCita(tab.id, cita.id, 'final', '');
                              }
                            })}
                          </CCol>
                          <CCol md={4}>
                            {label('Recordatorio:')}
                            {txt('recordatorio', 'Recordatorio')}
                          </CCol>
                        </CRow>
                      </div>
                    );
                  })()}

                  {/* Pre Natal → Citas: its own body (renderPrenatalCuerpo) instead of sections 2-6 */}
                  {esPrenatalCitas ? renderPrenatalCuerpo(tab, cita) : (<>
                  {/* 2. Fecha cita · Status (automatic) · Historial de reagendas */}
                  <CRow>
                    <CCol md={4} className="mb-3">
                      {label('Fecha cita:')}
                      {bloqueada ? (
                        <CFormInput type="date" size="sm" value={cita.fecha_cita || ''} disabled aria-label="Fecha cita (bloqueada)"
                          title={`Reagendada ${history.length} veces: solo se puede solicitar el descarte`}
                          style={{ backgroundColor: '#e9ecef' }} />
                      ) : renderCitaInput(tab.id, cita.id, 'fecha_cita', cita.fecha_cita, 'date')}
                    </CCol>
                    <CCol md={4} className="mb-3">
                      {label('Status:')}
                      <div className="fw-bold fst-italic" style={{ color: status.hex, fontSize: '1.05rem' }}>{status.label}</div>
                    </CCol>
                    <CCol md={4} className="mb-3">
                      {label('Historial de reagendas:')}
                      {history.length === 0 ? (
                        <div className="text-muted small">Sin reagendas</div>
                      ) : (
                        <ul className="list-unstyled small mb-0">
                          {history.map((h, i) => (
                            <li key={i}>
                              Fecha anterior <strong>{formatYmdShort(h.fecha_cita)}</strong>
                              {h.confirmada !== undefined && <>{' · '}{h.confirmada ? 'Estaba confirmada por WhatsApp' : 'Sin confirmar'}</>}
                              {h.asistencia && <>{' · '}<strong>{h.asistencia === ASISTENCIA.asistio ? 'Realizada' : 'No asistió'}</strong></>}
                              {' · '}Reagendada el <strong>{formatYmdShort(h.remarcada)}</strong>
                            </li>
                          ))}
                        </ul>
                      )}
                    </CCol>
                  </CRow>

                  {/* 3. No Asistió · Reagendar · Realizar · Confirmar por WhatsApp
                      "No Asistió" / "Realizar" = attendance; WhatsApp = confirmation before the cita.
                      Each locks once pressed: only "Reagendar" clears them (and records them in the history) */}
                  <div className="d-flex align-items-center gap-2 flex-wrap mb-3">
                    {bloqueada ? (
                      <div className="d-flex align-items-center gap-2 flex-wrap p-2 rounded"
                        style={{ background: '#fdecea', border: '1px solid #f5c2c7' }} role="alert">
                        <CIcon icon={cilLockLocked} className="text-danger" />
                        <span className="small text-danger fw-semibold">
                          Reagendada {history.length} veces: ya no se puede dar entrada, solo descartar
                        </span>
                        <CButton size="sm" color="danger" className="text-white" onClick={requestIndicarDescarte}>
                          Solicitar descarte
                        </CButton>
                      </div>
                    ) : (
                      <>
                        {renderAsistenciaBtn(tab.id, cita, ASISTENCIA.no_asistio)}
                        {/* Reagendar: yellow */}
                        <CButton
                          size="sm" color="warning" variant="outline"
                          onClick={() => handleNoAcudioClick(tab.id, cita)}
                          disabled={!cita.fecha_cita}
                          title={!cita.fecha_cita
                            ? 'La cita no tiene fecha que reagendar'
                            : history.length + 1 >= NO_ACUDIO_LIMIT
                              ? `Será la reagenda ${NO_ACUDIO_LIMIT}: la cita quedará bloqueada`
                              : 'Borra la fecha actual para seleccionar una nueva'}
                        >
                          <CIcon icon={cilLoopCircular} className="me-1" />
                          Reagendar{history.length ? ` (${history.length})` : ''}
                        </CButton>
                        {renderAsistenciaBtn(tab.id, cita, ASISTENCIA.asistio)}
                        {isCitaConfirmada(cita) ? (
                          <span title='Bloqueado: para cambiarlo usa "Reagendar"' style={{ display: 'inline-block' }}>
                            <CButton size="sm" color="success" className="text-white is-done" disabled style={{ pointerEvents: 'none' }}>
                              <CIcon icon={cilLockLocked} className="me-1" />
                              Cita confirmada por WhatsApp
                            </CButton>
                          </span>
                        ) : (
                          <span title={!cita.fecha_cita ? 'Primero selecciona la fecha de la cita' : 'Marcar la cita como confirmada por WhatsApp'}
                            style={{ display: 'inline-block' }}>
                            <CButton
                              size="sm" color="success" variant="outline"
                              disabled={!cita.fecha_cita}
                              onClick={() => updateCita(tab.id, cita.id, 'status', CITA_CONFIRMADA)}
                            >
                              <CIcon icon={cilCheckAlt} className="me-1" />
                              Confirmar por WhatsApp
                            </CButton>
                          </span>
                        )}
                      </>
                    )}
                  </div>
                  {/* Why "Realizar" is disabled */}
                  {!bloqueada && !cita.asistencia && cita.fecha_cita && faltaParaRealizar(tab.id, cita).length > 0 && (
                    <div className="small mb-3 d-flex align-items-center gap-1" style={{ color: '#b35c00', marginTop: '-0.5rem' }} role="note">
                      <CIcon icon={cilWarning} size="sm" />
                      Para marcar la cita como <strong className="mx-1">Realizada</strong> selecciona{' '}
                      {faltaParaRealizar(tab.id, cita).join(' e ')}.
                    </div>
                  )}

                  {/* 4-6. Resolución, Incidencia, Observaciones — not used in Preparaciones */}
                  {!esPrepa && (<>
                  {/* 4. Resolución */}
                  <CRow>
                    <CCol md={6} className="mb-3">
                      {label('Resolución:')}
                      {renderCitaSelect(tab.id, cita.id, 'resolucion', cita.resolucion, resolucionOpts)}
                    </CCol>
                  </CRow>

                  {/* 5. Incidencia (+ category) */}
                  <CRow>
                    <CCol md={6} className="mb-3">
                      {label('Incidencia:')}
                      {renderCitaSelect(tab.id, cita.id, 'incidencia', cita.incidencia, incidenciaOpts)}
                    </CCol>
                    <CCol md={6} className="mb-3 d-flex align-items-end">
                      {categoria && <CBadge color={categoria.color} className="px-3 py-2">{categoria.label}</CBadge>}
                    </CCol>
                  </CRow>

                  {/* 6. Observaciones */}
                  <CRow>
                    <CCol md={12}>
                      {label('Observaciones:')}
                      <CFormTextarea
                        rows={3}
                        size="sm"
                        value={cita.observaciones || ''}
                        placeholder="Observaciones"
                        onChange={(e) => updateCita(tab.id, cita.id, 'observaciones', e.target.value)}
                      />
                    </CCol>
                  </CRow>
                  </>)}

                  </>)}

                  {/* 7. Prepa/Transfer: Citas de control + Transferencia of this preparación */}
                  {esPrepa && renderPreparacionControles(tab.id, cita)}
                </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // ── Cita Previa → "All": every cita of every section ────────
  // Only the citas with status Confirmada, Programada, Revisar, Posible descarte or
  // Alerta incidencia (STATUS_EN_ALL), grouped by section, with the same collapsible
  // rows as each section (collapsed until clicked). No "+" here.
  const renderTodasCitas = () => {
    const secciones = CITA_PREVIA_TABS.map(tab => {
      const bloques = [
        renderCitaBlock(tab, 'cita', { enAll: true }),
        // Transferencias have no cita status (their state is the pruebas) → not listed here
        tab.id === 'prepa_transfer' || SIN_LABORATORIOS.includes(tab.id) ? null : renderCitaBlock(tab, 'laboratorio', { enAll: true }),
      ].filter(Boolean);
      return bloques.length ? (
        <div key={tab.id} className="mb-4">
          <div className="fw-bold mb-2 pb-1" style={{ color: '#a14567', fontSize: '1.15rem', borderBottom: '2px solid #a14567' }}>
            {tab.label}
          </div>
          {bloques}
        </div>
      ) : null;
    }).filter(Boolean);
    return secciones.length ? secciones : (
      <p className="text-muted small mb-0 px-2">
        No hay citas Confirmadas, Programadas, por Revisar, en Posible descarte ni con Alerta de incidencia.
      </p>
    );
  };

  // ── Pre Natal → Citas ────────────────────────────────────────
  // Tipo de cita: a calendar week (cita.sdg) → Motivo "Pre Natal"; or "Abrir Cita
  // Previa" (tipo_cita) → Motivo Especialidad Médica / Análisis Clínicos, with its
  // Especialidad list, Incidencia previa and the treatment fields.
  // Events of a cita (right column of Pre Natal citas): the backend fills the user when missing
  const conEvento = (cita, evento) => [
    ...(cita.historial || []), { fecha: todayYmd(), evento, usuario: usuarioActual?.username || '' },
  ];
  const prenatalTitulo = (cita) => {
    if (cita.semana_prenatal) return semanaLabel(cita.semana_prenatal);
    if (cita.tipo_cita === TIPO_CITA_ABRIR_PREVIA) {
      const motivo = MOTIVOS_ABRIR_PREVIA.find(m => m.value === cita.motivo)?.label;
      const esp = cita.especialidad === ESPECIALIDAD_OTRO ? cita.motivo_otro : getEspecialidadLabel(cita.motivo, cita.especialidad);
      return ['Cita Previa', motivo, esp].filter(Boolean).join(' · ');
    }
    return 'Sin tipo de cita';
  };
  const prenatalLbl = (text, color = '#7a72b0') => (
    <CFormLabel className="fw-semibold small mb-1" style={{ color }}>{text}</CFormLabel>
  );
  const ROJO_PN = '#d64545';

  // Top: Tipo de Cita · Motivo de Cita · Dr. Tratante (+ Especialidad / Incidencia previa)
  const renderPrenatalCampos = (tab, cita, items) => {
    const lbl = prenatalLbl;
    const actual = cita.semana_prenatal || '';
    const abrir = !actual && cita.tipo_cita === TIPO_CITA_ABRIR_PREVIA;
    // Selectable: off-calendar weeks after the latest value registered before this one, then the next calendar entry
    const otras = items.filter(c => c.id !== cita.id && c.semana_prenatal).map(c => c.semana_prenatal);
    const ordActual = semanaOrden(actual);
    const anterior = ultimaSemanaPrenatal(ordActual != null ? otras.filter(v => semanaOrden(v) <= ordActual) : otras);
    const permitidas = semanasPermitidas(anterior);
    const registradas = new Set(otras);
    const valores = [...new Set([
      ...CALENDARIO_PRENATAL.map(e => e.key), ...permitidas, ...registradas, ...(actual ? [actual] : []),
    ])].sort((x, y) => semanaOrden(x) - semanaOrden(y));
    const ordMin = permitidas.length ? semanaOrden(permitidas[0]) : Infinity;
    const opcionSemana = (v) => {
      const disponible = permitidas.includes(v) || v === actual;
      const estado = v === actual ? '' : registradas.has(v) ? ' — ✓ registrada'
        : disponible ? ' — disponible' : semanaOrden(v) < ordMin ? ' — pasada' : ' — pendiente';
      return (
        <option key={v} value={v} disabled={!disponible}
          style={disponible ? { fontWeight: 600 } : { color: registradas.has(v) ? '#2e7d32' : '#9e9e9e' }}>
          {semanaLabel(v)}{estado}
        </option>
      );
    };
    const cambiarTipo = (v) => {
      if (v === 'abrir') updateCitaFields(tab.id, cita.id, { tipo_cita: TIPO_CITA_ABRIR_PREVIA, semana_prenatal: '', motivo: '', especialidad: '', motivo_otro: '' });
      else if (v) updateCitaFields(tab.id, cita.id, { semana_prenatal: v, tipo_cita: '', motivo: MOTIVO_PRE_NATAL, especialidad: '', motivo_otro: '' });
      else updateCitaFields(tab.id, cita.id, { semana_prenatal: '', tipo_cita: '', motivo: '', especialidad: '', motivo_otro: '' });
    };
    const especialidades = ESPECIALIDADES[cita.motivo] || null;

    return (
      <>
        {/* One row: Tipo de Cita · Motivo de Cita · Especialidad · Dr. Tratante */}
        <CCol md={3} className="mb-3">
          {lbl('Tipo de Cita')}
          <CFormSelect size="sm" aria-label="Tipo de cita" value={actual || (abrir ? 'abrir' : '')}
            onChange={(e) => cambiarTipo(e.target.value)}>
            <option value="">Seleccionar...</option>
            <option value="abrir" style={{ fontWeight: 600 }}>Abrir Cita Previa</option>
            {valores.map(opcionSemana)}
          </CFormSelect>
        </CCol>
        <CCol md={3} className="mb-3">
          {lbl('Motivo de Cita')}
          {actual ? (
            <CFormInput size="sm" value="Pre Natal" readOnly aria-label="Motivo de cita" style={{ backgroundColor: '#e9ecef' }} />
          ) : (
            <CFormSelect size="sm" aria-label="Motivo de cita" value={abrir ? (cita.motivo || '') : ''} disabled={!abrir}
              title={!abrir ? 'Primero selecciona el Tipo de cita' : undefined}
              onChange={(e) => updateCitaFields(tab.id, cita.id, { motivo: e.target.value, especialidad: '', motivo_otro: '' })}>
              <option value="">Seleccionar...</option>
              {MOTIVOS_ABRIR_PREVIA.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
            </CFormSelect>
          )}
        </CCol>
        <CCol md={3} className="mb-3">
          {lbl('Especialidad', '#a14567')}
          {/* Enabled with Especialidad Médica / Análisis Clínicos; not used for the calendar weeks (Pre Natal) */}
          <CFormSelect size="sm" aria-label="Especialidad" value={abrir ? (cita.especialidad || '') : ''}
            disabled={!abrir || !especialidades}
            title={actual ? 'No aplica para citas Pre Natal' : !especialidades ? 'Primero selecciona el Motivo de cita' : undefined}
            onChange={(e) => updateCitaFields(tab.id, cita.id, { especialidad: e.target.value, motivo_otro: '' })}>
            <option value="">{actual ? 'No aplica' : 'Seleccionar...'}</option>
            {(abrir ? especialidades || [] : []).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </CFormSelect>
          {abrir && cita.especialidad === ESPECIALIDAD_OTRO && (
            <CFormInput size="sm" className="mt-2" placeholder="Especificar especialidad"
              value={cita.motivo_otro || ''} aria-label="Otra especialidad"
              onChange={(e) => updateCita(tab.id, cita.id, 'motivo_otro', e.target.value)} />
          )}
        </CCol>
        <CCol md={3} className="mb-3">
          {lbl('Dr. Tratante')}
          {renderDrTratante(tab.id, cita, 'Dr. Tratante')}
        </CCol>

        {/* Especialidad Médica / Análisis Clínicos: Incidencia previa (below Motivo · Especialidad · Dr.) */}
        {abrir && especialidades && (
          <CCol md={{ span: 9, offset: 3 }} className="mb-3">
            {lbl('Incidencia Previa', ROJO_PN)}
            <CFormTextarea rows={4} size="sm" value={cita.incidencia_previa || ''} placeholder="Incidencia previa"
              onChange={(e) => updateCita(tab.id, cita.id, 'incidencia_previa', e.target.value)} />
          </CCol>
        )}
      </>
    );
  };

  // Nota Médica / Reporte Cita PDFs — the file icon uploads (Cloudinary, signed raw upload; opened through the backend)
  const CITA_DOCS = [
    { key: 'nota_medica',  field: 'nota_medica_url',  label: 'Nota Médica' },
    { key: 'reporte_cita', field: 'reporte_cita_url', label: 'Reporte Cita' },
  ];
  const [citaDocUploading, setCitaDocUploading] = useState({});   // { `${citaId}_${key}`: progress }
  const uploadCitaDoc = async (tabId, cita, doc, file) => {
    if (!checkPdf(file)) return;
    const k = `${cita.id}_${doc.key}`;
    try {
      setCitaDocUploading(prev => ({ ...prev, [k]: 0 }));
      const sigRes = await api.get('/api/upload/cita-doc-signature', {
        params: { citaId: cita.id, doc: doc.key }, withCredentials: true,
      });
      const { timestamp, signature, publicId, assetFolder, cloudName, apiKey } = sigRes.data;
      const fd = new FormData();
      fd.append('file', file);
      fd.append('api_key', apiKey);
      fd.append('timestamp', timestamp);
      fd.append('signature', signature);
      fd.append('public_id', publicId);
      fd.append('asset_folder', assetFolder);
      fd.append('overwrite', 'true');
      const secureUrl = await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', `https://api.cloudinary.com/v1_1/${cloudName}/raw/upload`);
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) setCitaDocUploading(prev => ({ ...prev, [k]: Math.round(e.loaded * 100 / e.total) }));
        };
        xhr.onload = () => (xhr.status === 200 ? resolve(JSON.parse(xhr.responseText).secure_url) : reject(new Error('Upload failed')));
        xhr.onerror = () => reject(new Error('Upload failed'));
        xhr.send(fd);
      });
      updateCitaFields(tabId, cita.id, { [doc.field]: secureUrl, historial: conEvento(cita, `${doc.label} subida`) });
      showNotification('success', `PDF "${file.name}" subido`);
    } catch (err) {
      console.error('Error uploading cita PDF:', err);
      showNotification('danger', err.response?.status === 404 && !err.response?.data?.message
        ? 'El servidor todavía no tiene esta subida: hay que reiniciar el backend'
        : err.response?.data?.message || 'Error al subir el PDF');
    } finally {
      setCitaDocUploading(prev => { const n = { ...prev }; delete n[k]; return n; });
    }
  };
  const verCitaDoc = async (cita, doc) => {
    const title = `${doc.label} — ${prenatalTitulo(cita)}`;
    setPdfPreview({ title, loading: true, url: null, error: '' });
    try {
      const res = await api.get('/api/upload/cita-doc-stream', {
        params: { citaId: cita.id, doc: doc.key }, responseType: 'blob', withCredentials: true,
      });
      setPdfPreview({ title, loading: false, url: URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' })), error: '' });
    } catch (err) {
      setPdfPreview({ title, loading: false, url: null, error: err.response ? `No se pudo abrir el PDF (error ${err.response.status})` : 'No se pudo conectar con el servidor' });
    }
  };

  // Body (first image): Fecha de Cita + [Confirmar WhatsApp] [Reagendar] [Concluir Cita] ·
  // Entrega de Reporte · Resolución · Nota Médica / Reporte Cita · Observaciones | history.
  // Then, for "Abrir Cita Previa" only, the treatment (second image).
  const renderPrenatalCuerpo = (tab, cita) => {
    const lbl = prenatalLbl;
    const history = cita.no_acudio || [];
    const bloqueada = history.length >= NO_ACUDIO_LIMIT;
    const confirmada = isCitaConfirmada(cita);
    const concluida = cita.asistencia === ASISTENCIA.asistio;
    const sinFecha = !cita.fecha_cita;
    const abrir = !cita.semana_prenatal && cita.tipo_cita === TIPO_CITA_ABRIR_PREVIA && !!ESPECIALIDADES[cita.motivo];
    const resol = RESOLUCION_OPTIONS_PRENATAL.find(o => o.value === cita.resolucion);
    const setFecha = (v) => {
      updateCitaFields(tab.id, cita.id, {
        fecha_cita: v, ...(v ? { historial: conEvento(cita, `Cita agendada para ${formatYmdShort(v)}`) } : {}),
      });
      if (v) generarSeguimientosPsico(cita.semana_prenatal);   // Programada → its Seguimiento psicológico citas
    };
    return (
      <>
        <CRow>
          <CCol lg={8}>
            {/* Fecha de Cita + buttons */}
            <div className="d-flex align-items-center gap-2 flex-wrap mb-3">
              <span style={{ minWidth: 150 }}>{lbl('Fecha de Cita')}</span>
              <CFormInput type="date" size="sm" value={cita.fecha_cita || ''} aria-label="Fecha de cita"
                style={{ maxWidth: 160, backgroundColor: cita.fecha_cita ? '#f3f3f3' : undefined }}
                readOnly={!!cita.fecha_cita} disabled={bloqueada}
                title={cita.fecha_cita ? 'Para cambiar la fecha usa "Reagendar"' : undefined}
                onChange={(e) => { if (!cita.fecha_cita && e.target.value) setFecha(e.target.value); }} />
              {pillBtn('Confirmar WhatsApp', PREPA_COLORS.whatsapp, {
                onClick: () => updateCitaFields(tab.id, cita.id, { status: CITA_CONFIRMADA, historial: conEvento(cita, 'Confirmada por WhatsApp') }),
                disabled: sinFecha || confirmada || bloqueada, done: confirmada,
                title: confirmada ? 'Bloqueado: para cambiarlo usa "Reagendar"' : sinFecha ? 'Primero selecciona la fecha' : undefined,
              })}
              {pillBtn(`Reagendar${history.length ? ` (${history.length})` : ''}`, PREPA_COLORS.reagendar, {
                onClick: () => handleNoAcudioClick(tab.id, cita), disabled: sinFecha || bloqueada,
                title: bloqueada ? `Reagendada ${NO_ACUDIO_LIMIT} veces: solo se puede solicitar el descarte`
                  : sinFecha ? 'No hay fecha que reagendar' : 'Borra la fecha para seleccionar una nueva',
              })}
              {pillBtn('Concluir Cita', '#2b3a8c', {
                onClick: () => updateCitaFields(tab.id, cita.id, { asistencia: ASISTENCIA.asistio, historial: conEvento(cita, 'Cita concluida') }),
                disabled: sinFecha || concluida || !cita.resolucion || bloqueada, done: concluida,
                title: concluida ? 'Bloqueado: para cambiarlo usa "Reagendar"' : sinFecha ? 'Primero selecciona la fecha'
                  : !cita.resolucion ? 'Primero selecciona la Resolución' : undefined,
              })}
            </div>
            {bloqueada && (
              <div className="d-flex align-items-center gap-2 flex-wrap p-2 rounded mb-3"
                style={{ background: '#fdecea', border: '1px solid #f5c2c7' }} role="alert">
                <CIcon icon={cilLockLocked} className="text-danger" />
                <span className="small text-danger fw-semibold">Reagendada {history.length} veces: solo se puede solicitar el descarte</span>
                <CButton size="sm" color="danger" onClick={requestIndicarDescarte}>Solicitar descarte</CButton>
              </div>
            )}
            {/* Entrega de Reporte · Resolución */}
            <div className="d-flex align-items-center gap-2 flex-wrap mb-3">
              <span style={{ minWidth: 150 }}>{lbl('Entrega de Reporte:')}</span>
              <CFormInput type="date" size="sm" value={cita.entrega_resultados || ''} aria-label="Entrega de reporte" style={{ maxWidth: 160 }}
                onChange={(e) => updateCita(tab.id, cita.id, 'entrega_resultados', e.target.value)} />
              <span className="ms-lg-3">{lbl('Resolución :')}</span>
              <CFormSelect size="sm" aria-label="Resolución" value={cita.resolucion || ''} style={{ maxWidth: 230, color: resol?.alerta ? ROJO_PN : undefined }}
                onChange={(e) => updateCitaFields(tab.id, cita.id, {
                  resolucion: e.target.value,
                  ...(e.target.value ? { historial: conEvento(cita, `Resolución: ${RESOLUCION_OPTIONS_PRENATAL.find(o => o.value === e.target.value)?.label}`) } : {}),
                })}>
                <option value="">Seleccionar...</option>
                {RESOLUCION_OPTIONS_PRENATAL.map(o => (
                  <option key={o.value} value={o.value} style={{ color: o.alerta ? ROJO_PN : '#222' }}>{o.label}</option>
                ))}
              </CFormSelect>
            </div>
          </CCol>
          {/* Nota Médica / Reporte Cita: icon uploads (red once uploaded), "Ver" opens it */}
          <CCol lg={4} className="mb-3">
            {CITA_DOCS.map(doc => {
              const url = cita[doc.field];
              const k = `${cita.id}_${doc.key}`;
              const subiendo = citaDocUploading[k] !== undefined;
              return (
                <div key={doc.key} className="d-flex align-items-center gap-2 mb-2">
                  <span style={{ minWidth: 110 }}>{lbl(doc.label)}</span>
                  <label className="mb-0 p-1" style={{ cursor: subiendo ? 'wait' : 'pointer', color: url ? '#d32f2f' : '#222' }}
                    title={subiendo ? `Subiendo… ${citaDocUploading[k]}%` : url ? `Reemplazar ${doc.label}` : `Subir ${doc.label}`}>
                    <CIcon icon={cilFile} size="xl" />
                    <input type="file" accept="application/pdf" hidden disabled={subiendo}
                      onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; uploadCitaDoc(tab.id, cita, doc, f); }} />
                  </label>
                  {/* Pre Natal (calendar week) only: cloud icon, action still to be defined */}
                  {cita.semana_prenatal && (
                    <span className="p-1" title="Próximamente" aria-hidden="true" style={{ color: '#bbb', cursor: 'not-allowed' }}>
                      <CIcon icon={cilCloudUpload} size="xl" />
                    </span>
                  )}
                  {url && (
                    <CButton size="sm" color="link" className="p-0 small" onClick={() => verCitaDoc(cita, doc)}
                      style={{ '--link-hover-color': '#9a1b1b' }}>Ver</CButton>
                  )}
                  {subiendo && <span className="small text-muted">{citaDocUploading[k]}%</span>}
                </div>
              );
            })}
          </CCol>
        </CRow>

        {/* Observaciones | history */}
        <CRow className="mb-3">
          <CCol md={7}>
            {lbl('Observaciones:')}
            <CFormTextarea rows={4} size="sm" value={cita.observaciones || ''} placeholder="Observaciones"
              onChange={(e) => updateCita(tab.id, cita.id, 'observaciones', e.target.value)} />
          </CCol>
          <CCol md={5} style={{ borderLeft: '1px solid #8fa3d1' }}>
            {(cita.historial || []).length === 0 ? (
              <div className="small text-muted mt-4">Sin movimientos</div>
            ) : (
              <ul className="list-unstyled small mb-0 mt-2 text-end">
                {cita.historial.map((h, i) => (
                  <li key={i} className="mb-1">
                    {formatYmdShort(h.fecha)} - {h.evento}{h.usuario ? ` - ${h.usuario}` : ''}
                  </li>
                ))}
              </ul>
            )}
          </CCol>
        </CRow>

        {/* Especialidad Médica / Análisis Clínicos only: treatment (second image) */}
        {abrir && (
          <div className="pt-2" style={{ borderTop: '1px solid #eee' }}>
            <div className="d-flex align-items-center gap-2 mb-2">
              <span style={{ minWidth: 190 }}>{lbl('Tratamiento', ROJO_PN)}</span>
              <CFormInput size="sm" value={cita.tratamiento || ''} placeholder="Tratamiento"
                onChange={(e) => updateCita(tab.id, cita.id, 'tratamiento', e.target.value)} />
            </div>
            <div className="d-flex align-items-center gap-2 flex-wrap mb-2">
              <span style={{ minWidth: 190 }}>{lbl('Inicio del Tratamiento', ROJO_PN)}</span>
              <CFormInput type="date" size="sm" value={cita.inicio_tratamiento || ''} aria-label="Inicio del tratamiento" style={{ maxWidth: 160 }}
                onChange={(e) => updateCita(tab.id, cita.id, 'inicio_tratamiento', e.target.value)} />
              <span className="ms-lg-3">{lbl('Final del Tratamiento', ROJO_PN)}</span>
              <CFormInput type="date" size="sm" value={cita.final || ''} aria-label="Final del tratamiento" style={{ maxWidth: 160 }}
                onChange={(e) => updateCita(tab.id, cita.id, 'final', e.target.value)} />
            </div>
            <div className="d-flex align-items-center gap-2 flex-wrap mb-2">
              <span style={{ minWidth: 190 }}>{lbl('Recordatorio', ROJO_PN)}</span>
              <CFormInput size="sm" value={cita.recordatorio || ''} placeholder="Recordatorio" style={{ maxWidth: 260 }}
                onChange={(e) => updateCita(tab.id, cita.id, 'recordatorio', e.target.value)} />
            </div>
          </div>
        )}
      </>
    );
  };

  // ── "No Asistió" / "Realizar" (attendance) ──────────────────
  // Needs a Fecha cita. Once one is pressed both lock (the chosen one shown
  // filled); "Reagendar" clears it and keeps it in the history.
  // "Realizar" also needs Resolución and Incidencia (Incidencia only where the
  // sub-tab has incidencia options). Returns the missing field names.
  // Preparaciones have neither field, so nothing is required there.
  const faltaParaRealizar = (tabId, cita) => esPreparacion(tabId, cita.tipo || 'cita') ? [] : [
    !cita.resolucion && 'Resolución',
    !cita.incidencia && getIncidencias(cita.tipo || 'cita', tabId).length > 0 && 'Incidencia',
  ].filter(Boolean);

  const renderAsistenciaBtn = (tabId, cita, valor) => {
    const esAsistio = valor === ASISTENCIA.asistio;
    const falta = esAsistio ? faltaParaRealizar(tabId, cita) : [];
    const texto = esAsistio ? 'Realizar' : 'No Asistió';
    const color = esAsistio ? 'primary' : 'danger';   // Realizar blue · No Asistió red
    const elegido = cita.asistencia === valor;
    if (cita.asistencia) {
      return (
        <span title='Bloqueado: para cambiarlo usa "Reagendar"' style={{ display: 'inline-block' }}>
          <CButton size="sm" color={color} variant={elegido ? undefined : 'outline'} disabled
            className={elegido ? 'text-white is-done' : undefined}
            style={{ pointerEvents: 'none' }}>
            {elegido && <CIcon icon={cilLockLocked} className="me-1" />}
            {elegido ? (esAsistio ? 'Realizada' : 'No asistió') : texto}
          </CButton>
        </span>
      );
    }
    return (
      <span title={!cita.fecha_cita ? 'Primero selecciona la fecha de la cita'
        : falta.length ? `Para marcarla como realizada falta: ${falta.join(' e ')}`
        : esAsistio ? 'Marcar la cita como realizada' : 'Registrar que la gestante no asistió a la cita'}
        style={{ display: 'inline-block' }}>
        <CButton size="sm" color={color} variant="outline" disabled={!cita.fecha_cita || falta.length > 0}
          onClick={() => updateCita(tabId, cita.id, 'asistencia', valor)}>
          {texto}
        </CButton>
      </span>
    );
  };

  // ── Cita Previa select (scoped by tabId + citaId) ────────────
  const renderCitaSelect = (tabId, citaId, field, value, options) => {
    const section = `cita_${tabId}_${citaId}`;
    const locked = isFieldLocked(section, field);
    const handleChange = locked ? undefined : (e) => {
      updateCita(tabId, citaId, field, e.target.value);
      const cv = e.target.value;
      const init = activeEditingFieldRef.current.initialValue;
      if (cv && cv !== '' && cv !== init) {
        setPendingFieldLock({ section, field, value: cv });
        setShowConfirmModal(true);
        activeEditingFieldRef.current = { section: null, field: null, initialValue: null };
      }
    };
    return (
      <CInputGroup size="sm">
        <CFormSelect
          size="sm"
          value={value || ''}
          onChange={handleChange}
          onFocus={locked ? undefined : () => handleFieldFocus(section, field, value)}
          onBlur={locked ? undefined : (e) => handleFieldBlur(section, field, e.target.value)}
          disabled={locked}
          style={locked ? { backgroundColor: '#e9ecef', color: '#6c757d', pointerEvents: 'none' } : {}}
        >
          {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </CFormSelect>
        {locked
          ? renderLockBtn(section, field)
          : value
            ? <CInputGroupText style={{ backgroundColor: 'transparent', border: 'none' }}>
                <CIcon icon={cilLockUnlocked} className="text-muted" style={{ opacity: 0.4 }} />
              </CInputGroupText>
            : null
        }
      </CInputGroup>
    );
  };

  // ── Prepa/Transfer → Clínica: list + "Otro (Especificar)" (free text) ──
  // Saved as the clinic's name in `clinica`; a name not in the list shows as Otro + its text box.
  const renderClinica = (tabId, cita) => {
    const value = cita.clinica || '';
    const enLista = CLINICAS_PREPA.includes(value);
    const otro = !enLista && (value !== '' || !!clinicaOtro[cita.id]);
    return (
      <>
        <CFormSelect size="sm" aria-label="Clínica"
          value={enLista ? value : otro ? DR_OTRO : ''}
          onChange={(e) => {
            const v = e.target.value;
            if (v === DR_OTRO) {
              setClinicaOtro(prev => ({ ...prev, [cita.id]: true }));
              if (enLista) updateCita(tabId, cita.id, 'clinica', '');
              return;
            }
            setClinicaOtro(prev => ({ ...prev, [cita.id]: false }));
            updateCita(tabId, cita.id, 'clinica', v);
          }}>
          <option value="">Seleccionar...</option>
          {CLINICAS_PREPA.map(c => <option key={c} value={c}>{c}</option>)}
          <option value={DR_OTRO}>Otro (Especificar)</option>
        </CFormSelect>
        {otro && (
          <CFormInput size="sm" className="mt-1" placeholder="Especifica la clínica" value={value}
            onChange={(e) => updateCita(tabId, cita.id, 'clinica', e.target.value)} />
        )}
      </>
    );
  };

  // ── Prepa/Transfer → Citas de control (up to 10) + Transferencia ──
  // Layout (design): "Abrir Cita de Control (+)", one row per cita de control
  //   Cita de Control N · Obs · Fecha · [Confirmar WhatsApp] [Reagendar] [Completada] · status
  // then the Transferencia:
  //   Transferencia · Fecha · [Confirmar WhatsApp] / [Reagendar] [Confirmar Transfer] [Anular Transfer]
  // Each date is set once; "Reagendar" clears it (and the WhatsApp / Completada state) for a new one.
  const PREPA_COLORS = { whatsapp: '#1e9e6a', reagendar: '#f08c3a', completada: '#2b3a8c', label: '#1f2f5c', sep: '#a14567' };
  const pillBtn = (texto, color, { onClick, disabled, done, title, solid } = {}) => (
    <span title={title} style={{ display: 'inline-block' }}>
      <CButton size="sm" disabled={disabled} onClick={onClick}
        className={`prepa-pill${done ? ' is-done' : ''}${solid ? ' is-solid' : ''}`}
        style={{
          '--pill-color': color,
          borderRadius: 999, fontWeight: 700, fontSize: '0.75rem', padding: '0.15rem 0.6rem',
          border: `1.5px solid ${color}`,
          backgroundColor: done || solid ? color : '#fff', color: done || solid ? '#fff' : color,
          ...(done ? { pointerEvents: 'none' } : {}),
        }}>
        {done && <CIcon icon={cilLockLocked} size="sm" className="me-1" />}
        {texto}
      </CButton>
    </span>
  );

  // ── Prepa/Transfer → Transferencias block ───────────────────
  // One register per confirmed transfer ("Confirmar Transfer" of a preparación), up to 7.
  // Header: Transferencia N · Fecha · Dr · Clínica · status. Body: Fecha (from the
  // preparación), Dr tratante, Clínica and the 5 pruebas, each row:
  //   label · Fecha · [Confirmar WhatsApp] [Reagendar] [Completada] · RESULTADO [a] [b]
  //   · [Enviar a ACO] [Finalizar sin ACO] [Enviar Descarte] · PDF (ver / subir)
  const renderTransferenciasBlock = (tab, { enAll = false } = {}) => {
    const transfers = (citasPorTab[tab.id] || [])
      .filter(c => c.tipo_cita === TIPO_CITA_TRANSFERENCIA)
      .sort((x, y) => (Number(numeroTransferencia(tab.id, x)) || 999) - (Number(numeroTransferencia(tab.id, y)) || 999) || x.id - y.id);
    if (enAll && transfers.length === 0) return null;
    const rowBg = '#e3dcf3';
    const transferLbl = { color: '#7a72b0', fontWeight: 700 };
    return (
      <div key="transferencias" className="mb-2">
        <div className="d-flex align-items-center mb-2">
          <span className="fw-bold" style={{ color: '#a14567', fontSize: '1.05rem' }}>
            Transferencias
            <span className="ms-2 small fw-normal text-muted">{transfers.length} / {MAX_CITAS_POR_SUBTAB.prepa_transfer}</span>
          </span>
        </div>
        {transfers.length === 0 && (
          <p className="text-muted small mb-0 px-2">Se abren al pulsar "Confirmar Transfer" en una preparación.</p>
        )}
        {transfers.map(cita => {
          const abierta = !!citasAbiertas[cita.id];
          const pruebas = parsePruebas(cita.pruebas);
          const st = computeTransferRegistroStatus(pruebas);
          // Last prueba with a result, and that result (Positivo, Negativo, Confirma, Ausente…)
          const ultimaPrueba = [...PRUEBAS_TRANSFER].reverse().find(pr => pruebas[pr.key]?.resultado);
          const ultimoResultado = ultimaPrueba && ultimaPrueba.resultados.find(r => r.value === pruebas[ultimaPrueba.key].resultado);
          const accionHecha = PRUEBAS_TRANSFER.some(pr => pruebas[pr.key]?.accion);
          return (
            <div key={cita.id} className="mb-1">
              <div className="cita-row" role="button" tabIndex={0} aria-expanded={abierta}
                onClick={() => toggleCita(cita.id)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleCita(cita.id); } }}
                title={abierta ? 'Contraer' : 'Expandir'} style={{ backgroundColor: rowBg }}>
                <div className="cita-row__cell">
                  <span className="cita-row__value cita-row__motivo">Transferencia {numeroTransferencia(tab.id, cita)}</span>
                </div>
                <div className="cita-row__cell">
                  <span className="cita-row__label">Fecha</span>
                  <span className="cita-row__value">{cita.fecha_cita ? formatYmdShort(cita.fecha_cita) : '—'}</span>
                </div>
                <div className="cita-row__cell">
                  <span className="cita-row__label">Dr. Tratante</span>
                  <span className="cita-row__value">{cita.dr_tratante || ''}</span>
                </div>
                <div className="cita-row__cell">
                  <span className="cita-row__label">Clínica</span>
                  <span className="cita-row__value">{cita.clinica || ''}</span>
                </div>
                {/* Last prueba with a result (or "No realizado"); the ACO / descarte action below it */}
                <div className="cita-row__cell">
                  <span className="cita-row__label">Prueba</span>
                  {ultimaPrueba ? (
                    <span className="cita-row__status" style={{ color: ultimoResultado?.color || '#6c757d' }}>
                      {ultimaPrueba.label.replace('Fecha ', '')} · {ultimoResultado?.label || ''}
                    </span>
                  ) : (
                    <span className="cita-row__status" style={{ color: '#6c757d' }}>No realizado</span>
                  )}
                  {accionHecha && <span className="small fw-bold" style={{ color: st.color }}>{st.label}</span>}
                </div>
                <div className="d-flex align-items-center gap-1 justify-content-end">
                  <CIcon icon={abierta ? cilChevronTop : cilChevronBottom} style={{ color: '#444' }} />
                </div>
              </div>

              {abierta && (
                <div className="p-3 bg-white" style={{ border: `2px solid ${rowBg}`, borderTop: 'none' }}>
                  <CRow>
                    {/* Left: Transferencia N + date · IP asignado · the two videos */}
                    <CCol md={5} className="mb-3">
                      <div className="d-flex align-items-center gap-3 mb-2">
                        <span style={{ color: '#7a72b0', fontWeight: 700, fontSize: '1.05rem' }}>
                          Transferencia {numeroTransferencia(tab.id, cita)}
                        </span>
                        <CFormInput type="date" size="sm" value={cita.fecha_cita || ''} readOnly aria-label="Fecha de transferencia"
                          title="Fecha indicada en la preparación" style={{ maxWidth: 150, backgroundColor: '#e9ecef' }} />
                      </div>
                      <div className="d-flex align-items-center gap-2 mb-2 flex-wrap">
                        <span style={transferLbl}>IP Asignado</span>
                        {renderIpAsignado(tab.id, cita)}
                      </div>
                      {TRANSFER_VIDEOS.map(v => {
                        const url = cita[v.field];
                        const k = `${cita.id}_${v.key}`;
                        const subiendo = videoUploading[k] !== undefined;
                        return (
                          <div key={v.key} className="d-flex align-items-center gap-1 mb-1">
                            <span style={transferLbl} className="me-1">{v.label}</span>
                            {/* One icon: no video → upload; with a video (red) → opens it (replace from the viewer) */}
                            {url ? (
                              <CButton size="sm" color="link" className="p-1"
                                onClick={() => setVideoPreview({ title: `${v.label} — Transferencia ${numeroTransferencia(tab.id, cita)}`, url, tabId: tab.id, cita, video: v })}
                                title="Ver video" aria-label={`Ver ${v.label}`}
                                style={{ color: '#d32f2f', '--link-hover-color': '#9a1b1b' }}>
                                <CIcon icon={cilVideo} size="lg" />
                              </CButton>
                            ) : (
                              <label className="mb-0 p-1" style={{ cursor: subiendo ? 'wait' : 'pointer', color: '#444' }}
                                title={subiendo ? `Subiendo… ${videoUploading[k]}%` : 'Subir video'}>
                                <CIcon icon={cilVideo} size="lg" />
                                <input type="file" accept="video/*" hidden disabled={subiendo}
                                  onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; uploadTransferVideo(tab.id, cita, v, f); }} />
                              </label>
                            )}
                            {subiendo && <span className="small text-muted">{videoUploading[k]}%</span>}
                          </div>
                        );
                      })}
                    </CCol>
                    <CCol md={4} className="mb-3">
                      <span style={transferLbl}>Dr. Realizante</span>
                      <div className="mt-1">{renderDrTratante(tab.id, cita, 'Dr. Realizante')}</div>
                    </CCol>
                    <CCol md={3} className="mb-3">
                      <span style={transferLbl}>Clínica:</span>
                      <div className="mt-1">{renderClinica(tab.id, cita)}</div>
                    </CCol>
                  </CRow>

                  <div style={{ borderTop: `1px solid ${PREPA_COLORS.sep}` }}>
                    {/* Each prueba opens when the previous one is positive; a negative
                        result ends the sequence (the following ones are not shown) */}
                    {(() => {
                      const filas = [];
                      for (let i = 0; i < PRUEBAS_TRANSFER.length; i++) {
                        const prev = i > 0 ? pruebas[PRUEBAS_TRANSFER[i - 1].key] : null;
                        if (prev && esResultadoNegativo(prev.resultado)) break;
                        const bloqueada = !!prev && !esResultadoPositivo(prev.resultado);
                        filas.push(renderPruebaRow(tab.id, cita, PRUEBAS_TRANSFER[i], pruebas[PRUEBAS_TRANSFER[i].key], {
                          bloqueada, anterior: i > 0 ? PRUEBAS_TRANSFER[i - 1].label.replace('Fecha ', '') : '',
                        }));
                      }
                      return filas;
                    })()}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  // bloqueada: the previous prueba has no positive result yet (whole row disabled)
  const renderPruebaRow = (tabId, cita, prueba, p, { bloqueada = false, anterior = '' } = {}) => {
    const sinFecha = !p.fecha || bloqueada;
    const msgBloqueada = `Se habilita cuando ${anterior} sea positivo`;
    const negativo = esResultadoNegativo(p.resultado);
    const k = `${cita.id}_${prueba.key}`;
    const subiendo = pruebaUploading[k] !== undefined;
    const lock = 'Bloqueado: ya registrado';
    return (
      <div key={prueba.key} className="d-flex align-items-center gap-2 flex-wrap py-2"
        style={{ borderBottom: `1px solid ${PREPA_COLORS.sep}`, ...(bloqueada ? { opacity: 0.55 } : {}) }}
        title={bloqueada ? msgBloqueada : undefined}>
        <span style={{ color: '#7a72b0', fontWeight: 600, minWidth: 175 }}>
          {bloqueada && <CIcon icon={cilLockLocked} size="sm" className="me-1" />}
          {prueba.label}
        </span>
        <CFormInput type="date" size="sm" value={p.fecha || ''} aria-label={prueba.label}
          style={{ maxWidth: 150, backgroundColor: p.fecha || bloqueada ? '#f3f3f3' : undefined }}
          disabled={bloqueada}
          readOnly={!!p.fecha} title={bloqueada ? msgBloqueada : p.fecha ? 'Para cambiar la fecha usa "Reagendar"' : undefined}
          onChange={(e) => { if (!p.fecha && e.target.value) updatePrueba(tabId, cita, prueba.key, { fecha: e.target.value }); }} />
        {p.fecha && p.historial.length > 0 && <CitaR />}
        {pillBtn('Confirmar WhatsApp', PREPA_COLORS.whatsapp, {
          onClick: () => updatePrueba(tabId, cita, prueba.key, { whatsapp: true }),
          disabled: sinFecha || p.whatsapp, done: p.whatsapp,
          title: p.whatsapp ? 'Bloqueado: para cambiarlo usa "Reagendar"' : sinFecha ? 'Primero selecciona la fecha' : undefined,
        })}
        {pillBtn('Reagendar', PREPA_COLORS.reagendar, {
          onClick: () => reagendarPrueba(tabId, cita, prueba.key), disabled: sinFecha || p.completada,
          title: p.completada ? 'La prueba ya está completada' : sinFecha ? 'No hay fecha que reagendar' : 'Borra la fecha para seleccionar una nueva',
        })}
        {pillBtn('Completada', PREPA_COLORS.completada, {
          onClick: () => updatePrueba(tabId, cita, prueba.key, { completada: true }),
          disabled: sinFecha || p.completada, done: p.completada,
          title: p.completada ? lock : sinFecha ? 'Primero selecciona la fecha' : undefined,
        })}

        <span className="ms-2 fw-bold" style={{ color: '#7a72b0', letterSpacing: '0.03em' }}>RESULTADO</span>
        {prueba.resultados.map(r => {
          const elegido = p.resultado === r.value;
          return (
            <span key={r.value} title={bloqueada ? msgBloqueada : !p.completada ? 'Primero marca la prueba como Completada'
              : elegido ? 'Resultado seleccionado' : p.resultado ? `Cambiar el resultado a ${r.label}` : undefined}
              style={{ display: 'inline-block' }}>
              <CButton size="sm" disabled={bloqueada || !p.completada || elegido}
                className={`prueba-chip${elegido ? ' is-done' : ''}`}
                onClick={() => (p.resultado
                  ? setResultadoCambio({ tabId, cita, prueba, valor: r })
                  : updatePrueba(tabId, cita, prueba.key, { resultado: r.value }))}
                style={{
                  borderRadius: 6, fontWeight: 700, fontSize: '0.75rem', padding: '0.15rem 0.4rem',
                  width: 84, textAlign: 'center',   // same width for every result option
                  backgroundColor: r.color, borderColor: r.color, color: '#fff',
                  ...(elegido ? { boxShadow: `0 0 0 2px #fff, 0 0 0 3px ${r.color}` } : {}),
                }}>
                {r.label}
              </CButton>
            </span>
          );
        })}

        <div className="d-flex gap-2 flex-wrap ms-2">
          {ACCIONES_PRUEBA.map(a => pillBtn(a.label, a.color, {
            onClick: () => {
              updatePrueba(tabId, cita, prueba.key, { accion: a.value });
              if (a.value === 'descarte') requestIndicarDescarte();   // same flow as "Indicar posible descarte"
            },
            // Only a negative result opens them (positive → the next prueba instead)
            disabled: !negativo || !!p.accion, done: p.accion === a.value,
            title: p.accion ? lock
              : !p.resultado ? 'Se habilita con un resultado negativo'
              : !negativo ? 'Resultado positivo: continúa con la siguiente prueba' : undefined,
          }))}
        </div>

        {/* File icon: uploads the result PDF (red once uploaded; uploading again replaces it).
            "Ver" opens it. The cloud icon is reserved for an action not defined yet. */}
        <div className="d-flex align-items-center gap-1 ms-auto">
          <label className="mb-0 p-1"
            style={{ cursor: bloqueada ? 'not-allowed' : subiendo ? 'wait' : 'pointer', color: p.pdf_url ? '#d32f2f' : '#444' }}
            title={bloqueada ? msgBloqueada : subiendo ? `Subiendo… ${pruebaUploading[k]}%` : p.pdf_url ? 'Reemplazar PDF' : 'Subir PDF'}>
            <CIcon icon={cilFile} size="lg" />
            <input type="file" accept="application/pdf" hidden disabled={subiendo || bloqueada}
              onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; uploadPruebaPdf(tabId, cita, prueba.key, f); }} />
          </label>
          {p.pdf_url && (
            <CButton size="sm" color="link" className="p-0 small" onClick={() => verPruebaPdf(cita, prueba)}
              aria-label={`Ver PDF ${prueba.label}`} style={{ '--link-hover-color': '#9a1b1b' }}>
              Ver
            </CButton>
          )}
          <span className="p-1" title="Próximamente" aria-hidden="true" style={{ color: '#bbb', cursor: 'not-allowed' }}>
            <CIcon icon={cilCloudUpload} size="lg" />
          </span>
          {subiendo && <span className="small text-muted">{pruebaUploading[k]}%</span>}
        </div>
      </div>
    );
  };

  const renderPreparacionControles = (tabId, cita) => {
    const controles = controlesPorCita[cita.id] || [];
    const lleno = controles.length >= MAX_CITAS_CONTROL;
    const t = parseTransferencia(cita.transferencia);
    const tSt = computeTransferStatus(t);
    const tCerrada = !!t.estado;
    const sep = { borderBottom: `1px solid ${PREPA_COLORS.sep}` };
    // Reagendas are shared: at most MAX_REAGENDAS_CONTROL among all the citas de control of this preparación
    const totalReagendas = controles.reduce((n, c) => n + (c.no_acudio || []).length, 0);
    const sinReagendas = totalReagendas >= MAX_REAGENDAS_CONTROL;
    // History (right column): per cita de control, its reagendadas (past dates) then its current agendada
    const historialControles = [...controles]
      .sort((x, y) => x.numero - y.numero)
      .flatMap(c => [
        ...(c.no_acudio || []).map(h => ({
          numero: c.numero, reagendada: true, fecha: h.fecha_cita, remarcada: h.remarcada,
          confirmada: h.confirmada, asistencia: h.asistencia,
        })),
        ...(c.fecha ? [{
          numero: c.numero, reagendada: false, fecha: c.fecha,
          confirmada: c.status === 'confirmado', completada: c.asistencia === 'asistio',
        }] : []),
      ]);
    const fechaInput = (value, onSet, disabled, aria) => (
      <CFormInput type="date" size="sm" value={value || ''} aria-label={aria}
        style={{ maxWidth: 160, backgroundColor: value || disabled ? '#f3f3f3' : undefined }}
        readOnly={!!value} disabled={disabled}
        title={value ? 'Para cambiar la fecha usa "Reagendar"' : undefined}
        onChange={(e) => { if (!value && e.target.value) onSet(e.target.value); }} />
    );

    return (
      <div className="mt-4 pt-3" style={{ borderTop: `2px solid ${PREPA_COLORS.sep}` }}>
        {/* Citas de control */}
        <div className="d-flex justify-content-between align-items-center mb-2">
          <span className="fw-bold" style={{ color: PREPA_COLORS.label }}>
            Citas de control de preparación
            <span className="ms-2 small fw-normal text-muted">{controles.length} / {MAX_CITAS_CONTROL}</span>
          </span>
          <span title={lleno ? `Máximo ${MAX_CITAS_CONTROL} citas de control por preparación` : undefined}>
            <CButton size="sm" disabled={lleno} onClick={() => addCitaControl(cita.id)}
              className="prepa-add-control d-flex align-items-center gap-2">
              Abrir Cita de Control
              <span className="prepa-add-control__plus d-inline-flex align-items-center justify-content-center rounded-circle"
                style={{ width: 22, height: 22, borderWidth: 1.5, borderStyle: 'solid' }}>
                <CIcon icon={cilPlus} size="sm" />
              </span>
            </CButton>
          </span>
        </div>
        <CRow className="g-3">
        {/* Left: the citas de control */}
        <CCol lg={7}>
        <div style={{ borderTop: `1px solid ${PREPA_COLORS.sep}` }}>
          {controles.length === 0 && (
            <div className="text-muted small py-2" style={sep}>Sin citas de control.</div>
          )}
          {controles.map(ctrl => {
            const st = computeCitaStatus({ fecha_cita: ctrl.fecha, status: ctrl.status, asistencia: ctrl.asistencia, no_acudio: ctrl.no_acudio });
            const label = st.key === 'asistio' ? 'Completada' : st.label;
            const sinFecha = !ctrl.fecha;
            const confirmada = ctrl.status === 'confirmado';
            const completada = ctrl.asistencia === 'asistio';
            return (
              <div key={ctrl.id} className="py-2" style={sep}>
                <div className="d-flex align-items-center gap-2 mb-2">
                  <span className="fw-bold" style={{ color: PREPA_COLORS.label, fontSize: '1.02rem' }}>
                    Cita de Control {ctrl.numero}
                  </span>
                  {ctrl.fecha && (ctrl.no_acudio || []).length > 0 && <CitaR />}
                  <span className="ms-auto small fw-bold fst-italic" style={{ color: CITA_STATUS_TEXT_COLOR[st.key] || '#6c757d' }}>
                    {label}
                  </span>
                </div>
                <div className="d-flex align-items-center gap-2 flex-wrap mb-2">
                  {fechaInput(ctrl.fecha, (v) => updateControl(cita.id, ctrl.id, { fecha: v }), false, `Fecha cita de control ${ctrl.numero}`)}
                  <CFormInput size="sm" placeholder="Obs.:" value={ctrl.observaciones} aria-label={`Observaciones cita de control ${ctrl.numero}`}
                    style={{ flex: '1 1 160px', borderRadius: 8 }}
                    onChange={(e) => updateControl(cita.id, ctrl.id, { observaciones: e.target.value })} />
                </div>
                <div className="d-flex gap-2 flex-wrap">
                  {pillBtn('Confirmar WhatsApp', PREPA_COLORS.whatsapp, {
                    onClick: () => updateControl(cita.id, ctrl.id, { status: 'confirmado' }),
                    disabled: sinFecha || confirmada, done: confirmada,
                    title: confirmada ? 'Bloqueado: para cambiarlo usa "Reagendar"' : sinFecha ? 'Primero selecciona la fecha' : undefined,
                  })}
                  {pillBtn('Reagendar', PREPA_COLORS.reagendar, {
                    onClick: () => reagendarControl(cita.id, ctrl), disabled: sinFecha || sinReagendas,
                    title: sinReagendas
                      ? `Ya se usaron las ${MAX_REAGENDAS_CONTROL} reagendas de las citas de control`
                      : sinFecha ? 'No hay fecha que reagendar' : 'Borra la fecha para seleccionar una nueva',
                  })}
                  {pillBtn('Completada', PREPA_COLORS.completada, {
                    onClick: () => updateControl(cita.id, ctrl.id, { asistencia: 'asistio' }),
                    disabled: sinFecha || completada, done: completada,
                    title: completada ? 'Bloqueado: para cambiarlo usa "Reagendar"' : sinFecha ? 'Primero selecciona la fecha' : undefined,
                  })}
                </div>
              </div>
            );
          })}
        </div>
        </CCol>

        {/* Right: history of agendadas / reagendadas */}
        <CCol lg={5}>
          <div className="h-100 p-2" style={{ backgroundColor: '#f7f5fb', borderRadius: 6 }}>
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="fw-semibold small" style={{ color: PREPA_COLORS.label }}>Historial</span>
              <span className={`small ${sinReagendas ? 'text-danger fw-semibold' : 'text-muted'}`}>
                Reagendas: {totalReagendas} / {MAX_REAGENDAS_CONTROL}
              </span>
            </div>
            {historialControles.length === 0 ? (
              <div className="small text-muted">Sin citas agendadas.</div>
            ) : (
              <ul className="list-unstyled small mb-0">
                {historialControles.map((h, i) => (
                  <li key={i} className="py-1" style={{ borderBottom: '1px solid #e4e0ee' }}>
                    <strong>Cita de Control {h.numero}</strong>{' · '}
                    {h.reagendada ? (
                      <>
                        <span style={{ color: CITA_STATUS_TEXT_COLOR.reagendada }}>Reagendada</span>
                        {' · '}Fecha anterior <strong>{formatYmdShort(h.fecha) || '—'}</strong>
                        {h.confirmada ? ' · Estaba confirmada por WhatsApp' : ''}
                        {h.asistencia === 'asistio' ? ' · Estaba completada' : ''}
                        {' · '}el <strong>{formatYmdShort(h.remarcada) || '—'}</strong>
                      </>
                    ) : (
                      <>
                        <span style={{ color: CITA_STATUS_TEXT_COLOR.programada }}>Agendada</span>
                        {' para '}<strong>{formatYmdShort(h.fecha)}</strong>
                        {h.confirmada ? ' · Confirmada por WhatsApp' : ''}
                        {h.completada ? ' · Completada' : ''}
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </CCol>
        </CRow>

        {/* Transferencia */}
        <div className="mt-3">
          <div className="d-flex align-items-center gap-3 flex-wrap mb-2">
            <span style={{ color: '#7a72b0', fontSize: '1.1rem', fontWeight: 600, minWidth: 140 }}>Transferencia</span>
            {fechaInput(t.fecha, (v) => updateTransfer(tabId, cita, { fecha: v }), tCerrada, 'Fecha de transferencia')}
            {t.fecha && t.historial.length > 0 && <CitaR />}
            {pillBtn('Confirmar WhatsApp', PREPA_COLORS.whatsapp, {
              onClick: () => updateTransfer(tabId, cita, { whatsapp: true }),
              disabled: !t.fecha || t.whatsapp || tCerrada, done: t.whatsapp,
              title: t.whatsapp ? 'Bloqueado: para cambiarlo usa "Reagendar"' : !t.fecha ? 'Primero selecciona la fecha' : undefined,
            })}
            <span className="ms-auto small fw-bold fst-italic" style={{ color: tSt.color }}>{tSt.label}</span>
          </div>
          <div className="d-flex gap-2 flex-wrap">
            {pillBtn('Reagendar', PREPA_COLORS.reagendar, {
              onClick: () => reagendarTransfer(tabId, cita), disabled: !t.fecha || tCerrada,
              title: tCerrada ? 'La transferencia está cerrada' : !t.fecha ? 'No hay fecha que reagendar' : 'Borra la fecha para seleccionar una nueva',
            })}
            {pillBtn('Confirmar Transfer', PREPA_COLORS.whatsapp, {
              onClick: () => setTransferConfirm({ tabId, citaId: cita.id, accion: 'confirmar' }),
              disabled: !t.fecha || tCerrada, done: t.estado === 'confirmada',
              title: t.estado === 'confirmada' ? 'Transferencia confirmada' : tCerrada ? 'La transferencia está cerrada' : !t.fecha ? 'Primero selecciona la fecha' : undefined,
            })}
            {pillBtn('Anular Transfer', '#d32f2f', {
              onClick: () => setTransferConfirm({ tabId, citaId: cita.id, accion: 'anular' }),
              disabled: tCerrada, done: t.estado === 'anulada', solid: true,
              title: t.estado === 'anulada' ? 'Transferencia anulada' : tCerrada ? 'La transferencia está cerrada' : undefined,
            })}
            {/* Confirmed transfer without its register (e.g. confirmed before registers existed) */}
            {t.estado === 'confirmada' && !(citasPorTab[tabId] || []).some(c =>
              c.tipo_cita === TIPO_CITA_TRANSFERENCIA && String(c.preparacion_id) === String(cita.id)) && (
              <CButton size="sm" color="link" className="p-0 ms-2" onClick={() => abrirTransferencia(tabId, cita)}>
                Abrir Transferencia
              </CButton>
            )}
          </div>
          {t.historial.length > 0 && (
            <ul className="list-unstyled small mb-0 mt-2 text-muted">
              {t.historial.map((h, i) => (
                <li key={i}>
                  Fecha anterior <strong>{formatYmdShort(h.fecha_anterior)}</strong>
                  {' · '}{h.whatsapp ? 'Estaba confirmada por WhatsApp' : 'Sin confirmar'}
                  {' · '}Reagendada el <strong>{formatYmdShort(h.remarcada)}</strong>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    );
  };

  // ── Dr tratante: list of doctors + "Otro" (free text) ─────────
  // Saved as the doctor's name in dr_tratante. A name that is not in the
  // list (typed with "Otro", or saved before) shows as "Otro" + its text box.
  // Choosing a doctor asks to lock the field like the other selects; "Otro"
  // only opens the text box, which locks when its name is typed.
  const renderDrTratante = (tabId, cita, ariaLabel = 'Dr tratante') => {
    const field = 'dr_tratante';
    const section = `cita_${tabId}_${cita.id}`;
    const value = cita.dr_tratante || '';
    const locked = isFieldLocked(section, field);
    if (locked) return renderCitaInput(tabId, cita.id, field, value, 'text', 'Nombre del médico');
    const { doctores, otroLabel, alias } = getDrConfig(tabId);
    const valorLista = alias[value] || value;   // an older name of a listed doctor
    const enLista = doctores.includes(valorLista);
    const otro = !enLista && (value !== '' || !!drOtro[cita.id]);
    const handleChange = (e) => {
      const v = e.target.value;
      if (v === DR_OTRO) {
        setDrOtro(prev => ({ ...prev, [cita.id]: true }));
        if (enLista) updateCita(tabId, cita.id, field, '');
        return;
      }
      setDrOtro(prev => ({ ...prev, [cita.id]: false }));
      updateCita(tabId, cita.id, field, v);
      if (v && v !== activeEditingFieldRef.current.initialValue) {
        setPendingFieldLock({ section, field, value: v });
        setShowConfirmModal(true);
        activeEditingFieldRef.current = { section: null, field: null, initialValue: null };
      }
    };
    return (
      <>
        <CFormSelect
          size="sm" value={enLista ? valorLista : otro ? DR_OTRO : ''} onChange={handleChange}
          onFocus={() => handleFieldFocus(section, field, value)}
          aria-label={ariaLabel}
        >
          <option value="">Seleccionar...</option>
          {doctores.map(d => <option key={d} value={d}>{d}</option>)}
          <option value={DR_OTRO}>{otroLabel}</option>
        </CFormSelect>
        {otro && (
          <div className="mt-1">
            {renderCitaInput(tabId, cita.id, field, value, 'text', otroLabel === 'Otro' ? 'Nombre del médico' : 'Especifica el médico')}
          </div>
        )}
      </>
    );
  };

  // "Diagnóstico" isn't free text — it's a simple locked/unlocked toggle.
  // Persisted as the cita's `diagnostico` field ('true'/'false') via updateCita.

  // ── Lockable checkbox ────────────────────────────────────────
  // For checkboxes: lock fires immediately on check, not on blur
  const renderLockableCheck = (section, field, checked, onChange, label) => {
    const locked = isFieldLocked(section, field);
    return (
      <div className="d-flex align-items-center gap-2">
        <CFormCheck
          id={`${section}_${field}`}
          label={label}
          checked={!!checked}
          disabled={locked}
          onChange={(e) => {
            if (locked) return;
            onChange(e);
            // Only lock when checking ON (not unchecking)
            if (e.target.checked) {
              setPendingFieldLock({ section, field, value: 'checked' });
              setShowConfirmModal(true);
            }
          }}
        />
        {locked && (
          <CButton
            color="warning" variant="outline" size="sm"
            onClick={() => requestUnlock(section, field)}
            title="Editar campo"
            style={{ padding: '1px 6px', fontSize: '0.75rem' }}
          >
            <CIcon icon={cilLockLocked} />
          </CButton>
        )}
      </div>
    );
  };

  // ── Saving only what changed (two people can edit the same register) ──
  // baselineRef holds the values as last loaded/saved from the server. Saves
  // send only the fields that differ from it, plus their original values
  // (_original); the backend refuses (409) if someone else changed one of
  // those fields in the meantime, instead of overwriting their work.
  const ALTA_DERIVED = ['edad'];   // computed on screen, not a DB column

  const sameValue = (a, b) => normForCompare(a) === normForCompare(b);

  const diffFields = (current, baseline, skip = []) => {
    const changes = {}; const original = {};
    Object.keys(current).forEach(k => {
      if (skip.includes(k)) return;
      if (!sameValue(current[k], baseline?.[k])) {
        changes[k] = current[k];
        original[k] = baseline?.[k] ?? '';
      }
    });
    return { changes, original };
  };

  // Lock changes since the last load/save → { 'section.field': true|false }
  const lockPatchFrom = (locks) => {
    const base = baselineRef.current.locks || {};
    const patch = {};
    Object.keys(locks).forEach(k => { if (locks[k] && !base[k]) patch[k] = true; });
    Object.keys(base).forEach(k => { if (base[k] && !locks[k]) patch[k] = false; });
    return patch;
  };

  const handleSaveConflict = (err) => {
    if (err?.response?.status !== 409) return false;
    const fields = (err.response.data?.fields || []).join(', ');
    showNotification('warning',
      `${err.response.data?.message || 'Otro usuario modificó este registro.'}${fields ? ` (Campos: ${fields})` : ''}`);
    fetchCandidate();
    return true;
  };

  // Tab 1 + Tab 2 — only changed fields (+ lock changes)
  const saveAltaGesca = async (locksOverride) => {
    const current = { ...registroInicial, ...datosSalud };
    const { changes, original } = diffFields(current, baselineRef.current.alta || {}, ALTA_DERIVED);
    const locks = locksOverride || lockedFields;
    const patch = lockPatchFrom(locks);
    if (!Object.keys(changes).length && !Object.keys(patch).length) return null;
    const res = await api.put(`/api/sort-ges/${id}/alta-gesca`, {
      ...changes,
      _original: original,
      locked_fields_patch: patch,
    }, { withCredentials: true });
    baselineRef.current.alta = { ...(baselineRef.current.alta || {}), ...changes };
    baselineRef.current.locks = Object.fromEntries(Object.entries(locks).filter(([, v]) => v));
    return res;
  };

  // Checklist — only changed fields
  const saveChecklist = async () => {
    const current = checklistPayload(documentos, consentimientos);
    const { changes, original } = diffFields(current, baselineRef.current.checklist || {});
    if (!Object.keys(changes).length) return null;
    const res = await api.put(`/api/sort-ges/${id}/checklist`, { ...changes, _original: original }, { withCredentials: true });
    baselineRef.current.checklist = { ...(baselineRef.current.checklist || {}), ...changes };
    return res;
  };

  // ── Payment scheme (Listado de pagos), linked by CURP ─────────────────────
  // Is there already a scheme for the typed CURP? (created here or in Listado de pagos)
  useEffect(() => {
    const curp = normalizeCurp(registroInicial.curp);
    if (!isValidCurp(curp)) { setPaymentScheme(null); setPaymentSchemeChecking(false); return undefined; }
    setPaymentSchemeChecking(true);
    const t = setTimeout(async () => {
      try {
        const res = await api.get(`/api/payments-gest/curp-lookup/${curp}`, { withCredentials: true });
        setPaymentScheme(res.data?.scheme || null);
      } catch {
        setPaymentScheme(null);
      } finally {
        setPaymentSchemeChecking(false);
      }
    }, 400);
    return () => clearTimeout(t);
  }, [registroInicial.curp]);

  // Why "Generar esquema" can't run yet (null = ready)
  const schemeBlockReason = !registroInicial.curp
    ? 'Captura la CURP para generar el esquema'
    : !isValidCurp(registroInicial.curp)
      ? `La CURP debe tener entre ${CURP_MIN_LENGTH} y ${CURP_MAX_LENGTH} letras o números`
      : !registroInicial.nombre_completo
        ? 'Captura el nombre completo'
        : !registroInicial.esquema_ofrecido
          ? 'Selecciona el esquema ofrecido'
          : null;

  const confirmGeneratePaymentScheme = async () => {
    setShowSchemeConfirm(false);
    try {
      setGeneratingScheme(true);
      // The backend builds the scheme from SAVED data → save Alta Gesca first
      await saveAltaGesca();
      const res = await api.post(`/api/sort-ges/${id}/payment-scheme`, {}, { withCredentials: true });
      setPaymentScheme({ id: res.data.id, gesca: res.data.gesca });
      showNotification('success', res.data.created
        ? 'Esquema de pagos generado. Ya aparece en Esquemas de pagos.'
        : 'Ya existía un esquema de pagos con esta CURP; quedó vinculado.');
    } catch (err) {
      console.error('Error generating payment scheme:', err);
      showNotification('danger', err.response?.data?.message || 'Error al generar el esquema de pagos');
    } finally {
      setGeneratingScheme(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      await Promise.all([
        saveAltaGesca(),
        saveChecklist(),
      ]);
      // A photo taken/selected but not yet saved with "Guardar foto" is saved here too
      if (fotoFile) {
        const fotoOk = await uploadCandidateFoto(true);
        if (!fotoOk) {
          showNotification('warning', 'Datos guardados, pero la foto no se pudo guardar. Intenta de nuevo con "Guardar foto".');
          return; // photo kept on screen for retry
        }
      }
      showNotification('success', 'Datos guardados correctamente');
    } catch (err) {
      if (handleSaveConflict(err)) return;
      console.error('Error saving:', err);
      showNotification('danger', 'Error al guardar los datos');
    } finally {
      setSaving(false);
    }
  };

  // ─────────────────────────────────────────────────────────────
  // Status helpers
  // ─────────────────────────────────────────────────────────────
  const getStatusBadge = (status) => {
    const map = {
      iniciales:  { label: 'Iniciales',  color: 'info'      },
      en_proceso: { label: 'En Proceso', color: 'warning'   },
      aprobado:   { label: 'Aprobado',   color: 'success'   },
      rechazado:  { label: 'Rechazado',  color: 'danger'    },
    };
    return map[status] || { label: status, color: 'secondary' };
  };

  const getIMCBadgeColor = (clasificacion) => {
    const map = {
      'Bajo peso': 'warning', 'Peso normal': 'success',
      'Riesgo de sobrepeso': 'info', 'Sobrepeso': 'warning', 'Obesidad': 'danger',
    };
    return map[clasificacion] || 'secondary';
  };

  const getDocumentosStatus = () => {
    const docs = [documentos.certificado_nacimiento, documentos.curp, documentos.comprobante_domicilio, documentos.poliza_seguro, documentos.ine, documentos.rfc];
    const n = docs.filter(Boolean).length;
    if (n === 0) return { label: 'Sin dts', color: 'secondary' };
    if (n === docs.length) return { label: 'Completado', color: 'success' };
    return { label: 'Incompleto', color: 'warning' };
  };

  const getCitaEntregaStatus = () => {
    const docStatus = getDocumentosStatus();
    if (docStatus.label === 'Completado') return { label: 'Completado', color: 'success' };
    if (documentos.cita_entrega) {
      const citaDate = new Date(documentos.cita_entrega);
      const today = new Date(); today.setHours(0,0,0,0); citaDate.setHours(0,0,0,0);
      return citaDate < today ? { label: 'Reprogramar', color: 'danger' } : { label: 'Programada', color: 'info' };
    }
    return { label: 'Sin dts', color: 'secondary' };
  };

  const getConsentimientosStatus = () => {
    const checks = [
      consentimientos.consentimiento_informado, consentimientos.consentimiento_transferencia,
      consentimientos.aviso_privacidad, consentimientos.informacion_personal,
      consentimientos.regular, consentimientos.hiv, consentimientos.gemelar, consentimientos.full,
    ];
    const n = checks.filter(Boolean).length;
    if (n === 0) return { label: 'Sin dts', color: 'secondary' };
    if (n === 8) return { label: 'Completado', color: 'success' };
    return { label: 'Incompleto', color: 'warning' };
  };

  const getCitaFirmaStatus = () => {
    const s = getConsentimientosStatus();
    if (s.label === 'Completado') return { label: 'Completado', color: 'success' };
    if (consentimientos.cita_firma) {
      const citaDate = new Date(consentimientos.cita_firma);
      const today = new Date(); today.setHours(0,0,0,0); citaDate.setHours(0,0,0,0);
      return citaDate < today ? { label: 'Reprogramar', color: 'danger' } : { label: 'Programada', color: 'info' };
    }
    return { label: 'Sin dts', color: 'secondary' };
  };

  // ─────────────────────────────────────────────────────────────
  // Document (PDF) upload to Cloudinary
  // ─────────────────────────────────────────────────────────────
  const [docUploading, setDocUploading]   = useState({});  // { fieldName: true/false }
  const [docProgress, setDocProgress]     = useState({});  // { fieldName: 0-100 }
  const docInputRefs = useRef({});

  const uploadDocumentPdf = async (fieldName, file) => {
    if (!file) return;
    if (file.type !== 'application/pdf') {
      showNotification('danger', 'Por favor seleccione un archivo PDF');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showNotification('danger', 'El PDF no debe superar 10MB');
      return;
    }

    try {
      setDocUploading(prev => ({ ...prev, [fieldName]: true }));
      setDocProgress(prev => ({ ...prev, [fieldName]: 0 }));

      // 1. Get signed upload params from backend
      const sigRes = await api.get('/api/upload/candidate-doc-signature', {
        params: { candidateId: id, docType: fieldName },
        withCredentials: true,
      });
      const { timestamp, signature, publicId, assetFolder, cloudName, apiKey } = sigRes.data;

      // 2. Build FormData — no transformation for PDFs
      const fd = new FormData();
      fd.append('file',          file);
      fd.append('api_key',       apiKey);
      fd.append('timestamp',     timestamp);
      fd.append('signature',     signature);
      fd.append('public_id',     publicId);
      fd.append('asset_folder',  assetFolder);
      fd.append('overwrite',     'true');
      fd.append('resource_type', 'raw');

      // 3. Upload via XHR (with progress) to /raw/upload
      await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', `https://api.cloudinary.com/v1_1/${cloudName}/raw/upload`);
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable)
            setDocProgress(prev => ({ ...prev, [fieldName]: Math.round(e.loaded * 100 / e.total) }));
        };
        xhr.onload = async () => {
          if (xhr.status !== 200) { reject(new Error('Upload failed')); return; }
          const { secure_url } = JSON.parse(xhr.responseText);

          // 4. Persist URL to DB immediately — send only this one field
          const DB_COLUMN_MAP = {
            certificado_nacimiento: 'certificado_nacimiento_url',
            curp:                   'curp_url',
            comprobante_domicilio:  'comprobante_domicilio_url',
            poliza_seguro:          'poliza_seguro_url',
            ine:                    'ine_url',
            rfc:                    'rfc_url',
          };
          const dbColumn = DB_COLUMN_MAP[fieldName] || `${fieldName}_url`;
          await api.put(`/api/sort-ges/${id}/checklist`, {
            [dbColumn]: secure_url,
          }, { withCredentials: true });
          baselineRef.current.checklist = { ...(baselineRef.current.checklist || {}), [dbColumn]: secure_url };

          // 5. Update local state — store the secure_url as the name so it persists on reload
          setDocumentos(prev => ({
            ...prev,
            [fieldName]: { name: secure_url, file: null, uploadedAt: new Date().toISOString() },
          }));
          setDocUploading(prev => ({ ...prev, [fieldName]: false }));
          setDocProgress(prev => ({ ...prev, [fieldName]: 0 }));
          showNotification('success', `PDF "${file.name}" subido correctamente`);
          resolve();
        };
        xhr.onerror = () => {
          setDocUploading(prev => ({ ...prev, [fieldName]: false }));
          reject(new Error('Upload failed'));
        };
        xhr.send(fd);
      });
    } catch (err) {
      console.error('Error uploading PDF:', err);
      setDocUploading(prev => ({ ...prev, [fieldName]: false }));
      showNotification('danger', 'Error al subir el PDF');
    }
  };

  const handleDocumentUpload = (fieldName, event) => {
    const file = event.target.files[0];
    if (!file) return;
    uploadDocumentPdf(fieldName, file);
    // Reset input so same file can be re-selected if needed
    event.target.value = '';
  };

  const [docRemoving, setDocRemoving] = useState({});  // { fieldName: true/false }

  const handleRemoveDocument = async (fieldName) => {
    const doc = documentos[fieldName];
    // Only call the API if the doc was already uploaded to Cloudinary (has a URL)
    const isUploaded = doc?.name?.startsWith('http');

    try {
      setDocRemoving(prev => ({ ...prev, [fieldName]: true }));

      if (isUploaded) {
        await api.delete('/api/upload/candidate-doc', {
          params: { candidateId: id, docType: fieldName },
          withCredentials: true,
        });
      }

      // Clear from local state
      setDocumentos(prev => ({ ...prev, [fieldName]: null }));
      showNotification('success', 'Documento eliminado correctamente');
    } catch (err) {
      console.error('Error removing document:', err);
      showNotification('danger', 'Error al eliminar el documento');
    } finally {
      setDocRemoving(prev => ({ ...prev, [fieldName]: false }));
    }
  };

  // Persists a single Checklist field immediately (partial update — matches
  // upsertChecklist's ALLOWED-fields pattern, so this never clobbers other
  // checklist columns). Used by "Programar cita para entrega/firma", which
  // — unlike every other field on this tab — were never wired into the
  // lock/confirm autosave system: they only ever updated local state, so
  // picking a date here silently didn't persist unless a checkbox on the
  // same tab happened to be locked afterward (which triggers a full
  // checklist save as a side effect) or "Guardar cambios" was clicked.
  const saveChecklistField = async (field, value) => {
    try {
      await api.put(`/api/sort-ges/${id}/checklist`, { [field]: value || null }, { withCredentials: true });
      baselineRef.current.checklist = { ...(baselineRef.current.checklist || {}), [field]: value || null };
    } catch (err) {
      console.error(`Error saving checklist.${field}:`, err);
      showNotification('danger', 'Error al guardar la fecha');
    }
  };

  const handleConsentimientoChange = (fieldName) => {
    setConsentimientos(prev => ({ ...prev, [fieldName]: !prev[fieldName] }));
  };

  // Regular / HIV / Gemelar / Full are mutually exclusive — selecting one
  // clears the others. If another option was already locked (confirmed),
  // the person must unlock it first rather than have it silently switched.
  const SELECCION_FIELDS = ['regular', 'hiv', 'gemelar', 'full'];
  const SELECCION_LABELS = { regular: 'Regular', hiv: 'HIV', gemelar: 'Gemelar', full: 'Full' };

  const handleSeleccionChange = (fieldName) => {
    const lockedOther = SELECCION_FIELDS.find(
      f => f !== fieldName && consentimientos[f] && isFieldLocked('consentimientos', f)
    );
    if (lockedOther) {
      showNotification(
        'warning',
        `Ya existe una selección confirmada (${SELECCION_LABELS[lockedOther]}). Desbloquéala primero para poder cambiarla.`
      );
      return;
    }
    setConsentimientos(prev => {
      const next = { ...prev };
      const willBeChecked = !prev[fieldName];
      SELECCION_FIELDS.forEach(f => { next[f] = false; });
      next[fieldName] = willBeChecked;
      return next;
    });
  };

  // ─────────────────────────────────────────────────────────────
  // Render helpers
  // ─────────────────────────────────────────────────────────────

  /** Reusable money input */
  const renderMoneyInput = (stateObj, fieldName, handler, placeholder = '0.00') => (
    <CInputGroup>
      <CInputGroupText>$</CInputGroupText>
      <CFormInput
        type="number" min="0" step="0.01"
        name={fieldName}
        value={stateObj[fieldName]}
        onChange={handler}
        placeholder={placeholder}
      />
    </CInputGroup>
  );

  // ─────────────────────────────────────────────────────────────
  // Loading / error guards
  // ─────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <CContainer className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
        <CSpinner color="primary" />
      </CContainer>
    );
  }

  if (error || !candidate) {
    return (
      <CContainer fluid>
        <CAlert color="danger">{error || 'Candidato no encontrado'}</CAlert>
        <CButton color="secondary" onClick={() => navigate('/babysite/sortGes')}>
          <CIcon icon={cilArrowLeft} className="me-2" />Volver a la lista
        </CButton>
      </CContainer>
    );
  }

  const statusInfo = getStatusBadge(candidate.status);
  const statusGeneralInfo = CANDIDATE_STATUS_OPTIONS[candidate.status_general];
  const contraStatusInfo = CANDIDATE_STATUS_OPTIONS[candidate.contra_status];

  // ═════════════════════════════════════════════════════════════
  // RENDER
  // ═════════════════════════════════════════════════════════════
  return (
    <CContainer fluid className="sortges-page">
      {alert.show && (
        <CAlert color={alert.type} dismissible onClose={() => setAlert({ show: false })}>
          {alert.message}
        </CAlert>
      )}

      {/* ── Botón superior: volver a la lista ───────────────── */}
      <div className="mb-3">
        <CButton color="secondary" variant="outline" onClick={goBackToList}>
          <CIcon icon={cilArrowLeft} className="me-2" />Volver a la lista
        </CButton>
      </div>

      <CCard className="mb-4">
        <CCardHeader className="d-flex justify-content-between align-items-center">
          <strong>Listado de Sort_GESCA</strong>
          <div className="d-flex align-items-center gap-2">
            <CButton color="light" variant="ghost" className="rounded-circle">
              <CIcon icon={cilFile} />
            </CButton>
            <CButton color="primary" style={{ backgroundColor: '#d97ea1', borderColor: '#d97ea1', borderRadius: '50%', width: '40px', height: '40px', padding: 0 }}>
              <CIcon icon={cilFile} />
            </CButton>
          </div>
        </CCardHeader>

        <CCardBody>
          {/* Candidate header */}
          <CRow className="mb-4">
            <CCol md={8}>
              <div className="d-flex align-items-start">
                <div>
                  <h3 className="mb-1" style={{ color: '#5856d6' }}>
                    {candidate.nombre_completo || `Candidato #${candidate.id}`}
                    {candidate.origen === 'formulario_gesca' && (
                      <CBadge className="ms-2 align-middle" style={{ backgroundColor: '#d97ea1', fontSize: '0.7rem' }}
                        title="Registro creado desde el formulario que llenó la propia GESCA (Baby Cloud)">
                        Formulario GESCA
                      </CBadge>
                    )}
                  </h3>
                  <p className="text-muted mb-1">
                    {[candidate.direccion, candidate.numero].filter(Boolean).join(' ')}
                  </p>
                  <p className="text-muted mb-1">
                    {[candidate.postal, candidate.ciudad, candidate.estado].filter(Boolean).join(' - ')}
                  </p>
                  <p className="text-muted mb-1">{candidate.telefono}</p>
                  {candidate.origen === 'formulario_gesca' && <FormularioGescaInfo candidate={candidate} />}
                  <p className="mb-1 d-flex align-items-center gap-2 flex-wrap">
                    <span>Status: <CBadge color={statusInfo.color}>{statusInfo.label}</CBadge></span>
                    {statusGeneralInfo && (
                      <CBadge style={{ backgroundColor: statusGeneralInfo.bg, color: '#fff' }} title="Status General (se calcula solo)">
                        General: {statusGeneralInfo.label}
                      </CBadge>
                    )}
                    {contraStatusInfo && (
                      <CBadge style={{ backgroundColor: contraStatusInfo.bg, color: '#fff' }}>
                        Contra: {contraStatusInfo.label}
                      </CBadge>
                    )}
                  </p>
                  <p className="text-muted mb-0"><strong>IP:</strong> {candidate.ip_responsable}</p>
                </div>
              </div>
            </CCol>
            <CCol md={4} className="text-end">
              {/* ── Candidate photo upload ── */}
              <div className="d-flex flex-column align-items-end gap-2">
                {/* Avatar — click to change photo */}
                <div style={{ position: 'relative', display: 'inline-block' }}>
                  <CAvatar
                    src={fotoPreview || candidate.foto_url || 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&s=150'}
                    style={{
                      width: '120px', height: '120px',
                      borderRadius: '50%', objectFit: 'cover',
                      cursor: 'pointer',
                      border: '3px solid #d97ea1',
                      boxShadow: '0 2px 8px rgba(217,126,161,0.3)',
                    }}
                    onClick={() => setFotoMenuOpen((o) => !o)}
                    title="Cambiar foto"
                  />
                  {/* Camera overlay */}
                  <div
                    onClick={() => setFotoMenuOpen((o) => !o)}
                    style={{
                      position: 'absolute', bottom: 4, right: 4,
                      width: 28, height: 28, borderRadius: '50%',
                      backgroundColor: '#d97ea1', border: '2px solid #fff',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      cursor: 'pointer', boxShadow: '0 1px 4px rgba(0,0,0,0.2)',
                    }}
                  >
                    <CIcon icon={cilCamera} style={{ color: '#fff', width: 14, height: 14 }} />
                  </div>
                  {/* Photo source menu */}
                  {fotoMenuOpen && (
                    <div
                      ref={fotoMenuRef}
                      className="shadow-sm border rounded bg-body text-start"
                      style={{ position: 'absolute', top: '100%', right: 0, marginTop: 6, zIndex: 20, minWidth: 190, overflow: 'hidden' }}
                      role="menu"
                    >
                      <button type="button" role="menuitem" className="dropdown-item d-flex align-items-center px-3 py-2" onClick={openFilePicker}>
                        <CIcon icon={cilFolderOpen} className="me-2" />Seleccionar archivo
                      </button>
                      <button type="button" role="menuitem" className="dropdown-item d-flex align-items-center px-3 py-2" onClick={openCamera}>
                        <CIcon icon={cilCamera} className="me-2" />Tomar foto
                      </button>
                    </div>
                  )}

                  {/* Hidden file input — pick from files/gallery */}
                  <input
                    ref={fotoInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      handleFotoSelected(e.target.files[0]);
                      e.target.value = ''; // allow picking the same file again
                    }}
                  />
                  {/* Hidden camera input — fallback for phones without camera API access */}
                  <input
                    ref={fotoCaptureInputRef}
                    type="file"
                    accept="image/*"
                    capture="user"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      handleFotoSelected(e.target.files[0]);
                      e.target.value = '';
                    }}
                  />
                </div>

                {/* Live camera */}
                <CModal className="sortges-page" visible={showCamera} onClose={closeCamera} alignment="center" size="lg" backdrop="static">
                  <CModalHeader>
                    <CModalTitle>Tomar foto</CModalTitle>
                  </CModalHeader>
                  <CModalBody className="text-center">
                    {cameraError ? (
                      <CAlert color="danger" className="mb-0 text-start">{cameraError}</CAlert>
                    ) : (
                      <div className="position-relative bg-black rounded overflow-hidden" style={{ minHeight: 240 }}>
                        <video
                          ref={(el) => {
                            videoRef.current = el;
                            if (el && streamRef.current && el.srcObject !== streamRef.current) {
                              el.srcObject = streamRef.current;
                            }
                          }}
                          autoPlay
                          playsInline
                          muted
                          style={{ width: '100%', maxHeight: '60vh', display: 'block', objectFit: 'contain' }}
                        />
                        {!cameraReady && (
                          <div className="position-absolute top-50 start-50 translate-middle text-white">
                            <CSpinner size="sm" className="me-2" />Abriendo cámara...
                          </div>
                        )}
                      </div>
                    )}
                  </CModalBody>
                  <CModalFooter className="d-flex justify-content-between">
                    <div>
                      {cameraCount > 1 && !cameraError && (
                        <CButton color="secondary" variant="outline"
                          onClick={() => setCameraFacing((f) => (f === 'user' ? 'environment' : 'user'))}>
                          <CIcon icon={cilLoopCircular} className="me-2" />Cambiar cámara
                        </CButton>
                      )}
                    </div>
                    <div className="d-flex gap-2">
                      <CButton color="secondary" variant="outline" onClick={closeCamera}>Cancelar</CButton>
                      <CButton
                        style={{ backgroundColor: '#d97ea1', borderColor: '#d97ea1', color: '#fff' }}
                        onClick={takePhoto}
                        disabled={!cameraReady || !!cameraError}
                      >
                        <CIcon icon={cilCamera} className="me-2" />Capturar
                      </CButton>
                    </div>
                  </CModalFooter>
                </CModal>

                {/* Save / progress — only when a new file is selected */}
                {fotoFile && !uploadingFoto && (
                  <div className="d-flex gap-2">
                    <CButton
                      size="sm"
                      style={{ backgroundColor: '#d97ea1', borderColor: '#d97ea1', color: '#fff' }}
                      onClick={() => uploadCandidateFoto()}
                    >
                      <CIcon icon={cilSave} className="me-1" />Guardar foto
                    </CButton>
                    <CButton size="sm" color="secondary" variant="outline"
                      onClick={cancelFotoChange}>
                      Cancelar
                    </CButton>
                  </div>
                )}
                {uploadingFoto && (
                  <div style={{ width: '120px' }}>
                    <CProgress value={uploadProgress} style={{ height: '6px' }} color="pink" />
                    <div className="text-muted" style={{ fontSize: '0.72rem', textAlign: 'center', marginTop: 2 }}>
                      {uploadProgress}%
                    </div>
                  </div>
                )}
                {!fotoFile && !uploadingFoto && (
                  <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                    Click en la foto para cambiar
                  </div>
                )}
              </div>
            </CCol>
          </CRow>

          {/* Tab navigation */}
          <CNav variant="tabs" className="mb-3" style={{ borderBottom: 'none' }}>
            {TAB_CONFIG.map((tab) => (
              <CNavItem key={tab.id}>
                <CNavLink
                  active={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    backgroundColor: activeTab === tab.id ? tab.color : 'transparent',
                    color: activeTab === tab.id ? '#fff' : tab.color,
                    border: `2px solid ${tab.color}`,
                    borderRadius: '8px', marginRight: '8px',
                    padding: '10px 20px', fontWeight: 600, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: '8px',
                  }}
                >
                  <CIcon icon={tab.icon} />{tab.label}
                </CNavLink>
              </CNavItem>
            ))}
          </CNav>

          {/* ════════════════════════════════════════════════════
              TAB CONTENT
          ════════════════════════════════════════════════════ */}
          <CTabContent>

            {/* ── ALTA GESCA ─────────────────────────────────── */}
            <CTabPane visible={activeTab === 'alta-gesca'}>
              {renderIndicarDescarteButton()}
              <>
                <StaticSection title="Registro Inicial / Datos personales">
                    <CRow>
                      <CCol md={4}>
                        {[
                          ['Nombre completo:', 'nombre_completo', { placeholder: 'Nombre completo' }],
                          ['CURP:', 'curp', { placeholder: 'CURP', maxLength: 18 }],
                          ['RFC:', 'rfc', { placeholder: 'RFC' }],
                          ['Tel 1:', 'tel_1', { placeholder: 'Teléfono 1' }],
                          ['Tel 2:', 'tel_2', { placeholder: 'Teléfono 2' }],
                          ['Email:', 'email', { type: 'email', placeholder: 'correo@ejemplo.com' }],
                        ].map(([label, field, props]) => (
                          <div className="mb-2" key={field}>
                            <CFormLabel>{label}</CFormLabel>
                            {renderLockableInput('registroInicial', field, registroInicial[field], handleRegistroInicialChange, props)}
                          </div>
                        ))}
                        <div className="mb-2">
                          <CFormLabel>Esquema ofrecido:</CFormLabel>
                          <div className="d-flex gap-2 align-items-start flex-wrap">
                            <div style={{ flex: '1 1 160px', minWidth: 0 }}>
                              {renderLockableSelect('registroInicial', 'esquema_ofrecido', registroInicial.esquema_ofrecido, handleRegistroInicialChange, esquemaOptions)}
                            </div>
                            {paymentScheme ? (
                              <CButton
                                color="success"
                                variant="outline"
                                style={{ whiteSpace: 'nowrap' }}
                                onClick={() => navigate(`/babysite/payments-gest/form/${paymentScheme.id}`)}
                                title="Abrir el esquema de pagos vinculado por CURP"
                              >
                                <CIcon icon={cilExternalLink} className="me-1" />Ver esquema
                              </CButton>
                            ) : (
                              <CButton
                                style={{ whiteSpace: 'nowrap', backgroundColor: '#d97ea1', borderColor: '#d97ea1', color: '#fff' }}
                                disabled={!!schemeBlockReason || generatingScheme || paymentSchemeChecking}
                                onClick={() => setShowSchemeConfirm(true)}
                                title={schemeBlockReason || 'Crear el registro en Esquemas de pagos'}
                              >
                                {generatingScheme
                                  ? <><CSpinner size="sm" className="me-1" />Generando...</>
                                  : <><CIcon icon={cilCash} className="me-1" />Generar esquema</>}
                              </CButton>
                            )}
                          </div>
                          {paymentScheme ? (
                            <small className="d-block mt-1" style={{ color: 'var(--cui-success)' }}>
                              ✓ Esquema de pagos vinculado por CURP
                            </small>
                          ) : schemeBlockReason && (
                            <small className="text-muted d-block mt-1">{schemeBlockReason}</small>
                          )}
                        </div>

                        {/* Confirm generating the payment scheme */}
                        <CModal className="sortges-page" visible={showSchemeConfirm} onClose={() => setShowSchemeConfirm(false)} alignment="center">
                          <CModalHeader>
                            <CModalTitle>Generar esquema de pagos</CModalTitle>
                          </CModalHeader>
                          <CModalBody>
                            <p className="mb-2">Se creará el registro en <strong>Esquemas de pagos</strong> con:</p>
                            <ul className="mb-2">
                              <li><strong>GESCA:</strong> {registroInicial.nombre_completo}</li>
                              <li><strong>CURP:</strong> {normalizeCurp(registroInicial.curp)}</li>
                              <li><strong>Esquema:</strong> {registroInicial.esquema_ofrecido}</li>
                            </ul>
                            <small className="text-muted">
                              También se copian IP, banco, CLABE y FUM si están capturados. Los datos de Alta Gesca se guardarán antes de generarlo.
                            </small>
                          </CModalBody>
                          <CModalFooter>
                            <CButton color="secondary" variant="outline" onClick={() => setShowSchemeConfirm(false)}>Cancelar</CButton>
                            <CButton
                              style={{ backgroundColor: '#d97ea1', borderColor: '#d97ea1', color: '#fff' }}
                              onClick={confirmGeneratePaymentScheme}
                            >
                              <CIcon icon={cilCash} className="me-1" />Generar
                            </CButton>
                          </CModalFooter>
                        </CModal>
                        <div className="mb-2">
                          <CFormLabel>Estado civil:</CFormLabel>
                          {renderLockableSelect('registroInicial', 'estado_civil', registroInicial.estado_civil, handleRegistroInicialChange, estadoCivilOptions)}
                        </div>
                      </CCol>
                      <CCol md={8}>
                        <div className="mb-2">
                          <CFormLabel>RNI:</CFormLabel>
                          {renderLockableInput('registroInicial', 'rni', registroInicial.rni, handleRegistroInicialChange, { placeholder: 'RNI' })}
                        </div>
                        <CRow>
                          <CCol md={6}>
                            <div className="mb-2">
                              <CFormLabel>Fecha de nacimiento:</CFormLabel>
                              {renderLockableInput('registroInicial', 'fecha_nacimiento', registroInicial.fecha_nacimiento, handleRegistroInicialChange, { type: 'date' })}
                            </div>
                          </CCol>
                          <CCol md={6}>
                            <div className="mb-2">
                              <CFormLabel>Edad:</CFormLabel>
                              <CFormInput name="edad" value={registroInicial.edad} readOnly disabled placeholder="Automático" />
                            </div>
                          </CCol>
                        </CRow>
                        <CRow>
                          <CCol md={4}>
                            <div className="mb-2">
                              <CFormLabel>Banco:</CFormLabel>
                              {renderLockableInput('registroInicial', 'banco', registroInicial.banco, handleRegistroInicialChange, { placeholder: 'Banco' })}
                            </div>
                          </CCol>
                          <CCol md={8}>
                            <div className="mb-2">
                              <CFormLabel>CLABE Interbancaria:</CFormLabel>
                              {renderLockableInput('registroInicial', 'clabe_interbancaria', registroInicial.clabe_interbancaria, handleRegistroInicialChange, { placeholder: '18 dígitos', maxLength: 18 })}
                            </div>
                          </CCol>
                        </CRow>
                        <div className="mb-2">
                          <CFormLabel>Dirección:</CFormLabel>
                          {renderLockableInput('registroInicial', 'direccion', registroInicial.direccion, handleRegistroInicialChange, { placeholder: 'Calle y nombre' })}
                        </div>
                        <CRow>
                          <CCol md={6}>
                            <div className="mb-2">
                              <CFormLabel>Número:</CFormLabel>
                              {renderLockableInput('registroInicial', 'numero', registroInicial.numero, handleRegistroInicialChange, { placeholder: 'Ext/Int' })}
                            </div>
                          </CCol>
                          <CCol md={6}>
                            <div className="mb-2">
                              <CFormLabel>Código Postal:</CFormLabel>
                              {renderLockableInput('registroInicial', 'postal', registroInicial.postal, handleRegistroInicialChange, { placeholder: 'C.P.', maxLength: 5 })}
                            </div>
                          </CCol>
                        </CRow>
                        <CRow>
                          <CCol md={6}>
                            <div className="mb-2">
                              <CFormLabel>Alcaldía o municipio:</CFormLabel>
                              {renderLockableInput('registroInicial', 'alcaldia_municipio', registroInicial.alcaldia_municipio, handleRegistroInicialChange, { placeholder: 'Alcaldía/Municipio' })}
                            </div>
                          </CCol>
                          <CCol md={6}>
                            <div className="mb-2">
                              <CFormLabel>Estado:</CFormLabel>
                              {renderLockableInput('registroInicial', 'estado', registroInicial.estado, handleRegistroInicialChange, { placeholder: 'Estado' })}
                            </div>
                          </CCol>
                        </CRow>
                        <div className="mb-2">
                          <CFormLabel>Ocupación (especificar):</CFormLabel>
                          {renderLockableInput('registroInicial', 'ocupacion', registroInicial.ocupacion, handleRegistroInicialChange, { placeholder: 'Ocupación' })}
                        </div>
                      </CCol>
                    </CRow>
                </StaticSection>

                <StaticSection title="Datos de Salud Iniciales de Requisitos al Programa">
                    <CRow>
                      <CCol md={6}>
                        <CRow>
                          <CCol md={6}>
                            <div className="mb-2">
                              <CFormLabel>Tipo de sangre:</CFormLabel>
                              {renderLockableSelect('datosSalud', 'tipo_sangre', datosSalud.tipo_sangre, handleDatosSaludChange, tipoSangreOptions)}
                            </div>
                          </CCol>
                          <CCol md={6}>
                            <div className="mb-2">
                              <CFormLabel>IMC:</CFormLabel>
                              <CInputGroup>
                                <CFormInput name="imc" value={datosSalud.imc} readOnly disabled placeholder="Auto" />
                                {datosSalud.imc_clasificacion && (
                                  <CInputGroupText style={{ padding: '0.25rem 0.5rem' }}>
                                    <CBadge color={getIMCBadgeColor(datosSalud.imc_clasificacion)} style={{ fontSize: '0.7rem' }}>
                                      {datosSalud.imc_clasificacion}
                                    </CBadge>
                                  </CInputGroupText>
                                )}
                              </CInputGroup>
                            </div>
                          </CCol>
                        </CRow>
                        <CRow>
                          <CCol md={6}>
                            <div className="mb-2">
                              <CFormLabel>Peso (kg):</CFormLabel>
                              {renderLockableInput('datosSalud', 'peso', datosSalud.peso, handleDatosSaludChange, { type: 'number', step: '0.1', placeholder: 'kg' })}
                            </div>
                          </CCol>
                          <CCol md={6}>
                            <div className="mb-2">
                              <CFormLabel>Altura (m):</CFormLabel>
                              {renderLockableInput('datosSalud', 'altura', datosSalud.altura, handleDatosSaludChange, { type: 'number', step: '0.01', placeholder: 'm' })}
                            </div>
                          </CCol>
                        </CRow>
                        <CRow>
                          <CCol md={6}>
                            <div className="mb-2">
                              <CFormLabel>Fumador:</CFormLabel>
                              <div className="d-flex align-items-center gap-3 mt-1">
                                <CFormCheck type="radio" name="fumador" id="fumadorSi" label="Sí"
                                  checked={datosSalud.fumador === true}
                                  disabled={isFieldLocked('datosSalud', 'fumador')}
                                  onChange={() => {
                                    if (isFieldLocked('datosSalud', 'fumador')) return;
                                    setDatosSalud(prev => ({ ...prev, fumador: true }));
                                    setPendingFieldLock({ section: 'datosSalud', field: 'fumador', value: 'Sí' });
                                    setShowConfirmModal(true);
                                  }} />
                                <CFormCheck type="radio" name="fumador" id="fumadorNo" label="No"
                                  checked={datosSalud.fumador === false}
                                  disabled={isFieldLocked('datosSalud', 'fumador')}
                                  onChange={() => {
                                    if (isFieldLocked('datosSalud', 'fumador')) return;
                                    setDatosSalud(prev => ({ ...prev, fumador: false }));
                                    setPendingFieldLock({ section: 'datosSalud', field: 'fumador', value: 'No' });
                                    setShowConfirmModal(true);
                                  }} />
                                {isFieldLocked('datosSalud', 'fumador') && (
                                  <CButton color="warning" variant="outline" size="sm"
                                    onClick={() => requestUnlock('datosSalud', 'fumador')}>
                                    <CIcon icon={cilLockLocked} />
                                  </CButton>
                                )}
                              </div>
                            </div>
                          </CCol>
                          <CCol md={6}>
                            <div className="mb-2">
                              <CFormLabel>Fumador desde:</CFormLabel>
                              {renderLockableInput('datosSalud', 'fumador_desde', datosSalud.fumador_desde, handleDatosSaludChange, { type: 'date', disabled: !datosSalud.fumador })}
                            </div>
                          </CCol>
                        </CRow>
                        <CRow>
                          <CCol md={6}>
                            <div className="mb-2">
                              <CFormLabel>Método ACO:</CFormLabel>
                              {renderLockableSelect('datosSalud', 'metodo_aco', datosSalud.metodo_aco, handleDatosSaludChange, metodoAcoOptions)}
                            </div>
                          </CCol>
                          <CCol md={6}>
                            <div className="mb-2">
                              <CFormLabel>Fecha inicio ACO:</CFormLabel>
                              {renderLockableInput('datosSalud', 'tiempo_metodo_aco', datosSalud.tiempo_metodo_aco, handleDatosSaludChange, { type: 'date' })}
                            </div>
                          </CCol>
                        </CRow>
                      </CCol>
                      <CCol md={6}>
                        <CRow>
                          {[['Embarazos:', 'embarazos'], ['Cesáreas:', 'cesareas'], ['Hijos:', 'hijos']].map(([label, field]) => (
                            <CCol md={4} key={field}>
                              <div className="mb-2">
                                <CFormLabel>{label}</CFormLabel>
                                {renderLockableInput('datosSalud', field, datosSalud[field], handleDatosSaludChange, { type: 'number', min: '0', placeholder: '#' })}
                              </div>
                            </CCol>
                          ))}
                        </CRow>
                        <CRow>
                          <CCol md={6}>
                            <div className="mb-2">
                              <CFormLabel>Última menstruación:</CFormLabel>
                              {renderLockableInput('datosSalud', 'fecha_ultima_menstruacion', datosSalud.fecha_ultima_menstruacion, handleDatosSaludChange, { type: 'date' })}
                            </div>
                          </CCol>
                          <CCol md={6}>
                            <div className="mb-2">
                              <CFormLabel>Última cesárea:</CFormLabel>
                              {renderLockableInput('datosSalud', 'ultima_cesarea', datosSalud.ultima_cesarea, handleDatosSaludChange, { type: 'date' })}
                            </div>
                          </CCol>
                        </CRow>
                        <CRow>
                          <CCol md={6}>
                            <div className="mb-2">
                              <CFormLabel>Partos:</CFormLabel>
                              {renderLockableInput('datosSalud', 'partos', datosSalud.partos, handleDatosSaludChange, { type: 'number', min: '0', placeholder: '#' })}
                            </div>
                          </CCol>
                          <CCol md={6}>
                            <div className="mb-2">
                              <CFormLabel>Abortos:</CFormLabel>
                              {renderLockableInput('datosSalud', 'abortos', datosSalud.abortos, handleDatosSaludChange, { type: 'number', min: '0', placeholder: '#' })}
                            </div>
                          </CCol>
                        </CRow>
                      </CCol>
                    </CRow>
                </StaticSection>

                {renderBriefing()}
              </>
            </CTabPane>

            {/* ── CHECK LIST ─────────────────────────────────── */}
            <CTabPane visible={activeTab === 'checklist'}>
              {renderIndicarDescarteButton()}
              <>
                <StaticSection title="Archivado de documentación">
                    <CRow>
                      <CCol md={6}>
                        {[
                          { key: 'certificado_nacimiento', label: 'Certificado de nacimiento:', inputId: 'doc_certificado_nacimiento' },
                          { key: 'curp',                   label: 'CURP:',                      inputId: 'doc_curp'                   },
                          { key: 'comprobante_domicilio',  label: 'Comprobante de domicilio:',   inputId: 'doc_comprobante_domicilio'  },
                          { key: 'poliza_seguro',          label: 'Póliza de seguro:',           inputId: 'doc_poliza_seguro'          },
                          { key: 'ine',                    label: 'INE:',                        inputId: 'doc_ine'                    },
                          { key: 'rfc',                    label: 'RFC:',                        inputId: 'doc_rfc'                    },
                        ].map(({ key, label, inputId }) => {
                          const isUploading = docUploading[key];
                          const progress    = docProgress[key] || 0;
                          const doc         = documentos[key];
                          // If name starts with http it's already a Cloudinary URL
                          const isUrl       = doc?.name?.startsWith('http');

                          return (
                            <div className="mb-3" key={key}>
                              <CFormLabel>{label}</CFormLabel>
                              <div className="d-flex align-items-center gap-2">
                                {/* Hidden file input */}
                                <input
                                  type="file" accept="application/pdf" id={inputId}
                                  style={{ display: 'none' }}
                                  ref={el => docInputRefs.current[key] = el}
                                  onChange={(e) => handleDocumentUpload(key, e)}
                                />

                                {/* Upload / status button */}
                                {isUploading ? (
                                  <div style={{ minWidth: '160px' }}>
                                    <CProgress value={progress} style={{ height: '6px' }} color="info" />
                                    <div className="text-muted" style={{ fontSize: '0.71rem', marginTop: 2 }}>
                                      Subiendo... {progress}%
                                    </div>
                                  </div>
                                ) : (
                                  <CButton
                                    color={doc ? 'success' : undefined}
                                    style={!doc ? { borderColor: '#0071b8', color: '#0071b8' } : {}}
                                    variant="outline"
                                    onClick={() => document.getElementById(inputId).click()}
                                    className={`d-flex align-items-center gap-2 ${!doc ? 'pdf-upload-btn' : ''}`}
                                  >
                                    <CIcon icon={doc ? cilFile : cilCloudUpload} />
                                    {doc ? 'Reemplazar' : 'Subir PDF'}
                                  </CButton>
                                )}

                                {/* Cloudinary link / filename */}
                                {doc && !isUploading && (
                                  <>
                                    {isUrl ? (
                                      <CButton
                                        color="info"
                                        variant="ghost"
                                        size="sm"
                                        title="Ver PDF"
                                        onClick={() => {
                                          // Open the stream endpoint directly — backend pipes
                                          // the PDF through Express, bypassing Cloudinary's
                                          // untrusted account restriction entirely
                                          const params = new URLSearchParams({
                                            candidateId: id,
                                            docType: key,
                                          });
                                          window.open(
                                            `/api/upload/candidate-doc-stream?${params}`,
                                            '_blank',
                                            'noopener,noreferrer'
                                          );
                                        }}
                                        style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem' }}
                                      >
                                        <CIcon icon={cilFile} />
                                        Ver PDF ↗
                                      </CButton>
                                    ) : (
                                      <span className="text-muted small text-truncate" style={{ maxWidth: '160px' }}>
                                        {doc.name}
                                      </span>
                                    )}
                                    <CButton
                                      color="danger" variant="ghost" size="sm"
                                      onClick={() => handleRemoveDocument(key)}
                                      disabled={docRemoving[key]}
                                      title="Eliminar documento"
                                    >
                                      {docRemoving[key]
                                        ? <CSpinner size="sm" />
                                        : <CIcon icon={cilXCircle} />
                                      }
                                    </CButton>
                                  </>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </CCol>
                      <CCol md={6}>
                        <div className="mb-3">
                          <CFormLabel>Programar cita para entrega:</CFormLabel>
                          {(() => {
                            const locked = isFieldLocked('documentos', 'cita_entrega');
                            const completado = getDocumentosStatus().label === 'Completado';
                            return (
                              <CInputGroup>
                                <CFormInput type="date" value={documentos.cita_entrega}
                                  onFocus={locked ? undefined : (e) => handleFieldFocus('documentos', 'cita_entrega', e.target.value)}
                                  onChange={locked ? undefined : (e) => {
                                    const newVal = e.target.value;
                                    setDocumentos(prev => ({ ...prev, cita_entrega: newVal }));
                                    const initialValue = activeEditingFieldRef.current.initialValue;
                                    if (newVal && newVal !== initialValue) {
                                      setPendingFieldLock({ section: 'documentos', field: 'cita_entrega', value: newVal });
                                      setShowConfirmModal(true);
                                      activeEditingFieldRef.current = { section: null, field: null, initialValue: null };
                                    }
                                  }}
                                  disabled={locked || completado}
                                  readOnly={locked}
                                  style={(locked || completado) ? { backgroundColor: '#e9ecef', color: '#6c757d' } : {}} />
                                {locked
                                  ? renderLockBtn('documentos', 'cita_entrega')
                                  : documentos.cita_entrega
                                    ? <CInputGroupText style={{ backgroundColor: 'transparent', border: 'none' }}>
                                        <CIcon icon={cilLockUnlocked} className="text-muted" style={{ opacity: 0.4 }} />
                                      </CInputGroupText>
                                    : null}
                                <CInputGroupText>
                                  <CBadge color={getCitaEntregaStatus().color}>{getCitaEntregaStatus().label}</CBadge>
                                </CInputGroupText>
                              </CInputGroup>
                            );
                          })()}
                        </div>
                        <div className="mb-3">
                          <CFormLabel>Estado de documentación:</CFormLabel>
                          <CInputGroup>
                            <CFormInput value={getDocumentosStatus().label} readOnly disabled style={{ backgroundColor: '#e9ecef' }} />
                            <CInputGroupText>
                              <CBadge color={getDocumentosStatus().color}>{getDocumentosStatus().label}</CBadge>
                            </CInputGroupText>
                          </CInputGroup>
                        </div>
                      </CCol>
                    </CRow>
                </StaticSection>

                <StaticSection title="Consentimientos firmados">
                    <CRow className="mb-4">
                      <CCol md={6}>
                        <div className="mb-3">
                          <CFormLabel>Programar cita para firma:</CFormLabel>
                          {(() => {
                            const locked = isFieldLocked('consentimientos', 'cita_firma');
                            const completado = getConsentimientosStatus().label === 'Completado';
                            return (
                              <CInputGroup>
                                <CFormInput type="date" value={consentimientos.cita_firma}
                                  onFocus={locked ? undefined : (e) => handleFieldFocus('consentimientos', 'cita_firma', e.target.value)}
                                  onChange={locked ? undefined : (e) => {
                                    const newVal = e.target.value;
                                    setConsentimientos(prev => ({ ...prev, cita_firma: newVal }));
                                    const initialValue = activeEditingFieldRef.current.initialValue;
                                    if (newVal && newVal !== initialValue) {
                                      setPendingFieldLock({ section: 'consentimientos', field: 'cita_firma', value: newVal });
                                      setShowConfirmModal(true);
                                      activeEditingFieldRef.current = { section: null, field: null, initialValue: null };
                                    }
                                  }}
                                  disabled={locked || completado}
                                  readOnly={locked}
                                  style={(locked || completado) ? { backgroundColor: '#e9ecef', color: '#6c757d' } : {}} />
                                {locked
                                  ? renderLockBtn('consentimientos', 'cita_firma')
                                  : consentimientos.cita_firma
                                    ? <CInputGroupText style={{ backgroundColor: 'transparent', border: 'none' }}>
                                        <CIcon icon={cilLockUnlocked} className="text-muted" style={{ opacity: 0.4 }} />
                                      </CInputGroupText>
                                    : null}
                                <CInputGroupText>
                                  <CBadge color={getCitaFirmaStatus().color}>{getCitaFirmaStatus().label}</CBadge>
                                </CInputGroupText>
                              </CInputGroup>
                            );
                          })()}
                        </div>
                      </CCol>
                      <CCol md={6}>
                        <div className="mb-3">
                          <CFormLabel>Estado de consentimientos:</CFormLabel>
                          <CInputGroup>
                            <CFormInput value={getConsentimientosStatus().label} readOnly disabled style={{ backgroundColor: '#e9ecef' }} />
                            <CInputGroupText>
                              <CBadge color={getConsentimientosStatus().color}>{getConsentimientosStatus().label}</CBadge>
                            </CInputGroupText>
                          </CInputGroup>
                        </div>
                      </CCol>
                    </CRow>
                    <CRow>
                      <CCol md={6}>
                        {[
                          ['consentimiento_informado',    'Consentimiento informado'],
                          ['consentimiento_transferencia','Consentimiento de transferencia embrionaria'],
                          ['aviso_privacidad',            'Aviso de privacidad'],
                          ['informacion_personal',        'Información personal'],
                        ].map(([field, label]) => (
                          <div className="mb-3" key={field}>
                            {renderLockableCheck(
                              'consentimientos', field,
                              consentimientos[field],
                              () => handleConsentimientoChange(field),
                              label
                            )}
                          </div>
                        ))}
                      </CCol>
                      <CCol md={6}>
                        {[
                          ['regular', 'Regular'],
                          ['hiv',     'HIV'],
                          ['gemelar', 'Gemelar'],
                          ['full',    'Full'],
                        ].map(([field, label]) => (
                          <div className="mb-3" key={field}>
                            {renderLockableCheck(
                              'consentimientos', field,
                              consentimientos[field],
                              () => handleSeleccionChange(field),
                              label
                            )}
                          </div>
                        ))}
                      </CCol>
                    </CRow>
                </StaticSection>
              </>
            </CTabPane>

            {/* ══════════════════════════════════════════════════
                SEGURO MED TAB
            ══════════════════════════════════════════════════ */}
            <CTabPane visible={activeTab === 'seguro-med'}>
              {renderIndicarDescarteButton()}
              <>

                {/* ────────────────────────────────────────────
                    SEGURO DE GASTOS MÉDICOS MAYORES
                ──────────────────────────────────────────── */}
                <StaticSection
                  title="Seguro de Gastos Médicos Mayores"
                  subtitle="Pólizas, cuotas y comprobantes de pago"
                  accent={SEGURO_GMM_COLOR}
                  icon={cilMedicalCross}
                  right={
                    <CBadge style={{ backgroundColor: SEGURO_GMM_COLOR }}>
                      {segurosMat.length} registro{segurosMat.length === 1 ? '' : 's'}
                    </CBadge>
                  }
                >

                    {segurosMat.length > 0 && renderFiltroPagos(filtroMat, setFiltroMat, {
                      todos: segurosMat.length,
                      proximos: segurosMat.filter(p => matCoincide(p, 'proximos')).length,
                      avisos: segurosMat.filter(p => matCoincide(p, 'avisos')).length,
                    }, {
                      todos: '',
                      proximos: `Cuotas pendientes que vencen en los próximos ${DIAS_PROXIMOS} días (resaltadas en azul).`,
                      avisos: `Cuotas vencidas sin pagar o que vencen en ${DIAS_AVISO} días o menos (resaltadas en naranja).`,
                    })}
                    {segurosMat.length > 0 && !segurosMat.some(p => matCoincide(p, filtroMat)) && (
                      <p className="text-muted small mb-3">Ningún seguro coincide con este filtro.</p>
                    )}

                    {/* ── Registros de seguro: same registers and columns as Listado de seguros ── */}
                    {segurosMat.some(p => matCoincide(p, filtroMat)) && (
                      <CTable hover align="middle" responsive size="sm" className="mb-4"
                        style={{ border: '1px solid #dee2e6', whiteSpace: 'nowrap' }}>
                        <CTableHead color="light">
                          <CTableRow>
                            <CTableHeaderCell>Registro</CTableHeaderCell>
                            <CTableHeaderCell>Solicitud de seguro</CTableHeaderCell>
                            <CTableHeaderCell>Start Póliza</CTableHeaderCell>
                            <CTableHeaderCell>Status Gral</CTableHeaderCell>
                            <CTableHeaderCell>Prox pgto</CTableHeaderCell>
                            <CTableHeaderCell>Pago</CTableHeaderCell>
                            <CTableHeaderCell>Año</CTableHeaderCell>
                            <CTableHeaderCell className="text-center">Acciones</CTableHeaderCell>
                          </CTableRow>
                        </CTableHead>
                        <CTableBody>
                          {segurosMat.filter(p => matCoincide(p, filtroMat)).map(poliza => {
                            const st = seguroStatus[poliza.id] || {};
                            return (
                              <CTableRow key={poliza.id}>
                                <CTableDataCell>
                                  <strong>{poliza.aseguradora || 'Sin aseguradora'}</strong>
                                  <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                                    {[poliza.numero_poliza && `Póliza ${poliza.numero_poliza}`, poliza.gestor && `Gestor: ${poliza.gestor}`]
                                      .filter(Boolean).join(' · ') || 'Sin póliza'}
                                  </div>
                                </CTableDataCell>
                                <CTableDataCell>
                                  <CBadge color={st.solicitud?.color || 'secondary'}>{st.solicitud?.label || '—'}</CBadge>
                                </CTableDataCell>
                                <CTableDataCell>{formatFechaSeguro(poliza.fecha_alta)}</CTableDataCell>
                                <CTableDataCell>
                                  <CBadge color={st.status_gral?.color || 'secondary'}>{st.status_gral?.label || '—'}</CBadge>
                                </CTableDataCell>
                                <CTableDataCell>{formatFechaSeguro(st.prox_pago)}</CTableDataCell>
                                <CTableDataCell>
                                  {st.pago
                                    ? <>{st.pago}{st.liquidado && <CBadge color="success" className="ms-2">Liquidado</CBadge>}</>
                                    : '—'}
                                </CTableDataCell>
                                <CTableDataCell>{st.anio || '—'}</CTableDataCell>
                                <CTableDataCell className="text-center">
                                  <div className="d-inline-flex gap-1">
                                    {/* Always visible; enabled only once the insurance is liberado
                                        (same state as Admisiones → Alta seguro) */}
                                    <span title={st.alta_seguro?.key === 'liberada' ? 'Asignar' : 'Disponible cuando el seguro esté liberado'}>
                                      <CButton size="sm" color="success" className="text-white"
                                        onClick={() => asignarMat(poliza)}
                                        disabled={st.alta_seguro?.key !== 'liberada'}
                                        aria-label="Asignar registro de seguro">
                                        Asignar
                                      </CButton>
                                    </span>
                                    <CButton size="sm" color="secondary" variant="ghost"
                                      onClick={() => openEditMat(poliza)} title="Editar registro"
                                      aria-label="Editar registro de seguro">
                                      <CIcon icon={cilPencil} />
                                    </CButton>
                                    <CButton size="sm" color="danger" variant="ghost"
                                      onClick={() => setDeleteMatTarget(poliza)} title="Eliminar registro"
                                      aria-label="Eliminar registro de seguro">
                                      <CIcon icon={cilTrash} />
                                    </CButton>
                                  </div>
                                </CTableDataCell>
                              </CTableRow>
                            );
                          })}
                        </CTableBody>
                      </CTable>
                    )}

                    {/* Polizas list — payment schedule of each register */}
                    {segurosMat.filter(p => matCoincide(p, filtroMat)).map((poliza) => (
                      <div key={poliza.id} className="mb-4">
                        {/* ── Poliza header ── */}
                        {(() => {
                          const totalCuotas  = poliza.pagos.length;
                          const pagadas      = poliza.pagos.filter(c => c.fecha_pago && c.status !== 'cancelado');
                          const montoPagado  = pagadas.reduce((s, c) => s + (parseFloat(c.monto_pago) || 0), 0);
                          const valorCuota   = parseFloat(poliza.valor_cuota) || 0;
                          const totalEstimado = valorCuota * totalCuotas;
                          const porPagar      = totalEstimado - montoPagado;
                          return (
                            <div
                              className="d-flex align-items-center justify-content-between px-3 py-2"
                              style={{
                                backgroundColor: '#f8f9fa',
                                borderRadius: '6px 6px 0 0',
                                border: '1px solid #dee2e6',
                              }}
                            >
                              <div className="d-flex align-items-center gap-3 flex-wrap">
                                <strong>
                                  {poliza.aseguradora || 'Sin aseguradora'}
                                </strong>
                                {poliza.numero_poliza && (
                                  <span className="text-muted small">Póliza {poliza.numero_poliza}</span>
                                )}
                                {poliza.gestor && (
                                  <span className="text-muted small">· Gestor: {poliza.gestor}</span>
                                )}
                                {poliza.tipo_pago && (
                                  <CBadge color="light" textColor="dark" className="border">
                                    {TIPO_PAGO_CONFIG[poliza.tipo_pago]?.label}
                                  </CBadge>
                                )}
                                {poliza.valor_alta !== '' && poliza.valor_alta !== null && poliza.valor_alta !== undefined && (
                                  <span className="text-muted small">
                                    · Valor de alta: <strong>${Number(poliza.valor_alta).toLocaleString('es-MX', { minimumFractionDigits: 2 })}</strong>
                                  </span>
                                )}
                                {/* Computed totals */}
                                <span className="text-muted small" style={{ borderLeft: '1px solid #dee2e6', paddingLeft: '0.75rem' }}>
                                  Pagado:{' '}
                                  <strong style={{ color: '#198754' }}>
                                    ${montoPagado.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                                  </strong>
                                </span>
                                {porPagar > 0 && (
                                  <span className="text-muted small">
                                    Por pagar:{' '}
                                    <strong style={{ color: '#dc3545' }}>
                                      ${porPagar.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                                    </strong>
                                  </span>
                                )}
                                {porPagar <= 0 && totalEstimado > 0 && (
                                  <CBadge color="success" style={{ fontSize: '0.75rem' }}>✓ Completado</CBadge>
                                )}
                              </div>
                              <div className="d-flex gap-2 flex-shrink-0">
                                <CButton
                                  size="sm" color="danger" variant="outline"
                                  onClick={() => setDeleteMatTarget(poliza)}
                                  title="Eliminar este registro de seguro (con sus cuotas, pagos y comprobantes)"
                                  aria-label="Eliminar registro de seguro"
                                >
                                  <CIcon icon={cilTrash} className="me-1" />Eliminar
                                </CButton>
                              </div>
                            </div>
                          );
                        })()}

                        {/* ── Cuotas table ── */}
                        <CTable
                          responsive
                          size="sm"
                          style={{
                            border: '1px solid #dee2e6',
                            borderTop: 'none',
                            borderRadius: '0 0 6px 6px',
                            overflow: 'hidden',
                            marginBottom: 0,
                          }}
                        >
                          <CTableHead>
                            <CTableRow style={{ backgroundColor: '#f8f9fa' }}>
                              <CTableHeaderCell
                                className="text-center"
                                style={{ width: '70px', fontWeight: 700, fontSize: '0.82rem' }}
                              >
                                Cuota
                              </CTableHeaderCell>
                              <CTableHeaderCell style={{ fontWeight: 700, fontSize: '0.82rem' }}>
                                Valor de Pago
                              </CTableHeaderCell>
                              <CTableHeaderCell style={{ fontWeight: 700, fontSize: '0.82rem' }}>
                                Vencimiento
                              </CTableHeaderCell>
                              <CTableHeaderCell style={{ fontWeight: 700, fontSize: '0.82rem' }}>
                                Status
                              </CTableHeaderCell>
                              <CTableHeaderCell style={{ fontWeight: 700, fontSize: '0.82rem' }}>
                                Fecha de Pago
                              </CTableHeaderCell>
                              <CTableHeaderCell style={{ fontWeight: 700, fontSize: '0.82rem' }}>
                                Concepto
                              </CTableHeaderCell>
                              <CTableHeaderCell style={{ fontWeight: 700, fontSize: '0.82rem' }}>
                                Comprobante
                              </CTableHeaderCell>
                              <CTableHeaderCell style={{ fontWeight: 700, fontSize: '0.82rem' }}>
                                Acciones
                              </CTableHeaderCell>
                            </CTableRow>
                          </CTableHead>
                          <CTableBody>
                            {poliza.pagos.map((cuota) => {
                              const st = getCuotaStatus(cuota);
                              const esCancelado = cuota.status === 'cancelado';
                              const esPagado = !!cuota.fecha_pago && cuota.status !== 'cancelado';

                              const statusColor = {
                                success:   '#198754',
                                info:      '#0dcaf0',
                                danger:    '#dc3545',
                                warning:   '#fd7e14',
                                dark:      '#6c757d',
                                secondary: '#6c757d',
                              }[st.color] || '#333';

                              return (
                                <CTableRow
                                  key={cuota.cuota_num}
                                  // Rows that match the active filter: blue = próximo, orange = aviso
                                  color={cuotaResaltada(cuota, filtroMat) ? (filtroMat === 'avisos' ? 'warning' : 'info') : undefined}
                                  style={{ borderBottom: '1px solid #f0f0f0' }}
                                >
                                  {/* Cuota N/Total */}
                                  <CTableDataCell
                                    className="text-center"
                                    style={{ fontWeight: 600, fontSize: '0.85rem' }}
                                  >
                                    {cuota.cuota_num}/{cuota.total}
                                  </CTableDataCell>

                                  {/* Valor */}
                                  <CTableDataCell style={{ fontSize: '0.85rem' }}>
                                    {poliza.valor_cuota
                                      ? `$${Number(poliza.valor_cuota).toLocaleString('es-MX', { minimumFractionDigits: 2 })}`
                                      : '—'}
                                  </CTableDataCell>

                                  {/* Vencimiento */}
                                  <CTableDataCell style={{ fontSize: '0.85rem' }}>
                                    {formatFechaDMY(cuota.vencimiento)}
                                  </CTableDataCell>

                                  {/* Status */}
                                  <CTableDataCell
                                    style={{ fontWeight: 600, color: statusColor, fontSize: '0.85rem' }}
                                  >
                                    {st.label}
                                  </CTableDataCell>

                                  {/* Fecha de pago */}
                                  <CTableDataCell style={{ fontSize: '0.85rem', whiteSpace: 'nowrap' }}>
                                    {cuota.fecha_pago ? (
                                      <>
                                        {formatFechaDMY(cuota.fecha_pago)}
                                        {cuota.monto_pago && (
                                          <span className="text-muted ms-1">
                                            (${Number(cuota.monto_pago).toLocaleString('es-MX', { minimumFractionDigits: 2 })})
                                          </span>
                                        )}
                                      </>
                                    ) : '—'}
                                  </CTableDataCell>

                                  {/* Concepto de pago */}
                                  <CTableDataCell style={{ fontSize: '0.85rem', maxWidth: '220px' }}>
                                    {esPagado && cuota.concepto_pago
                                      ? <span className="d-inline-block text-truncate" style={{ maxWidth: '220px' }} title={cuota.concepto_pago}>{cuota.concepto_pago}</span>
                                      : <span className="text-muted small">—</span>}
                                  </CTableDataCell>

                                  {/* Comprobante (PDF) — only for registered payments */}
                                  <CTableDataCell style={{ fontSize: '0.82rem', whiteSpace: 'nowrap' }}>
                                    {(() => {
                                      if (!esPagado) return <span className="text-muted small">—</span>;
                                      const progress = comprobanteProgress[cuotaKey(poliza.id, cuota.cuota_num)];
                                      if (progress !== undefined) {
                                        return <span className="text-muted small"><CSpinner size="sm" className="me-1" />{progress}%</span>;
                                      }
                                      if (cuota.comprobante_url) {
                                        return (
                                          <div className="d-flex gap-2 align-items-center">
                                            <CButton size="sm" color="link" className="p-0"
                                              style={{ color: '#0071b8', fontSize: '0.82rem', textDecoration: 'none' }}
                                              onClick={() => verComprobante(poliza.id, cuota.cuota_num)}
                                              title="Ver comprobante">
                                              <CIcon icon={cilFile} className="me-1" />Ver PDF ↗
                                            </CButton>
                                            <CButton size="sm" color="link" className="p-0"
                                              style={{ color: '#dc3545', fontSize: '0.82rem', textDecoration: 'none' }}
                                              onClick={() => requestMatPagoAction('remove-doc', poliza.id, cuota.cuota_num, null)}
                                              title="Eliminar comprobante (requiere contraseña)">
                                              <CIcon icon={cilTrash} />
                                            </CButton>
                                          </div>
                                        );
                                      }
                                      const refKey = cuotaKey(poliza.id, cuota.cuota_num);
                                      return (
                                        <>
                                          <input
                                            type="file" accept="application/pdf" style={{ display: 'none' }}
                                            ref={el => { comprobanteInputRefs.current[refKey] = el; }}
                                            onChange={e => handleComprobanteInput(poliza.id, cuota.cuota_num, e)}
                                          />
                                          <CButton size="sm" color="link" className="p-0"
                                            style={{ color: '#899973', fontSize: '0.82rem', textDecoration: 'none' }}
                                            onClick={() => comprobanteInputRefs.current[refKey]?.click()}
                                            title="Subir comprobante en PDF">
                                            <CIcon icon={cilCloudUpload} className="me-1" />Subir PDF
                                          </CButton>
                                        </>
                                      );
                                    })()}
                                  </CTableDataCell>

                                  {/* Acciones */}
                                  <CTableDataCell>
                                    <div className="d-flex gap-2 align-items-center">
                                      {esCancelado ? (
                                        <span className="text-muted small">—</span>
                                      ) : esPagado ? (
                                        <>
                                          <CButton
                                            size="sm" color="link" className="p-0"
                                            style={{ color: '#0071b8', fontSize: '0.82rem', textDecoration: 'none' }}
                                            onClick={() => requestMatPagoAction('edit', poliza.id, cuota.cuota_num, cuota.monto_pago || poliza.valor_cuota)}
                                          >
                                            Editar
                                          </CButton>
                                          <CButton
                                            size="sm" color="link" className="p-0"
                                            style={{ color: '#dc3545', fontSize: '0.82rem', textDecoration: 'none' }}
                                            onClick={() => requestMatPagoAction('remove', poliza.id, cuota.cuota_num, null)}
                                          >
                                            Eliminar pago
                                          </CButton>
                                        </>
                                      ) : (
                                        <CButton
                                          size="sm" color="link" className="p-0"
                                          style={{ color: '#198754', fontSize: '0.82rem', textDecoration: 'none' }}
                                          onClick={() => openPagoModal(poliza.id, cuota.cuota_num, poliza.valor_cuota)}
                                        >
                                          Pagar
                                        </CButton>
                                      )}
                                    </div>
                                  </CTableDataCell>
                                </CTableRow>
                              );
                            })}
                          </CTableBody>
                        </CTable>
                      </div>
                    ))}

                    {segurosMat.length === 0 && (
                      <p className="text-muted small mb-3">No hay registros de seguro para esta gestante.</p>
                    )}

                    {/* Action buttons */}
                    <div className="d-flex gap-2">
                      <CButton
                        color="primary"
                        variant="outline"
                        size="sm"
                        onClick={openNuevoMat}
                        style={{ borderColor: '#899973', color: '#899973' }}
                      >
                        <CIcon icon={cilPlus} className="me-1" />Nuevo registro de seguro
                      </CButton>
                    </div>
                </StaticSection>

                {/* ────────────────────────────────────────────
                    SEGURO DE VIDA
                ──────────────────────────────────────────── */}
                <StaticSection
                  title="Seguro de Vida"
                  subtitle="Cobertura anual y su pago"
                  accent={SEGURO_VIDA_COLOR}
                  icon={cilHeart}
                  right={
                    <CBadge style={{ backgroundColor: SEGURO_VIDA_COLOR }}>
                      {segurosVida.length} registro{segurosVida.length === 1 ? '' : 's'}
                    </CBadge>
                  }
                >

                    {segurosVida.length > 0 && renderFiltroPagos(filtroVida, setFiltroVida, {
                      todos: segurosVida.length,
                      proximos: segurosVida.filter(s => esVidaProxima(s)).length,
                      avisos: segurosVida.filter(s => esVidaAviso(s)).length,
                    }, {
                      todos: '',
                      proximos: `Coberturas que vencen en los próximos ${DIAS_PROXIMOS} días (pago de renovación).`,
                      avisos: 'Sin pago registrado, pago incompleto o cobertura vencida.',
                    })}
                    {segurosVida.length > 0 && !segurosVida.some(s => vidaCoincide(s, filtroVida)) && (
                      <p className="text-muted small mb-3">Ningún seguro de vida coincide con este filtro.</p>
                    )}

                    {/* ── Cards — each with its own inline detail panel ── */}
                    {segurosVida.length > 0 && (
                      <div className="mb-4">
                        {segurosVida.filter(s => vidaCoincide(s, filtroVida)).map((seg) => {
                          const st = getVidaStatus(seg.vencimiento);
                          const isOpen = detailVida === seg.id;
                          const isEditingPago = editingPagoVidaId === seg.id;
                          const pending = pendingPagoVida[seg.id] || {};

                          // Suggested values
                          const sugMonto = seg.valor || '';
                          const sugFecha = new Date().toISOString().split('T')[0];

                          // Difference calculation — use pending monto if staging, else saved
                          const valorNum  = parseFloat(seg.valor) || 0;
                          const liveMonto = pendingPagoVida[seg.id]?.monto ?? seg.pago_monto ?? '';
                          const pagoNum   = parseFloat(liveMonto) || 0;
                          const diff      = valorNum - pagoNum;
                          const hasPago   = !!seg.pago_fecha;

                          return (
                            <div key={seg.id} className="mb-2">
                              {/* ── Header card ── */}
                              <div
                                className="d-flex align-items-center justify-content-between p-3 rounded border"
                                style={{ backgroundColor: '#f8f9fa', borderRadius: isOpen ? '6px 6px 0 0' : '6px' }}
                              >
                                {/* Left: summary fields */}
                                <div className="d-flex gap-4 align-items-center flex-wrap">
                                  <div>
                                    <div className="text-muted small">Estatus</div>
                                    <CBadge color={st.color} style={{ fontSize: '0.8rem' }}>{st.label}</CBadge>
                                  </div>
                                  <div>
                                    <div className="text-muted small">Fecha de alta</div>
                                    <strong>{formatFechaDMY(seg.fecha_alta)}</strong>
                                  </div>
                                  <div>
                                    <div className="text-muted small">Vencimiento cobertura</div>
                                    <strong>{formatFechaDMY(seg.vencimiento)}</strong>
                                  </div>
                                  <div>
                                    <div className="text-muted small">Aseguradora</div>
                                    <span>{seg.aseguradora || '—'}</span>
                                  </div>
                                  {/* Payment indicator */}
                                  {hasPago ? (
                                    <div>
                                      <div className="text-muted small">Pago registrado</div>
                                      <CBadge color="success" style={{ fontSize: '0.78rem' }}>
                                        {formatFechaDMY(seg.pago_fecha)}
                                        {seg.pago_monto ? ` · $${Number(seg.pago_monto).toLocaleString('es-MX', { minimumFractionDigits: 2 })}` : ''}
                                      </CBadge>
                                    </div>
                                  ) : (
                                    <div>
                                      <div className="text-muted small">Pago</div>
                                      <CBadge color="secondary" style={{ fontSize: '0.78rem' }}>Sin pago</CBadge>
                                    </div>
                                  )}
                                  {/* Missing amount — shown in header when diff > 0 */}
                                  {valorNum > 0 && diff > 0 && (
                                    <div>
                                      <div className="text-muted small">Falta</div>
                                      <CBadge color="danger" style={{ fontSize: '0.78rem' }}>
                                        ${diff.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                                      </CBadge>
                                    </div>
                                  )}
                                </div>

                                {/* Right: actions */}
                                <div className="d-flex gap-2 ms-3 flex-shrink-0">
                                  <CButton
                                    size="sm" color="info" variant="outline"
                                    onClick={() => setDetailVida(isOpen ? null : seg.id)}
                                  >
                                    {isOpen ? 'Ocultar' : 'Ver más'}
                                  </CButton>
                                  <CButton
                                    size="sm" color="warning" variant="outline"
                                    onClick={() => requestEditVida(seg)}
                                    title="Editar info general (requiere contraseña)"
                                  >
                                    <CIcon icon={cilLockLocked} className="me-1" />Editar
                                  </CButton>
                                  <CButton
                                    size="sm" color="danger" variant="outline"
                                    onClick={() => setDeleteVidaTarget(seg)}
                                    title="Eliminar este seguro de vida"
                                    aria-label="Eliminar seguro de vida"
                                  >
                                    <CIcon icon={cilTrash} />
                                  </CButton>
                                </div>
                              </div>

                              {/* ── Inline detail panel — directly below its own card ── */}
                              {isOpen && (
                                <div
                                  className="border border-top-0 rounded-bottom p-3"
                                  style={{ backgroundColor: '#fff' }}
                                >
                                  {/* Policy info */}
                                  <CRow className="mb-2">
                                    {[
                                      ['Aseguradora', seg.aseguradora],
                                      ['Gestor', seg.gestor],
                                      ['N° de cuotas', '1 (única)'],
                                      ['Valor', seg.valor ? `$${Number(seg.valor).toLocaleString('es-MX', { minimumFractionDigits: 2 })}` : '—'],
                                      ['Fecha de alta', formatFechaDMY(seg.fecha_alta)],
                                      ['Vencimiento', formatFechaDMY(seg.vencimiento)],
                                    ].map(([label, val]) => (
                                      <CCol md={4} className="mb-2" key={label}>
                                        <div className="text-muted small">{label}</div>
                                        <strong>{val || '—'}</strong>
                                      </CCol>
                                    ))}
                                  </CRow>

                                  {/* Payment section */}
                                  <hr className="my-2" />
                                  <p className="fw-semibold small mb-2 text-uppercase"
                                    style={{ letterSpacing: '0.05em', color: '#899973' }}>
                                    Registro de pago
                                  </p>

                                  {hasPago && !isEditingPago ? (
                                    /* ── Read-only paid state ── */
                                    <div>
                                      <CRow className="mb-2">
                                        <CCol md={3}>
                                          <div className="text-muted small">Monto pagado</div>
                                          <strong>
                                            {seg.pago_monto
                                              ? `$${Number(seg.pago_monto).toLocaleString('es-MX', { minimumFractionDigits: 2 })}`
                                              : '—'}
                                          </strong>
                                        </CCol>
                                        <CCol md={3}>
                                          <div className="text-muted small">Fecha de pago</div>
                                          <strong>{formatFechaDMY(seg.pago_fecha)}</strong>
                                        </CCol>
                                        <CCol md={3}>
                                          <div className="text-muted small">Estado</div>
                                          <CBadge color={diff > 0 ? 'warning' : 'success'}>
                                            {diff > 0 ? 'Pago parcial' : 'Pagado'}
                                          </CBadge>
                                        </CCol>
                                        <CCol md={3}>
                                          <div className="text-muted small">Diferencia</div>
                                          {valorNum > 0 && (
                                            <span style={{ color: diff > 0 ? '#dc3545' : '#198754', fontWeight: 600 }}>
                                              {diff > 0
                                                ? `Falta $${diff.toLocaleString('es-MX', { minimumFractionDigits: 2 })}`
                                                : 'Completo'}
                                            </span>
                                          )}
                                        </CCol>
                                      </CRow>
                                      <CButton
                                        size="sm" color="warning" variant="outline"
                                        onClick={() => requestEditPagoVida(seg)}
                                        title="Editar pago (requiere contraseña)"
                                      >
                                        <CIcon icon={cilLockLocked} className="me-1" />Editar pago
                                      </CButton>
                                    </div>

                                  ) : (
                                    /* ── Payment form (new or editing) ── */
                                    <div>
                                      <p className="text-muted small mb-2">
                                        {isEditingPago
                                          ? 'Modifique la información del pago.'
                                          : 'Registre el pago una vez realizado.'}
                                      </p>
                                    <CRow className="align-items-center g-2">
                                        <CCol md={4}>
                                          <CFormLabel className="fw-semibold small text-muted mb-1">
                                            Monto: <span className="text-danger">*</span>
                                          </CFormLabel>
                                          <CInputGroup>
                                            <CInputGroupText>$</CInputGroupText>
                                            <CFormInput
                                              type="number" min="0" step="0.01"
                                              placeholder={sugMonto ? Number(sugMonto).toFixed(2) : '0.00'}
                                              value={pendingPagoVida[seg.id]?.monto ?? ''}
                                              onChange={e => {
                                                setPendingPagoVida(prev => ({
                                                  ...prev,
                                                  [seg.id]: {
                                                    fecha: prev[seg.id]?.fecha || sugFecha,
                                                    monto: e.target.value,
                                                  },
                                                }));
                                              }}
                                            />
                                          </CInputGroup>
                                          {sugMonto && (
                                            <div className="text-muted" style={{ fontSize: '0.72rem', marginTop: '2px' }}>
                                              Sugerido: ${Number(sugMonto).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                                            </div>
                                          )}
                                        </CCol>

                                        <CCol md={4}>
                                          <CFormLabel className="fw-semibold small text-muted mb-1">
                                            Fecha: <span className="text-danger">*</span>
                                          </CFormLabel>
                                          <CFormInput
                                            type="date"
                                            value={pendingPagoVida[seg.id]?.fecha || sugFecha}
                                            onChange={e => {
                                              setPendingPagoVida(prev => ({
                                                ...prev,
                                                [seg.id]: {
                                                  monto: prev[seg.id]?.monto ?? '',
                                                  fecha: e.target.value,
                                                },
                                              }));
                                            }}
                                          />
                                          <div className="text-muted" style={{ fontSize: '0.72rem', marginTop: '2px' }}>
                                            Sugerida: {sugFecha}
                                          </div>
                                        </CCol>

                                        <CCol md={4} className="d-flex flex-column align-items-start" style={{ paddingTop: '22px' }}>
                                          <div className="d-flex align-items-center gap-2">
                                            <div className="d-flex gap-1">
                                              <CButton
                                                size="sm"
                                                color="success"
                                                disabled={!pendingPagoVida[seg.id]?.monto || !pendingPagoVida[seg.id]?.fecha}
                                                onClick={() => {
                                              if (!isEditingPago) {
                                                // First save — commit pending directly via API
                                                const p = pendingPagoVida[seg.id] || {};
                                                api.put(
                                                  `/api/sort-ges/${id}/seguro-vida/${seg.id}/pago`,
                                                  { monto: p.monto, fecha_pago: p.fecha },
                                                  { withCredentials: true }
                                                ).then(() => {
                                                  setSegurosVida(prev => prev.map(s =>
                                                    s.id === seg.id
                                                      ? { ...s, pago_monto: p.monto, pago_fecha: p.fecha }
                                                      : s
                                                  ));
                                                  setPendingPagoVida(prev => { const n = { ...prev }; delete n[seg.id]; return n; });
                                                  setEditingPagoVidaId(null);
                                                  showNotification('success', isEditingPago ? 'Pago actualizado' : 'Pago registrado correctamente');
                                                }).catch(() => showNotification('danger', 'Error al guardar el pago'));
                                              } else {
                                                saveVidaPago(seg.id);
                                              }
                                            }}
                                              >
                                                <CIcon icon={cilSave} className="me-1" />Guardar
                                              </CButton>
                                              {isEditingPago && (
                                                <CButton
                                                  size="sm" color="secondary" variant="ghost"
                                                  onClick={() => {
                                                    setEditingPagoVidaId(null);
                                                    setPendingPagoVida(prev => { const n = { ...prev }; delete n[seg.id]; return n; });
                                                  }}
                                                >
                                                  Cancelar
                                                </CButton>
                                              )}
                                            </div>
                                            {/* Difference — inline next to button so it never shifts the button */}
                                            {valorNum > 0 && pendingPagoVida[seg.id]?.monto && (
                                              <span style={{ fontSize: '0.80rem', whiteSpace: 'nowrap' }}>
                                                {diff > 0 ? (
                                                  <span className="text-danger fw-semibold">Falta ${diff.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</span>
                                                ) : diff < 0 ? (
                                                  <span className="text-warning fw-semibold">+${Math.abs(diff).toLocaleString('es-MX', { minimumFractionDigits: 2 })}</span>
                                                ) : (
                                                  <span className="text-success fw-semibold">✓ Completo</span>
                                                )}
                                              </span>
                                            )}
                                          </div>
                                        </CCol>
                                      </CRow>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Empty state */}
                    {segurosVida.length === 0 && (
                      <p className="text-muted small mb-3">No hay seguros de vida registrados.</p>
                    )}

                    {/* "Nuevo seguro" button */}
                    <CButton
                      color="primary"
                      variant="outline"
                      size="sm"
                      onClick={openNuevoVida}
                      style={{ borderColor: '#899973', color: '#899973' }}
                    >
                      <CIcon icon={cilPlus} className="me-1" />Nuevo seguro
                    </CButton>
                </StaticSection>
              </>
            </CTabPane>

            {/* ── PSICO SOCIAL ───────────────────────────────── */}
            <CTabPane visible={activeTab === 'psico-social'}>
              {renderIndicarDescarteButton()}
              <>

                {/* ════════════════════════════════════════════
                    PSICO INICIAL
                ════════════════════════════════════════════ */}
                <StaticSection title="Psico Inicial">
                  <div style={{ padding: '4px 0' }}>
                    <div style={{ display: 'inline-block', minWidth: '580px' }}>
                      {psicoInicial.map((row, idx) => {
                        const sec      = `psico_row_${row.id}`;
                        const hasFecha = !!row.fecha;
                        const hasEstado = !!row.estado;
                        const hasRec   = !!row.recomendacion;
                        const anyFilled = hasFecha || hasEstado || hasRec;
                        // Recomendación options depend on the etapa — some
                        // etapas (Estudios Socio Económicos) don't have one at all.
                        const recomendacionOptsForEtapa = RECOMENDACION_OPTS_BY_ETAPA[row.etapa];
                        return (
                          <div
                            key={row.id}
                            className="d-flex align-items-center psico-row"
                            style={{
                              gap: '0',
                              padding: '5px 8px',
                              borderBottom: idx < psicoInicial.length - 1 ? '1px solid #f0f0f0' : 'none',
                              backgroundColor: anyFilled ? '#f8f8f8' : 'transparent',
                              borderRadius: '4px',
                            }}
                          >
                            {/* Etapa */}
                            <div style={{ width: '200px', flexShrink: 0, paddingRight: '16px' }}>
                              <span style={{ color: '#0098b3', fontSize: '0.9rem', fontWeight: anyFilled ? 600 : 400 }}>
                                {row.etapa}
                              </span>
                            </div>

                            {/* Fecha */}
                            <div
                              className="psico-field"
                              style={{
                                width: '145px', flexShrink: 0, paddingRight: '16px',
                              }}
                            >
                              <div style={hasFecha ? {
                                borderBottom: '2px solid #0098b3',
                                backgroundColor: 'rgba(0,152,179,0.06)',
                                borderRadius: '3px 3px 0 0',
                              } : {}}>
                                {renderTableInput(
                                  sec, 'fecha', row.fecha,
                                  e => handlePsicoInicialChange(row.id, 'fecha', e.target.value),
                                  'date'
                                )}
                              </div>
                            </div>

                            {/* Estado */}
                            <div
                              className="psico-field"
                              style={{ width: '160px', flexShrink: 0, paddingRight: '16px' }}
                            >
                              <div style={hasEstado ? {
                                borderBottom: '2px solid #0098b3',
                                backgroundColor: 'rgba(0,152,179,0.06)',
                                borderRadius: '3px 3px 0 0',
                              } : {}}>
                                {renderTableSelect(
                                  sec, 'estado', row.estado,
                                  e => handlePsicoInicialChange(row.id, 'estado', e.target.value),
                                  estadoPsicoOpts
                                )}
                              </div>
                            </div>

                            {/* Recomendación / condición — the option set varies by
                                etapa (Psicométrico uses "Apta" instead of "Recomendable") */}
                            <div
                              className="psico-field"
                              style={{ width: '175px', flexShrink: 0 }}
                            >
                              {recomendacionOptsForEtapa ? (
                                <div style={hasRec ? {
                                  borderBottom: '2px solid #0098b3',
                                  backgroundColor: 'rgba(0,152,179,0.06)',
                                  borderRadius: '3px 3px 0 0',
                                } : {}}>
                                  {renderTableSelect(
                                    sec, 'recomendacion', row.recomendacion,
                                    e => handlePsicoInicialChange(row.id, 'recomendacion', e.target.value),
                                    recomendacionOptsForEtapa
                                  )}
                                </div>
                              ) : (
                                <span className="text-muted small">—</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </StaticSection>

                {/* ════════════════════════════════════════════
                    SEGUIMIENTO PSICOLÓGICO
                ════════════════════════════════════════════ */}
                <StaticSection title="Seguimiento Psicológico">

                    {/* "Nuevo seguimiento" button */}
                    <div className="mb-3">
                      <CButton
                        color="primary"
                        variant="outline"
                        size="sm"
                        onClick={() => addSeguimiento()}
                        style={{ borderColor: '#0098b3', color: '#0098b3' }}
                      >
                        <CIcon icon={cilPlus} className="me-1" />Nuevo seguimiento
                      </CButton>
                    </div>

                    {seguimientos.length === 0 && (
                      <p className="text-muted small">No hay seguimientos registrados.</p>
                    )}

                    {/* One collapsible row per seguimiento (cita): Etapa · Motivo · SEG SDG ·
                        Complemento · Incidencia, then the cita (Fecha, buttons, Reporte, Resolución,
                        Observaciones | history) and the protected notes */}
                    {seguimientos.map((seg, idx) => {
                      const isOpen = seguimientoOpen.includes(seg.id);
                      const st = segStatus(seg);
                      const etapa = getEtapaPsico(seg.etapa);
                      const lbl = prenatalLbl;
                      // Etapa options: in gestation order; an SDG one opens with its Pre Natal cita
                      const usadas = new Set(seguimientos.filter(o => o.id !== seg.id).map(o => o.etapa).filter(Boolean));
                      const opcionEtapa = (e) => {
                        const actual = e.key === seg.etapa;
                        const desde = e.semana != null ? psicoStatusDesdePrenatal(prenatalDeSemana(e.semana)) : 'programar';
                        const registrada = usadas.has(e.key) && e.key !== ETAPA_PSICO_ABRIR;
                        const disponible = actual || (!registrada && !!desde);
                        const estado = actual ? '' : registrada ? ' — ✓ registrada' : !desde ? ' — Pre Natal sin programar' : '';
                        return (
                          <option key={e.key} value={e.key} disabled={!disponible}
                            style={{ color: !disponible ? '#9e9e9e' : e.alerta ? ROJO_PN : '#222' }}>
                            {e.label}{estado}
                          </option>
                        );
                      };
                      const prenatal = etapa?.semana != null ? prenatalDeSemana(etapa.semana) : null;
                      const prenatalSt = prenatal ? computeCitaStatus(prenatal) : null;
                      const history = seg.no_acudio || [];
                      const sinFecha = !seg.programar;
                      const concluida = seg.asistencia === 'asistio';
                      const resol = RESOLUCION_OPTIONS_PRENATAL.find(o => o.value === seg.resolucion);
                      const selCol = (field, opts, placeholder = 'Seleccionar...') => (
                        <CFormSelect size="sm" value={seg[field] || ''} aria-label={field}
                          onChange={(e) => updateSeguimiento(seg.id, field, e.target.value)}>
                          <option value="">{placeholder}</option>
                          {opts.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                          {seg[field] && !opts.some(o => o.value === seg[field]) && <option value={seg[field]}>{seg[field]} (anterior)</option>}
                        </CFormSelect>
                      );

                      return (
                        <div key={seg.id} className="mb-1">
                          {/* ── Header: Etapa · Fecha de cita · Status ── */}
                          <div className="cita-row" role="button" tabIndex={0} aria-expanded={isOpen}
                            style={{ backgroundColor: '#d9eef3' }}
                            onClick={() => toggleSeguimientoOpen(seg.id)}
                            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleSeguimientoOpen(seg.id); } }}>
                            <div className="cita-row__cell">
                              <span className="cita-row__value cita-row__motivo">{etapa?.label || seg.etapa || `Seguimiento ${idx + 1}`}</span>
                            </div>
                            <div className="cita-row__cell">
                              <span className="cita-row__label">Fecha</span>
                              <span className="cita-row__value">{seg.programar ? formatYmdShort(seg.programar) : '—'}</span>
                              {seg.programar && st.reagendada && <CitaR />}
                            </div>
                            <div className="cita-row__cell">
                              <span className="cita-row__label">Motivo</span>
                              <span className="cita-row__value">{MOTIVOS_PSICO.find(m => m.value === seg.motivo)?.label || '—'}</span>
                            </div>
                            <div className="cita-row__cell">
                              <span className="cita-row__label">Resolución</span>
                              <span className="cita-row__value">{resol?.label || '—'}</span>
                            </div>
                            <div className="cita-row__cell">
                              <span className="cita-row__label">Status</span>
                              <span className="cita-row__status" style={{ color: st.hex }}>{st.label}</span>
                            </div>
                            <div className="d-flex align-items-center gap-1 justify-content-end">
                              <CButton size="sm" color="danger" variant="ghost" className="py-0"
                                onClick={e => { e.stopPropagation(); deleteSeguimiento(seg.id); }}
                                onKeyDown={(e) => e.stopPropagation()} title="Eliminar seguimiento">
                                <CIcon icon={cilTrash} />
                              </CButton>
                              <CIcon icon={isOpen ? cilChevronTop : cilChevronBottom} style={{ color: '#444' }} />
                            </div>
                          </div>

                          {isOpen && (
                            <div className="p-3 bg-white" style={{ border: '2px solid #d9eef3', borderTop: 'none' }}>
                              <div className="small mb-3" style={{ color: '#555' }}>
                                Se despliega la opción de las citas correctamente en su tiempo de gestación y SDG
                              </div>
                              {/* Etapa · Motivo de Cita (+ SEG SDG · Status) */}
                              <CRow>
                                <CCol md={5} className="mb-3">
                                  {lbl('Etapa')}
                                  <CFormSelect size="sm" aria-label="Etapa" value={seg.etapa || ''}
                                    style={{ color: etapa?.alerta ? ROJO_PN : undefined }}
                                    onChange={(e) => {
                                      const v = e.target.value;
                                      updateSegFields(seg.id, {
                                        etapa: v, motivo: motivoPsicoDeEtapa(v),
                                        ...(v ? { eventos: segConEvento(seg, `Etapa: ${getEtapaPsico(v)?.label}`) } : {}),
                                      });
                                    }}>
                                    <option value="">Seleccionar...</option>
                                    {ETAPAS_PSICO.map(opcionEtapa)}
                                    {seg.etapa && !etapa && <option value={seg.etapa}>{seg.etapa} (anterior)</option>}
                                  </CFormSelect>
                                </CCol>
                                <CCol md={7} className="mb-3">
                                  <div className="d-flex align-items-center gap-2 mb-2">
                                    <span style={{ minWidth: 110 }}>{lbl('Motivo de Cita')}</span>
                                    <CFormInput size="sm" readOnly aria-label="Motivo de cita" style={{ maxWidth: 220, backgroundColor: '#e9ecef', color: seg.motivo === 'caso_en_curso' ? ROJO_PN : undefined }}
                                      value={MOTIVOS_PSICO.find(m => m.value === seg.motivo)?.label || ''} placeholder="Según la etapa" />
                                  </div>
                                  {/* SEG SDG: date and status of the Pre Natal cita of that week */}
                                  {etapa?.semana != null && (
                                    <div className="d-flex align-items-center gap-2 flex-wrap">
                                      <span style={{ minWidth: 110 }}>{lbl('SEG SDG')}</span>
                                      <CFormInput type="date" size="sm" readOnly value={prenatal?.fecha_cita || ''} aria-label="Fecha de la cita Pre Natal"
                                        style={{ maxWidth: 160, backgroundColor: '#e9ecef' }} title="Fecha de la cita Pre Natal de esta semana" />
                                      {lbl('Status')}
                                      <span className="small fw-bold fst-italic" style={{ color: prenatalSt ? (CITA_STATUS_TEXT_COLOR[prenatalSt.key] || '#6c757d') : '#9e9e9e' }}>
                                        {prenatalSt ? (prenatal.asistencia === 'asistio' ? 'Concluida' : prenatalSt.label) : 'Sin cita Pre Natal'}
                                      </span>
                                    </div>
                                  )}
                                </CCol>
                              </CRow>
                              {/* Complemento · Incidencia */}
                              <CRow>
                                <CCol md={5} className="mb-3">
                                  {lbl('Complemento')}
                                  {selCol('complemento', COMPLEMENTOS_PSICO)}
                                </CCol>
                                <CCol md={5} className="mb-3">
                                  {lbl('Incidencia')}
                                  {selCol('incidencia', INCIDENCIAS_PSICO)}
                                </CCol>
                              </CRow>

                              {/* Fecha de Cita + Status + buttons */}
                              <div className="d-flex align-items-center gap-2 flex-wrap mb-3 mt-2">
                                <span style={{ minWidth: 150 }}>{lbl('Fecha de Cita')}</span>
                                <CFormInput type="date" size="sm" value={seg.programar || ''} aria-label="Fecha de cita"
                                  style={{ maxWidth: 160, backgroundColor: seg.programar ? '#f3f3f3' : undefined }}
                                  readOnly={!!seg.programar} title={seg.programar ? 'Para cambiar la fecha usa "Reagendar"' : undefined}
                                  onChange={(e) => {
                                    const v = e.target.value;
                                    if (!seg.programar && v) updateSegFields(seg.id, { programar: v, eventos: segConEvento(seg, `Cita agendada para ${formatYmdShort(v)}`) });
                                  }} />
                                {lbl('Status')}
                                <span className="small fw-bold fst-italic me-2" style={{ color: st.hex }}>{st.label}</span>
                                {pillBtn('Confirmar WhatsApp', PREPA_COLORS.whatsapp, {
                                  onClick: () => updateSegFields(seg.id, { confirmada: true, eventos: segConEvento(seg, 'Confirmada por WhatsApp') }),
                                  disabled: sinFecha || seg.confirmada, done: seg.confirmada,
                                  title: seg.confirmada ? 'Bloqueado: para cambiarlo usa "Reagendar"' : sinFecha ? 'Primero selecciona la fecha' : undefined,
                                })}
                                {pillBtn(`Reagendar${history.length ? ` (${history.length})` : ''}`, PREPA_COLORS.reagendar, {
                                  onClick: () => updateSegFields(seg.id, {
                                    no_acudio: [...history, { fecha_cita: seg.programar, remarcada: todayYmd(), confirmada: !!seg.confirmada }],
                                    programar: '', confirmada: false, asistencia: '', eventos: segConEvento(seg, 'Reagendada'),
                                  }),
                                  disabled: sinFecha, title: sinFecha ? 'No hay fecha que reagendar' : 'Borra la fecha para seleccionar una nueva',
                                })}
                                {pillBtn('Concluir Cita', '#2b3a8c', {
                                  onClick: () => updateSegFields(seg.id, { asistencia: 'asistio', eventos: segConEvento(seg, 'Cita concluida') }),
                                  disabled: sinFecha || concluida || !seg.resolucion, done: concluida,
                                  title: concluida ? 'Bloqueado: para cambiarlo usa "Reagendar"' : sinFecha ? 'Primero selecciona la fecha'
                                    : !seg.resolucion ? 'Primero selecciona la Resolución' : undefined,
                                })}
                              </div>
                              {/* Entrega de Reporte · Resolución */}
                              <div className="d-flex align-items-center gap-2 flex-wrap mb-3">
                                <span style={{ minWidth: 150 }}>{lbl('Entrega de Reporte:')}</span>
                                <CFormInput type="date" size="sm" value={seg.entrega_reporte || ''} aria-label="Entrega de reporte" style={{ maxWidth: 160 }}
                                  onChange={(e) => updateSeguimiento(seg.id, 'entrega_reporte', e.target.value)} />
                                <span className="ms-lg-3">{lbl('Resolución :')}</span>
                                <CFormSelect size="sm" aria-label="Resolución" value={seg.resolucion || ''} style={{ maxWidth: 230, color: resol?.alerta ? ROJO_PN : undefined }}
                                  onChange={(e) => updateSegFields(seg.id, {
                                    resolucion: e.target.value,
                                    ...(e.target.value ? { eventos: segConEvento(seg, `Resolución: ${RESOLUCION_OPTIONS_PRENATAL.find(o => o.value === e.target.value)?.label}`) } : {}),
                                  })}>
                                  <option value="">Seleccionar...</option>
                                  {RESOLUCION_OPTIONS_PRENATAL.map(o => (
                                    <option key={o.value} value={o.value} style={{ color: o.alerta ? ROJO_PN : '#222' }}>{o.label}</option>
                                  ))}
                                </CFormSelect>
                              </div>
                              {/* Observaciones | history */}
                              <CRow className="mb-3">
                                <CCol md={7}>
                                  {lbl('Observaciones:')}
                                  <CFormTextarea rows={4} size="sm" value={seg.observaciones || ''} placeholder="Observaciones"
                                    onChange={(e) => updateSeguimiento(seg.id, 'observaciones', e.target.value)} />
                                </CCol>
                                <CCol md={5} style={{ borderLeft: '1px solid #8fa3d1' }}>
                                  {(seg.eventos || []).length === 0 ? (
                                    <div className="small text-muted mt-4">Sin movimientos</div>
                                  ) : (
                                    <ul className="list-unstyled small mb-0 mt-2 text-end">
                                      {seg.eventos.map((h, i) => (
                                        <li key={i} className="mb-1">{formatYmdShort(h.fecha)} - {h.evento}{h.usuario ? ` - ${h.usuario}` : ''}</li>
                                      ))}
                                    </ul>
                                  )}
                                </CCol>
                              </CRow>

                              {/* ── Historial de seguimiento (protected notes) — password-gated ── */}
                              <div className="mb-1">
                                <CFormLabel className="fw-semibold small text-muted">Historial de seguimiento (confidencial):</CFormLabel>
                                {historialUnlocked[seg.id] ? (
                                  <div>
                                    <CFormTextarea rows={3} size="sm" value={seg.historial}
                                      onChange={e => updateSeguimiento(seg.id, 'historial', e.target.value)}
                                      placeholder="Notas del seguimiento…" />
                                    <div className="text-end mt-1">
                                      <CButton size="sm" color="secondary" variant="ghost"
                                        onClick={() => setHistorialUnlocked(prev => { const n = { ...prev }; delete n[seg.id]; return n; })}
                                        title="Ocultar historial">
                                        <CIcon icon={cilLockLocked} className="me-1" />Ocultar
                                      </CButton>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="d-flex align-items-center gap-2 p-2 rounded"
                                    style={{ backgroundColor: '#f8f9fa', border: '1px dashed #ced4da' }}>
                                    <CIcon icon={cilLockLocked} className="text-muted" />
                                    <span className="text-muted small">Contenido protegido</span>
                                    <CButton size="sm" color="warning" variant="outline" className="ms-auto"
                                      onClick={() => requestHistorialUnlock(seg.id)}>
                                      <CIcon icon={cilLockLocked} className="me-1" />Desbloquear
                                    </CButton>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                </StaticSection>
              </>
            </CTabPane>

            {/* ── CITA PREVIA ────────────────────────────────── */}
            <CTabPane visible={activeTab === 'cita-previa'}>
              {renderIndicarDescarteButton()}

              {/* Sub-tabs — each holds its own independent list of citas (maroon bar, "|" separated).
                  The ones after Iniciales stay locked until its 3 citas allow it (getInicialesAcceso). */}
              <div className="cita-subtabs mb-3">
                {/* Title of the selected sub-tab, at the left of the bar */}
                <h5 className="cita-subtabs__title mb-0">
                  {citaPreviaActiveTab === TAB_TODAS
                    ? 'All'
                    : (CITA_PREVIA_TABS.find((t) => t.id === citaPreviaActiveTab) || CITA_PREVIA_TABS[0]).label}
                </h5>
                <div className="cita-subtabs__tabs" role="tablist" aria-label="Secciones de cita previa">
                {/* "All": every cita of every section */}
                <button type="button" role="tab" aria-selected={citaPreviaActiveTab === TAB_TODAS}
                  className={`cita-subtabs__tab${citaPreviaActiveTab === TAB_TODAS ? ' is-active' : ''}`}
                  onClick={() => setCitaPreviaActiveTab(TAB_TODAS)}>
                  All
                </button>
                <span className="cita-subtabs__sep" aria-hidden="true">|</span>
                {CITA_PREVIA_TABS.map((tab, i) => {
                  const bloqueadoIniciales = tab.id !== 'iniciales' && !inicialesAcceso.ok;
                  const bloqueadoTratamiento = tab.id === 'prepa_transfer' && tratamientosActivos.length > 0;
                  const bloqueado = bloqueadoIniciales || bloqueadoTratamiento;
                  return (
                    <React.Fragment key={tab.id}>
                      {i > 0 && <span className="cita-subtabs__sep" aria-hidden="true">|</span>}
                      <button type="button" role="tab" aria-selected={citaPreviaActiveTab === tab.id}
                        className={`cita-subtabs__tab${citaPreviaActiveTab === tab.id ? ' is-active' : ''}${bloqueado ? ' is-locked' : ''}`}
                        title={bloqueadoIniciales ? 'Bloqueado: depende de la Resolución de las citas de Iniciales'
                          : bloqueadoTratamiento ? 'Bloqueado: hay tratamientos previos activos (bloqueados)' : undefined}
                        onClick={() => setCitaPreviaActiveTab(tab.id)}>
                        {bloqueado && <CIcon icon={cilLockLocked} size="sm" className="me-1" />}
                        {tab.label}
                      </button>
                    </React.Fragment>
                  );
                })}
                </div>
              </div>

              <CTabContent>
                <CTabPane visible={citaPreviaActiveTab === TAB_TODAS}>
                  {citaPreviaActiveTab === TAB_TODAS && renderTodasCitas()}
                </CTabPane>
                {CITA_PREVIA_TABS.map((tab) => (
                  <CTabPane key={tab.id} visible={citaPreviaActiveTab === tab.id}>
                    {tab.id === 'iniciales' ? (
                      <>
                        {/* Iniciales: only its 3 citas (no Laboratorios block) */}
                        {inicialesAcceso.reason === 'no_apta' && renderInicialesAviso()}
                        {renderCitaBlock(tab, 'cita')}
                      </>
                    ) : !inicialesAcceso.ok ? (
                      renderInicialesAviso()
                    ) : tab.id === 'prepa_transfer' && tratamientosActivos.length > 0 ? (
                      renderTratamientoAviso()
                    ) : (
                      <>
                        {/* Each sub-tab: a "Citas" block and a "Laboratorios" block
                            (Prepa/Transfer: Preparaciones, then their Transferencias) */}
                        {renderCitaBlock(tab, 'cita')}
                        {/* Pre Natal has no Laboratorios block; Prepa/Transfer shows its Transferencias instead */}
                        {!SIN_LABORATORIOS.includes(tab.id) && (
                          <>
                            <div className="my-3" style={{ height: 6, backgroundColor: '#a14567' }} aria-hidden="true" />
                            {tab.id === 'prepa_transfer' ? renderTransferenciasBlock(tab) : renderCitaBlock(tab, 'laboratorio')}
                          </>
                        )}
                      </>
                    )}
                  </CTabPane>
                ))}
              </CTabContent>
            </CTabPane>

          </CTabContent>

          {/* ── Global action buttons ─────────────────────── */}
          <CRow className="mt-4">
            <CCol className="d-flex justify-content-between">
              <CButton color="secondary" variant="outline" onClick={goBackToList}>
                <CIcon icon={cilArrowLeft} className="me-2" />Volver a la lista
              </CButton>
              <CButton color="primary" className="app-button" onClick={handleSave} disabled={saving}>
                {saving ? (
                  <><CSpinner size="sm" className="me-2" />Guardando...</>
                ) : (
                  <><CIcon icon={cilSave} className="me-2" />Guardar cambios</>
                )}
              </CButton>
            </CCol>
          </CRow>
        </CCardBody>
      </CCard>

      {/* ── Confirm lock modal ─────────────────────────────── */}
      <CModal
        visible={showConfirmModal}
        onClose={cancelFieldLock}
        backdrop="static"
        keyboard={false}
      >
        <CModalHeader><CModalTitle>Confirmar y bloquear campo</CModalTitle></CModalHeader>
        <CModalBody>
          <p>¿Desea guardar y bloquear este campo?</p>
          {pendingFieldLock.field && (
            <p><strong>Campo:</strong> {pendingFieldLock.field.replace(/_/g, ' ')}</p>
          )}
          {pendingFieldLock.value && (
            <p><strong>Valor:</strong> {String(pendingFieldLock.value)}</p>
          )}
          <p className="text-muted small">
            Una vez bloqueado, necesitará la contraseña de administrador para editarlo.
          </p>
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={cancelFieldLock}>Cancelar</CButton>
          <CButton color="primary" onClick={confirmFieldLock}
            style={{ backgroundColor: '#d97ea1', borderColor: '#d97ea1' }}>
            Guardar y bloquear
          </CButton>
        </CModalFooter>
      </CModal>

      {/* ── Unlock password modal ──────────────────────────── */}
      <CModal className="sortges-page" visible={showPasswordModal} onClose={cancelUnlock}>
        <CModalHeader><CModalTitle>Desbloquear campo</CModalTitle></CModalHeader>
        <CModalBody>
          <p>Ingrese la contraseña de administrador para desbloquear este campo:</p>
          <CFormInput
            type="password" value={unlockPassword}
            onChange={(e) => setUnlockPassword(e.target.value)}
            placeholder="Contraseña"
            onKeyDown={(e) => { if (e.key === 'Enter') verifyPasswordAndUnlock(); }}
            invalid={!!passwordError}
          />
          {passwordError && <div className="text-danger small mt-1">{passwordError}</div>}
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={cancelUnlock}>Cancelar</CButton>
          <CButton color="primary" onClick={verifyPasswordAndUnlock}>Desbloquear</CButton>
        </CModalFooter>
      </CModal>

      {/* ── Modal: Nuevo / Editar Seguro de Vida ──────────── */}
      <CModal className="sortges-page" visible={modalVida === 'new'} onClose={() => setModalVida(null)} size="lg">
        <CModalHeader>
          <CModalTitle>{editingVidaId !== null ? 'Editar seguro de vida' : 'Nuevo seguro de vida'}</CModalTitle>
        </CModalHeader>
        <CModalBody>
          <CRow>
            {/* Fecha de alta */}
            <CCol md={6} className="mb-3">
              <CFormLabel>Fecha de alta: <span className="text-danger">*</span></CFormLabel>
              <CFormInput
                type="date"
                value={formVida.fecha_alta}
                onChange={e => {
                  const fa = e.target.value;
                  const autoVenc = computeVidaVencimiento(fa);
                  setFormVida(p => ({
                    ...p,
                    fecha_alta: fa,
                    // Only auto-fill vencimiento if user hasn't overridden it yet
                    vencimiento: p.vencimiento === computeVidaVencimiento(p.fecha_alta) || !p.vencimiento
                      ? autoVenc
                      : p.vencimiento,
                  }));
                }}
              />
            </CCol>

            {/* Aseguradora */}
            <CCol md={6} className="mb-3">
              <CFormLabel>Aseguradora:</CFormLabel>
              <CFormInput
                placeholder="Ej. GNP, Metlife…"
                value={formVida.aseguradora}
                onChange={e => setFormVida(p => ({ ...p, aseguradora: e.target.value }))}
              />
            </CCol>

            {/* Gestor */}
            <CCol md={6} className="mb-3">
              <CFormLabel>Gestor:</CFormLabel>
              <CFormInput
                placeholder="Nombre del gestor"
                value={formVida.gestor}
                onChange={e => setFormVida(p => ({ ...p, gestor: e.target.value }))}
              />
            </CCol>

            {/* N° de cuotas — always 1, fixed */}
            <CCol md={3} className="mb-3">
              <CFormLabel>N° de cuotas:</CFormLabel>
              <CInputGroup>
                <CFormInput
                  type="number"
                  value="1"
                  disabled
                  style={{ backgroundColor: '#e9ecef', fontWeight: 600, textAlign: 'center' }}
                />
                <CInputGroupText
                  style={{ backgroundColor: '#e9ecef', fontSize: '0.75rem', color: '#6c757d' }}
                >
                  Fijo
                </CInputGroupText>
              </CInputGroup>
              <div className="text-muted" style={{ fontSize: '0.72rem', marginTop: '3px' }}>
                El seguro de vida siempre es una cuota única
              </div>
            </CCol>

            {/* Valor */}
            <CCol md={3} className="mb-3">
              <CFormLabel>Valor:</CFormLabel>
              <CInputGroup>
                <CInputGroupText>$</CInputGroupText>
                <CFormInput
                  type="number" min="0" step="0.01" placeholder="0.00"
                  value={formVida.valor}
                  onChange={e => setFormVida(p => ({ ...p, valor: e.target.value }))}
                />
              </CInputGroup>
            </CCol>

            {/* Vencimiento — auto-suggested from fecha_alta + 1 year */}
            <CCol md={6} className="mb-3">
              <CFormLabel>
                Vencimiento cobertura:
                {formVida.fecha_alta && (
                  <span className="text-muted ms-2" style={{ fontSize: '0.75rem' }}>
                    (sugerido: {computeVidaVencimiento(formVida.fecha_alta)})
                  </span>
                )}
              </CFormLabel>
              <CFormInput
                type="date"
                value={formVida.vencimiento}
                onChange={e => setFormVida(p => ({ ...p, vencimiento: e.target.value }))}
              />
            </CCol>
          </CRow>
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={() => setModalVida(null)}>Cancelar</CButton>
          <CButton
            color="primary"
            onClick={saveVida}
            disabled={!formVida.fecha_alta}
            style={{ backgroundColor: '#899973', borderColor: '#899973' }}
          >
            <CIcon icon={cilSave} className="me-1" />
            {editingVidaId !== null ? 'Actualizar' : 'Registrar'}
          </CButton>
        </CModalFooter>
      </CModal>

      {/* ── Modal: Contraseña para editar Seguro de Vida ──── */}
      <CModal className="sortges-page" visible={showVidaEditModal} onClose={cancelVidaEdit}>
        <CModalHeader>
          <CModalTitle>
            <CIcon icon={cilLockLocked} className="me-2 text-warning" />
            Editar seguro de vida
          </CModalTitle>
        </CModalHeader>
        <CModalBody>
          <p className="text-muted small mb-3">
            Ingrese la contraseña para habilitar la edición de este seguro.
          </p>
          <CFormLabel>Contraseña:</CFormLabel>
          <CFormInput
            type="password"
            value={vidaEditPassword}
            onChange={e => setVidaEditPassword(e.target.value)}
            placeholder="Contraseña"
            onKeyDown={e => { if (e.key === 'Enter') confirmVidaEdit(); }}
            invalid={!!vidaEditPasswordError}
            autoFocus
          />
          {vidaEditPasswordError && (
            <div className="text-danger small mt-1">{vidaEditPasswordError}</div>
          )}
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={cancelVidaEdit}>Cancelar</CButton>
          <CButton color="warning" onClick={confirmVidaEdit} disabled={!vidaEditPassword}>
            <CIcon icon={cilLockUnlocked} className="me-1" />Desbloquear
          </CButton>
        </CModalFooter>
      </CModal>

      {/* ── Modal: Nuevo / Editar registro de seguro (Gastos Médicos Mayores) ───
           Same fields as Listado de seguros; GESCA/GESTA = this register. */}
      <CModal className="sortges-page" visible={modalMat === 'new'} onClose={closeMatModal} size="lg" alignment="center">
        <CModalHeader>
          <CModalTitle>
            {editingMatId !== null ? 'Editar registro de seguro' : 'Nuevo registro de seguro'}
            <div className="text-muted fw-normal" style={{ fontSize: '0.78rem' }}>Seguro de Gastos Médicos Mayores</div>
          </CModalTitle>
        </CModalHeader>
        <CModalBody>
          {matFormError && <CAlert color="danger" className="py-2">{matFormError}</CAlert>}
          <SeguroFormFields
            form={formMat}
            setForm={setFormMat}
            gestante={registroInicial.nombre_completo || candidate?.nombre_completo || `Candidato #${id}`}
            original={editingMatOriginal}
          />

          {/* ── Payment calendar preview ── */}
          {formMat.tipo_pago && formMat.fecha_alta
            && (editingMatId === null || willRebuildPagos(formMat, editingMatOriginal)) && (() => {
            const pagos = buildPagos(formMat.tipo_pago, formMat.valor_cuota, formMat.fecha_alta);
            const cfg = TIPO_PAGO_CONFIG[formMat.tipo_pago];
            const valorNum = parseFloat(formMat.valor_cuota) || 0;
            const totalNum = valorNum * cfg.cuotas;
            return (
              <div className="mt-3">
                {/* Header bar */}
                <div
                  className="d-flex align-items-center px-3 py-2"
                  style={{
                    backgroundColor: '#f8f9fa',
                    borderRadius: '6px 6px 0 0',
                    border: '1px solid #dee2e6',
                  }}
                >
                  <span style={{ width: '70px', fontWeight: 700, fontSize: '0.80rem', color: '#899973' }}>
                    Cuota
                  </span>
                  <span style={{ flex: 1, fontWeight: 700, fontSize: '0.80rem' }}>
                    Fecha de pago — {cfg.label} ({cfg.cuotas} cuota{cfg.cuotas > 1 ? 's' : ''})
                  </span>
                  <span style={{ width: '110px', fontWeight: 700, fontSize: '0.80rem', textAlign: 'right' }}>
                    Monto
                  </span>
                </div>

                {/* Rows */}
                <div
                  style={{
                    border: '1px solid #dee2e6',
                    borderTop: 'none',
                    borderRadius: '0 0 6px 6px',
                    overflow: 'hidden',
                  }}
                >
                  {pagos.map((c, idx) => (
                    <div
                      key={c.cuota_num}
                      className="d-flex align-items-center px-3 py-1"
                      style={{
                        borderBottom: idx < pagos.length - 1 ? '1px solid #f0f0f0' : 'none',
                        backgroundColor: '#fff',
                        fontSize: '0.83rem',
                      }}
                    >
                      <span style={{ width: '70px', fontWeight: 600, color: '#899973' }}>
                        {c.cuota_num}/{c.total}
                      </span>
                      <span style={{ flex: 1 }}>{formatFechaDMY(c.vencimiento)}</span>
                      <span style={{ width: '110px', textAlign: 'right' }}>
                        {valorNum > 0
                          ? `$${valorNum.toLocaleString('es-MX', { minimumFractionDigits: 2 })}`
                          : <span className="text-muted">—</span>}
                      </span>
                    </div>
                  ))}

                  {/* Total row */}
                  {valorNum > 0 && (
                    <div
                      className="d-flex align-items-center px-3 py-1"
                      style={{ backgroundColor: '#f8f9fa', borderTop: '1px solid #dee2e6', fontSize: '0.83rem' }}
                    >
                      <span style={{ flex: 1, fontWeight: 700, textAlign: 'right', paddingRight: '8px' }}>
                        Total estimado:
                      </span>
                      <span style={{ width: '110px', fontWeight: 700, textAlign: 'right', color: '#899973' }}>
                        ${totalNum.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" variant="outline" onClick={closeMatModal}>Cancelar</CButton>
          <CButton
            color="primary"
            onClick={saveMat}
            disabled={savingMat || !formMat.fecha_solicitud}
            style={{ backgroundColor: '#899973', borderColor: '#899973' }}
          >
            {savingMat
              ? <><CSpinner size="sm" className="me-2" />Guardando...</>
              : <><CIcon icon={cilSave} className="me-1" />{editingMatId !== null ? 'Guardar cambios' : 'Crear registro'}</>}
          </CButton>
        </CModalFooter>
      </CModal>

      {/* ── Modal: Eliminar seguro de vida ── */}
      <CModal className="sortges-page" visible={!!deleteVidaTarget} onClose={() => setDeleteVidaTarget(null)} alignment="center">
        <CModalHeader>
          <CModalTitle>Eliminar seguro de vida</CModalTitle>
        </CModalHeader>
        <CModalBody>
          {deleteVidaTarget && (
            <>
              <p className="mb-2">
                ¿Eliminar el seguro de vida{deleteVidaTarget.aseguradora ? <> de <strong>{deleteVidaTarget.aseguradora}</strong></> : ''}
                {deleteVidaTarget.fecha_alta ? <> con alta el <strong>{formatFechaDMY(deleteVidaTarget.fecha_alta)}</strong></> : ''}?
              </p>
              <p className="mb-0 text-danger small">También se elimina su pago registrado. Esta acción no se puede deshacer.</p>
            </>
          )}
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" variant="outline" onClick={() => setDeleteVidaTarget(null)}>Cancelar</CButton>
          <CButton color="danger" className="text-white" onClick={deleteVida} disabled={deletingVida}>
            {deletingVida ? <><CSpinner size="sm" className="me-2" />Eliminando...</> : <><CIcon icon={cilTrash} className="me-1" />Eliminar</>}
          </CButton>
        </CModalFooter>
      </CModal>

      {/* ── Modal: Eliminar registro de seguro (same as Listado de seguros) ── */}
      <CModal className="sortges-page" visible={!!deleteMatTarget} onClose={() => setDeleteMatTarget(null)} alignment="center">
        <CModalHeader>
          <CModalTitle>Eliminar registro de seguro</CModalTitle>
        </CModalHeader>
        <CModalBody>
          {deleteMatTarget && (
            <>
              <p className="mb-2">
                ¿Eliminar el registro de seguro {deleteMatTarget.aseguradora ? <>de <strong>{deleteMatTarget.aseguradora}</strong></> : ''}
                {deleteMatTarget.numero_poliza ? <> (póliza <strong>{deleteMatTarget.numero_poliza}</strong>)</> : ''}?
              </p>
              <p className="mb-0 text-danger small">
                También se eliminan sus cuotas y pagos registrados, y desaparece de Seguros.
                Esta acción no se puede deshacer.
              </p>
            </>
          )}
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" variant="outline" onClick={() => setDeleteMatTarget(null)}>Cancelar</CButton>
          <CButton color="danger" className="text-white" onClick={deleteMat} disabled={deletingMat}>
            {deletingMat ? <><CSpinner size="sm" className="me-2" />Eliminando...</> : <><CIcon icon={cilTrash} className="me-1" />Eliminar</>}
          </CButton>
        </CModalFooter>
      </CModal>

      {/* ── Modal: Vista previa del comprobante (PDF) ─────── */}
      <CModal className="sortges-page" visible={!!pdfPreview} onClose={closePdfPreview} size="xl" alignment="center">
        <CModalHeader>
          <CModalTitle>{pdfPreview?.title}</CModalTitle>
        </CModalHeader>
        <CModalBody className="p-0">
          {pdfPreview?.loading && (
            <div className="text-center py-5"><CSpinner size="sm" className="me-2" />Cargando comprobante...</div>
          )}
          {pdfPreview?.error && (
            <CAlert color="danger" className="m-3">{pdfPreview.error}</CAlert>
          )}
          {pdfPreview?.url && (
            <iframe
              title={pdfPreview.title}
              src={pdfPreview.url}
              style={{ width: '100%', height: '75vh', border: 'none', display: 'block' }}
            />
          )}
        </CModalBody>
        <CModalFooter>
          {pdfPreview?.url && (
            <>
              <CButton color="secondary" variant="outline" onClick={() => window.open(pdfPreview.url, '_blank')}>
                Abrir en pestaña nueva ↗
              </CButton>
              <CButton
                color="secondary" variant="outline"
                href={pdfPreview.url} download={`${(pdfPreview.title || 'comprobante').replace(/[^\w-]+/g, '_')}.pdf`}
              >
                Descargar
              </CButton>
            </>
          )}
          <CButton color="primary" onClick={closePdfPreview} style={{ backgroundColor: '#899973', borderColor: '#899973' }}>
            Cerrar
          </CButton>
        </CModalFooter>
      </CModal>

      {/* ── Modal: Registrar Pago de Cuota ────────────────── */}
      <CModal className="sortges-page" visible={modalMat === 'pago'} onClose={() => setModalMat(null)}>
        <CModalHeader>
          <CModalTitle>Registrar pago</CModalTitle>
        </CModalHeader>
        <CModalBody>
          {pagoTarget.cuotaNum && (
            <p className="text-muted small mb-3">
              Cuota <strong>{pagoTarget.cuotaNum}</strong> de la póliza seleccionada.
            </p>
          )}
          <CRow>
            <CCol md={6} className="mb-3">
              <CFormLabel>Monto: <span className="text-danger">*</span></CFormLabel>
              <CInputGroup>
                <CInputGroupText>$</CInputGroupText>
                <CFormInput
                  type="number" min="0" step="0.01" placeholder="0.00"
                  value={montoPagoInput}
                  onChange={e => setMontoPagoInput(e.target.value)}
                />
              </CInputGroup>
              {pagoTarget.valorSugerido && (
                <div className="text-muted" style={{ fontSize: '0.72rem', marginTop: '3px' }}>
                  Sugerido: ${Number(pagoTarget.valorSugerido).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                </div>
              )}
            </CCol>
            <CCol md={6} className="mb-3">
              <CFormLabel>Fecha de pago: <span className="text-danger">*</span></CFormLabel>
              <CFormInput
                type="date"
                value={fechaPagoInput}
                onChange={e => setFechaPagoInput(e.target.value)}
              />
            </CCol>
            <CCol xs={12} className="mb-3">
              <CFormLabel>Concepto de pago:</CFormLabel>
              <CFormInput
                placeholder="Ej. Pago de cuota mensual, abono parcial..."
                maxLength={255}
                value={conceptoPagoInput}
                onChange={e => setConceptoPagoInput(e.target.value)}
              />
            </CCol>
            <CCol xs={12} className="mb-1">
              <CFormLabel>Comprobante (PDF):</CFormLabel>
              <CFormInput
                type="file"
                accept="application/pdf"
                onChange={e => {
                  const f = e.target.files[0] || null;
                  if (f && !checkPdf(f)) { e.target.value = ''; setPagoFile(null); return; }
                  setPagoFile(f);
                }}
              />
              <div className="text-muted" style={{ fontSize: '0.72rem', marginTop: '3px' }}>
                Opcional — máximo 10MB. También se puede subir después desde la tabla de cuotas.
              </div>
            </CCol>
          </CRow>
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={() => setModalMat(null)}>Cancelar</CButton>
          <CButton
            color="success"
            onClick={savePago}
            disabled={!fechaPagoInput || !montoPagoInput}
          >
            <CIcon icon={cilSave} className="me-1" />Confirmar pago
          </CButton>
        </CModalFooter>
      </CModal>
      {/* ── Modal: Contraseña para editar PAGO de Seguro de Vida ── */}
      <CModal className="sortges-page" visible={showVidaPagoEditModal} onClose={cancelVidaPagoEdit}>
        <CModalHeader>
          <CModalTitle>
            <CIcon icon={cilLockLocked} className="me-2 text-warning" />
            Editar pago del seguro de vida
          </CModalTitle>
        </CModalHeader>
        <CModalBody>
          <p className="text-muted small mb-3">
            Ingrese la contraseña para modificar únicamente la información de pago.
          </p>
          <CFormLabel>Contraseña:</CFormLabel>
          <CFormInput
            type="password"
            value={vidaPagoEditPassword}
            onChange={e => setVidaPagoEditPassword(e.target.value)}
            placeholder="Contraseña"
            onKeyDown={e => { if (e.key === 'Enter') confirmVidaPagoEdit(); }}
            invalid={!!vidaPagoEditPasswordError}
            autoFocus
          />
          {vidaPagoEditPasswordError && (
            <div className="text-danger small mt-1">{vidaPagoEditPasswordError}</div>
          )}
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={cancelVidaPagoEdit}>Cancelar</CButton>
          <CButton color="warning" onClick={confirmVidaPagoEdit} disabled={!vidaPagoEditPassword}>
            <CIcon icon={cilLockUnlocked} className="me-1" />Desbloquear
          </CButton>
        </CModalFooter>
      </CModal>

      {/* ── Modal: Contraseña para editar/eliminar pago de Gastos Médicos Mayores ── */}
      <CModal className="sortges-page" visible={showMatPagoEditModal} onClose={cancelMatPagoAction}>
        <CModalHeader>
          <CModalTitle>
            <CIcon icon={cilLockLocked} className="me-2 text-warning" />
            {{ remove: 'Eliminar pago', 'remove-doc': 'Eliminar comprobante' }[matPagoEditAction?.type] || 'Editar pago'}
          </CModalTitle>
        </CModalHeader>
        <CModalBody>
          <p className="text-muted small mb-3">
            {{
              remove: 'Ingrese la contraseña para eliminar la información de este pago (también se elimina su comprobante).',
              'remove-doc': 'Ingrese la contraseña para eliminar el comprobante PDF de este pago.',
            }[matPagoEditAction?.type] || 'Ingrese la contraseña para modificar la información de este pago.'}
          </p>
          <CFormLabel>Contraseña:</CFormLabel>
          <CFormInput
            type="password"
            value={matPagoEditPassword}
            onChange={e => setMatPagoEditPassword(e.target.value)}
            placeholder="Contraseña"
            onKeyDown={e => { if (e.key === 'Enter') confirmMatPagoAction(); }}
            invalid={!!matPagoEditPasswordError}
            autoFocus
          />
          {matPagoEditPasswordError && (
            <div className="text-danger small mt-1">{matPagoEditPasswordError}</div>
          )}
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={cancelMatPagoAction}>Cancelar</CButton>
          <CButton
            color={['remove', 'remove-doc'].includes(matPagoEditAction?.type) ? 'danger' : 'warning'}
            onClick={confirmMatPagoAction}
            disabled={!matPagoEditPassword}
          >
            <CIcon icon={cilLockUnlocked} className="me-1" />
            {['remove', 'remove-doc'].includes(matPagoEditAction?.type) ? 'Eliminar' : 'Desbloquear'}
          </CButton>
        </CModalFooter>
      </CModal>

      {/* ── Historial unlock modal ────────────────────────── */}
      <CModal className="sortges-page" visible={showHistorialModal} onClose={cancelHistorialUnlock}>
        <CModalHeader>
          <CModalTitle>
            <CIcon icon={cilLockLocked} className="me-2 text-warning" />
            Historial de seguimiento
          </CModalTitle>
        </CModalHeader>
        <CModalBody>
          <p className="text-muted small mb-3">
            Esta sección es confidencial. Ingrese la contraseña para ver y editar el historial.
          </p>
          <CFormLabel>Contraseña:</CFormLabel>
          <CFormInput
            type="password"
            value={historialPassword}
            onChange={e => setHistorialPassword(e.target.value)}
            placeholder="Contraseña"
            onKeyDown={e => { if (e.key === 'Enter') confirmHistorialUnlock(); }}
            invalid={!!historialPasswordError}
            autoFocus
          />
          {historialPasswordError && (
            <div className="text-danger small mt-1">{historialPasswordError}</div>
          )}
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={cancelHistorialUnlock}>Cancelar</CButton>
          <CButton color="warning" onClick={confirmHistorialUnlock} disabled={!historialPassword}>
            <CIcon icon={cilLockUnlocked} className="me-1" />Desbloquear
          </CButton>
        </CModalFooter>
      </CModal>

      {/* ── Modal: Confirmar "Indicar posible descarte" ───── */}
      <CModal className="sortges-page" visible={showDescarteModal} onClose={cancelIndicarDescarte}>
        <CModalHeader>
          <CModalTitle>
            <CIcon icon={cilWarning} className="me-2 text-danger" />
            Indicar posible descarte
          </CModalTitle>
        </CModalHeader>
        <CModalBody>
          <p>
            ¿Confirma que desea registrar <strong>"Posible descarte"</strong> para esta gestante?
          </p>
          <p className="text-muted small mb-0">
            Se mostrará como Contra Status. El Status General sigue calculándose con la etapa en la que está la gestante.
          </p>
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={cancelIndicarDescarte}>Cancelar</CButton>
          <CButton color="danger" onClick={confirmIndicarDescarte} disabled={registeringDescarte}>
            {registeringDescarte
              ? <><CSpinner size="sm" className="me-1" />Registrando...</>
              : 'Confirmar'}
          </CButton>
        </CModalFooter>
      </CModal>

      <style>{`
        .nav-link:hover { opacity: 0.85; }
        .accordion-button:not(.collapsed) { background-color: #f8f9fa; color: #333; }
        .accordion-button:focus { box-shadow: none; border-color: rgba(0,0,0,.125); }
        .remove-file-btn { background: transparent !important; border: none !important; box-shadow: none !important; }
        .remove-file-btn:hover, .remove-file-btn:focus { background: transparent !important; border: none !important; box-shadow: none !important; }
        .form-check-input:checked { background-color: #0071b8 !important; border-color: #0071b8 !important; }
        .form-check-input:focus { border-color: #0071b8 !important; box-shadow: 0 0 0 0.25rem rgba(0, 113, 184, 0.25) !important; }
        .pdf-upload-btn:hover { background-color: #0071b8 !important; border-color: #0071b8 !important; color: #fff !important; }

        /* ── Psico Inicial — plain-text input style ── */
        .psico-field .input-group,
        .psico-field .form-control,
        .psico-field .form-select {
          background: transparent !important;
          border: none !important;
          border-bottom: 1px solid #dee2e6 !important;
          border-radius: 0 !important;
          box-shadow: none !important;
          padding-left: 0 !important;
          font-size: 0.88rem !important;
        }
        .psico-field .form-select {
          background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3e%3cpath fill='none' stroke='%23adb5bd' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M2 5l6 6 6-6'/%3e%3c/svg%3e") !important;
          background-repeat: no-repeat !important;
          background-position: right 4px center !important;
          background-size: 10px !important;
          padding-right: 20px !important;
        }
        .psico-field .form-control:focus,
        .psico-field .form-select:focus {
          border-bottom-color: #0098b3 !important;
          box-shadow: none !important;
        }
        .psico-field .form-control:disabled,
        .psico-field .form-select:disabled {
          background: transparent !important;
          color: #495057 !important;
        }
        .psico-field .input-group .btn {
          background: transparent !important;
          border: none !important;
          border-bottom: 1px solid #dee2e6 !important;
          border-radius: 0 !important;
          padding: 0 4px !important;
          color: #fd7e14 !important;
        }
        .psico-field .input-group-text {
          display: none !important;
        }
        .psico-row:hover {
          background-color: #fafafa;
        }
        /* The app's global style (scss/components/_general.scss) makes every button's
           text white on hover (!important). Here each button keeps a readable hover: */
        /* pill buttons (Confirmar WhatsApp, Reagendar, Completada, Enviar a ACO…):
           white with colored text → filled with their color, white text */
        .sortges-page .btn.prepa-pill:hover:not(:disabled) {
          background-color: var(--pill-color) !important;
          border-color: var(--pill-color) !important;
          color: #fff !important;
        }
        /* (disabled, link and colored buttons: sortGesButtons.css) */

        /* "Abrir Cita de Control": navy outline; on hover it fills navy with white text.
           CoreUI's own button variables are set too, so its theme can't override them. */
        .sortges-page .btn.prepa-add-control {
          --cui-btn-color: #1f2f5c; --cui-btn-bg: #fff; --cui-btn-border-color: #1f2f5c;
          --cui-btn-hover-color: #fff; --cui-btn-hover-bg: #1f2f5c; --cui-btn-hover-border-color: #1f2f5c;
          --cui-btn-active-color: #fff; --cui-btn-active-bg: #16223f; --cui-btn-active-border-color: #16223f;
          color: #1f2f5c !important; background-color: #fff !important; border: 1.5px solid #1f2f5c !important;
          font-weight: 600; border-radius: 999px; padding: .2rem .4rem .2rem .8rem;
        }
        .sortges-page .btn.prepa-add-control .prepa-add-control__plus { border-color: #1f2f5c; }
        .sortges-page .btn.prepa-add-control:hover:not(:disabled),
        .sortges-page .btn.prepa-add-control:focus-visible {
          color: #fff !important; background-color: #1f2f5c !important;
        }
        .sortges-page .btn.prepa-add-control:hover:not(:disabled) .prepa-add-control__plus,
        .sortges-page .btn.prepa-add-control:focus-visible .prepa-add-control__plus { border-color: #fff; }
        .sortges-page .btn.prepa-add-control:active:not(:disabled) {
          color: #fff !important; background-color: #16223f !important;
        }

        /* ── Cita Previa (sub-tab bar + collapsible rows) ── */
        .cita-subtabs {
          display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
          gap: .25rem 1rem; padding: .55rem 1rem; background: #a14567; border-radius: 2px;
        }
        .cita-subtabs__title { color: #fff; font-weight: 700; font-size: 1.15rem; }
        .cita-subtabs__tabs {
          display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 0 .35rem; margin-left: auto;
        }
        .cita-subtabs__sep { color: #fff; font-weight: 700; }
        .cita-subtabs__tab {
          background: none; border: none; color: #fff; font-size: 1.05rem; padding: 0 .35rem; cursor: pointer;
        }
        .cita-subtabs__tab.is-active { font-weight: 700; }
        /* Not available yet (previous section not completed): light gray */
        .cita-subtabs__tab.is-locked { color: #c8c8c8; opacity: 1; cursor: not-allowed; }
        .cita-subtabs__tab.is-locked:hover { text-decoration: none; }
        .cita-subtabs__tab:hover { text-decoration: underline; }
        .cita-subtabs__tab:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
        .cita-row {
          display: grid; grid-template-columns: minmax(180px, 1.4fr) 1fr 1.3fr 1.1fr 1.1fr auto;
          align-items: center; column-gap: 1rem; padding: .3rem .75rem; cursor: pointer; user-select: none;
        }
        .cita-row:focus-visible { outline: 2px solid #a14567; outline-offset: -2px; }
        .cita-row__cell { display: flex; align-items: baseline; gap: .6rem; min-width: 0; }
        .cita-row__label { font-weight: 600; color: #222; white-space: nowrap; }
        .cita-row__value {
          font-style: italic; font-weight: 600; color: #7a72b0;
          overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
        }
        .cita-row__motivo { color: #222; font-style: normal; font-weight: 600; font-size: 1.05rem; }
        .cita-row__status { font-style: italic; font-weight: 700; white-space: nowrap; }
        @media (max-width: 767.98px) {
          .cita-row { grid-template-columns: 1fr 1fr auto; row-gap: .25rem; }
        }
      `}</style>
      {/* ── Prepa/Transfer: Confirmar / Anular Transfer (can't be undone) ── */}
      <CModal className="sortges-page" visible={!!transferConfirm} onClose={() => setTransferConfirm(null)} alignment="center">
        <CModalHeader>
          <CModalTitle>{transferConfirm?.accion === 'anular' ? 'Anular transferencia' : 'Confirmar transferencia'}</CModalTitle>
        </CModalHeader>
        <CModalBody>
          {transferConfirm?.accion === 'anular'
            ? 'La transferencia de esta preparación quedará anulada.'
            : 'La transferencia de esta preparación quedará confirmada.'}{' '}
          Después ya no se podrá cambiar.
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" variant="outline" onClick={() => setTransferConfirm(null)}>Cancelar</CButton>
          <CButton color={transferConfirm?.accion === 'anular' ? 'danger' : 'success'} className="text-white"
            onClick={() => {
              const tc = transferConfirm;
              setTransferConfirm(null);
              const cita = (citasPorTab[tc.tabId] || []).find(c => c.id === tc.citaId);
              if (cita) {
                updateTransfer(tc.tabId, cita, { estado: tc.accion === 'anular' ? 'anulada' : 'confirmada' });
                if (tc.accion === 'confirmar') abrirTransferencia(tc.tabId, cita);
              }
            }}>
            {transferConfirm?.accion === 'anular' ? 'Anular Transfer' : 'Confirmar Transfer'}
          </CButton>
        </CModalFooter>
      </CModal>

      {/* ── Preparación 5+ : admin permission ── */}
      <CModal className="sortges-page" visible={!!prepaPermiso} onClose={cerrarPrepaPermiso} alignment="center">
        <CModalHeader>
          <CModalTitle>
            <CIcon icon={cilLockLocked} className="me-2 text-warning" />
            Permiso de administrador
          </CModalTitle>
        </CModalHeader>
        <CModalBody>
          <p className="small mb-3">
            Ya hay {PREPAS_LIBRES} o más preparaciones. Para abrir la{' '}
            <strong>Preparación {prepaPermiso?.preset?.numero_preparacion || ''}</strong> se necesita la autorización de un administrador.
          </p>
          <CFormLabel>Contraseña de administrador:</CFormLabel>
          <CFormInput type="password" value={prepaPermisoPwd} placeholder="Contraseña" autoFocus
            invalid={!!prepaPermisoError}
            onChange={(e) => { setPrepaPermisoPwd(e.target.value); setPrepaPermisoError(''); }}
            onKeyDown={(e) => { if (e.key === 'Enter' && prepaPermisoPwd) confirmarPrepaPermiso(); }} />
          {prepaPermisoError && <div className="text-danger small mt-1">{prepaPermisoError}</div>}
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" variant="outline" onClick={cerrarPrepaPermiso}>Cancelar</CButton>
          <CButton color="warning" onClick={confirmarPrepaPermiso} disabled={!prepaPermisoPwd}>
            <CIcon icon={cilLockUnlocked} className="me-1" />Autorizar y abrir
          </CButton>
        </CModalFooter>
      </CModal>

      {/* ── Transferencia: change an already chosen result ── */}
      <CModal className="sortges-page" visible={!!resultadoCambio} onClose={() => setResultadoCambio(null)} alignment="center">
        <CModalHeader>
          <CModalTitle>Cambiar resultado</CModalTitle>
        </CModalHeader>
        <CModalBody>
          {resultadoCambio && (() => {
            const actual = parsePruebas(resultadoCambio.cita.pruebas)[resultadoCambio.prueba.key];
            const anterior = resultadoCambio.prueba.resultados.find(x => x.value === actual.resultado);
            const accion = ACCIONES_PRUEBA.find(a => a.value === actual.accion);
            return (
              <>
                El resultado de <strong>{resultadoCambio.prueba.label.replace('Fecha ', '')}</strong> cambiará de{' '}
                <strong>{anterior?.label || '—'}</strong> a <strong>{resultadoCambio.valor.label}</strong>.
                {accion && <div className="mt-2">También se quitará la acción <strong>{accion.label}</strong>.</div>}
                {esResultadoNegativo(resultadoCambio.valor.value)
                  ? <div className="mt-2 text-muted small">Las pruebas siguientes dejarán de mostrarse.</div>
                  : <div className="mt-2 text-muted small">Se habilitará la siguiente prueba.</div>}
              </>
            );
          })()}
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" variant="outline" onClick={() => setResultadoCambio(null)}>Cancelar</CButton>
          <CButton color="primary" onClick={() => {
            const rc = resultadoCambio;
            setResultadoCambio(null);
            if (rc) updatePrueba(rc.tabId, rc.cita, rc.prueba.key, { resultado: rc.valor.value, accion: '' });
          }}>
            Cambiar resultado
          </CButton>
        </CModalFooter>
      </CModal>

      {/* ── Transferencia: video viewer ── */}
      <CModal className="sortges-page" size="lg" visible={!!videoPreview} onClose={() => setVideoPreview(null)} alignment="center">
        <CModalHeader>
          <CModalTitle>{videoPreview?.title}</CModalTitle>
        </CModalHeader>
        <CModalBody className="text-center">
          {videoPreview?.url && (
            <video src={videoPreview.url} controls style={{ width: '100%', maxHeight: '70vh', backgroundColor: '#000' }} />
          )}
        </CModalBody>
        {videoPreview?.video && (
          <CModalFooter>
            <label className="btn btn-primary btn-sm mb-0 d-inline-flex align-items-center gap-2" style={{ cursor: 'pointer' }}>
              <CIcon icon={cilVideo} />Reemplazar video
              <input type="file" accept="video/*" hidden
                onChange={(e) => {
                  const f = e.target.files[0]; e.target.value = '';
                  const vp = videoPreview;
                  if (f) { setVideoPreview(null); uploadTransferVideo(vp.tabId, vp.cita, vp.video, f); }
                }} />
            </label>
          </CModalFooter>
        )}
      </CModal>


      {/* ── "Reagendar" — the 3rd reagenda ── */}
      <CModal className="sortges-page" visible={!!noAcudioPrompt} onClose={() => setNoAcudioPrompt(null)} alignment="center">
        <CModalHeader>
          <CModalTitle>Reagendar de nuevo</CModalTitle>
        </CModalHeader>
        <CModalBody>
          Con esta reagenda la cita se habrá reagendado <strong>{NO_ACUDIO_LIMIT} veces</strong>. Quedará
          bloqueada: ya no se podrá dar entrada a una nueva fecha ni a nuevas citas en esta sección, solo
          solicitar el descarte.
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" variant="outline" onClick={() => setNoAcudioPrompt(null)}>Cancelar</CButton>
          <CButton color="primary" variant="outline" onClick={() => resolveNoAcudioPrompt('registrar')}>Reagendar</CButton>
          <CButton color="danger" className="text-white" onClick={() => resolveNoAcudioPrompt('descarte')}>
            Reagendar y solicitar descarte
          </CButton>
        </CModalFooter>
      </CModal>

    </CContainer>
  );
};

export default SortGes;