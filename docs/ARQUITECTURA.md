# Arquitectura De La Aplicación

## Visión General

SAT Tecsup es una app móvil Expo con backend serverless sobre Supabase. La arquitectura sigue un enfoque cliente liviano + backend gestionado:

- El cliente maneja autenticación, navegación, formularios, dashboard y UI.
- Supabase centraliza autenticación, almacenamiento relacional, políticas RLS y sincronización en tiempo real.
- Una Edge Function se encarga del envío de notificaciones push usando Expo Push Service.

## Capas

### Cliente móvil

- Entrada principal: [App.js](file:///d:/SAT_tecsup_corregido/App.js)
- Navegación: [RootNavigator.js](file:///d:/SAT_tecsup_corregido/src/navigation/RootNavigator.js) y [MainTabs.js](file:///d:/SAT_tecsup_corregido/src/navigation/MainTabs.js)
- Estado de sesión: [AuthContext.js](file:///d:/SAT_tecsup_corregido/src/state/AuthContext.js)
- Acceso a datos: [supabase.js](file:///d:/SAT_tecsup_corregido/src/lib/supabase.js), [reports.js](file:///d:/SAT_tecsup_corregido/src/lib/reports.js), [roles.js](file:///d:/SAT_tecsup_corregido/src/lib/roles.js)
- Notificaciones: [pushTokens.js](file:///d:/SAT_tecsup_corregido/src/lib/pushTokens.js)

### Backend en Supabase

- Auth: registro e inicio de sesión con correo/contraseña.
- Postgres: perfiles, roles, reportes y tokens push.
- Realtime: actualización inmediata de listas y detalles de reportes.
- Edge Functions: envío de notificaciones push por evento.

## Flujo De Navegación

### Sin sesión

- `Login`
- `Register`

### Con sesión y sin rol seleccionado

- `RoleSelectScreen`

### Con sesión y rol activo

- `student`
  - Inicio
  - Formularios
  - Reportes
  - Perfil
- `admin`
  - Dashboard
  - Reportes
  - Perfil

## Flujo De Reportes

### Estudiante

1. Crea un borrador desde `Forms`.
2. Completa el wizard en `ReportWizardScreen`.
3. Guarda avances en `reports`.
4. Envía el reporte y cambia `status` a `submitted`.
5. La app invoca la Edge Function de notificaciones.

### Admin

1. Revisa reportes desde `AdminDashboardScreen` o `AdminReportsScreen`.
2. Abre `ReportDetailScreen`.
3. Responde observaciones, cambia estado o firma.
4. Se actualiza `data.admin_review` dentro del reporte.
5. La app invoca la misma Edge Function para notificar al estudiante.

## Tiempo Real

- [subscribeToReports()](file:///d:/SAT_tecsup_corregido/src/lib/reports.js) se suscribe a cambios de `public.reports`.
- Se utiliza tanto en dashboard admin como en listas y detalle del estudiante.
- Esto evita recargar manualmente o reiniciar la app para ver cambios.

## Notificaciones Push

### Registro de token

- [registerAndSavePushToken()](file:///d:/SAT_tecsup_corregido/src/lib/pushTokens.js) solicita permisos y obtiene `ExpoPushToken`.
- [AuthContext.js](file:///d:/SAT_tecsup_corregido/src/state/AuthContext.js) reintenta automáticamente hasta guardar el token para el usuario autenticado.

### Envío

- [reports.js](file:///d:/SAT_tecsup_corregido/src/lib/reports.js) invoca la función `notify-report-submitted`.
- La función [index.ts](file:///d:/SAT_tecsup_corregido/supabase/functions/notify-report-submitted/index.ts) resuelve destinatarios y envía mensajes a Expo Push API.

## Generación De PDF

- [ReportDetailScreen.js](file:///d:/SAT_tecsup_corregido/src/screens/ReportDetailScreen.js) construye HTML del reporte.
- Usa `expo-print` para generar el archivo y `expo-sharing` para compartirlo.

## Decisiones Técnicas Principales

- Expo Managed Workflow para builds y credenciales nativas.
- Supabase como backend unificado para reducir complejidad operativa.
- Modelo de roles simplificado a `student/admin`.
- Navegación por tabs para separar claramente flujos por rol.
