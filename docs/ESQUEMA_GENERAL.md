# Esquema General De La App

## Módulos Principales

### Autenticación

- Proveedor: Supabase Auth
- Método: correo + contraseña
- Registro: [RegisterScreen.js](file:///d:/SAT_tecsup_corregido/src/screens/RegisterScreen.js)
- Login: [LoginScreen.js](file:///d:/SAT_tecsup_corregido/src/screens/LoginScreen.js)

### Roles

- `student`
- `admin`

Los roles se leen desde `public.user_roles` y se seleccionan en [RoleSelectScreen.js](file:///d:/SAT_tecsup_corregido/src/screens/RoleSelectScreen.js).

### Reportes

- Tipos:
  - `accident_mortal`
  - `incident_peligroso`
  - `accident_no_mortal`
  - `enfermedad_ocupacional`
- Estados base:
  - `draft`
  - `submitted`
- Revisión admin dentro de `data.admin_review`:
  - `received`
  - `observed`
  - `signed`
  - `closed`

## Entidades De Base De Datos

### `public.profiles`

- Perfil principal del usuario.
- Guarda identificador y nombre visible.

### `public.user_roles`

- Relación usuario ↔ rol.
- Permite distinguir accesos de estudiante y admin.

### `public.reports`

- Tabla central del negocio.
- Guarda:
  - tipo de reporte
  - estado
  - rol usado
  - autor del reporte
  - payload `data`
  - timestamps

### `public.push_tokens`

- Guarda el `ExpoPushToken` por usuario.
- Es usada por la Edge Function para notificar.

### `public.role_access_pins`

- Conserva el código de alta de admin.
- Se valida durante el registro mediante trigger.

## Scripts SQL Vigentes

- [student-admin-restructure.sql](file:///d:/SAT_tecsup_corregido/supabase/student-admin-restructure.sql)

Este script es la referencia actual para:

- migrar de roles legacy a `student`
- recrear funciones administrativas
- endurecer políticas RLS
- rehacer el trigger `handle_auth_user_created()`

## Flujo Lógico General

1. Usuario se registra o inicia sesión.
2. Se resuelve su rol desde `user_roles`.
3. El cliente obtiene y guarda el `ExpoPushToken`.
4. El estudiante crea o envía un reporte.
5. El admin revisa y actualiza el mismo registro.
6. Supabase Realtime sincroniza cambios.
7. La Edge Function envía notificaciones según el evento.

## Pantallas Clave

### Estudiante

- [HomeScreen.js](file:///d:/SAT_tecsup_corregido/src/screens/HomeScreen.js)
- [FormsScreen.js](file:///d:/SAT_tecsup_corregido/src/screens/FormsScreen.js)
- [ReportWizardScreen.js](file:///d:/SAT_tecsup_corregido/src/screens/ReportWizardScreen.js)
- [ReportListScreen.js](file:///d:/SAT_tecsup_corregido/src/screens/ReportListScreen.js)
- [ReportDetailScreen.js](file:///d:/SAT_tecsup_corregido/src/screens/ReportDetailScreen.js)

### Admin

- [AdminDashboardScreen.js](file:///d:/SAT_tecsup_corregido/src/screens/AdminDashboardScreen.js)
- [AdminReportsScreen.js](file:///d:/SAT_tecsup_corregido/src/screens/AdminReportsScreen.js)
- [ReportDetailScreen.js](file:///d:/SAT_tecsup_corregido/src/screens/ReportDetailScreen.js)

## Dependencias Operativas

- Supabase URL y anon key
- `google-services.json` para Android
- Credencial `FCM V1 service account key` en Expo/EAS
- Credencial APNs para iPhone
- EAS project ID configurado en [app.config.js](file:///d:/SAT_tecsup_corregido/app.config.js)
