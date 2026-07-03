import { useEffect, useRef } from 'react';

import { Animated, Easing } from 'react-native';

/**
 * Envuelve cualquier contenido con una animación de entrada sutil
 * (aparición + leve desplazamiento hacia arriba). Se usa en las
 * pantallas principales para dar una sensación más pulida y "viva"
 * sin depender de librerías externas de animación.
 */
export default function FadeIn({ children, delay = 0, duration = 380, distance = 16, style }) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [distance, 0],
  });

  return (
    <Animated.View style={[style, { opacity: progress, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
}
