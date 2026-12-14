const GITHUB_RAW = "https://raw.githubusercontent.com/javierchungara3/mi-iptv/main/listas/";
        const video = document.getElementById('video');
        let hls = null, canalesActuales = [], epgData = {};
        let favoritos = JSON.parse(localStorage.getItem('iptv_favoritos') || '[]');
        let epgUrl = localStorage.getItem('iptv_epg_url') || 'https://iptv-org.github.io/epg/guides/bo/gatotv.com.xml';

        function parseXMLTVDate(str) {
            if (!str || str.length < 14) return null;
            const y = str.slice(0,4), m = str.slice(4,6)-1, d = str.slice(6,8);
            const H = str.slice(8,10), M = str.slice(10,12), S = str.slice(12,14);
            const tz = str.match(/([+-]\d{2}):?(\d{2})$/);
            return tz ? new Date(`${y}-${str.slice(4,6)}-${d}T${H}:${M}:${S}${tz[1]}:${tz[2]}`) : new Date(Date.UTC(y, m, d, H, M, S));
        }

        function fmtHora(d) {
            return d ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
        }

        async function cargarEPG() {
            if (!epgUrl) return;
            document.getElementById('epgNow').textContent = 'Sincronizando guía XMLTV...';
            try {
                const res = await fetch(epgUrl);
                const doc = new DOMParser().parseFromString(await res.text(), 'text/xml');
                const map = {};
                doc.querySelectorAll('programme').forEach(p => {
                    const ch = (p.getAttribute('channel') || '').toLowerCase();
                    const start = parseXMLTVDate(p.getAttribute('start'));
                    const stop = parseXMLTVDate(p.getAttribute('stop'));
                    const title = p.querySelector('title')?.textContent || 'Sin título';
                    if (ch && start && stop) {
                        if (!map[ch]) map[ch] = [];
                        map[ch].push({ start, stop, title });
                    }
                });
                epgData = map;
                document.getElementById('epgNow').textContent = 'Guía XMLTV lista';
                document.getElementById('epgNext').textContent = 'Selecciona un canal libre para ver horarios';
            } catch (e) {
                document.getElementById('epgNow').textContent = 'Transmisión en vivo';
                document.getElementById('epgNext').textContent = 'Guía XMLTV no disponible';
            }
        }

        function actualizarInfoEPG(canal) {
            const key = (canal.tvgId || canal.name || '').toLowerCase();
            const lista = epgData[key] || Object.entries(epgData).find(([k]) => k.includes(key) || key.includes(k))?.[1];
            if (!lista) {
                document.getElementById('epgNow').textContent = canal.group ? `Categoría: ${canal.group}` : 'En directo';
                document.getElementById('epgNext').textContent = 'Sin programación horaria para este canal';
                return;
            }
            const ahora = new Date();
            const idx = lista.findIndex(p => ahora >= p.start && ahora < p.stop);
            if (idx >= 0) {
                const act = lista[idx], sig = lista[idx + 1];
                document.getElementById('epgNow').textContent = `▶ AHORA (${fmtHora(act.start)} - ${fmtHora(act.stop)}): ${act.title}`;
                document.getElementById('epgNext').textContent = sig ? `⏭ SIGUIENTE (${fmtHora(sig.start)}): ${sig.title}` : '⏭ Fin de programación';
            } else {
                document.getElementById('epgNow').textContent = 'En directo';
                document.getElementById('epgNext').textContent = 'Horario no disponible en este bloque';
            }
        }

        function configurarEPG() {
            const nueva = prompt('Pega la URL de tu archivo XMLTV (.xml):', epgUrl);
            if (nueva !== null) {
                epgUrl = nueva.trim();
                localStorage.setItem('iptv_epg_url', epgUrl);
                cargarEPG();
            }
        }

        let canalActual = null;
        let bufferTimer = null;

        function cambiarModoRed() {
            filtrarCanales();
            if (canalActual) playStream(canalActual, document.querySelector('.card.active'));
        }

        function getNetConfig() {
            const mode = document.getElementById('netMode').value;
            if (mode === '100') return { maxBps: 150000, bufSec: 60, preBuf: 6, label: '🆘 Modo 100k (Colchón 6s)' };
            if (mode === '200') return { maxBps: 260000, bufSec: 45, preBuf: 4, label: '🐢 Modo 200k (Colchón 4s)' };
            if (mode === '300') return { maxBps: 380000, bufSec: 35, preBuf: 2, label: '📉 Modo 300k (Colchón 2s)' };
            return { maxBps: 0, bufSec: 30, preBuf: 0, label: '📶 Auto' };
        }

        function iniciarReproduccionConColchon(cfg) {
            if (bufferTimer) { clearInterval(bufferTimer); bufferTimer = null; }
            if (cfg.preBuf <= 0) {
                video.play().catch(() => {});
                return;
            }
            document.getElementById('epgNext').textContent = `${cfg.label} • Llenando búfer...`;
            let intentos = 0;
            bufferTimer = setInterval(() => {
                intentos++;
                let buffered = 0;
                if (video.buffered.length > 0) {
                    buffered = video.buffered.end(video.buffered.length - 1) - video.currentTime;
                }
                document.getElementById('epgNext').textContent = `${cfg.label} • Búfer: ${buffered.toFixed(1)}s / ${cfg.preBuf}s`;
                if (buffered >= cfg.preBuf || intentos >= 12) {
                    clearInterval(bufferTimer);
                    bufferTimer = null;
                    video.play().catch(() => {});
                }
            }, 500);
        }

        function playStream(canal, cardEl) {
            canalActual = canal;
            if (bufferTimer) { clearInterval(bufferTimer); bufferTimer = null; }
            document.querySelectorAll('.card').forEach(c => c.classList.remove('active'));
            if (cardEl) cardEl.classList.add('active');
            document.getElementById('canalTitle').textContent = `📺 ${canal.name}`;
            actualizarInfoEPG(canal);

            const cfg = getNetConfig();
            if (hls) { hls.destroy(); hls = null; }
            video.pause();
            video.removeAttribute('src');
            video.load();

            // Si el usuario eligió ahorro (100k/200k/300k) y HLS.js está disponible, intentar fijar calidad mínima primero
            const usarHlsAhorro = cfg.maxBps > 0 && typeof Hls !== 'undefined' && Hls.isSupported();

            const usarNativo = () => {
                if (hls) { hls.destroy(); hls = null; }
                video.src = canal.url;
                iniciarReproduccionConColchon(cfg);
            };

            if (usarHlsAhorro) {
                hls = new Hls({
                    startLevel: 0,
                    abrEwmaDefaultEstimate: cfg.maxBps,
                    liveSyncDurationCount: cfg.maxBps > 0 ? 6 : 3,
                    liveMaxLatencyDurationCount: 10,
                    maxBufferLength: 60,
                    maxMaxBufferLength: 90,
                    maxBufferHole: 2.5,
                    manifestLoadingTimeOut: 20000,
                    fragLoadingTimeOut: 30000
                });
                hls.loadSource(canal.url);
                hls.attachMedia(video);
                hls.on(Hls.Events.MANIFEST_PARSED, (e, data) => {
                    if (data.levels && data.levels.length > 1) {
                        // Bloquear al nivel de menor bitrate disponible
                        hls.currentLevel = 0;
                        hls.loadLevel = 0;
                        hls.autoLevelCapping = 0;
                    }
                    iniciarReproduccionConColchon(cfg);
                });
                hls.on(Hls.Events.ERROR, (e, d) => {
                    if (d.fatal) usarNativo(); // Si hay bloqueo CORS en ese canal, salta al motor nativo con colchón
                });
            } else {
                usarNativo();
            }

            video.onerror = () => {
                if (!hls && typeof Hls !== 'undefined' && Hls.isSupported()) {
                    hls = new Hls({ startLevel: 0, liveSyncDurationCount: cfg.maxBps > 0 ? 6 : 3,
                    liveMaxLatencyDurationCount: 10,
                    maxBufferLength: 60, maxBufferHole: 2.5 });
                    hls.loadSource(canal.url);
                    hls.attachMedia(video);
                    hls.on(Hls.Events.MANIFEST_PARSED, () => iniciarReproduccionConColchon(cfg));
                }
            };
        }

        function parseM3U(texto) {
            const lines = texto.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
            const list = [];
            for (let i = 0; i < lines.length; i++) {
                if (lines[i].startsWith('#EXTINF:')) {
                    const info = lines[i], name = info.split(',').pop().trim();
                    const g = info.match(/group-title="([^"]*)"/i), id = info.match(/tvg-id="([^"]*)"/i);
                    const url = (i + 1 < lines.length && !lines[i + 1].startsWith('#')) ? lines[i + 1] : '';
                    if (url) list.push({ name, url, group: g ? g[1] : '', tvgId: id ? id[1] : '' });
                }
            }
            return list;
        }

        function toggleFavorito(e, canal) {
            e.stopPropagation();
            const idx = favoritos.findIndex(f => f.url === canal.url);
            idx >= 0 ? favoritos.splice(idx, 1) : favoritos.push(canal);
            localStorage.setItem('iptv_favoritos', JSON.stringify(favoritos));
            if (document.getElementById('listaSelect').value === 'FAVORITOS') canalesActuales = favoritos;
            filtrarCanales();
        }

        let listaFiltradaGlobal = [];
        let limiteRender = 100;

        function renderCanales(lista, reset = true) {
            const cont = document.getElementById('canales');
            if (reset) {
                listaFiltradaGlobal = lista;
                limiteRender = 100;
                cont.innerHTML = '';
            }
            const total = listaFiltradaGlobal.length;
            const inicio = reset ? 0 : limiteRender - 100;
            const lote = listaFiltradaGlobal.slice(inicio, limiteRender);

            document.getElementById('status').textContent = total > limiteRender
                ? `Mostrando ${Math.min(limiteRender, total)} de ${total} canales (usa el buscador para filtrar)`
                : `${total} canales disponibles`;

            const oldMore = document.getElementById('btnMore');
            if (oldMore) oldMore.remove();

            const frag = document.createDocumentFragment();
            lote.forEach(c => {
                const isFav = favoritos.some(f => f.url === c.url);
                const div = document.createElement('div');
                div.className = 'card';
                div.onclick = () => playStream(c, div);
                div.innerHTML = `<button class="fav-btn ${isFav ? 'saved' : ''}">${isFav ? '★' : '☆'}</button><div class="card-name"></div><div class="card-group"></div>`;
                div.querySelector('.fav-btn').onclick = (e) => toggleFavorito(e, c);
                div.querySelector('.card-name').textContent = c.name;
                div.querySelector('.card-group').textContent = c.group || 'TV en vivo';
                frag.appendChild(div);
            });
            cont.appendChild(frag);

            if (total > limiteRender) {
                const more = document.createElement('button');
                more.id = 'btnMore';
                more.className = 'card';
                more.style.cssText = 'grid-column:1/-1;background:#2563eb;color:#fff;font-weight:bold;border:none;';
                more.textContent = `➕ Cargar 100 más (${total - limiteRender} restantes)`;
                more.onclick = () => {
                    limiteRender += 100;
                    renderCanales(listaFiltradaGlobal, false);
                };
                cont.appendChild(more);
            }
        }

        function filtrarCanales() {
            const q = document.getElementById('buscador').value.toLowerCase();
            const mode = document.getElementById('netMode').value;
            renderCanales(canalesActuales.filter(c => {
                const matchText = c.name.toLowerCase().includes(q);
                if (mode === '100' && c.name.includes('1080p')) return false;
                return matchText;
            }));
        }

        async function cargarLista() {
            const sel = document.getElementById('listaSelect').value;
            document.getElementById('buscador').value = '';
            if (sel === 'FAVORITOS') { canalesActuales = favoritos; renderCanales(canalesActuales); return; }
            document.getElementById('status').textContent = 'Cargando lista...';
            try {
                const res = await fetch(GITHUB_RAW + sel + '?t=' + Date.now());
                canalesActuales = parseM3U(await res.text());
                renderCanales(canalesActuales);
            } catch (err) {
                document.getElementById('status').textContent = 'Error al cargar lista.';
            }
        }


        let respaldoGlobalCache = null;

        async function buscarRespaldoGlobal(canalFallido) {
            document.getElementById("epgNext").textContent = "🔍 Buscando servidor de respaldo en +2500 canales...";
            try {
                if (!respaldoGlobalCache) {
                    const res = await fetch(GITHUB_RAW + "global_2000.m3u?t=" + Date.now());
                    respaldoGlobalCache = parseM3U(await res.text());
                }
                const nombreLimpio = canalFallido.name.split("(")[0].trim().toLowerCase();
                const alternativo = respaldoGlobalCache.find(c =>
                    c.url !== canalFallido.url &&
                    c.name.toLowerCase().includes(nombreLimpio)
                );
                if (alternativo) {
                    document.getElementById("epgNext").textContent = "✅ Respaldo encontrado: conectando...";
                    playStream(alternativo, null);
                } else {
                    document.getElementById("epgNext").textContent = "❌ Sin servidor alternativo disponible";
                }
            } catch (e) {
                document.getElementById("epgNext").textContent = "⚠️ Error buscando respaldo";
            }
        }

        // === VIGILANTE ANTI-CORTES (WATCHDOG) ===
        let ultimoTiempoVideo = -1;
        let segundosCongelado = 0;
        let rebufferingActivo = false;

        setInterval(() => {
            if (!canalActual || video.paused || rebufferingActivo) return;

            const cfg = getNetConfig();
            let buffered = 0;
            if (video.buffered.length > 0) {
                buffered = video.buffered.end(video.buffered.length - 1) - video.currentTime;
            }

            // 1. Si el colchón cae casi a cero en modo ahorro, pausar 4s para recargar tanque
            if (false && cfg.preBuf > 0) {
                rebufferingActivo = true;
                video.pause();
                document.getElementById('epgNext').textContent = `⏳ Recargando colchón (${cfg.preBuf}s) para evitar cortes...`;
                setTimeout(() => {
                    rebufferingActivo = false;
                    video.play().catch(() => {});
                }, cfg.preBuf * 1000);
                return;
            }

            // 2. Detectar si la imagen lleva 5 segundos congelada en el mismo segundo
            if (Math.abs(video.currentTime - ultimoTiempoVideo) < 0.05) {
                segundosCongelado++;
                document.getElementById('epgNext').textContent = `⚠️ Señal lenta (${segundosCongelado}/5s)...`;
                if (segundosCongelado >= 5) {
                    segundosCongelado = 0;
                    if (!canalActual._intentoRespaldo) {
                        canalActual._intentoRespaldo = true;
                        buscarRespaldoGlobal(canalActual);
                        return;
                    }
                    document.getElementById('epgNext').textContent = `🔄 Reconectando flujo automáticamente...`;
                    if (hls) {
                        hls.recoverMediaError();
                        hls.startLoad();
                    } else {
                        const tActual = video.currentTime;
                        video.src = canalActual.url;
                        video.load();
                        video.play().catch(() => {});
                    }
                }
            } else {
                if (segundosCongelado > 0) {
                    document.getElementById('epgNext').textContent = `${cfg.label} • Búfer activo: ${buffered.toFixed(1)}s`;
                }
                segundosCongelado = 0;
                ultimoTiempoVideo = video.currentTime;
            }
        }, 1000);

        window.onload = () => { cargarLista(); cargarEPG(); };
