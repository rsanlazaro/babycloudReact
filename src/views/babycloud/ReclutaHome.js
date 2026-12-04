// frontend/src/views/babycloud/ReclutaHome.js
// Baby Cloud → "Inicio" of guests with the Recluta profile (/babycloud/recluta).
// Like the IP home, two options:
//   1. Nuevo registro → the form, to register a new candidate
//   2. Mis registros  → table of the candidates this Recluta registered (search, edit)
// API: /api/guest-portal/recluta/registros (backend/controllers/reclutaPortal.controller.js).
// Options and checks: config/reclutaForm.js.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CContainer, CCard, CCardBody, CCardHeader, CRow, CCol, CForm, CFormLabel, CFormInput, CFormSelect,
  CFormTextarea, CButton, CAlert, CSpinner, CBadge, CTable, CTableHead, CTableBody, CTableRow,
  CTableHeaderCell, CTableDataCell, CInputGroup, CInputGroupText,
} from '@coreui/react';
import CIcon from '@coreui/icons-react';
import { cilSave, cilUserPlus, cilList, cilArrowRight, cilArrowLeft, cilPencil, cilSearch, cilUser } from '@coreui/icons';
import { useUser } from '../../context/AuthContext';
import api from '../../services/api';
import { RECLUTA_OPTIONS, EMPTY_RECLUTA, edadDesde, reclutaErrors } from '../../config/reclutaForm';

const PINK = '#d97ea1';

// Choice buttons (radio group) — for short lists
const Choice = ({ name, value, options, onChange, invalid }) => (
  <div className={`rh-choice${invalid ? ' is-invalid' : ''}`} role="radiogroup" aria-labelledby={`${name}-label`}>
    {options.map(o => (
      <label key={o} className={`rh-chip${value === o ? ' is-on' : ''}`}>
        <input type="radio" name={name} value={o} checked={value === o} onChange={() => onChange(o)} />
        {o}
      </label>
    ))}
  </div>
);

