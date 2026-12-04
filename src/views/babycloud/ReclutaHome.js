// frontend/src/views/babycloud/ReclutaHome.js
// Baby Cloud → "Inicio" of guests with the Recluta profile (/babycloud/recluta).
// Instead of the admin dashboard, a Recluta sees only this form.
// Saved with GET / PUT /api/guest-portal/recluta (backend/controllers/reclutaPortal.controller.js).
// Options and checks: config/reclutaForm.js.

import React, { useEffect, useRef, useState } from 'react';
import {
  CContainer, CCard, CCardBody, CRow, CCol, CForm, CFormLabel, CFormInput, CFormSelect,
  CFormTextarea, CButton, CAlert, CSpinner,
} from '@coreui/react';
import CIcon from '@coreui/icons-react';
import { cilSave } from '@coreui/icons';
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

const ReclutaHome = () => {
  const [form, setForm] = useState(EMPTY_RECLUTA);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);   // { type, message }
  const [codigo, setCodigo] = useState('');
  const noticeRef = useRef(null);

  useEffect(() => {
    api.get('/api/guest-portal/recluta', { withCredentials: true })
      .then(res => {
        setForm({ ...EMPTY_RECLUTA, ...(res.data?.data || {}) });
        setCodigo(res.data?.cuenta?.codigo || '');
      })
      .catch(err => setNotice({ type: 'danger', message: err.response?.data?.message || 'No se pudo cargar el formulario' }))
      .finally(() => setLoading(false));
  }, []);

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
      const res = await api.put('/api/guest-portal/recluta', form, { withCredentials: true });
      setForm({ ...EMPTY_RECLUTA, ...(res.data?.data || form) });
      setNotice({ type: 'success', message: '¡Gracias! Tus datos se guardaron correctamente.' });
    } catch (err) {
      if (err.response?.data?.errors) setErrors(err.response.data.errors);
      setNotice({ type: 'danger', message: err.response?.data?.message || 'No se pudieron guardar tus datos' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="text-center py-5"><CSpinner color="primary" /></div>;
  }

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
    <CContainer style={{ maxWidth: 900 }}>
      <CCard className="mb-4">
        <CCardBody className="p-4">
          <h4 className="mb-1" style={{ color: PINK, fontWeight: 800 }}>Formulario de registro</h4>
          <p className="text-muted mb-3">
            Llena tus datos para agendar tu cita en oficina. Los campos con <span className="text-danger">*</span> son obligatorios.
            {codigo && <> Tu código: <strong>{codigo}</strong></>}
          </p>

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

            <div className="d-flex justify-content-end">
              <CButton type="submit" disabled={saving} style={{ backgroundColor: PINK, borderColor: PINK, color: '#fff' }}>
                {saving ? <><CSpinner size="sm" className="me-2" />Guardando...</> : <><CIcon icon={cilSave} className="me-2" />Guardar</>}
              </CButton>
            </div>
          </CForm>
        </CCardBody>
      </CCard>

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
      `}</style>
    </CContainer>
  );
};

export default ReclutaHome;