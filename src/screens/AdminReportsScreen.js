import { useCallback, useEffect, useMemo, useState } from 'react';

import { RefreshControl, ScrollView, View } from 'react-native';
import { Card, Chip, Snackbar, Text } from 'react-native-paper';

import { listReportsForAdmin, subscribeToReports } from '../lib/reports';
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

function adminStateLabel(state) {
  const map = {
    received: 'RECIBIDO',
    observed: 'OBSERVADO',
    signed: 'FIRMADO',
    closed: 'CERRADO',
  };
  return map[state] ?? String(state ?? 'SIN REVISION').toUpperCase();
}

function getStudentLabel(data) {
  const student = data?.student ?? {};
  const name = student.full_name || '';
  const career = student.career || '';
  const code = student.code || '';
  const text = [name, career, code].filter(Boolean).join(' · ');
  return text.trim() ? text : 'Sin datos del estudiante';
}

export default function AdminReportsScreen({ navigation }) {
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState('submitted');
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

  const title = useMemo(() => 'Reportes recibidos', []);

  return (
    <View style={{ flex: 1 }}>
      <Header title={title} subtitle="Revision administrativa" />

      <ScrollView
        contentContainerStyle={{ padding: 16 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
      >
        <FadeIn style={{ gap: 12 }}>
          <Card>
            <Card.Content style={{ gap: 10 }}>
              <Text variant="titleSmall" style={{ fontWeight: '900' }}>
                Filtros
              </Text>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                <Chip selected={statusFilter === 'submitted'} onPress={() => setStatusFilter('submitted')}>
                  Solo enviados
                </Chip>
                <Chip selected={statusFilter === 'draft'} onPress={() => setStatusFilter('draft')}>
                  Borradores
                </Chip>
                <Chip selected={statusFilter === 'all'} onPress={() => setStatusFilter('all')}>
                  Todos
                </Chip>
              </View>
            </Card.Content>
          </Card>

          {!loaded ? (
            <Card>
              <Card.Content>
                <Text>Cargando...</Text>
              </Card.Content>
            </Card>
          ) : items.length === 0 ? (
            <Card>
              <Card.Content>
                <Text style={{ opacity: 0.75 }}>No hay reportes para mostrar.</Text>
              </Card.Content>
            </Card>
          ) : (
            items.map((r) => (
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
                        {adminStateLabel(r?.data?.admin_review?.state)}
                      </Chip>
                      <Chip compact icon="calendar">
                        {new Date(r.updated_at ?? r.created_at).toLocaleString()}
                      </Chip>
                    </View>
                  </Card.Content>
                </Card>
              </Pressy>
            ))
          )}
        </FadeIn>
      </ScrollView>

      <Snackbar visible={snack.visible} onDismiss={() => setSnack({ visible: false, message: '' })} duration={5000}>
        {snack.message}
      </Snackbar>
    </View>
  );
}
