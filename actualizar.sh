#!/bin/bash
echo "Descargando y limpiando canales de Bolivia y Latam..."
BASE="https://iptv-org.""github.io/iptv"

{
  # 1. Todos los canales de Bolivia
  curl -s "$BASE/countries/bo.m3u" | tr -d '\r' | awk '
  /#EXTINF/ { split($0, a, ","); nombre = a[length(a)] }
  /^http/ { if ($0 !~ /\.mpd$/) print "#EXTINF:-1," nombre "\n" $0 }'

  # 2. Canales de Claro y señales latinas en espanol
  curl -s "$BASE/languages/spa.m3u" | tr -d '\r' | awk '
  /#EXTINF/ { split($0, a, ","); nombre = a[length(a)] }
  /^http/ {
    if ($0 !~ /\.mpd$/ && (nombre ~ /Claro|ESPN|Fox|TNT|Warner|Sony|AXN|Discovery|History|Disney|Cartoon|Nick|HBO|Cine|Star|Universal|Paramount|Telemundo|Univision|America|Telefe|Caracol|RCN/ || NR <= 600)) {
      print "#EXTINF:-1," nombre "\n" $0
    }
  }'
} | awk '
BEGIN { print "#EXTM3U"; total = 0 }
/#EXTINF/ { info = $0; next }
/^http/ && !visto[$0]++ {
  if (total < 400) {
    print info "\n" $0
    total++
  }
}' > respaldo_bolivia.m3u

echo "Total canales guardados: $(grep -c '^#EXTINF' respaldo_bolivia.m3u)"
git add respaldo_bolivia.m3u actualizar.sh
git commit -m "Actualizacion automatica respaldo IPTV"
git push
echo "¡Listo! Tu enlace de GitHub esta actualizado."
