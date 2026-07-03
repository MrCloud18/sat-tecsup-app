import { useRef } from 'react';

import { Animated, Pressable } from 'react-native';

/**
 * Envoltorio táctil: aplica un pequeño "spring" de escala al presionar,
 * dando retroalimentación visual sin necesitar librerías externas.
 * Úsalo para envolver tarjetas o botones personalizados.
 */
export default function Pressy({ children, onPress, style, disabled, scaleTo = 0.97, ...rest }) {
  const scale = useRef(new Animated.Value(1)).current;

  function animateTo(value) {
    Animated.spring(scale, {
      toValue: value,
      useNativeDriver: true,
      speed: 40,
      bounciness: 6,
    }).start();
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      onPressIn={() => animateTo(scaleTo)}
      onPressOut={() => animateTo(1)}
      {...rest}
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}
