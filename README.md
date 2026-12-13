# 📺 Mi IPTV — Reproductor Multiplataforma & Gestor M3U

![Build APK](https://github.com)
![Licencia](https://shields.io)
![Python](https://shields.io)

Aplicación cliente/servidor para gestionar, filtrar y reproducir listas IPTV (`.m3u`) optimizadas para conexiones de bajo ancho de banda.

## 📂 Estructura del Proyecto
* `src/app.py` — Servidor Flask y analizador (parser) de listas `.m3u`.
* `templates/index.html` — Reproductor HLS adaptativo.
* `.github/workflows/build-apk.yml` — Pipeline CI/CD que compila automáticamente el `.apk` de Android.
* `*.m3u` — Listas categorizadas (Bolivia, Deportes, Cine, Noticias, Ultra Baja).

## 🚀 Ejecución Local en Termux
```bash
pip install -r requirements.txt
python src/app.py
```
Abre tu navegador en `http://localhost:5000`.

## 📱 Descargar APK Compilado
1. Ve a la pestaña **Actions** en este repositorio.
2. Selecciona la última ejecución de **Build App & Android APK**.
3. Descarga el artefacto `mi-iptv-android-apk`.
