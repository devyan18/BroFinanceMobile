/**
 * Configuración de la app mobile
 *
 * El valor de API_BASE_URL se lee de la variable de entorno EXPO_PUBLIC_API_URL.
 * Expo inyecta automáticamente las variables EXPO_PUBLIC_* del archivo .env.
 *
 * Para desarrollo local sobreescribí el valor en .env:
 *   - Expo Go en dispositivo físico: http://<tu-ip-local>:4000/api/v1
 *   - Emulador Android: http://10.0.2.2:4000/api/v1
 *   - Simulador iOS: http://localhost:4000/api/v1
 */
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

// eslint-disable-next-line no-console
console.log("[config] API_BASE_URL →", API_BASE_URL);
