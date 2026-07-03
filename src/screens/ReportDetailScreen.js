import { useEffect, useMemo, useState } from 'react';

import { Platform, ScrollView, View } from 'react-native';
import { Button, Card, Chip, Text } from 'react-native-paper';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

import { getReportById } from '../lib/reports';
import { getReportSteps, reportTypeTitle } from '../forms/reportSchemas';
import Header from '../components/Header';
import FadeIn from '../components/FadeIn';

function reportTypeLabel(t) {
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

function formatValue(field, value) {
  if (field?.type === 'boolean') return value ? 'Sí' : 'No';
  if (value == null) return '—';
  if (typeof value === 'string') return value.trim() ? value.trim() : '—';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '—';
  return String(value);
}

function formatValueForPdf(field, value) {
  if (field?.type === 'boolean') return value ? 'Sí' : 'No';
  if (value == null) return 'No registrado';
  if (typeof value === 'string') return value.trim() ? value.trim() : 'No registrado';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : 'No registrado';
  return String(value ?? 'No registrado');
}

function escapeHtml(val) {
  return String(val ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function fmtDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString();
}

function buildReportHtml({ item, steps }) {
  const title = reportTypeTitle(item?.report_type);
  const status = String(item?.status ?? '').toUpperCase();
  const created = fmtDateTime(item?.created_at);
  const updated = fmtDateTime(item?.updated_at ?? item?.created_at);
  const submitted = fmtDateTime(item?.submitted_at);
  const roleUsed = String(item?.role_used ?? '').toUpperCase();

  const sections = (steps ?? [])
    .map((s) => {
      const rows = (s.fields ?? [])
        .map((f) => {
          const v = getByPath(item?.data ?? {}, f.key);
          return `<tr><td class="k">${escapeHtml(f.label)}</td><td class="v">${escapeHtml(formatValueForPdf(f, v))}</td></tr>`;
        })
        .join('');
      return `
        <section class="section">
          <div class="sectionHead">
            <div class="sectionTitle">${escapeHtml(s.title)}</div>
          </div>
          <table class="tbl">
            <tbody>
              ${rows}
            </tbody>
          </table>
        </section>
      `;
    })
    .join('');

  return `
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <style>
          @page { margin: 18mm 14mm; }
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; color: #111; }
          .docHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 10px; }
          .brand { font-size: 12px; letter-spacing: 0.2px; color: #222; font-weight: 800; }
          h1 { font-size: 18px; margin: 4px 0 0 0; }
          .subtitle { font-size: 12px; color: #555; margin-top: 4px; }
          .meta { margin: 12px 0 14px 0; border: 1px solid #E6E9EE; border-radius: 10px; padding: 10px 12px; }
          .metaGrid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 14px; }
          .metaRow { display: flex; gap: 8px; }
          .metaKey { width: 120px; font-weight: 800; color: #333; font-size: 12px; }
          .metaVal { flex: 1; color: #222; font-size: 12px; }
          .badge { display: inline-block; padding: 2px 8px; border-radius: 999px; background: #E9EDF2; font-weight: 800; }
          .section { margin-top: 12px; page-break-inside: avoid; }
          .sectionHead { margin-bottom: 8px; }
          .sectionTitle { font-size: 13px; font-weight: 900; color: #111; }
          .tbl { width: 100%; border-collapse: collapse; border: 1px solid #E6E9EE; border-radius: 10px; overflow: hidden; }
          .tbl td { padding: 8px 10px; vertical-align: top; border-bottom: 1px solid #EEF1F5; }
          .tbl tr:last-child td { border-bottom: none; }
          .tbl tr { page-break-inside: avoid; }
          .tbl td.k { width: 40%; font-weight: 800; color: #2B2F36; background: #FAFBFC; }
          .tbl td.v { width: 60%; white-space: pre-wrap; color: #111; }
          .footerNote { margin-top: 14px; font-size: 11px; color: #666; }
        </style>
      </head>
      <body>
        <div class="docHead">
          <div>
            <div class="brand">SISTEMA DE ACCIDENTES DE TRABAJO (SAT) · TECSUP</div>
            <h1>${escapeHtml(title)}</h1>
            <div class="subtitle">Reporte generado desde la aplicación.</div>
          </div>
          <div class="badge">${escapeHtml(status)}</div>
        </div>

        <div class="meta">
          <div class="metaGrid">
            <div class="metaRow"><div class="metaKey">Código</div><div class="metaVal">${escapeHtml(item?.id)}</div></div>
            <div class="metaRow"><div class="metaKey">Rol</div><div class="metaVal">${escapeHtml(roleUsed || '—')}</div></div>
            <div class="metaRow"><div class="metaKey">Creado</div><div class="metaVal">${escapeHtml(created || '—')}</div></div>
            <div class="metaRow"><div class="metaKey">Actualizado</div><div class="metaVal">${escapeHtml(updated || '—')}</div></div>
            <div class="metaRow"><div class="metaKey">Enviado</div><div class="metaVal">${escapeHtml(submitted || '—')}</div></div>
          </div>
        </div>

        ${sections}

        <div class="footerNote">
          Este documento es una representación del registro almacenado en el sistema al momento de la generación.
        </div>
      </body>
    </html>
  `;
}

function DetailRow({ label, value, isMultiline }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ opacity: 0.75, fontWeight: '700' }}>{label}</Text>
      <Text
        selectable
        style={
          isMultiline
            ? { fontFamily: Platform.select({ ios: 'System', android: 'sans-serif', default: 'System' }) }
            : null
        }
      >
        {value}
      </Text>
    </View>
  );
}

