import { useMemo, useState } from 'react';

import { ScrollView, View } from 'react-native';
import { Button, Card, Snackbar, Text } from 'react-native-paper';

import { getReportSteps, reportTypeTitle } from '../forms/reportSchemas';
import { ROLE_ADMIN, ROLE_STUDENT } from '../lib/appRoles';
import { createDraftReport } from '../lib/reports';
import { useAuth } from '../state/AuthContext';
import Header from '../components/Header';
import FadeIn from '../components/FadeIn';

function allowedTypesForRole(role) {
  if (role === ROLE_STUDENT) return ['accident_mortal', 'incident_peligroso', 'accident_no_mortal', 'enfermedad_ocupacional'];
  if (role === ROLE_ADMIN) return [];
  return [];
}

function typeSubtitle(t) {
  const map = {
    accident_mortal: 'Formulario para registrar un accidente grave o mortal.',
    incident_peligroso: 'Formulario para registrar un incidente peligroso.',
    accident_no_mortal: 'Formulario para registrar un accidente no mortal.',
    enfermedad_ocupacional: 'Formulario para registrar una afectacion o enfermedad asociada.',
  };
  return map[t] ?? '';
}

export default function FormsScreen({ navigation }) {
  const { role } = useAuth();
  const [creating, setCreating] = useState(false);
  const [snack, setSnack] = useState({ visible: false, message: '' });

  const types = useMemo(() => allowedTypesForRole(role), [role]);

  return (
    <View style={{ flex: 1 }}>
      <Header title="Formularios" />

      <ScrollView contentContainerStyle={{ padding: 16 }}>
      <FadeIn style={{ gap: 12 }}>
        <Card>
          <Card.Content style={{ gap: 8 }}>
            <Text variant="titleMedium" style={{ fontWeight: '900' }}>
              Formularios disponibles
            </Text>
            <Text style={{ opacity: 0.75 }}>
              {role === ROLE_STUDENT
                ? 'Como estudiante puedes registrar cualquiera de los cuatro formularios.'
                : 'El admin no crea formularios; los revisa y gestiona desde el dashboard.'}
            </Text>
          </Card.Content>
        </Card>

        {types.length === 0 ? (
          <Card>
            <Card.Content style={{ gap: 10 }}>
              <Text>No hay formularios disponibles para este rol.</Text>
              <Button mode="outlined" onPress={() => navigation.navigate('Role')}>
                Cambiar rol
              </Button>
            </Card.Content>
          </Card>
        ) : (
          types.map((t) => {
            const steps = getReportSteps({ reportType: t, roleUsed: role });
            const fieldCount = (steps ?? []).reduce((acc, s) => acc + (s.fields?.length ?? 0), 0);
            return (
              <Card key={t}>
                <Card.Content style={{ gap: 10 }}>
                  <Text variant="titleMedium" style={{ fontWeight: '900' }}>
                    {reportTypeTitle(t)}
                  </Text>
                  {typeSubtitle(t) ? <Text style={{ opacity: 0.75 }}>{typeSubtitle(t)}</Text> : null}
                  <Text style={{ opacity: 0.75 }}>
                    Pasos: {steps.length} · Campos: {fieldCount}
                  </Text>
                  <Text style={{ opacity: 0.75 }}>
                    {steps.map((s) => s.title).filter(Boolean).join(' · ')}
                  </Text>
                  <Button
                    mode="contained"
                    loading={creating}
                    disabled={creating}
                    onPress={async () => {
                      setCreating(true);
                      try {
                        const id = await createDraftReport({ reportType: t, roleUsed: role });
                        navigation.replace('ReportWizard', { reportId: id });
                      } catch (e) {
                        setSnack({ visible: true, message: `No se pudo crear el borrador: ${e?.message ?? e}` });
                      } finally {
                        setCreating(false);
                      }
                    }}
                  >
                    Empezar
                  </Button>
                </Card.Content>
              </Card>
            );
          })
        )}
      </FadeIn>
      </ScrollView>

      <Snackbar visible={snack.visible} onDismiss={() => setSnack({ visible: false, message: '' })} duration={4500}>
        {snack.message}
      </Snackbar>
    </View>
  );
}
