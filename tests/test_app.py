import os, glob

def test_m3u_files_valid():
    archivos = glob.glob("listas/*.m3u")
    assert len(archivos) > 0, "Debe existir al menos una lista .m3u"
    for f in archivos:
        with open(f, encoding="utf-8", errors="ignore") as file:
            contenido = file.read().strip()
            assert contenido.startswith("#EXTM3U"), f"{f} no tiene cabecera #EXTM3U"

def test_index_html_exists():
    assert os.path.exists("templates/index.html"), "Falta templates/index.html"