// ── Form of one register (new, or editing one of the Recluta's registers) ──
const RegistroForm = ({ registroId, onSaved, onCancel }) => {
  const [form, setForm] = useState(EMPTY_RECLUTA);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(!!registroId);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);   // { type, message }
  const noticeRef = useRef(null);

  useEffect(() => {
    if (!registroId) return;
    api.get(`/api/guest-portal/recluta/registros/${registroId}`, { withCredentials: true })
      .then(res => setForm({ ...EMPTY_RECLUTA, ...(res.data?.data || {}) }))
      .catch(err => setNotice({ type: 'danger', message: err.response?.data?.message || 'No se pudo cargar el registro' }))
      .finally(() => setLoading(false));
  }, [registroId]);

  // Any message → the page goes to it
  useEffect(() => {
    if (notice && noticeRef.current) noticeRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [notice]);

  const set = (patch) => {
    setForm(f => ({ ...f, ...patch }));
    setErrors(e => { const n = { ...e }; Object.keys(patch).forEach(k => delete n[k]); return n; });
  };

  const setFecha = (v) => {
    // The age is filled in from the birth date (it can still be corrected)
    const edad = edadDesde(v);
    set(edad ? { fecha_nacimiento: v, edad } : { fecha_nacimiento: v });
  };

  const setContacto = (v) => set({
    contacto: v,
    ...(v !== 'Reclutadora' ? { reclutador: '' } : {}),
    ...(v !== 'Recomendación' ? { recomendado_por: '' } : {}),
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = reclutaErrors(form);
    setErrors(errs);
    if (Object.keys(errs).length) {
      setNotice({ type: 'danger', message: `Revisa los campos marcados en rojo (${Object.keys(errs).length}).` });
      return;
    }
    try {
      setSaving(true);
      const res = registroId
        ? await api.put(`/api/guest-portal/recluta/registros/${registroId}`, form, { withCredentials: true })
        : await api.post('/api/guest-portal/recluta/registros', form, { withCredentials: true });
      onSaved(res.data, !registroId);
    } catch (err) {
      if (err.response?.data?.errors) setErrors(err.response.data.errors);
      setNotice({ type: 'danger', message: err.response?.data?.message || 'No se pudo guardar el registro' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="text-center py-5"><CSpinner color="primary" /></div>;

  const lbl = (id, text, required = true) => (
    <CFormLabel htmlFor={id} id={`${id}-label`} className="fw-semibold">
      {text}{required && <span className="text-danger"> *</span>}
    </CFormLabel>
  );
  const err = (k) => (errors[k] ? <div className="invalid-feedback d-block">{errors[k]}</div> : null);
  const select = (id, k, opts, placeholder = 'Seleccionar...') => (
    <CFormSelect id={id} value={form[k]} invalid={!!errors[k]} onChange={e => set({ [k]: e.target.value })}>
      <option value="">{placeholder}</option>
      {opts.map(o => <option key={o} value={o}>{o}</option>)}
    </CFormSelect>
  );

  return (
    <>
      {notice && (
        <div ref={noticeRef} tabIndex={-1} style={{ outline: 'none' }}>
          <CAlert color={notice.type} dismissible onClose={() => setNotice(null)}>{notice.message}</CAlert>
        </div>
      )}
          <CForm onSubmit={handleSubmit} noValidate>
            <h6 className="rh-section">Datos personales</h6>
            <CRow className="g-3 mb-4">
              <CCol md={8}>
                {lbl('rh-nombre', 'Nombre completo')}
                <CFormInput id="rh-nombre" value={form.nombre_completo} invalid={!!errors.nombre_completo} autoComplete="name"
                  onChange={e => set({ nombre_completo: e.target.value })} />
                {err('nombre_completo')}
              </CCol>
              <CCol md={4}>
                {lbl('rh-celular', 'Número de celular')}
                <CFormInput id="rh-celular" type="tel" inputMode="tel" value={form.celular} invalid={!!errors.celular}
                  placeholder="10 dígitos" autoComplete="tel" onChange={e => set({ celular: e.target.value })} />
                {err('celular')}
              </CCol>
              <CCol md={4}>
                {lbl('rh-fecha', 'Fecha de nacimiento')}
                <CFormInput id="rh-fecha" type="date" value={form.fecha_nacimiento} invalid={!!errors.fecha_nacimiento}
                  onChange={e => setFecha(e.target.value)} />
                {err('fecha_nacimiento')}
              </CCol>
              <CCol md={2}>
                {lbl('rh-edad', 'Edad')}
                <CFormInput id="rh-edad" type="number" min="15" max="60" value={form.edad} invalid={!!errors.edad}
                  onChange={e => set({ edad: e.target.value })} />
                {err('edad')}
              </CCol>
              <CCol md={3}>
                {lbl('rh-peso', 'Peso (kg)')}
                <CFormInput id="rh-peso" type="number" min="30" max="250" step="0.1" value={form.peso_kg} invalid={!!errors.peso_kg}
                  onChange={e => set({ peso_kg: e.target.value })} />
                {err('peso_kg')}
              </CCol>
              <CCol md={3}>
                {lbl('rh-estatura', 'Estatura (cm)')}
                <CFormInput id="rh-estatura" type="number" min="120" max="220" value={form.estatura_cm} invalid={!!errors.estatura_cm}
                  onChange={e => set({ estatura_cm: e.target.value })} />
                {err('estatura_cm')}
              </CCol>
            </CRow>

            <h6 className="rh-section">Historial de embarazos</h6>
            <CRow className="g-3 mb-4">
              <CCol md={6}>
                {lbl('rh-hijos', 'Hijos')}
                <Choice name="rh-hijos" value={form.hijos} options={RECLUTA_OPTIONS.hijos} invalid={!!errors.hijos} onChange={v => set({ hijos: v })} />
                {err('hijos')}
              </CCol>
              <CCol md={6}>
                {lbl('rh-partos', 'Partos')}
                <Choice name="rh-partos" value={form.partos} options={RECLUTA_OPTIONS.partos} invalid={!!errors.partos} onChange={v => set({ partos: v })} />
                {err('partos')}
              </CCol>
              <CCol md={6}>
                {lbl('rh-cesareas', 'Cesáreas')}
                <Choice name="rh-cesareas" value={form.cesareas} options={RECLUTA_OPTIONS.cesareas} invalid={!!errors.cesareas} onChange={v => set({ cesareas: v })} />
                {err('cesareas')}
              </CCol>
              <CCol md={6}>
                {lbl('rh-abortos', 'Abortos')}
                <Choice name="rh-abortos" value={form.abortos} options={RECLUTA_OPTIONS.abortos} invalid={!!errors.abortos} onChange={v => set({ abortos: v })} />
                {err('abortos')}
              </CCol>
              <CCol md={12}>
                {lbl('rh-complicaciones', 'Complicaciones durante el embarazo', false)}
                <CFormTextarea id="rh-complicaciones" rows={2} value={form.complicaciones} maxLength={1000}
                  placeholder="Si tuviste alguna, descríbela brevemente"
                  onChange={e => set({ complicaciones: e.target.value })} />
              </CCol>
            </CRow>

            <h6 className="rh-section">Salud</h6>
            <CRow className="g-3 mb-4">
              <CCol md={6}>
                {lbl('rh-sangre', 'Tipo de sangre', false)}
                {select('rh-sangre', 'tipo_sangre', RECLUTA_OPTIONS.tipo_sangre)}
              </CCol>
              <CCol md={6}>
                {lbl('rh-metodo', 'Método anticonceptivo')}
                {select('rh-metodo', 'metodo_anticonceptivo', RECLUTA_OPTIONS.metodo_anticonceptivo)}
                {err('metodo_anticonceptivo')}
              </CCol>
            </CRow>

            <h6 className="rh-section">Cita en oficina</h6>
            <CRow className="g-3 mb-4">
              <CCol md={6}>
                {lbl('rh-dia', 'Disponibilidad de día')}
                <Choice name="rh-dia" value={form.disponibilidad_dia} options={RECLUTA_OPTIONS.disponibilidad_dia}
                  invalid={!!errors.disponibilidad_dia} onChange={v => set({ disponibilidad_dia: v })} />
                {err('disponibilidad_dia')}
              </CCol>
              <CCol md={6}>
                {lbl('rh-horario', 'Disponibilidad de horario')}
                <Choice name="rh-horario" value={form.disponibilidad_horario} options={RECLUTA_OPTIONS.disponibilidad_horario}
                  invalid={!!errors.disponibilidad_horario} onChange={v => set({ disponibilidad_horario: v })} />
                {err('disponibilidad_horario')}
              </CCol>
            </CRow>

            <h6 className="rh-section">¿Cómo nos conociste?</h6>
            <CRow className="g-3 mb-4">
              <CCol md={12}>
                {lbl('rh-contacto', 'Contacto')}
                <Choice name="rh-contacto" value={form.contacto} options={RECLUTA_OPTIONS.contacto}
                  invalid={!!errors.contacto} onChange={setContacto} />
                {err('contacto')}
              </CCol>
              {form.contacto === 'Reclutadora' && (
                <CCol md={6}>
                  {lbl('rh-reclutador', 'Reclutador(a)')}
                  {select('rh-reclutador', 'reclutador', RECLUTA_OPTIONS.reclutador)}
                  {err('reclutador')}
                </CCol>
              )}
              {form.contacto === 'Recomendación' && (
                <CCol md={8}>
                  {lbl('rh-quien', '¿Quién te recomendó?')}
                  <CFormInput id="rh-quien" value={form.recomendado_por} invalid={!!errors.recomendado_por} maxLength={150}
                    placeholder="Nombre de quien te recomendó" onChange={e => set({ recomendado_por: e.target.value })} />
                  {err('recomendado_por')}
                </CCol>
              )}
            </CRow>

            <div className="d-flex justify-content-end gap-2">
              <CButton color="secondary" variant="outline" onClick={onCancel} disabled={saving}>Cancelar</CButton>
              <CButton type="submit" disabled={saving} style={{ backgroundColor: PINK, borderColor: PINK, color: '#fff' }}>
                {saving ? <><CSpinner size="sm" className="me-2" />Guardando...</>
                  : <><CIcon icon={cilSave} className="me-2" />{registroId ? 'Guardar cambios' : 'Guardar registro'}</>}
              </CButton>
            </div>
          </CForm>
    </>
  );
};

// "R5 · Reclutadora", "Recomendación: Ana", "Redes sociales"
const contactoText = (d) => {
  if (d.contacto === 'Reclutadora') return d.reclutador ? `Reclutadora · ${d.reclutador}` : 'Reclutadora';
  if (d.contacto === 'Recomendación') return d.recomendado_por ? `Recomendación · ${d.recomendado_por}` : 'Recomendación';
  return d.contacto || '—';
};
const fechaRegistro = (v) => {
  if (!v) return '—';
  const d = new Date(v);
  if (isNaN(d.getTime())) return '—';
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
};

const ReclutaHome = () => {
  const { user } = useUser();
  const [view, setView] = useState('menu');        // 'menu' | 'form' | 'lista'
  const [editingId, setEditingId] = useState(null);
  const [registros, setRegistros] = useState([]);
  const [cuenta, setCuenta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);
  const [search, setSearch] = useState('');

  const load = () => api.get('/api/guest-portal/recluta/registros', { withCredentials: true })
    .then(res => { setRegistros(res.data?.registros || []); setCuenta(res.data?.cuenta || null); })
    .catch(err => setNotice({ type: 'danger', message: err.response?.data?.message || 'No se pudieron cargar tus registros' }))
    .finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const openNew = () => { setNotice(null); setEditingId(null); setView('form'); };
  const openEdit = (id) => { setNotice(null); setEditingId(id); setView('form'); };
  const openList = () => { setNotice(null); setView('lista'); };

  const onSaved = (registro, isNew) => {
    setRegistros(prev => (isNew ? [registro, ...prev] : prev.map(r => (r.id === registro.id ? registro : r))));
    setNotice({
      type: 'success',
      message: isNew ? `Registro de ${registro.data?.nombre_completo} guardado.` : `Cambios de ${registro.data?.nombre_completo} guardados.`,
    });
    setView('lista');
  };

  const filtrados = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return registros;
    return registros.filter(r => {
      const d = r.data || {};
      return [d.nombre_completo, d.celular, d.edad, d.disponibilidad_dia, d.disponibilidad_horario, contactoText(d), fechaRegistro(r.created_at)]
        .filter(Boolean).join(' ').toLowerCase().includes(q);
    });
  }, [registros, search]);

  const backButton = (
    <CButton color="secondary" variant="outline" size="sm" onClick={() => { setNotice(null); setView('menu'); }}>
      <CIcon icon={cilArrowLeft} className="me-1" />Inicio
    </CButton>
  );

  return (
    <CContainer style={{ maxWidth: 1100 }}>
      {/* Greeting */}
      <CCard className="mb-4">
        <CCardBody className="d-flex align-items-center gap-3">
          <div className="rounded-circle d-flex align-items-center justify-content-center"
            style={{ width: 48, height: 48, backgroundColor: `${PINK}1f` }}>
            <CIcon icon={cilUser} size="lg" style={{ color: PINK }} />
          </div>
          <div>
            <div className="fs-5 fw-bold">Hola, {cuenta?.username || user?.username}</div>
            <div className="text-muted small">
              {cuenta?.mail} <CBadge style={{ backgroundColor: PINK }} className="ms-1">Recluta</CBadge>
              {cuenta?.codigo && <span className="ms-2">Código: <strong>{cuenta.codigo}</strong></span>}
            </div>
          </div>
        </CCardBody>
      </CCard>

      {view === 'menu' && notice && (
        <CAlert color={notice.type} dismissible onClose={() => setNotice(null)}>{notice.message}</CAlert>
      )}

      {/* ── 1 · Two options ── */}
      {view === 'menu' && (
        <CRow className="g-4">
          {[
            {
              key: 'nuevo', icon: cilUserPlus, title: 'Nuevo registro',
              text: 'Registra a una nueva candidata con sus datos, su historial y su disponibilidad para la cita en oficina.',
              action: openNew, cta: 'Hacer un registro',
            },
            {
              key: 'lista', icon: cilList, title: 'Mis registros',
              text: loading ? 'Cargando…' : `Consulta y actualiza las candidatas que has registrado (${registros.length}).`,
              action: openList, cta: 'Ver mis registros',
            },
          ].map(opt => (
            <CCol md={6} key={opt.key}>
              <CCard
                className="h-100 rh-option" role="button" tabIndex={0}
                onClick={opt.action}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); opt.action(); } }}
                style={{ cursor: 'pointer', borderTop: `4px solid ${PINK}` }}
              >
                <CCardBody className="d-flex flex-column align-items-center text-center py-5">
                  <div className="rounded-circle d-flex align-items-center justify-content-center mb-3"
                    style={{ width: 72, height: 72, backgroundColor: `${PINK}1f`, color: PINK }}>
                    <CIcon icon={opt.icon} size="xl" />
                  </div>
                  <h5 className="mb-2">{opt.title}</h5>
                  <p className="text-muted mb-4" style={{ maxWidth: 320 }}>{opt.text}</p>
                  <span className="btn btn-sm text-white mt-auto" style={{ backgroundColor: PINK, borderColor: PINK }}>
                    {opt.cta} <CIcon icon={cilArrowRight} className="ms-1" />
                  </span>
                </CCardBody>
              </CCard>
            </CCol>
          ))}
        </CRow>
      )}

      {/* ── 2 · New register / edit one ── */}
      {view === 'form' && (
        <CCard className="mb-4">
          <CCardHeader className="d-flex align-items-center gap-2 flex-wrap">
            {backButton}
            <strong>{editingId ? 'Editar registro' : 'Nuevo registro'}</strong>
            <span className="text-muted small ms-auto">Los campos con <span className="text-danger">*</span> son obligatorios</span>
          </CCardHeader>
          <CCardBody className="p-4">
            <RegistroForm
              key={editingId || 'nuevo'}
              registroId={editingId}
              onSaved={onSaved}
              onCancel={() => setView(editingId ? 'lista' : 'menu')}
            />
          </CCardBody>
        </CCard>
      )}

      {/* ── 3 · Table of their registers ── */}
      {view === 'lista' && (
        <CCard className="mb-4">
          <CCardHeader className="d-flex align-items-center justify-content-between flex-wrap gap-2">
            <div className="d-flex align-items-center gap-2">
              {backButton}
              <strong>Mis registros</strong>
              <span className="text-muted small">{filtrados.length} de {registros.length}</span>
            </div>
            <div className="d-flex align-items-center gap-2">
              <CInputGroup size="sm" style={{ width: 220 }}>
                <CInputGroupText style={{ backgroundColor: '#fff', borderRight: 'none' }}>
                  <CIcon icon={cilSearch} style={{ color: PINK }} />
                </CInputGroupText>
                <CFormInput placeholder="Buscar..." value={search} onChange={e => setSearch(e.target.value)}
                  style={{ borderLeft: 'none' }} aria-label="Buscar en mis registros" />
              </CInputGroup>
              <CButton size="sm" onClick={openNew} style={{ backgroundColor: PINK, borderColor: PINK, color: '#fff' }}>
                <CIcon icon={cilUserPlus} className="me-1" />Nuevo registro
              </CButton>
            </div>
          </CCardHeader>
          <CCardBody className="p-0">
            {notice && (
              <div className="p-3 pb-0">
                <CAlert color={notice.type} dismissible onClose={() => setNotice(null)} className="mb-0">{notice.message}</CAlert>
              </div>
            )}
            <div className="rh-table-wrap">
              <CTable hover striped align="middle" className="mb-0 rh-table">
                <CTableHead color="light">
                  <CTableRow>
                    <CTableHeaderCell>Nombre completo</CTableHeaderCell>
                    <CTableHeaderCell>Celular</CTableHeaderCell>
                    <CTableHeaderCell className="text-center">Edad</CTableHeaderCell>
                    <CTableHeaderCell title="Hijos · Partos · Cesáreas">H · P · C</CTableHeaderCell>
                    <CTableHeaderCell>Cita en oficina</CTableHeaderCell>
                    <CTableHeaderCell>Contacto</CTableHeaderCell>
                    <CTableHeaderCell>Registrado</CTableHeaderCell>
                    <CTableHeaderCell className="text-center">Acciones</CTableHeaderCell>
                  </CTableRow>
                </CTableHead>
                <CTableBody>
                  {loading ? (
                    <CTableRow><CTableDataCell colSpan={8} className="text-center py-4"><CSpinner size="sm" color="primary" /></CTableDataCell></CTableRow>
                  ) : filtrados.length === 0 ? (
                    <CTableRow>
                      <CTableDataCell colSpan={8} className="text-center text-muted py-5">
                        {registros.length ? 'Sin resultados para la búsqueda' : 'Aún no has hecho ningún registro.'}
                      </CTableDataCell>
                    </CTableRow>
                  ) : filtrados.map(r => {
                    const d = r.data || {};
                    return (
                      <CTableRow key={r.id}>
                        <CTableDataCell className="fw-semibold">{d.nombre_completo || '—'}</CTableDataCell>
                        <CTableDataCell>{d.celular || '—'}</CTableDataCell>
                        <CTableDataCell className="text-center">{d.edad || '—'}</CTableDataCell>
                        <CTableDataCell>{[d.hijos, d.partos, d.cesareas].map(x => x || '—').join(' · ')}</CTableDataCell>
                        <CTableDataCell>{[d.disponibilidad_dia, d.disponibilidad_horario].filter(Boolean).join(' · ') || '—'}</CTableDataCell>
                        <CTableDataCell>{contactoText(d)}</CTableDataCell>
                        <CTableDataCell>{fechaRegistro(r.created_at)}</CTableDataCell>
                        <CTableDataCell className="text-center">
                          <CButton size="sm" color="secondary" variant="ghost" onClick={() => openEdit(r.id)}
                            title="Ver / editar" aria-label={`Ver o editar el registro de ${d.nombre_completo || ''}`}>
                            <CIcon icon={cilPencil} />
                          </CButton>
                        </CTableDataCell>
                      </CTableRow>
                    );
                  })}
                </CTableBody>
              </CTable>
            </div>
          </CCardBody>
        </CCard>
      )}

      <style>{`
        .rh-section {
          color: #5b4fc4; font-weight: 800; text-transform: uppercase; font-size: .8rem; letter-spacing: .04em;
          border-bottom: 1px solid #e3e0f5; padding-bottom: 6px; margin-bottom: 12px;
        }
        .rh-choice { display: flex; flex-wrap: wrap; gap: 8px; }
        .rh-choice.is-invalid .rh-chip { border-color: #e55353; }
        .rh-chip {
          display: inline-flex; align-items: center; padding: 6px 14px; border: 1px solid #ced4da;
          border-radius: 999px; cursor: pointer; font-size: .9rem; background: #fff; user-select: none;
        }
        .rh-chip input { position: absolute; opacity: 0; pointer-events: none; }
        .rh-chip:hover { border-color: ${PINK}; }
        .rh-chip.is-on { background: ${PINK}; border-color: ${PINK}; color: #fff; font-weight: 600; }
        .rh-chip:has(input:focus-visible) { outline: 2px solid ${PINK}; outline-offset: 2px; }
        .rh-option { transition: transform .15s ease, box-shadow .15s ease; }
        .rh-option:hover, .rh-option:focus-visible { transform: translateY(-3px); box-shadow: 0 6px 18px rgba(0,0,0,.08); outline: none; }
        .rh-table-wrap { overflow: auto; max-height: 640px; }
        .rh-table th, .rh-table td { white-space: nowrap; }
        .rh-table thead { position: sticky; top: 0; z-index: 1; }
      `}</style>
    </CContainer>
  );
};

export default ReclutaHome;