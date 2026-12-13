#!/bin/bash
echo "Descargando 1,500+ canales de respaldo y actualizando categorias..."
BASE="https://iptv-org.""github.io/iptv"
CLARO_URL="https://jmp2.uk"

{
  # 1. Canal Claro + Todos los canales de Bolivia
  echo -e "#EXTINF:-1,Canal Claro (720p)\n$CLARO_URL"
  curl -s "$BASE/countries/bo.m3u" | tr -d '\r' | awk '
  /#EXTINF/ { split($0, a, ","); nombre = a[length(a)] }
  /^http/ { if ($0 !~ /\.mpd$/) print "#EXTINF:-1," nombre "\n" $0 }'

  # 2. Catalogo completo en espanol + paises hispanos + internacionales
  for lista in "$BASE/languages/spa.m3u" "$BASE/countries/pe.m3u" "$BASE/countries/ar.m3u" "$BASE/countries/cl.m3u" "$BASE/countries/co.m3u" "$BASE/countries/mx.m3u" "$BASE/countries/es.m3u" "$BASE/countries/ec.m3u" "$BASE/countries/py.m3u" "$BASE/countries/uy.m3u" "$BASE/countries/ve.m3u" "$BASE/countries/us.m3u"; do
    curl -s "$lista" | tr -d '\r' | awk '
    /#EXTINF/ { split($0, a, ","); nombre = a[length(a)] }
    /^http/ { if ($0 !~ /\.mpd$/) print "#EXTINF:-1," nombre "\n" $0 }'
  done
} | awk '
BEGIN { print "#EXTM3U"; total = 0 }
/#EXTINF/ { info = $0; next }
/^http/ && !visto[$0]++ {
  if (total < 1500) {
    print info "\n" $0
    total++
  }
}' > respaldo_bolivia.m3u

# 3. Actualizar archivos por categorias
awk 'BEGIN{print "#EXTM3U"} /#EXTINF/{i=$0; next} /^http/{if(i ~ /Claro|ESPN|Fox Sports|TNT Sports|Tigo|Deporte|Sport|Gol|Win Sports|TyC|DirecTV|beIN/) print i"\n"$0}' respaldo_bolivia.m3u > cat_deportes.m3u
awk 'BEGIN{print "#EXTM3U"} /#EXTINF/{i=$0; next} /^http/{if(i ~ /HBO|Cine|Movie|Pelicula|Warner|TNT|AXN|Sony|Universal|Star|FX|Paramount|AMC|Golden|Space|Cinemax|Film/) print i"\n"$0}' respaldo_bolivia.m3u > cat_cine.m3u
awk 'BEGIN{print "#EXTM3U"} /#EXTINF/{i=$0; next} /^http/{if(i ~ /Noticia|News|CNN|24\/7|RT|DW|France 24|Telemundo|TN|C5N|Canal 26|Milenio|Foro|Info/) print i"\n"$0}' respaldo_bolivia.m3u > cat_noticias.m3u
awk 'BEGIN{print "#EXTM3U"} /#EXTINF/{i=$0; next} /^http/{if(i ~ /Disney|Cartoon|Nick|Kid|Infantil|Toon|Discovery Kids|Boomerang|Baby|Junior/) print i"\n"$0}' respaldo_bolivia.m3u > cat_infantil.m3u
awk 'BEGIN{print "#EXTM3U"} /#EXTINF/{i=$0; next} /^http/{if(i ~ /Music|Musica|MTV|HTV|Telehit|Bandamax|Clasica|Radio|Concert/) print i"\n"$0}' respaldo_bolivia.m3u > cat_musica.m3u

echo "Total respaldo general: $(grep -c '^#EXTINF' respaldo_bolivia.m3u) canales"
echo "Deportes: $(grep -c '^#EXTINF' cat_deportes.m3u) | Cine: $(grep -c '^#EXTINF' cat_cine.m3u) | Noticias: $(grep -c '^#EXTINF' cat_noticias.m3u) | Infantil: $(grep -c '^#EXTINF' cat_infantil.m3u) | Musica: $(grep -c '^#EXTINF' cat_musica.m3u)"

git add respaldo_bolivia.m3u cat_*.m3u actualizar.sh
git commit -m "Respaldo ampliado a 1500 canales + categorias"
git push
echo "¡Listo! Todos los archivos estan actualizados en GitHub."
