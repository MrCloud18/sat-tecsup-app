# Configuración Y Build

## Variables De Entorno

La app necesita:

```env
SUPABASE_URL=...
SUPABASE_ANON_KEY=...
GOOGLE_SERVICES_JSON=./google-services.json
```

## Configuración De Supabase

### Requerido

- Proyecto Supabase operativo.
- Tabla `push_tokens`.
- Tabla `reports`.
- Tabla `user_roles`.
- Tabla `profiles`.
- Script actual aplicado: [student-admin-restructure.sql](file:///d:/SAT_tecsup_corregido/supabase/student-admin-restructure.sql)

### Edge Function

- Función desplegada: `notify-report-submitted`
- Archivo fuente: [index.ts](file:///d:/SAT_tecsup_corregido/supabase/functions/notify-report-submitted/index.ts)

### Secrets recomendados en Supabase

- `SB_URL`
- `SB_ANON_KEY`
- `SB_SERVICE_ROLE_KEY`

## Configuración Push Android

### Cliente Android

- Coloca `google-services.json` en la raíz del proyecto.
- [app.config.js](file:///d:/SAT_tecsup_corregido/app.config.js) ya apunta a ese archivo.

### Expo / EAS

- Ve a `Project settings` → `Credentials` → `Android`.
- Selecciona el application identifier `com.sattecsup.app`.
- Sube la credencial `FCM V1 service account key`.

### Firebase

- La credencial a subir es el JSON de `Service accounts`.
- No confundir con `google-services.json`.

## Configuración Push iPhone

- Requiere cuenta Apple Developer.
- App identifier: `com.sattecsup.app`
- Habilitar capability `Push Notifications`.
- Subir `APNs Auth Key (.p8)` en Expo/EAS Credentials.

## Comandos Útiles

### Instalar dependencias

```bash
npm install
```

### Desarrollo

```bash
npm run start
```

### Build Android

```bash
npx eas build -p android --profile preview --non-interactive
```

### Build iPhone

```bash
npx eas build -p ios --profile preview --non-interactive
```

## Publicación En GitHub

Antes de publicar:

1. Verifica que no existan claves privadas ni archivos temporales.
2. Confirma que `.gitignore` cubra `.env`, `.dbg/`, `supabase/.temp/` y credenciales sensibles.
3. Revisa que el remoto GitHub esté configurado.

### Estado actual del repo local

- El proyecto no tiene remoto configurado actualmente.
- Antes de hacer `push`, debes definir `origin`.

Ejemplo:

```bash
git remote add origin https://github.com/USUARIO/REPO.git
git branch -M main
git add .
git commit -m "docs: clean repo and document SAT Tecsup"
git push -u origin main
```
