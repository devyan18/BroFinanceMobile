# Configuración de Google Sign-In (iOS y Android)

Sigue estos pasos para que el inicio de sesión con Google funcione en ambas plataformas.

## Requisitos previos

- Proyecto configurado en [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
- **Web Client ID** (ya lo tienes en `config.ts`)
- Tener ejecutado al menos una vez: `npx expo prebuild` (para generar la carpeta `android`)

---

## iOS

### 1. Crear OAuth Client ID (tipo iOS)

1. Ve a [Google Cloud Console → Credenciales](https://console.cloud.google.com/apis/credentials)
2. Clic en **+ CREAR CREDENCIALES** → **ID de cliente de OAuth**
3. Tipo de aplicación: **iOS**
4. Nombre: `Bro Finances iOS`
5. ID del paquete: `com.brofinances.app`
6. Clic en **Crear**

### 2. Obtener el iOS URL Scheme

Del Client ID que te dio (ej: `1036082982314-abc123xyz.apps.googleusercontent.com`), el URL Scheme es:

```
com.googleusercontent.apps.1036082982314-abc123xyz
```

(Es decir: `com.googleusercontent.apps.` + la parte antes de `.apps.googleusercontent.com`)

### 3. Actualizar app.json

En `app.json`, en el plugin de Google Sign-In, reemplaza `TU_IOS_CLIENT_ID`:

```json
"iosUrlScheme": "com.googleusercontent.apps.TU_IOS_CLIENT_ID"
```

---

## Android

### 1. Obtener el SHA-1

Primero genera la carpeta nativa (si aún no existe):

```bash
npx expo prebuild
```

Luego obtén el SHA-1:

**Windows (PowerShell/CMD):**
```bash
cd android
gradlew.bat signingReport
```

**Mac/Linux:**
```bash
cd android
./gradlew signingReport
```

O usa el script (después de prebuild):
```bash
pnpm android:sha1
```

En la salida busca algo como:
```
Variant: debug
Config: debug
Store: C:\Users\...\.android\debug.keystore
Alias: AndroidDebugKey
SHA1: AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD
```

Copia el valor de **SHA1** (sin espacios, tal cual aparece).

### 2. Crear OAuth Client ID (tipo Android)

1. Ve a [Google Cloud Console → Credenciales](https://console.cloud.google.com/apis/credentials)
2. Clic en **+ CREAR CREDENCIALES** → **ID de cliente de OAuth**
3. Tipo de aplicación: **Android**
4. Nombre: `Bro Finances Android`
5. Nombre del paquete: `com.brofinances.app`
6. Huella digital del certificado SHA-1: pega el SHA-1 que obtuviste
7. Clic en **Crear**

### 3. Variantes adicionales (cuando las uses)

- **Release local:** obtén el SHA-1 del keystore de release y créalo en la consola
- **EAS Build:** usa `eas credentials` para ver el SHA-1 y añádelo
- **Google Play:** si usas Play App Signing, añade también el SHA-1 que te da Play Console

---

## Resumen

En Google Cloud Console deberías tener:

| Tipo            | Uso                                      |
|-----------------|-------------------------------------------|
| Web application | `webClientId` en `config.ts` (ya configurado) |
| iOS             | URL scheme en `app.json`                  |
| Android         | Package + SHA-1 (no va en código)         |

---

## Probar

```bash
npx expo prebuild --clean
npx expo run:ios      # o
npx expo run:android
```

> **Nota:** Google Sign-In no funciona en Expo Go; solo en development builds.
