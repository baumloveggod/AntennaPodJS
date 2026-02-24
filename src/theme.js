// AntennaPod Material Dark Theme (matches original Android app)
import { MD3DarkTheme, MD3LightTheme } from 'react-native-paper';

export const Colors = {
  primary: '#FC7E2F',          // AntennaPod orange
  primaryDark: '#E5601A',
  secondary: '#546E7A',
  background: '#1C1C1E',
  surface: '#2C2C2E',
  surfaceVariant: '#3A3A3C',
  card: '#2C2C2E',
  text: '#FFFFFF',
  textSecondary: '#8E8E93',
  textMuted: '#636366',
  border: '#38383A',
  error: '#CF6679',
  success: '#4CAF50',
  warning: '#FF9800',
  playerBackground: '#1C1C1E',
  overlay: 'rgba(0,0,0,0.6)',
  ripple: 'rgba(252,126,47,0.12)',
};

export const LightColors = {
  ...Colors,
  background: '#F5F5F5',
  surface: '#FFFFFF',
  surfaceVariant: '#F0F0F0',
  card: '#FFFFFF',
  text: '#000000',
  textSecondary: '#555555',
  textMuted: '#888888',
  border: '#E0E0E0',
  playerBackground: '#FFFFFF',
};

export const DarkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: Colors.primary,
    secondary: Colors.secondary,
    background: Colors.background,
    surface: Colors.surface,
    surfaceVariant: Colors.surfaceVariant,
    onBackground: Colors.text,
    onSurface: Colors.text,
    outline: Colors.border,
    error: Colors.error,
  },
};

export const LightTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: Colors.primary,
    secondary: Colors.secondary,
    background: LightColors.background,
    surface: LightColors.surface,
    surfaceVariant: LightColors.surfaceVariant,
    onBackground: LightColors.text,
    onSurface: LightColors.text,
    outline: LightColors.border,
    error: Colors.error,
  },
};

export const Typography = {
  heading1: { fontSize: 24, fontWeight: '700', letterSpacing: 0.2 },
  heading2: { fontSize: 20, fontWeight: '700', letterSpacing: 0.15 },
  heading3: { fontSize: 17, fontWeight: '600', letterSpacing: 0.1 },
  body: { fontSize: 15, fontWeight: '400', lineHeight: 22 },
  bodySmall: { fontSize: 13, fontWeight: '400', lineHeight: 18 },
  caption: { fontSize: 12, fontWeight: '400' },
  label: { fontSize: 11, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase' },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const Radii = {
  sm: 6,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};
