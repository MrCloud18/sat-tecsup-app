import { useCallback, useEffect, useState } from 'react';

import { RefreshControl, ScrollView, View } from 'react-native';
import { Card, Chip, Text } from 'react-native-paper';

import { listMyReports, subscribeToReports } from '../lib/reports';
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

function getPreviewText(data) {
  const desc = data?.event?.description;
  const loc = data?.event?.location;
  const diag = data?.occupational?.diagnosis;
  const immediate = data?.actions?.immediate;
  const raw = desc || loc || diag || immediate || '';
  const text = String(raw ?? '').trim();
  if (!text) return '';
  return text.length > 110 ? `${text.slice(0, 110)}…` : text;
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

export default function ReportListScreen({ navigation }) {
  const [items, setItems] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const data = await listMyReports();
      setItems(data);
      setLoaded(true);
    } catch (_) {
      setItems([]);
      setLoaded(true);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
    const unsubscribe = subscribeToReports(() => {
      load();
    });
    return () => {
      unsubscribe?.();
    };
  }, [load]);

  return (
    <View style={{ flex: 1 }}>
      <Header title="Mis reportes" />

      <ScrollView
        contentContainerStyle={{ padding: 16 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
      >
      <FadeIn style={{ gap: 12 }}>
        {!loaded ? (
          <Card>
            <Card.Content>
              <Text>Cargando...</Text>
            </Card.Content>
          </Card>
        ) : items.length === 0 ? (
          <Card>
            <Card.Content style={{ gap: 8 }}>
              <Text style={{ opacity: 0.75 }}>No hay reportes aún.</Text>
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
                {getPreviewText(r.data) ? <Text style={{ opacity: 0.75 }}>{getPreviewText(r.data)}</Text> : null}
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
    </View>
  );
}
