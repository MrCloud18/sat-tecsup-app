import { useMemo } from 'react';

import { NavigationContainer, DefaultTheme as NavTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ActivityIndicator, View } from 'react-native';
import { useTheme } from 'react-native-paper';

import { useAuth } from '../state/AuthContext';
import HomeScreen from '../screens/HomeScreen';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import ReportDetailScreen from '../screens/ReportDetailScreen';
import ReportListScreen from '../screens/ReportListScreen';
import ReportWizardScreen from '../screens/ReportWizardScreen';
import RoleSelectScreen from '../screens/RoleSelectScreen';
import ProfileScreen from '../screens/ProfileScreen';
import AdminDashboardScreen from '../screens/AdminDashboardScreen';
import FormsScreen from '../screens/FormsScreen';

const Stack = createNativeStackNavigator();

function CenterSpinner() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator size="large" />
    </View>
  );
}

export default function RootNavigator({ navigationRef }) {
  const paperTheme = useTheme();
  const { loading, userId, role } = useAuth();

  const navTheme = useMemo(
    () => ({
      ...NavTheme,
      colors: {
        ...NavTheme.colors,
        primary: paperTheme.colors.primary,
        background: paperTheme.colors.background,
        card: paperTheme.colors.surface,
        text: paperTheme.colors.onSurface,
      },
    }),
    [paperTheme.colors.background, paperTheme.colors.onSurface, paperTheme.colors.primary, paperTheme.colors.surface],
  );

  if (loading) return <CenterSpinner />;

  return (
    <NavigationContainer ref={navigationRef} theme={navTheme}>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          animationDuration: 260,
          contentStyle: { backgroundColor: paperTheme.colors.background },
        }}
      >
        {!userId ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
          </>
        ) : !role ? (
          <Stack.Screen name="Role" component={RoleSelectScreen} />
        ) : (
          <>
            <Stack.Screen name="Home" component={role === 'admin' ? AdminDashboardScreen : HomeScreen} />
            <Stack.Screen name="Reports" component={ReportListScreen} />
            <Stack.Screen name="ReportDetail" component={ReportDetailScreen} />
            <Stack.Screen name="ReportWizard" component={ReportWizardScreen} />
            <Stack.Screen name="Profile" component={ProfileScreen} />
            <Stack.Screen name="Forms" component={FormsScreen} />
            <Stack.Screen name="Role" component={RoleSelectScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
