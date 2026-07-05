import { useEffect, useMemo, useState } from 'react';

import { ScrollView, View } from 'react-native';
import { Button, Card, Chip, Text } from 'react-native-paper';

import { ROLE_STUDENT, roleLabel } from '../lib/appRoles';
import { listMyReports, subscribeToReports } from '../lib/reports';
import { useAuth } from '../state/AuthContext';
import Header from '../components/Header';
import FadeIn from '../components/FadeIn';
import Pressy from '../components/Pressy';

function reportTypeLabel(t) {
  const map = {
    accident_mortal: 'Accidente Mortal',
    incident_peligroso: 'Incidente Peligroso',
    accident_no_mortal: 'Accidente No Mortal',
    enfermedad_ocupacional: 'Enfermedad Ocupacional',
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
  return text.length > 90 ? `${text.slice(0, 90)}…` : text;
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

export default function HomeScreen({ navigation }) {
  const { role } = useAuth();
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);

  const headerTitle = useMemo(() => 'SAT - TECSUP', []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const all = await listMyReports();
        if (!cancelled) setRecent(all.slice(0, 3));
      } catch (_) {
        if (!cancelled) setRecent([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    const unsubscribe = subscribeToReports(() => {
      load();
    });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  return (
    <View style={{ flex: 1 }}>
      <Header
        title={headerTitle}
        subtitle="Panel principal"
        actions={[
          { icon: 'account-circle', onPress: () => navigation.navigate('Profile'), accessibilityLabel: 'Perfil' },
        ]}
      />

      <ScrollView contentContainerStyle={{ padding: 16 }}>
      <FadeIn style={{ gap: 12 }}>
        <Card>
          <Card.Content style={{ gap: 10 }}>
            <Text variant="titleMedium" style={{ fontWeight: '900' }}>
              Panel principal
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <Chip icon="account-badge-outline">{roleLabel(role)}</Chip>
              <Chip icon="shield-check-outline" style={{ backgroundColor: '#E8F5EE' }}>
                Sesión activa
              </Chip>
            </View>
            <Text style={{ opacity: 0.75 }}>
              {role === ROLE_STUDENT
                ? 'Registra tus formularios de accidentes y revisa su estado.'
                : 'Revisa tus reportes recientes y el seguimiento administrativo.'}
            </Text>
          </Card.Content>
        </Card>

        <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
          <Button mode="contained" style={{ flexGrow: 1 }} onPress={() => navigation.navigate('ReportWizard')}>
            Nuevo reporte
          </Button>
          <Button mode="outlined" style={{ flexGrow: 1 }} onPress={() => navigation.navigate('Forms')}>
            Formularios
          </Button>
          <Button mode="outlined" style={{ flexGrow: 1 }} onPress={() => navigation.navigate('Reports')}>
            Mis reportes
          </Button>
        </View>

        <Text variant="titleSmall" style={{ marginTop: 8, fontWeight: '800', opacity: 0.9 }}>
          Recientes
        </Text>

        {loading ? (
          <Card>
            <Card.Content>
              <Text>Cargando...</Text>
            </Card.Content>
          </Card>
        ) : recent.length === 0 ? (
          <Card>
            <Card.Content style={{ gap: 8 }}>
              <Text style={{ opacity: 0.75 }}>Aún no tienes reportes. Crea el primero para empezar.</Text>
              <Button mode="contained" onPress={() => navigation.navigate('ReportWizard')}>
                Crear reporte
              </Button>
            </Card.Content>
          </Card>
        ) : (
          recent.map((r) => (
            <Pressy key={r.id} onPress={() => navigation.navigate('ReportDetail', { reportId: r.id })}>
            <Card style={{ overflow: 'hidden' }}>
              <Card.Content style={{ gap: 8 }}>
                <Text variant="titleMedium" style={{ fontWeight: '800' }}>
                  {reportTypeLabel(r.report_type)}
                </Text>
                {getPreviewText(r.data) ? <Text style={{ opacity: 0.75 }}>{getPreviewText(r.data)}</Text> : null}
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                  <Chip icon="progress-check" compact>
                    {String(r.status ?? '').toUpperCase()}
                  </Chip>
                  <Chip icon="shield-check-outline" compact>
                    {adminStateLabel(r?.data?.admin_review?.state)}
                  </Chip>
                  <Chip icon="calendar" compact>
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
