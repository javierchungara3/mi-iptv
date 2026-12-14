import glob, urllib.request, concurrent.futures

BASE_IPTV = "https://" + "iptv-org.github.io" + "/iptv/"
FUENTES = [
    BASE_IPTV + "countries/bo.m3u",
    BASE_IPTV + "languages/spa.m3u",
    BASE_IPTV + "index.m3u"
]

def descargar(url):
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=15) as r:
            return r.read().decode("utf-8", errors="ignore")
    except Exception:
        return ""

def parse_items(texto):
    lines = [l.strip() for l in texto.splitlines() if l.strip()]
    items = []
    for i in range(len(lines) - 1):
        if lines[i].startswith("#EXTINF:") and not lines[i + 1].startswith("#"):
            items.append((lines[i], lines[i + 1]))
    return items

def test_url(item):
    extinf, url = item
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=4) as r:
            return (extinf, url, r.status == 200)
    except Exception:
        return (extinf, url, False)

# A. Limpiar las listas locales existentes
for filepath in sorted(glob.glob("listas/*.m3u")):
    if filepath.endswith("global_2000.m3u"):
        continue
    with open(filepath, encoding="utf-8", errors="ignore") as f:
        items = parse_items(f.read())
    if not items:
        continue
    with concurrent.futures.ThreadPoolExecutor(max_workers=25) as ex:
        vivos = [(e, u) for e, u, ok in ex.map(test_url, items) if ok]
    if vivos:
        with open(filepath, "w", encoding="utf-8") as out:
            out.write("#EXTM3U\n" + "\n".join(f"{e}\n{u}" for e, u in vivos) + "\n")
    print(f"Local {filepath}: {len(vivos)}/{len(items)} activos")

# B. Descargar fuentes de IPTV-org y reunir >2000 canales activos sin repetir URL
vistos = set()
candidatos = []

for src_url in FUENTES:
    contenido = descargar(src_url)
    for ext, url in parse_items(contenido):
        if url not in vistos:
            vistos.add(url)
            candidatos.append((ext, url))

print(f"Total candidatos descargados de IPTV-org: {len(candidatos)}")

# Evaluar hasta 4500 candidatos en 50 hilos paralelos para superar los 2000 canales vivos
vivos_globales = []
with concurrent.futures.ThreadPoolExecutor(max_workers=50) as ex:
    for ext, url, ok in ex.map(test_url, candidatos[:4500]):
        if ok:
            vivos_globales.append((ext, url))
            if len(vivos_globales) >= 2500:
                break

if vivos_globales:
    with open("listas/global_2000.m3u", "w", encoding="utf-8") as out:
        out.write("#EXTM3U\n" + "\n".join(f"{e}\n{u}" for e, u in vivos_globales) + "\n")
    print(f"global_2000.m3u generado con {len(vivos_globales)} canales 100% activos")

# C. Actualizar bolivia_completa.m3u con canales frescos de Bolivia
bo_items = parse_items(descargar(BASE_IPTV + "countries/bo.m3u"))
if bo_items:
    with concurrent.futures.ThreadPoolExecutor(max_workers=20) as ex:
        bo_vivos = [(e, u) for e, u, ok in ex.map(test_url, bo_items) if ok]
    if bo_vivos:
        with open("listas/bolivia_completa.m3u", "w", encoding="utf-8") as out:
            out.write("#EXTM3U\n" + "\n".join(f"{e}\n{u}" for e, u in bo_vivos) + "\n")
        print(f"bolivia_completa.m3u renovado con {len(bo_vivos)} canales vivos")
