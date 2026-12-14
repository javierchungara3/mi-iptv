#!/bin/bash
echo "=== CANALES ULTRA LIGEROS (ANTI-CORTES) ==="
grep -E "^#EXTINF|^http" listas/ultra_baja.m3u | paste - - | nl -w2 -s") " | sed 's/#EXTINF:-1,//g; s/\t/ -> /g'
echo ""
read -p "Elige el numero del canal: " num
url=$(grep "^http" listas/ultra_baja.m3u | sed -n "${num}p")
echo "Estabilizando senal en el puerto 8080 (deja Termux abierto)..."
ffmpeg -reconnect 1 -reconnect_streamed 1 -reconnect_delay_max 5 -i "$url" -c copy -f mpegts -listen 1 "http://0.0.0"
