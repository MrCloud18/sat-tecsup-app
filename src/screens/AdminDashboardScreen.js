import { useCallback, useEffect, useMemo, useState } from 'react';

import { RefreshControl, ScrollView, View } from 'react-native';
import { Button, Card, Chip, Snackbar, Text } from 'react-native-paper';

import { listReportsForAdmin, subscribeToReports } from '../lib/reports';
import { roleLabel } from '../lib/appRoles';
import { useAuth } from '../state/AuthContext';
import Header from '../components/Header';
import FadeIn from '../components/FadeIn';
import Pressy from '../components/Pressy';

function reportTypeLabel(t) {
  const map = {
    accident_mortal: 'Accidente Grave o Mortal',
    incident_peligroso: 'Incidente Peligroso',
    accident_no_mortal: 'Accidente No Mortal',
    enfermedad_ocupacional: 'Afectacion o Enfermedad Asociada',
  };
  return map[t] ?? String(t ?? '');
}

function getStudentLabel(data) {
  const student = data?.student ?? {};
  const name = student.full_name || '';
  const career = student.career || '';
  const code = student.code || '';
  const text = [name, career, code].filter(Boolean).join(' · ');
  return text.trim() ? text : 'Sin datos del estudiante';
}

function getAdminState(report) {
  return String(report?.data?.admin_review?.state ?? 'received').toUpperCase();
}

