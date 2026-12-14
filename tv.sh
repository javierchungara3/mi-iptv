#!/bin/bash
read -p "Escribe nombre del canal a buscar (o deja vacio para ver todos): " filtro
if [ -z "$filtro" ]; then
  grep -E "^#EXTINF|^http" listas/latam_400.m3u | paste - - | nl -w3 -s") " | sed 's/#EXTINF:-1,//g; s/\t/ -> /g' | head -n 40
  lista=$(grep -E "^#EXTINF|^http" listas/latam_400.m3u | paste - -)
else
  grep -E "^#EXTINF|^http" listas/latam_400.m3u | paste - - | grep -i "$filtro" | nl -w3 -s") " | sed 's/#EXTINF:-1,//g; s/\t/ -> /g'
  lista=$(grep -E "^#EXTINF|^http" listas/latam_400.m3u | paste - - | grep -i "$filtro")
fi
echo ""
read -p "Elige el numero del canal: " num
url=$(echo "$lista" | sed -n "${num}p" | cut -f2)
echo "Abriendo canal con bufer anti-cortes..."
am start -n org.videolan.vlc/org.videolan.vlc.gui.video.VideoPlayerActivity -d "$url" --ei "network-caching" 20000
