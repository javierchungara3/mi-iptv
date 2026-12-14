# 📺 Mi IPTV Pro — Reproductor Android & Gestor M3U Autónomo

[![Build APK](https://github.com/javierchungara3/mi-iptv/actions/workflows/build-apk.yml/badge.svg)](https://github.com/javierchungara3/mi-iptv/actions/workflows/build-apk.yml)
[![Auto Clean](https://github.com/javierchungara3/mi-iptv/actions/workflows/auto-clean-m3u.yml/badge.svg)](https://github.com/javierchungara3/mi-iptv/actions/workflows/auto-clean-m3u.yml)
[![Release](https://shields.io/github/v/release/javierchungara3/mi-iptv?label=Release&color=brightgreen)](https://github.com/javierchungara3/mi-iptv/releases/latest)
[![Descargas](https://shields.io/github/downloads/javierchungara3/mi-iptv/total?label=Descargas&color=blue)](https://github.com/javierchungara3/mi-iptv/releases)
[![Licencia](https://shields.io/badge/Licencia-MIT-blue.svg)](https://github.com/javierchungara3/mi-iptv/blob/main/LICENSE)
![Python](https://shields.io/badge/Python-3.11-yellow.svg)

Aplicación móvil Android y plataforma de gestión automatizada de listas IPTV (`.m3u`) optimizada para conexiones de bajo ancho de banda (**100k / 200k / 300k**) y Wi-Fi.

## ✨ Características Principales
* **100 % Autónoma en Android:** Sincroniza listas en vivo desde GitHub sin depender de servidores locales.
* **Control de Ancho de Banda (`100k` / `200k` / `300k` / `Auto`):** Filtra canales pesados (`1080p`) en redes lentas y aplica retraso inteligente en vivo (`liveSyncDurationCount`) para evitar cortes.
* **Vigilante Anti-Cortes & Respaldo Global:** Detecta congelamientos y busca servidores alternativos entre **+2,500 canales globales**.
* **Guía EPG XMLTV & Favoritos:** Muestra programación por horas (`Ahora` / `Siguiente`) y guarda canales favoritos en el dispositivo.
* **Robot CI/CD cada 6 horas:** Verifica la descarga real de video (`.ts`), filtra enlaces caídos y renueva las listas automáticamente en la nube.

## 📲 Descarga Directa (APK Android)
1. Ve a la sección **[Releases](https://github.com/javierchungara3/mi-iptv/releases)** de este repositorio.
2. Descarga e instala **`Mi-IPTV-Pro.apk`** directamente en tu teléfono.

## 📂 Arquitectura del Proyecto
* `www/index.html`, `www/css/style.css`, `www/js/player.js` — Interfaz móvil, reproductor adaptativo HLS.js/Nativo y lector XMLTV.
* `src/limpiar_listas.py` — Motor de verificación profunda de streams y filtrado anti-geobloqueo.
* `.github/workflows/build-apk.yml` — Compilación automática de Android con Capacitor y publicación en Releases.
* `.github/workflows/auto-clean-m3u.yml` — Mantenimiento automático cada 6 horas de las listas `.m3u`.
* `tests/test_app.py` — Pruebas automatizadas de integridad de listas.
