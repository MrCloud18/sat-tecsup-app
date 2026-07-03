# SAT Tecsup — Notas de la corrección

## 🔴 Causa del cierre automático en Android (RESUELTO)

`app.config.js` forzaba `jsEngine: 'jsc'`. React Native 0.81 (usado por Expo
SDK 54) **eliminó el soporte nativo de JavaScriptCore**: al generar el APK,
la app no encontraba el motor JS configurado y se cerraba justo al abrir,
sin mostrar ninguna pantalla. Se quitó esa línea para que la app use
**Hermes** (el motor por defecto y recomendado en SDK 54). Esta es la causa
raíz del crash que describiste.

## 🧹 Código basura eliminado

- Se quitó por completo el arnés de depuración temporal que quedó de una
  sesión anterior (`reportDebug`, `DEBUG_SERVER_URL` apuntando a una IP
  local `172.22.147.23`, bloques `#region debug-point...`) en `App.js`,
  `src/state/AuthContext.js`, `src/lib/pushTokens.js` y
  `src/navigation/RootNavigator.js`. Esas llamadas `fetch` a un servidor de
  depuración local no debían viajar en el build de producción.
- Se eliminó `debug-android-launch-crash.md` (notas de la sesión de debug).
- Se quitó la dependencia `react-native-vector-icons`, que no se usaba en
  ningún archivo (Paper ya usa `@expo/vector-icons`, incluido con Expo).

## ⚠️ Importante — clave privada expuesta (acción requerida)

El zip original incluía `sat2026-51efa-5c77c79ce822.json`, una **clave de
cuenta de servicio de Firebase** (con `private_key`). Esa clave otorga
acceso administrativo a tu proyecto de Firebase y **nunca debe ir dentro de
una app ni de un repositorio**. La eliminé de esta entrega, pero como ya
estuvo en un archivo comprimido:

1. Ve a Firebase Console → Configuración del proyecto → Cuentas de
   servicio, y **revoca/regenera** esa clave cuanto antes.
2. Si ese archivo llegó a subirse a GitHub o similar en algún momento,
   bórralo del historial (no basta con borrarlo en el último commit).

Las credenciales de Supabase (`SUPABASE_URL`/`SUPABASE_ANON_KEY`) sí están
pensadas para ir en el cliente (protegidas por Row Level Security), así que
esas se dejaron igual.

## 🖼️ Íconos corregidos

`icon.png`, `android-icon-foreground.png` y `android-icon-monochrome.png`
no eran cuadrados (142×125). Expo SDK 54 valida que estas imágenes sean
perfectamente cuadradas y puede rechazar el build. Se centraron sobre un
lienzo cuadrado transparente y se escalaron a 1024×1024.

## 🎨 Interfaz y diseño

- Paleta de marca renovada en `src/theme.js` (rojo institucional + azul +
  verde), esquinas más redondeadas y tokens reutilizables (`spacing`,
  `radii`, `shadow`, `gradients`).
- Nuevo encabezado de marca con degradado (`src/components/Header.js`,
  usa `expo-linear-gradient`) que reemplaza el `Appbar.Header` plano en
  todas las pantallas.
- Animaciones de entrada suaves (fade + leve desplazamiento) en cada
  pantalla mediante `src/components/FadeIn.js`, sin dependencias externas.
- Retroalimentación táctil (pequeño "spring" de escala al presionar) en las
  tarjetas de reportes mediante `src/components/Pressy.js`.
- Transiciones de navegación más suaves entre pantallas
  (`animation: 'slide_from_right'`, 260ms) en `RootNavigator.js`.
- El asistente de reportes (`ReportWizardScreen`) anima cada paso al
  avanzar, dando sensación de progreso.

## ▶️ Cómo continuar

```bash
npm install
npx expo prebuild --clean   # opcional si generas carpetas nativas locales
eas build -p android --profile preview
```

Si compilas con EAS, asegúrate de tener `SUPABASE_URL` y
`SUPABASE_ANON_KEY` como *secrets* de EAS o en `.env`; si no están, la app
usará el respaldo que ya existe en `app.json` (no se rompe), pero es mejor
práctica manejarlos como variables de entorno del build.
