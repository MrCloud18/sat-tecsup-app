import { useMemo } from 'react';

import { MaterialCommunityIcons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTheme } from 'react-native-paper';

import { ROLE_ADMIN } from '../lib/appRoles';
import AdminDashboardScreen from '../screens/AdminDashboardScreen';
import AdminReportsScreen from '../screens/AdminReportsScreen';
import FormsScreen from '../screens/FormsScreen';
import HomeScreen from '../screens/HomeScreen';
import ProfileScreen from '../screens/ProfileScreen';
import ReportListScreen from '../screens/ReportListScreen';

const Tab = createBottomTabNavigator();

function makeOptions(paperTheme) {
  return {
    headerShown: false,
    tabBarActiveTintColor: paperTheme.colors.primary,
    tabBarInactiveTintColor: '#7B8591',
    tabBarStyle: {
      height: 66,
      paddingBottom: 8,
      paddingTop: 8,
    },
  };
}

function icon(name) {
  return ({ color, size }) => <MaterialCommunityIcons name={name} color={color} size={size} />;
}

export default function MainTabs({ role }) {
  const paperTheme = useTheme();
  const screenOptions = useMemo(() => makeOptions(paperTheme), [paperTheme]);

  if (role === ROLE_ADMIN) {
    return (
      <Tab.Navigator screenOptions={screenOptions}>
        <Tab.Screen
          name="AdminDashboardTab"
          component={AdminDashboardScreen}
          options={{ title: 'Dashboard', tabBarIcon: icon('view-dashboard-outline') }}
        />
        <Tab.Screen
          name="AdminReportsTab"
          component={AdminReportsScreen}
          options={{ title: 'Reportes', tabBarIcon: icon('file-document-multiple-outline') }}
        />
        <Tab.Screen
          name="Profile"
          component={ProfileScreen}
          options={{ title: 'Perfil', tabBarIcon: icon('account-circle-outline') }}
        />
      </Tab.Navigator>
    );
  }

  return (
    <Tab.Navigator screenOptions={screenOptions}>
      <Tab.Screen
        name="StudentHomeTab"
        component={HomeScreen}
        options={{ title: 'Inicio', tabBarIcon: icon('home-outline') }}
      />
      <Tab.Screen
        name="Forms"
        component={FormsScreen}
        options={{ title: 'Formularios', tabBarIcon: icon('clipboard-text-outline') }}
      />
      <Tab.Screen
        name="Reports"
        component={ReportListScreen}
        options={{ title: 'Reportes', tabBarIcon: icon('file-document-outline') }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ title: 'Perfil', tabBarIcon: icon('account-circle-outline') }}
      />
    </Tab.Navigator>
  );
}
