import { StyleSheet, View } from 'react-native';
import { IconButton, Text } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { gradients } from '../theme';

/**
 * Encabezado de marca con degradado, usado en todas las pantallas en
 * lugar del Appbar.Header plano. Mantiene la misma API conceptual
 * (título + acciones) pero con una presentación más profesional.
 *
 * actions: [{ icon, onPress, accessibilityLabel }]
 */
export default function Header({ title, subtitle, onBack, actions = [] }) {
  const insets = useSafeAreaInsets();

  return (
    <LinearGradient
      colors={gradients.header}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.wrap, { paddingTop: insets.top + 6 }]}
    >
      <View style={styles.row}>
        {onBack ? (
          <IconButton
            icon="arrow-left"
            iconColor="#FFFFFF"
            onPress={onBack}
            accessibilityLabel="Volver"
            style={styles.iconBtn}
          />
        ) : (
          <View style={styles.spacer} />
        )}

        <View style={styles.titleWrap}>
          <Text
            numberOfLines={1}
            style={styles.title}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text numberOfLines={1} style={styles.subtitle}>
              {subtitle}
            </Text>
          ) : null}
        </View>

        <View style={styles.actionsRow}>
          {actions.map((a) => (
            <IconButton
              key={a.icon + (a.accessibilityLabel ?? '')}
              icon={a.icon}
              iconColor="#FFFFFF"
              onPress={a.onPress}
              accessibilityLabel={a.accessibilityLabel}
              style={styles.iconBtn}
            />
          ))}
        </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingBottom: 12,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    minHeight: 48,
  },
  spacer: {
    width: 40,
  },
  iconBtn: {
    margin: 0,
  },
  titleWrap: {
    flex: 1,
    paddingHorizontal: 4,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  subtitle: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12,
    marginTop: 1,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
