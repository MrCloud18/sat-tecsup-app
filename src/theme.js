import { MD3LightTheme as DefaultTheme } from 'react-native-paper';

// Paleta de marca SAT · Tecsup — inspirada en seguridad y salud ocupacional:
// rojo institucional para alertas/acciones primarias, azul profundo para
// confianza/autoridad y verde para estados positivos ("todo en orden").
export const brandColors = {
  primary: '#C10F1A',
  primaryDark: '#8E0B13',
  primaryLight: '#E23B3F',
  secondary: '#0D4C73',
  secondaryDark: '#0A3A59',
  tertiary: '#1E8E5A',
  background: '#F4F6FA',
  surface: '#FFFFFF',
  surfaceVariant: '#EEF1F6',
  outline: '#D7DCE4',
  danger: '#B3261E',
  warning: '#B8790C',
  success: '#1E8E5A',
  textMuted: 'rgba(20, 24, 33, 0.62)',
};

export const gradients = {
  primary: [brandColors.primary, brandColors.primaryDark],
  secondary: [brandColors.secondary, brandColors.secondaryDark],
  header: ['#B10E18', '#7E0A11'],
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const radii = {
  sm: 10,
  md: 16,
  lg: 22,
  pill: 999,
};

export const shadow = {
  card: {
    shadowColor: '#0B1220',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 3,
  },
  floating: {
    shadowColor: '#0B1220',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 8,
  },
};

export const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: brandColors.primary,
    onPrimary: '#FFFFFF',
    primaryContainer: '#FBDADB',
    onPrimaryContainer: '#4A0508',
    secondary: brandColors.secondary,
    onSecondary: '#FFFFFF',
    secondaryContainer: '#D9EAF6',
    onSecondaryContainer: '#062338',
    tertiary: brandColors.tertiary,
    onTertiary: '#FFFFFF',
    tertiaryContainer: '#D6F0E1',
    background: brandColors.background,
    onBackground: '#171A21',
    surface: brandColors.surface,
    onSurface: '#171A21',
    surfaceVariant: brandColors.surfaceVariant,
    onSurfaceVariant: '#42495A',
    outline: brandColors.outline,
    error: brandColors.danger,
    elevation: {
      ...DefaultTheme.colors.elevation,
      level0: 'transparent',
      level1: '#FCFCFE',
      level2: '#F8F9FC',
      level3: '#F3F5FA',
      level4: '#F0F2F8',
      level5: '#ECEFF6',
    },
  },
  roundness: 16,
};
