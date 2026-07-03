import { useMemo, useState } from 'react';

import { ScrollView, View } from 'react-native';
import { Button, Card, Snackbar, Text } from 'react-native-paper';

import { getReportSteps, reportTypeTitle } from '../forms/reportSchemas';
import { createDraftReport } from '../lib/reports';
import { useAuth } from '../state/AuthContext';
import Header from '../components/Header';
import FadeIn from '../components/FadeIn';

function allowedTypesForRole(role) {
  if (role === 'employer') return ['accident_mortal', 'incident_peligroso'];
  if (role === 'medical_center') return ['accident_no_mortal', 'enfermedad_ocupacional'];
  if (role === 'admin') return ['accident_mortal', 'incident_peligroso', 'accident_no_mortal', 'enfermedad_ocupacional'];
  return [];
}

function typeSubtitle(t) {
  const map = {
    accident_mortal: 'Formulario para notificar un accidente mortal.',
    incident_peligroso: 'Formulario para notificar un incidente peligroso.',
    accident_no_mortal: 'Formulario para notificar un accidente no mortal.',
    enfermedad_ocupacional: 'Formulario para notificar una enfermedad ocupacional.',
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
      <Header title="Formularios" onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={{ padding: 16 }}>
      <FadeIn style={{ gap: 12 }}>
        <Card>
          <Card.Content style={{ gap: 8 }}>
            <Text variant="titleMedium" style={{ fontWeight: '900' }}>
              Formularios disponibles
            </Text>
            {role === 'employer' ? (
              <Text style={{ opacity: 0.75 }}>Estos son los formularios que tienen los empleadores.</Text>
            ) : (
              <Text style={{ opacity: 0.75 }}>Lista de formularios según tu rol actual.</Text>
            )}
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

