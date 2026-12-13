#!/bin/bash
echo "Descargando 600 canales de Bolivia y Latam..."
BASE="https://iptv-org.""github.io/iptv"

{
  # 1. Todos los canales de Bolivia primero
  curl -s "$BASE/countries/bo.m3u" | tr -d '\r' | awk '
  /#EXTINF/ { split($0, a, ","); nombre = a[length(a)] }
  /^http/ { if ($0 !~ /\.mpd$/) print "#EXTINF:-1," nombre "\n" $0 }'

  # 2. Canales destacados (Claro, Deportes, Cine, Infantil, Variedades)
  curl -s "$BASE/languages/spa.m3u" | tr -d '\r' | awk '
  /#EXTINF/ { split($0, a, ","); nombre = a[length(a)] }
  /^http/ {
    if ($0 !~ /\.mpd$/ && nombre ~ /Claro|ESPN|Fox|TNT|Warner|Sony|AXN|Discovery|History|Disney|Cartoon|Nick|HBO|Cine|Star|Universal|Paramount|Telemundo|Univision|America|Telefe|Caracol|RCN|Peliculas|Deportes/) {
      print "#EXTINF:-1," nombre "\n" $0
    }
  }'

  # 3. Relleno con mas canales latinos en espanol hasta completar 600
  for pais in pe ar cl co mx ec py uy; do
    curl -s "$BASE/countries/${pais}.m3u" | tr -d '\r' | awk '
    /#EXTINF/ { split($0, a, ","); nombre = a[length(a)] }
    /^http/ { if ($0 !~ /\.mpd$/) print "#EXTINF:-1," nombre "\n" $0 }'
  done
} | awk '
BEGIN { print "#EXTM3U"; total = 0 }
/#EXTINF/ { info = $0; next }
/^http/ && !visto[$0]++ {
  if (total < 600) {
    print info "\n" $0
    total++
  }
}' > respaldo_bolivia.m3u

echo "Total canales guardados: $(grep -c '^#EXTINF' respaldo_bolivia.m3u)"
git add respaldo_bolivia.m3u actualizar.sh
git commit -m "Respaldo ampliado a 600 canales IPTV"
git push
echo "¡Listo! Tu enlace de GitHub ya tiene los 600 canales."
