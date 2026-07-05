# SAT Tecsup

Aplicación móvil desarrollada con Expo y Supabase para el registro, seguimiento y revisión de accidentes, incidentes peligrosos y afectaciones ocupacionales dentro del entorno académico de Tecsup.

## Resumen

- Roles soportados: `student` y `admin`.
- El estudiante registra formularios, consulta el estado de sus reportes y exporta PDF.
- El admin visualiza un dashboard, revisa reportes, responde observaciones, cambia estado y firma formularios.
- La app usa Supabase Auth, Postgres, Realtime y una Edge Function para notificaciones push.
- Las notificaciones se envían con `Expo Push` y se guardan tokens en `public.push_tokens`.

## Stack

- Expo SDK 54
- React Native 0.81
- React Navigation
- React Native Paper
- Supabase JS v2
- Expo Notifications
- Expo Print / Sharing

## Funcionalidades

### Estudiante

- Registro e inicio de sesión por correo y contraseña.
- Creación de reportes en formato wizard.
- Guardado de borradores y envío final.
- Visualización del historial de reportes.
- Consulta de revisión administrativa en tiempo real.
- Generación de PDF desde el detalle del reporte.

### Admin

- Dashboard con métricas y filtros.
- Bandeja de reportes administrativos.
- Respuesta administrativa y cambio de estado.
- Firma de formularios desde la misma app.
- Actualización en tiempo real al recibir nuevos reportes o cambios.

### Sistema

- Generación automática de `ExpoPushToken` al iniciar sesión.
- Persistencia de tokens por usuario en Supabase.
- Notificaciones al admin cuando un estudiante envía un reporte.
- Notificaciones al estudiante cuando el admin responde, firma o cambia estado.
- Navegación por pestañas inferiores separada por rol.

## Estructura Del Proyecto

```text
src/
  components/      Componentes UI reutilizables
  forms/           Definición dinámica de formularios
  lib/             Acceso a Supabase, roles, reportes y notificaciones
  navigation/      Root stack y tabs por rol
  screens/         Pantallas de login, reportes, dashboard y perfil
  state/           AuthContext y estado global de sesión
supabase/
  functions/       Edge Function de notificaciones
  student-admin-restructure.sql
assets/            Íconos e imágenes
App.js             Entrada principal
app.config.js      Configuración Expo/EAS
```

## Documentación

- [Arquitectura](file:///d:/SAT_tecsup_corregido/docs/ARQUITECTURA.md)
- [Esquema General](file:///d:/SAT_tecsup_corregido/docs/ESQUEMA_GENERAL.md)
- [Configuración Y Build](file:///d:/SAT_tecsup_corregido/docs/CONFIGURACION_Y_BUILD.md)

## Inicio Rápido

### 1. Instalar dependencias

```bash
npm install
```

### 2. Configurar variables de entorno

Define estas variables para desarrollo local o EAS:

```env
SUPABASE_URL=...
SUPABASE_ANON_KEY=...
GOOGLE_SERVICES_JSON=./google-services.json
```

### 3. Ejecutar la app

```bash
npm run start
```

### 4. Generar build Android

```bash
npx eas build -p android --profile preview --non-interactive
```

## Base De Datos

- Script vigente de referencia: [student-admin-restructure.sql](file:///d:/SAT_tecsup_corregido/supabase/student-admin-restructure.sql)
- La app asume que el rol admin se valida con un código almacenado en `public.role_access_pins`.
- El trigger `handle_auth_user_created()` asigna roles y crea el perfil inicial desde `auth.users`.

## Notificaciones Push

- Cliente: [pushTokens.js](file:///d:/SAT_tecsup_corregido/src/lib/pushTokens.js)
- Invocación de eventos: [reports.js](file:///d:/SAT_tecsup_corregido/src/lib/reports.js)
- Edge Function: [notify-report-submitted](file:///d:/SAT_tecsup_corregido/supabase/functions/notify-report-submitted/index.ts)

### Requisitos por plataforma

- Android: `google-services.json` + `FCM V1 service account key` en Expo/EAS.
- iPhone: Apple Developer + `APNs key` configurada en Expo/EAS.

## Estado Del Repo

- Se eliminaron scripts SQL legacy, artefactos de debug y funciones obsoletas del flujo anterior.
- El repo queda orientado al flujo actual `student/admin`.

## Pendiente Para Publicar En GitHub

- Configurar un remoto GitHub (`origin`) porque actualmente el repo local no tiene ninguno.
- Hacer `git add`, `git commit` y `git push` cuando se defina la URL del repositorio remoto.