function dayKey(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

function countBy(items, getKey) {
  const map = new Map();
  for (const it of items) {
    const k = getKey(it);
    const key = k == null || k === '' ? '—' : String(k);
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);
}

function BarList({ title, rows, total }) {
  const denom = typeof total === 'number' && total > 0 ? total : Math.max(1, ...rows.map((r) => r.value));
  return (
    <Card>
      <Card.Content style={{ gap: 12 }}>
        <Text variant="titleSmall" style={{ fontWeight: '900' }}>
          {title}
        </Text>
        {rows.length === 0 ? (
          <Text style={{ opacity: 0.75 }}>Sin datos.</Text>
        ) : (
          rows.map((r) => {
            const pct = Math.max(0, Math.min(1, r.value / denom));
            return (
              <View key={r.label} style={{ gap: 6 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
                  <Text style={{ flex: 1, fontWeight: '700' }} numberOfLines={1}>
                    {r.label}
                  </Text>
                  <Text style={{ fontWeight: '800' }}>{r.value}</Text>
                </View>
                <View style={{ height: 10, backgroundColor: '#E9EDF2', borderRadius: 999, overflow: 'hidden' }}>
                  <View style={{ height: '100%', width: `${pct * 100}%`, backgroundColor: '#1E8E5A', borderRadius: 999 }} />
                </View>
              </View>
            );
          })
        )}
      </Card.Content>
    </Card>
  );
}

export default function AdminDashboardScreen({ navigation }) {
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState('submitted');
  const [showCount, setShowCount] = useState(50);
  const [snack, setSnack] = useState({ visible: false, message: '' });

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const status = statusFilter === 'all' ? null : statusFilter;
      const data = await listReportsForAdmin({ status: status || undefined, limit: 1000 });
      setItems(data);
      setLoaded(true);
    } catch (e) {
      setItems([]);
      setLoaded(true);
      setSnack({ visible: true, message: `No se pudieron cargar los reportes: ${e?.message ?? e}` });
    } finally {
      setRefreshing(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    load();
    const unsubscribe = subscribeToReports(() => {
      load();
    });
    return () => {
      unsubscribe?.();
    };
  }, [load]);

  const totals = useMemo(() => {
    const total = items.length;
    const submitted = items.filter((r) => r.status === 'submitted').length;
    const draft = items.filter((r) => r.status === 'draft').length;
    const last24h = items.filter((r) => {
      const ts = r.updated_at ?? r.created_at;
      const d = new Date(ts);
      if (Number.isNaN(d.getTime())) return false;
      return Date.now() - d.getTime() <= 24 * 60 * 60 * 1000;
    }).length;
    const signed = items.filter((r) => r?.data?.admin_review?.state === 'signed').length;
    return { total, submitted, draft, last24h, signed };
  }, [items]);

  const byStatus = useMemo(() => countBy(items, (r) => String(r.status ?? '').toUpperCase()), [items]);
  const byType = useMemo(() => countBy(items, (r) => reportTypeLabel(r.report_type)), [items]);
  const byRoleUsed = useMemo(() => countBy(items, (r) => roleLabel(r.role_used)), [items]);
  const byAdminState = useMemo(() => countBy(items, (r) => getAdminState(r)), [items]);
  const byLocation = useMemo(() => {
    const rows = countBy(items, (r) => String(r?.data?.event?.location ?? '').trim());
    return rows.slice(0, 10);
  }, [items]);

  const last14Days = useMemo(() => {
    const today = new Date();
    const keys = [];
    for (let i = 13; i >= 0; i -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const k = dayKey(d.toISOString());
      if (k) keys.push(k);
    }
    const map = new Map(keys.map((k) => [k, 0]));
    for (const r of items) {
      const k = dayKey(r.submitted_at ?? r.created_at ?? r.updated_at);
      if (!k) continue;
      if (!map.has(k)) continue;
      map.set(k, (map.get(k) ?? 0) + 1);
    }
    return keys.map((k) => ({ label: k.slice(5), value: map.get(k) ?? 0 }));
  }, [items]);

  const visible = useMemo(() => items.slice(0, Math.max(1, showCount)), [items, showCount]);

  return (
    <View style={{ flex: 1 }}>
      <Header
        title="Admin · Dashboard"
        actions={[
          { icon: 'file-document-multiple-outline', onPress: () => navigation.navigate('AdminReportsTab'), accessibilityLabel: 'Reportes' },
          { icon: 'account-circle', onPress: () => navigation.navigate('Profile'), accessibilityLabel: 'Perfil' },
        ]}
      />

      <ScrollView
        contentContainerStyle={{ padding: 16 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
      >
      <FadeIn style={{ gap: 12 }}>
        <Card>
          <Card.Content style={{ gap: 10 }}>
            <Text variant="titleMedium" style={{ fontWeight: '900' }}>
              Resumen
            </Text>
            <Button mode="outlined" onPress={() => navigation.navigate('AdminReportsTab')}>
              Ver bandeja de reportes
            </Button>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              <Chip icon="clipboard-list-outline">Total: {totals.total}</Chip>
              <Chip icon="send">SUBMITTED: {totals.submitted}</Chip>
              <Chip icon="pencil">DRAFT: {totals.draft}</Chip>
              <Chip icon="clock-outline">24h: {totals.last24h}</Chip>
              <Chip icon="signature">Firmados: {totals.signed}</Chip>
            </View>
          </Card.Content>
        </Card>

        <Card>
          <Card.Content style={{ gap: 10 }}>
            <Text variant="titleSmall" style={{ fontWeight: '900' }}>
              Filtros
            </Text>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              <Chip selected={statusFilter === 'submitted'} onPress={() => setStatusFilter('submitted')}>
                Solo SUBMITTED
              </Chip>
              <Chip selected={statusFilter === 'draft'} onPress={() => setStatusFilter('draft')}>
                Solo DRAFT
              </Chip>
              <Chip selected={statusFilter === 'all'} onPress={() => setStatusFilter('all')}>
                Todos
              </Chip>
              <Button mode="outlined" onPress={load} disabled={refreshing}>
                Recargar
              </Button>
            </View>
          </Card.Content>
        </Card>

        <BarList title="Por estado" rows={byStatus} total={totals.total} />
        <BarList title="Por tipo" rows={byType} total={totals.total} />
        <BarList title="Por rol" rows={byRoleUsed} total={totals.total} />
        <BarList title="Revision administrativa" rows={byAdminState} total={totals.total} />
        <BarList title="Top 10 áreas / lugares" rows={byLocation} total={Math.max(1, ...byLocation.map((r) => r.value))} />
        <BarList title="Últimos 14 días (DD-MM)" rows={last14Days} total={Math.max(1, ...last14Days.map((r) => r.value))} />

        <Card>
          <Card.Content style={{ gap: 10 }}>
            <Text variant="titleSmall" style={{ fontWeight: '900' }}>
              Incidentes / reportes
            </Text>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              <Chip selected={showCount === 50} onPress={() => setShowCount(50)}>
                50
              </Chip>
              <Chip selected={showCount === 150} onPress={() => setShowCount(150)}>
                150
              </Chip>
              <Chip selected={showCount === 500} onPress={() => setShowCount(500)}>
                500
              </Chip>
              <Chip selected={showCount === 1000} onPress={() => setShowCount(1000)}>
                1000
              </Chip>
            </View>
            {!loaded ? <Text>Cargando...</Text> : null}
            {loaded && items.length === 0 ? <Text style={{ opacity: 0.75 }}>No hay reportes para mostrar.</Text> : null}
          </Card.Content>
        </Card>

        {visible.map((r) => (
          <Pressy key={r.id} onPress={() => navigation.navigate('ReportDetail', { reportId: r.id })}>
          <Card>
            <Card.Content style={{ gap: 8 }}>
              <Text variant="titleMedium" style={{ fontWeight: '800' }}>
                {reportTypeLabel(r.report_type)}
              </Text>
              <Text style={{ opacity: 0.75 }} numberOfLines={2}>
                {getStudentLabel(r.data)}
              </Text>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                <Chip compact icon="progress-check">
                  {String(r.status ?? '').toUpperCase()}
                </Chip>
                <Chip compact icon="shield-check-outline">
                  {getAdminState(r)}
                </Chip>
                <Chip compact icon="calendar">
                  {new Date(r.updated_at ?? r.created_at).toLocaleString()}
                </Chip>
                {r.submitted_at ? (
                  <Chip compact icon="send">
                    {new Date(r.submitted_at).toLocaleString()}
                  </Chip>
                ) : null}
              </View>
            </Card.Content>
          </Card>
          </Pressy>
        ))}
      </FadeIn>
      </ScrollView>
      <Snackbar visible={snack.visible} onDismiss={() => setSnack({ visible: false, message: '' })} duration={5000}>
        {snack.message}
      </Snackbar>
    </View>
  );
}
