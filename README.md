# TecSeguro App

App React/Vite para conectar clientes con tecnicos verificados. Funciona en modo demo local con `localStorage` y esta preparada para conectarse a Supabase.

## Desarrollo

```bash
npm install
npm run dev
```

En Windows tambien puedes abrir `abrir-tecseguro.bat`. Ese archivo instala dependencias si faltan y abre la app en el navegador.

URL local recomendada:

```bash
http://localhost:5174
```

No abras `index.html` con doble click: esta app usa React/Vite y necesita servidor local.

## Produccion

```bash
npm run build
npm run preview
```

El build final queda en `dist/`.

## Supabase

Esta app funciona sin Supabase en modo demo local. Para conectarla a base de datos real:

### 1. Crear proyecto

1. Entra a https://supabase.com.
2. Crea una cuenta o inicia sesion.
3. Crea un nuevo proyecto.
4. Guarda la password de la base de datos.
5. Espera a que el proyecto termine de crearse.

### 2. Crear tablas

Para la version con login real, usa:

```bash
supabase/auth-schema.sql
```

El archivo `mvp-schema.sql` fue para la primera demo sin usuarios reales. Ahora la app usa `profiles`, `technicians`, `jobs` y Supabase Auth.

Pasos:

1. En Supabase abre `SQL Editor`.
2. Crea un `New query`.
3. Copia y pega el contenido de `supabase/auth-schema.sql`.
4. Presiona `Run`.

Para pruebas rapidas, ve a `Authentication` > `Providers` > `Email` y desactiva temporalmente `Confirm email`. Si lo dejas activo, tendras que confirmar el correo antes de iniciar sesion.

### 3. Copiar credenciales

En Supabase:

1. Ve a `Project Settings`.
2. Entra en `API`.
3. Copia `Project URL`.
4. Copia `anon public key`.

### 4. Crear archivo .env

Copia `.env.example` y renombralo a `.env`.

Llena:

```bash
VITE_SUPABASE_URL=tu_url
VITE_SUPABASE_ANON_KEY=tu_anon_key
```

Ejemplo:

```bash
VITE_SUPABASE_URL=https://xxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

### 5. Reiniciar la app

Despues de editar `.env`, detén el servidor y vuelve a correr:

```bash
npm run start
```

Cuando esas variables existan, la app usa Supabase para la tabla `jobs`. Si no existen, usa modo demo local.

### 6. Probar conexion

1. Abre `http://localhost:5174`.
2. Crea una cuenta tipo `Cliente`.
3. Cierra sesion.
4. Crea una cuenta tipo `Tecnico`.
5. Cierra sesion y vuelve a entrar como Cliente.
6. Contrata al tecnico que acabas de crear.
7. En Supabase abre `Table Editor` > `jobs`.
8. Debe aparecer la solicitud nueva con `client_id`.
9. Entra como Tecnico y acepta la solicitud.

El cliente solo ve sus servicios. El tecnico solo ve trabajos asignados a su perfil tecnico.

Si la pantalla queda negra o no carga:

1. Confirma que no abriste `index.html` con doble click.
2. Abre solamente `http://localhost:5174`.
3. Revisa que `.env` este en la raiz del proyecto, junto a `package.json`.
4. Revisa que las variables empiecen con `VITE_`.
5. Reinicia `npm run start`.

## Deploy recomendado

- Frontend: Vercel, Netlify o Cloudflare Pages.
- Backend/base de datos: Supabase.
- Comando de build: `npm run build`.
- Carpeta de salida: `dist`.

## Android / Play Store

La app esta preparada con Capacitor para Android.

Sincronizar Android:

```bash
npm run android:sync
```

Abrir en Android Studio:

```bash
npm run android:open
```

Generar APK debug:

```bash
npm run android:build
```

Para publicar en Play Store necesitas generar un `Android App Bundle (.aab)` firmado desde Android Studio.

Checklist completo:

```bash
docs/play-store-checklist.md
```

Configuracion de Java/Android Studio en Windows:

```bash
docs/android-setup.md
```

## Siguiente capa para producto real

- Autenticacion real cliente/tecnico/admin.
- Panel admin para aprobar tecnicos.
- Geolocalizacion con Mapbox o Google Maps.
- Notificaciones por email/SMS/WhatsApp.
- Pagos y comisiones.
- Storage para documentos de verificacion.
