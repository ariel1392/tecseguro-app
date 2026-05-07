# Checklist Play Store - TecSeguro

## Antes de subir

- Instalar Android Studio y configurar Java. Ver `docs/android-setup.md`.
- Probar la app en un telefono Android real.
- Confirmar que Supabase funciona creando una solicitud y viendo la fila en `jobs`.
- Cambiar las politicas MVP por politicas seguras antes de operar con usuarios reales.
- Agregar autenticacion real con Supabase Auth.
- Crear terminos y condiciones.
- Crear politica de privacidad publicada en una URL publica.
- Preparar icono final y screenshots.

## Generar app Android

```bash
npm install
npm run android:sync
npm run android:open
```

Android Studio abrira la carpeta `android/`.

## Build debug

```bash
npm run android:build
```

El APK debug queda normalmente en:

```bash
android/app/build/outputs/apk/debug/app-debug.apk
```

## Build release para Play Store

En Android Studio:

1. Abre `Build`.
2. Entra a `Generate Signed Bundle / APK`.
3. Elige `Android App Bundle`.
4. Crea o selecciona tu keystore.
5. Usa variante `release`.
6. Genera el `.aab`.

Google Play pide normalmente `.aab`, no APK.

## Datos que Play Console pedira

- Nombre de app: TecSeguro.
- Package name: `com.tecseguro.app`.
- Categoria: Servicios / Herramientas, segun posicionamiento.
- Politica de privacidad URL.
- Screenshots telefono.
- Icono 512x512.
- Feature graphic 1024x500.
- Declaracion de datos recopilados.
- Clasificacion de contenido.

## Pendientes de producto real

- Login cliente/tecnico/admin.
- Panel admin para aprobar tecnicos.
- Verificacion de documentos.
- Geolocalizacion real.
- Notificaciones push.
- Pagos o manejo de cobros.
- Soporte y reportes.