export default function ReportDetailScreen({ navigation, route }) {
  const reportId = route?.params?.reportId;
  const [item, setItem] = useState(null);
  const [error, setError] = useState('');
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await getReportById(reportId);
        if (!cancelled) setItem(r);
      } catch (e) {
        if (!cancelled) setError(String(e?.message ?? e));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reportId]);

  const steps = useMemo(() => {
    if (!item?.report_type || !item?.role_used) return [];
    return getReportSteps({ reportType: item.report_type, roleUsed: item.role_used });
  }, [item?.report_type, item?.role_used]);

  const canGeneratePdf = Boolean(item && !error);

  return (
    <View style={{ flex: 1 }}>
      <Header title="Detalle del reporte" onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={{ padding: 16 }}>
      <FadeIn style={{ gap: 12 }}>
        {error ? (
          <Card>
            <Card.Content>
              <Text style={{ color: '#B00020' }}>Error: {error}</Text>
            </Card.Content>
          </Card>
        ) : !item ? (
          <Card>
            <Card.Content>
              <Text>Cargando...</Text>
            </Card.Content>
          </Card>
        ) : (
          <>
            <Card>
              <Card.Content style={{ gap: 8 }}>
                <Text variant="titleMedium" style={{ fontWeight: '900' }}>
                  {reportTypeLabel(item.report_type)}
                </Text>
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                  <Chip icon="progress-check" compact>
                    {String(item.status ?? '').toUpperCase()}
                  </Chip>
                  <Chip icon="calendar" compact>
                    {new Date(item.updated_at ?? item.created_at).toLocaleString()}
                  </Chip>
                  {item.submitted_at ? (
                    <Chip icon="send" compact>
                      {new Date(item.submitted_at).toLocaleString()}
                    </Chip>
                  ) : null}
                </View>
                {item.status === 'draft' ? (
                  <Button mode="contained" onPress={() => navigation.navigate('ReportWizard', { reportId: item.id })}>
                    Continuar borrador
                  </Button>
                ) : null}
                <Button
                  mode="outlined"
                  disabled={!canGeneratePdf || generating}
                  loading={generating}
                  onPress={async () => {
                    if (!canGeneratePdf) return;
                    if (generating) return;
                    setGenerating(true);
                    try {
                      const html = buildReportHtml({ item, steps });
                      if (Platform.OS === 'web') {
                        await Print.printAsync({ html });
                        return;
                      }
                      const res = await Print.printToFileAsync({ html });
                      const canShare = await Sharing.isAvailableAsync();
                      if (canShare) await Sharing.shareAsync(res.uri, { mimeType: 'application/pdf' });
                      else await Print.printAsync({ html });
                    } finally {
                      setGenerating(false);
                    }
                  }}
                >
                  Generar PDF
                </Button>
              </Card.Content>
            </Card>

            <Card>
              <Card.Content style={{ gap: 8 }}>
                <Text variant="titleSmall" style={{ fontWeight: '900' }}>
                  Resumen del reporte
                </Text>
                <Text style={{ opacity: 0.75 }}>
                  {reportTypeTitle(item.report_type)}
                </Text>
              </Card.Content>
            </Card>

            {steps.map((s) => (
              <Card key={s.key}>
                <Card.Content style={{ gap: 12 }}>
                  <Text variant="titleSmall" style={{ fontWeight: '900' }}>
                    {s.title}
                  </Text>
                  {(s.fields ?? []).map((f) => {
                    const v = getByPath(item.data ?? {}, f.key);
                    return (
                      <DetailRow
                        key={f.key}
                        label={f.label}
                        value={formatValue(f, v)}
                        isMultiline={f.type === 'multiline'}
                      />
                    );
                  })}
                </Card.Content>
              </Card>
            ))}
          </>
        )}
      </FadeIn>
      </ScrollView>
    </View>
  );
}
