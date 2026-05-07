# Configurar Android en Windows

La app web ya sincroniza con Capacitor. Para compilar APK/AAB necesitas Java y Android Studio.

## 1. Instalar Android Studio

Descarga Android Studio:

```bash
https://developer.android.com/studio
```

Durante la instalacion acepta:

- Android SDK
- Android SDK Platform
- Android Virtual Device
- JDK incluido con Android Studio

## 2. Configurar JAVA_HOME

Android Studio normalmente trae Java aqui:

```bash
C:\Program Files\Android\Android Studio\jbr
```

En Windows:

1. Abre `Editar las variables de entorno del sistema`.
2. Entra a `Variables de entorno`.
3. En `Variables del sistema`, crea o edita:

```bash
JAVA_HOME=C:\Program Files\Android\Android Studio\jbr
```

4. Edita `Path` y agrega:

```bash
%JAVA_HOME%\bin
```

5. Cierra y abre una terminal nueva.

Verifica:

```bash
java -version
```

## 3. Compilar

Desde la carpeta del proyecto:

```bash
npm run android:sync
npm run android:build
```

El APK debug queda en:

```bash
android/app/build/outputs/apk/debug/app-debug.apk
```

## 4. Abrir Android Studio

```bash
npm run android:open
```

Para Play Store genera un `Android App Bundle (.aab)` firmado desde Android Studio.
