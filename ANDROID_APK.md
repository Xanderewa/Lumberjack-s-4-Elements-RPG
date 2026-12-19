# Compilar el APK para Android — Lumberjack's Quest 3D

El proyecto nativo de Android ya está generado, configurado en orientación **horizontal**, pantalla completa inmersiva (edge-to-edge), aceleración WebGL por hardware, manejo nativo del botón **Atrás**, autoguardado al pasar a segundo plano e iconos/pantallas de carga personalizados en `android/`.

## Requisitos locales (en tu PC)
1. **JDK 17 o superior** (Android Studio incluye su propio JDK).
2. **Android Studio** con Android SDK Platform 35+ y Gradle.
3. **Node.js 20+** con dependencias instaladas (`npm install --legacy-peer-deps`).

## Comandos disponibles

### 1. Generar el APK de depuración directamente desde la terminal
```bash
npm run android:apk
```
Este comando ejecuta la compilación web (`npm run build`), sincroniza los archivos en `android/app/src/main/assets/public` (`npx cap sync android`) y compila el binario con Gradle (`./gradlew assembleDebug`).

El APK generado quedará en:
```text
android/app/build/outputs/apk/debug/app-debug.apk
```

### 2. Abrir en Android Studio (para firmar Release APK / Play Store AAB)
```bash
npm run android:sync
npm run android:open
```
En Android Studio:
- Ve a **Build → Generate Signed Bundle / APK → APK** para generar un `.apk` firmado listo para instalar o distribuir.

### 3. Solo sincronizar cambios web hacia Android
```bash
npm run android:sync
```

## Notas técnicas ya configuradas
- **Package ID:** `com.shywuzar.lumberjacksquest`
- **Orientación:** `sensorLandscape` (formato horizontal automático en ambos sentidos)
- **Pantalla completa:** `WindowInsetsControllerCompat` + `LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES` + `FLAG_KEEP_SCREEN_ON`
- **Botón Atrás Android:** Cierra modales abiertos → Pausa/reanuda la partida → Sale limpiamente desde el menú principal guardando el progreso.
- **PWA / Sin conexión:** También puedes instalar el juego directo desde Chrome en Android usando el botón **"Instalar en Android / PC"** en la pantalla de título.
