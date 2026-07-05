import { useCallback, useEffect, useMemo, useState } from 'react';

import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Button, Card, ProgressBar, Snackbar, Switch, Text, TextInput } from 'react-native-paper';
import DateTimePicker from '@react-native-community/datetimepicker';

import { getReportById, createDraftReport, submitReport, updateDraftReport } from '../lib/reports';
import { supabase } from '../lib/supabase';
import { getReportSteps, reportTypeTitle } from '../forms/reportSchemas';
import { ROLE_ADMIN, ROLE_STUDENT } from '../lib/appRoles';
import { useAuth } from '../state/AuthContext';
import Header from '../components/Header';
import FadeIn from '../components/FadeIn';

function allowedTypesForRole(role) {
  if (role === ROLE_STUDENT) return ['accident_mortal', 'incident_peligroso', 'accident_no_mortal', 'enfermedad_ocupacional'];
  if (role === ROLE_ADMIN) return [];
  return [];
}

function typeLabel(t) {
  const map = {
    accident_mortal: 'Notificar Accidente de Trabajo Mortal',
    incident_peligroso: 'Notificar Incidente Peligroso',
    accident_no_mortal: 'Notificar Accidente de Trabajo No Mortal',
    enfermedad_ocupacional: 'Notificar Enfermedad Ocupacional',
  };
  return map[t] ?? String(t ?? '');
}

function getByPath(obj, path) {
  const parts = String(path).split('.');
  let cur = obj ?? {};
  for (const p of parts) {
    if (cur == null || typeof cur !== 'object') return undefined;
    cur = cur[p];
  }
  return cur;
}

function setByPath(obj, path, value) {
  const parts = String(path).split('.');
  const next = { ...(obj ?? {}) };
  let cur = next;
  for (let i = 0; i < parts.length; i += 1) {
    const p = parts[i];
    if (i === parts.length - 1) {
      cur[p] = value;
      break;
    }
    const existing = cur[p];
    cur[p] = existing && typeof existing === 'object' ? { ...existing } : {};
    cur = cur[p];
  }
  return next;
}

function sanitizeDigits(val, maxLength) {
  const only = String(val ?? '').replace(/[^\d]/g, '');
  if (typeof maxLength === 'number' && maxLength > 0) return only.slice(0, maxLength);
  return only;
}

function formatDateValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatTimeValue(date) {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

function parseStoredDate(value, mode) {
  if (typeof value === 'string' && value.trim()) {
    if (mode === 'date') {
      const candidate = new Date(`${value}T12:00:00`);
      if (!Number.isNaN(candidate.getTime())) return candidate;
    }
    if (mode === 'time') {
      const [hours, minutes] = value.split(':').map((part) => Number(part));
      const candidate = new Date();
      candidate.setHours(Number.isFinite(hours) ? hours : 12, Number.isFinite(minutes) ? minutes : 0, 0, 0);
      return candidate;
    }
  }
  return new Date();
}

function displayFieldValue(field, value) {
  if (value == null || value === '') return '';
  if (field.type === 'date') {
    const date = new Date(`${value}T12:00:00`);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleDateString();
  }
  if (field.type === 'time') {
    const [hours, minutes] = String(value).split(':');
    return `${hours ?? '00'}:${minutes ?? '00'}`;
  }
  return String(value);
}

function validateRequiredFields(fields, data) {
  const missing = [];
  for (const f of fields) {
    if (!f.required) continue;
    const v = getByPath(data, f.key);
    const isEmptyString = typeof v === 'string' && v.trim() === '';
    const isEmptyNumber = typeof v === 'number' && Number.isNaN(v);
    const isNullish = v == null;
    if (isNullish || isEmptyString || isEmptyNumber) missing.push(f.label);
  }
  return missing;
}

export default function ReportWizardScreen({ navigation, route }) {
  const { role, userId } = useAuth();
  const reportId = route?.params?.reportId ?? null;

  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(Boolean(reportId));
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [snack, setSnack] = useState({ visible: false, message: '' });

  const [report, setReport] = useState(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [formData, setFormData] = useState({});
  const [picker, setPicker] = useState({ visible: false, field: null, mode: 'date' });

  const types = useMemo(() => allowedTypesForRole(role), [role]);
  const steps = useMemo(() => {
    if (!report?.report_type || !report?.role_used) return [];
    return getReportSteps({ reportType: report.report_type, roleUsed: report.role_used });
  }, [report?.report_type, report?.role_used]);

  const activeStep = steps[stepIndex] ?? null;
  const progress = steps.length ? Math.min(1, (stepIndex + 1) / steps.length) : 0;

  const loadReport = useCallback(async () => {
    if (!reportId) return;
    setLoading(true);
    try {
      const r = await getReportById(reportId);
      setReport(r);
      setFormData(r.data ?? {});
      const initialIndex = Math.max(0, Math.min((r.last_step ?? 1) - 1, 20));
      setStepIndex(initialIndex);
    } catch (e) {
      setSnack({ visible: true, message: `No se pudo cargar el reporte: ${e?.message ?? e}` });
    } finally {
      setLoading(false);
    }
  }, [reportId]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  useEffect(() => {
    if (!reportId) return;
    if (!userId) return;
    if (!report) return;
    if ((report?.status ?? '') !== 'draft') return;

    let cancelled = false;
    (async () => {
      try {
        const alreadyHasStudent = Boolean(getByPath(formData, 'student.full_name'));
        if (alreadyHasStudent) return;

        const profileRes = await supabase.from('profiles').select('full_name, identifier').eq('id', userId).maybeSingle();
        if (profileRes.error) throw profileRes.error;
        const authRes = await supabase.auth.getUser();
        if (authRes.error) throw authRes.error;

        if (cancelled) return;

        let next = formData ?? {};
        next = setByPath(next, 'student.full_name', profileRes.data?.full_name ?? '');
        next = setByPath(next, 'student.email', authRes.data?.user?.email ?? '');
        next = setByPath(next, 'student.code', profileRes.data?.identifier ?? '');
        setFormData(next);
      } catch (_) {}
    })();

    return () => {
      cancelled = true;
    };
  }, [formData, report, reportId, userId]);

  async function onCreate(reportType) {
    setCreating(true);
    try {
      const id = await createDraftReport({ reportType, roleUsed: role });
      navigation.replace('ReportWizard', { reportId: id });
    } catch (e) {
      const msg = String(e?.message ?? e);
      const hint = msg.includes('row-level security')
        ? ' (RLS) Verifica que el INSERT incluya created_by y que tu usuario tenga el rol permitido.'
        : '';
      setSnack({ visible: true, message: `No se pudo crear el borrador: ${msg}${hint}` });
    } finally {
      setCreating(false);
    }
  }

  async function onSaveAndContinue() {
    if (!reportId || !report) return;
    if (saving || submitting) return;

    const missing = validateRequiredFields(activeStep?.fields ?? [], formData);
    if (missing.length) {
      setSnack({ visible: true, message: `Completa: ${missing.join(', ')}` });
      return;
    }

    setSaving(true);
    try {
      const nextIndex = Math.min(stepIndex + 1, steps.length - 1);
      await updateDraftReport({ reportId, data: formData, lastStep: nextIndex + 1 });
      setStepIndex(nextIndex);
    } catch (e) {
      setSnack({ visible: true, message: `No se pudo guardar: ${e?.message ?? e}` });
    } finally {
      setSaving(false);
    }
  }

  async function onSubmit() {
    if (!reportId || !report) return;
    if (saving || submitting) return;

    const allFields = steps.flatMap((s) => s.fields ?? []);
    const missing = validateRequiredFields(allFields, formData);
    if (missing.length) {
      setSnack({ visible: true, message: `Faltan campos obligatorios: ${missing.join(', ')}` });
      return;
    }

    setSubmitting(true);
    try {
      const notification = await submitReport({ reportId, data: formData, lastStep: steps.length });
      if (notification?.ok === false) {
        setSnack({ visible: true, message: `Reporte enviado, pero la notificacion fallo: ${notification.error}` });
      } else {
        setSnack({ visible: true, message: 'Reporte enviado. Quedó registrado como SUBMITTED.' });
      }
      navigation.replace('ReportDetail', { reportId });
    } catch (e) {
      const msg = String(e?.message ?? e);
      const hint = msg.includes('row-level security')
        ? ' Falta habilitar la política de envío (update de draft→submitted) en Supabase.'
        : '';
      setSnack({ visible: true, message: `No se pudo enviar: ${msg}${hint}` });
    } finally {
      setSubmitting(false);
    }
  }

  const headerTitle = useMemo(() => {
    if (!report?.report_type) return 'Nuevo reporte';
    return reportTypeTitle(report.report_type);
  }, [report?.report_type]);

  const canGoBackStep = Boolean(reportId && steps.length && stepIndex > 0);

  function openPicker(field) {
    setPicker({ visible: true, field, mode: field.type === 'time' ? 'time' : 'date' });
  }

  function handlePickerChange(_, selectedDate) {
    if (!picker.field) return;
    if (Platform.OS === 'android') {
      if (!selectedDate) {
        setPicker({ visible: false, field: null, mode: 'date' });
        return;
      }
      const nextValue = picker.mode === 'time' ? formatTimeValue(selectedDate) : formatDateValue(selectedDate);
      setFormData((prev) => setByPath(prev, picker.field.key, nextValue));
      setPicker({ visible: false, field: null, mode: 'date' });
      return;
    }
    if (selectedDate) {
      const nextValue = picker.mode === 'time' ? formatTimeValue(selectedDate) : formatDateValue(selectedDate);
      setFormData((prev) => setByPath(prev, picker.field.key, nextValue));
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
    <View style={{ flex: 1 }}>
      <Header
        title={headerTitle}
        subtitle={reportId && steps.length ? `Paso ${stepIndex + 1} de ${steps.length}` : undefined}
        onBack={async () => {
          if (reportId && report?.status === 'draft') {
            try {
              await updateDraftReport({ reportId, data: formData, lastStep: stepIndex + 1 });
            } catch (_) {}
          }
          if (canGoBackStep) setStepIndex((i) => Math.max(0, i - 1));
          else navigation.goBack();
        }}
      />

      {!reportId ? (
        <ScrollView contentContainerStyle={{ padding: 16 }}>
        <FadeIn style={{ gap: 12 }}>
          <Card>
            <Card.Content style={{ gap: 8 }}>
              <Text variant="titleMedium" style={{ fontWeight: '900' }}>
                Selecciona el tipo de reporte
              </Text>
              <Text style={{ opacity: 0.75 }}>
                Se creará un borrador y luego podrás completar el formulario paso a paso.
              </Text>
            </Card.Content>
          </Card>

          {types.map((t) => (
            <Card key={t}>
              <Card.Content style={{ gap: 10 }}>
                <Text variant="titleMedium" style={{ fontWeight: '800' }}>
                  {typeLabel(t)}
                </Text>
                <Button mode="contained" onPress={() => onCreate(t)} loading={creating} disabled={creating}>
                  Empezar
                </Button>
              </Card.Content>
            </Card>
          ))}

          {types.length === 0 ? (
            <Card>
              <Card.Content style={{ gap: 10 }}>
                <Text>No hay tipos disponibles para este rol.</Text>
                <Button mode="outlined" onPress={() => navigation.navigate('Role')}>
                  Cambiar rol
                </Button>
              </Card.Content>
            </Card>
          ) : null}
        </FadeIn>
        </ScrollView>
      ) : loading || !report ? (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
          <Card>
            <Card.Content>
              <Text>Cargando...</Text>
            </Card.Content>
          </Card>
        </ScrollView>
      ) : report.status !== 'draft' ? (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
          <Card>
            <Card.Content style={{ gap: 10 }}>
              <Text variant="titleMedium" style={{ fontWeight: '900' }}>
                Este reporte ya fue enviado
              </Text>
              <Text style={{ opacity: 0.75 }}>Ya no se puede editar porque su estado es SUBMITTED.</Text>
              <Button mode="contained" onPress={() => navigation.replace('ReportDetail', { reportId })}>
                Ver detalle
              </Button>
            </Card.Content>
          </Card>
        </ScrollView>
      ) : !activeStep ? (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
          <Card>
            <Card.Content style={{ gap: 10 }}>
              <Text>No hay pasos configurados para este reporte.</Text>
              <Button mode="contained" onPress={() => navigation.replace('ReportDetail', { reportId })}>
                Ver detalle
              </Button>
            </Card.Content>
          </Card>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
        <FadeIn key={stepIndex} style={{ gap: 12 }} duration={260} distance={10}>
          <Card>
            <Card.Content style={{ gap: 10 }}>
              <Text variant="titleMedium" style={{ fontWeight: '900' }}>
                {activeStep.title}
              </Text>
              <Text style={{ opacity: 0.7 }}>
                Paso {stepIndex + 1} de {steps.length}
              </Text>
              <ProgressBar progress={progress} style={{ height: 8, borderRadius: 999 }} />
            </Card.Content>
          </Card>

          <Card>
            <Card.Content style={{ gap: 12 }}>
              {(activeStep.fields ?? []).map((f) => {
                const val = getByPath(formData, f.key);
                if (f.type === 'boolean') {
                  const checked = Boolean(val);
                  return (
                    <View key={f.key} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Text style={{ flex: 1, fontWeight: f.required ? '800' : '600' }}>{f.label}</Text>
                      <Switch value={checked} onValueChange={(v) => setFormData((prev) => setByPath(prev, f.key, Boolean(v)))} />
                    </View>
                  );
                }

                if (f.type === 'date' || f.type === 'time') {
                  const pickerValue = parseStoredDate(val, f.type);
                  return (
                    <View key={f.key} style={{ gap: 8 }}>
                      <Pressable onPress={() => openPicker(f)}>
                        <TextInput
                          label={f.required ? `${f.label} *` : f.label}
                          value={displayFieldValue(f, val)}
                          editable={false}
                          pointerEvents="none"
                          right={<TextInput.Icon icon={f.type === 'time' ? 'clock-outline' : 'calendar-month-outline'} />}
                        />
                      </Pressable>
                      {picker.visible && picker.field?.key === f.key ? (
                        <DateTimePicker
                          value={pickerValue}
                          mode={f.type}
                          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                          is24Hour
                          onChange={handlePickerChange}
                        />
                      ) : null}
                    </View>
                  );
                }

                const isNumeric = f.type === 'number';
                const textValue = val == null ? '' : String(val);
                return (
                  <TextInput
                    key={f.key}
                    label={f.required ? `${f.label} *` : f.label}
                    value={textValue}
                    onChangeText={(t) => {
                      if (isNumeric) setFormData((prev) => setByPath(prev, f.key, sanitizeDigits(t, f.maxLength)));
                      else setFormData((prev) => setByPath(prev, f.key, t));
                    }}
                    keyboardType={isNumeric ? 'number-pad' : 'default'}
                    multiline={f.type === 'multiline'}
                    numberOfLines={f.type === 'multiline' ? 4 : 1}
                    maxLength={f.maxLength}
                    style={f.type === 'multiline' ? { minHeight: 110 } : undefined}
                  />
                );
              })}
            </Card.Content>
          </Card>

          <Card>
            <Card.Content style={{ gap: 10 }}>
              {stepIndex < steps.length - 1 ? (
                <Button mode="contained" onPress={onSaveAndContinue} loading={saving} disabled={saving || submitting}>
                  Guardar y continuar
                </Button>
              ) : (
                <Button mode="contained" onPress={onSubmit} loading={submitting} disabled={saving || submitting}>
                  Guardar y enviar
                </Button>
              )}
            </Card.Content>
          </Card>
        </FadeIn>
        </ScrollView>
      )}

      <Snackbar visible={snack.visible} onDismiss={() => setSnack({ visible: false, message: '' })} duration={4500}>
        {snack.message}
      </Snackbar>
    </View>
    </KeyboardAvoidingView>
  );
}
