/*!
 * marcas.js — colorear pasajes mientras lees y guardar las marcas dentro del propio
 * HTML, en tu repositorio de GitHub (cada guardado es un commit hecho con la API).
 *
 * Uso: sube este archivo a la raíz del repositorio y añade a cada página, antes de </body>:
 *     <script src="../marcas.js" defer></script>
 * (con tantos ../ como carpetas haya entre la página y la raíz del repositorio).
 *
 * Seleccionas texto y eliges un color. Si pulsas un pasaje ya coloreado, puedes cambiarle
 * el color o quitárselo. «✓ hasta aquí» atenúa todo lo anterior como ya leído.
 *
 * Para que se guarde en GitHub hace falta un token fine-grained con acceso solo a este
 * repositorio y permiso «Contents: Read and write». Se pega una vez en cada navegador
 * (botón de abajo a la izquierda) y se queda en ese navegador. No lo pongas nunca en un
 * archivo del repositorio.
 *
 * Las marcas se escriben en un bloque <script type="application/json" id="marcas-datos">
 * que el script añade antes de </body>. Si regeneras la página, conserva ese bloque.
 *
 * Atributos opcionales de la etiqueta <script> (normalmente no hacen falta, se deducen de
 * la dirección de GitHub Pages): data-repo="usuario/repositorio", data-ruta="carpeta/pagina.html",
 * data-rama="main", data-contenedor="main", data-espera="8000" (ms antes de guardar).
 */
(() => {
  'use strict';
  if (window.__marcasJS) return;
  window.__marcasJS = true;

  const SCRIPT = document.currentScript;
  const OPCIONES = (SCRIPT && SCRIPT.dataset) || {};
  const COLORES = ['amarillo', 'naranja', 'rosa', 'verde'];
  const NOMBRES = { amarillo: 'Amarillo', naranja: 'Naranja', rosa: 'Rosa', verde: 'Verde' };
  const ESPERA_MS = Number(OPCIONES.espera) || 8000;
  const CONTEXTO = 32;
  const ID_BLOQUE = 'marcas-datos';
  const CLAVE_TOKEN = 'marcas:token';
  const BLANCO = /\s/;
  const LETRA = /[\p{L}\p{N}\u2019']/u;
  const CONTENEDOR = /^(MAIN|BODY|DIV|SECTION|ARTICLE|HEADER|FOOTER|ASIDE|NAV|BLOCKQUOTE|FIGURE|UL|OL|DL|TABLE|THEAD|TBODY|TFOOT|TR)$/;
  const RE_BLOQUE = /<script\b[^>]*\bid\s*=\s*["']?marcas-datos["']?[^>]*>([\s\S]*?)<\/script\s*>/i;

  const CSS = `
.marca[data-color="amarillo"]{color:#ffd84d}
.marca[data-color="naranja"]{color:#ffab5e}
.marca[data-color="rosa"]{color:#ff9ec4}
.marca[data-color="verde"]{color:#80e6a3}
.marca[data-color="leido"]{color:rgba(255,255,255,.5)}
html[data-marcas-fondo="claro"] .marca[data-color="amarillo"]{color:#9a6700}
html[data-marcas-fondo="claro"] .marca[data-color="naranja"]{color:#c2410c}
html[data-marcas-fondo="claro"] .marca[data-color="rosa"]{color:#be185d}
html[data-marcas-fondo="claro"] .marca[data-color="verde"]{color:#15803d}
html[data-marcas-fondo="claro"] .marca[data-color="leido"]{color:rgba(0,0,0,.42)}
#marcas-barra,#marcas-panel,#marcas-estado,#marcas-seguir{box-sizing:border-box;font:500 13px/1.25 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:normal;text-transform:none;hyphens:manual;-webkit-user-select:none;user-select:none}
#marcas-barra button,#marcas-panel button,#marcas-estado,#marcas-seguir{-webkit-appearance:none;appearance:none;margin:0;border:0;background:none;color:inherit;font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
#marcas-barra{position:absolute;z-index:2147483000;display:flex;align-items:center;gap:6px;padding:6px 8px;color:#fff;background:#0c1838;border:1px solid rgba(255,255,255,.22);border-radius:999px;box-shadow:0 6px 20px rgba(0,0,0,.45)}
#marcas-barra .marcas-punto{flex:none;width:26px;height:26px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(0,0,0,.3)}
#marcas-barra .marcas-punto[aria-pressed="true"]{box-shadow:0 0 0 2px #0c1838,0 0 0 4px #fff}
#marcas-barra .marcas-punto[data-color="amarillo"]{background:#ffd84d}
#marcas-barra .marcas-punto[data-color="naranja"]{background:#ffab5e}
#marcas-barra .marcas-punto[data-color="rosa"]{background:#ff9ec4}
#marcas-barra .marcas-punto[data-color="verde"]{background:#80e6a3}
#marcas-barra .marcas-txt{padding:6px 9px;border-radius:999px;white-space:nowrap}
#marcas-barra .marcas-txt:hover,#marcas-barra .marcas-txt:focus-visible{background:rgba(255,255,255,.15)}
#marcas-estado{position:fixed;left:14px;bottom:14px;z-index:2147482000;max-width:calc(100vw - 100px);padding:7px 12px;border-radius:999px;color:#fff;background:rgba(0,0,0,.45);text-align:left;opacity:.85;transition:opacity .3s}
#marcas-estado.marcas-mini{width:30px;height:30px;padding:0;text-align:center;opacity:.4}
#marcas-estado.marcas-aviso{opacity:1;background:rgba(0,0,0,.72)}
#marcas-estado:hover{opacity:1}
#marcas-panel{position:fixed;left:14px;bottom:54px;z-index:2147483000;width:min(310px,calc(100vw - 28px));padding:12px;color:#fff;background:#0c1838;border:1px solid rgba(255,255,255,.22);border-radius:14px;box-shadow:0 8px 24px rgba(0,0,0,.5)}
#marcas-panel p{margin:0 0 8px;text-indent:0;text-align:left;color:rgba(255,255,255,.85)}
#marcas-panel button{display:block;width:100%;padding:9px 10px;border-radius:8px;text-align:left}
#marcas-panel button:hover,#marcas-panel button:focus-visible{background:rgba(255,255,255,.13)}
#marcas-seguir{position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:2147482500;padding:9px 16px;border-radius:999px;color:#0c1838;background:#fff;box-shadow:0 4px 14px rgba(0,0,0,.4)}
#marcas-barra[hidden],#marcas-barra [hidden],#marcas-panel[hidden],#marcas-estado[hidden],#marcas-seguir[hidden]{display:none!important}
@media (pointer:coarse){#marcas-barra .marcas-punto{width:32px;height:32px}#marcas-barra .marcas-txt{padding:9px 11px}#marcas-estado.marcas-mini{width:34px;height:34px}}
@media print{#marcas-barra,#marcas-panel,#marcas-estado,#marcas-seguir{display:none!important}}
`;

  /* ---------- datos: bloque JSON dentro del HTML ---------- */

  const vacio = () => ({ version: 1, rev: 0, actualizado: null, progreso: null, marcas: [] });

  function validar(d) {
    const v = vacio();
    if (!d || typeof d !== 'object') return v;
    if (Number.isInteger(d.rev)) v.rev = d.rev;
    if (typeof d.actualizado === 'string') v.actualizado = d.actualizado;
    if (d.progreso && Number.isInteger(d.progreso.pos)) v.progreso = d.progreso;
    if (Array.isArray(d.marcas)) v.marcas = d.marcas.filter(m => m && typeof m.id === 'string' && typeof m.texto === 'string');
    return v;
  }

  // Aplica a unos datos la lista de cambios pendientes (nueva, color, borrar, progreso).
  function aplicar(datos, ops) {
    const d = JSON.parse(JSON.stringify(datos));
    for (const op of ops) {
      if (op.tipo === 'nueva') { if (!d.marcas.some(m => m.id === op.marca.id)) d.marcas.push(Object.assign({}, op.marca)); }
      else if (op.tipo === 'color') { const m = d.marcas.find(x => x.id === op.id); if (m) m.color = op.color; }
      else if (op.tipo === 'borrar') d.marcas = d.marcas.filter(m => m.id !== op.id);
      else if (op.tipo === 'progreso') d.progreso = op.valor || null;
    }
    return d;
  }

  const visible = d => JSON.stringify([d.progreso, d.marcas]);

  // Una marca por línea, para que los cambios se lean bien en GitHub.
  function serializar(d, eol) {
    const cab = JSON.stringify({ version: 1, rev: d.rev || 0, actualizado: d.actualizado || null, progreso: d.progreso || null });
    const filas = d.marcas.map(m => JSON.stringify(m));
    const json = cab.slice(0, -1) + ',"marcas":[' + (filas.length ? eol + filas.join(',' + eol) + eol : '') + ']}';
    return json.replace(/</g, '\\u003c');
  }

  function extraer(html) {
    const m = RE_BLOQUE.exec(html);
    if (!m) return vacio();
    try { return validar(JSON.parse(m[1])); } catch (e) { return vacio(); }
  }

  // Sustituye (o añade antes de </body>) el bloque de datos; el resto del archivo no se toca.
  function incrustar(html, d) {
    const eol = html.includes('\r\n') ? '\r\n' : '\n';
    const bloque = '<script type="application/json" id="' + ID_BLOQUE + '">' + eol + serializar(d, eol) + eol + '</script>';
    if (RE_BLOQUE.test(html)) return html.replace(RE_BLOQUE, () => bloque);
    const i = html.toLowerCase().lastIndexOf('</body>');
    return i < 0 ? html + eol + bloque + eol : html.slice(0, i) + bloque + eol + html.slice(i);
  }

  /* ---------- índice del texto y anclaje de las marcas ---------- */

  const normaliza = s => s.replace(/\s+/g, ' ');

  // raw: texto tal cual; norm: espacios colapsados; r2n / n2r: correspondencia de posiciones.
  function indexar(raiz) {
    const raw = raiz.textContent;
    const r2n = new Int32Array(raw.length + 1);
    const n2r = [];
    const letras = [];
    let enBlanco = false;
    for (let i = 0; i < raw.length; i++) {
      r2n[i] = letras.length;
      if (BLANCO.test(raw[i])) {
        if (!enBlanco) { letras.push(' '); n2r.push(i); enBlanco = true; }
      } else { letras.push(raw[i]); n2r.push(i); enBlanco = false; }
    }
    r2n[raw.length] = letras.length;
    n2r.push(raw.length);
    return { raw, norm: letras.join(''), r2n, n2r };
  }

  const comunFinal = (a, b) => { let k = 0; while (k < a.length && k < b.length && a[a.length - 1 - k] === b[b.length - 1 - k]) k++; return k; };
  const comunInicio = (a, b) => { let k = 0; while (k < a.length && k < b.length && a[k] === b[k]) k++; return k; };

  // Busca el pasaje por su posición y, si el texto ha cambiado, por la cita y su contexto.
  function anclarMarca(m, ix) {
    const t = normaliza(m.texto).trim();
    if (!t) return null;
    if (Number.isInteger(m.inicio) && Number.isInteger(m.fin) && m.inicio < m.fin && m.fin <= ix.raw.length &&
        normaliza(ix.raw.slice(m.inicio, m.fin)) === t) return [m.inicio, m.fin];
    const antes = normaliza(m.antes || ''), despues = normaliza(m.despues || '');
    let mejor = -1, puntos = -Infinity;
    for (let k = ix.norm.indexOf(t); k !== -1; k = ix.norm.indexOf(t, k + 1)) {
      let p = comunFinal(ix.norm.slice(Math.max(0, k - antes.length), k), antes) +
              comunInicio(ix.norm.slice(k + t.length, k + t.length + despues.length), despues);
      if (Number.isInteger(m.inicio)) p -= Math.abs(ix.n2r[k] - m.inicio) / 1e7;
      if (p > puntos) { puntos = p; mejor = k; }
    }
    return mejor < 0 ? null : [ix.n2r[mejor], ix.n2r[mejor + t.length - 1] + 1];
  }

  function anclarProgreso(p, ix) {
    const antes = normaliza(p.antes || ''), despues = normaliza(p.despues || '');
    if (!antes) return null;
    if (p.pos <= ix.raw.length) {
      const n = ix.r2n[p.pos];
      if (ix.norm.slice(Math.max(0, n - antes.length), n) === antes && ix.norm.slice(n, n + despues.length) === despues) return p.pos;
    }
    let k = ix.norm.indexOf(antes + despues);
    if (k === -1) k = ix.norm.indexOf(antes);
    return k === -1 ? null : ix.n2r[k + antes.length - 1] + 1;
  }

  /* ---------- utilidades ---------- */

  function aBase64(texto) {
    const b = new TextEncoder().encode(texto);
    let s = '';
    for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
    return btoa(s);
  }

  function bytesDeBase64(b64) {
    const s = atob(b64.replace(/\s+/g, ''));
    const b = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    return b;
  }

  function leer(clave, def) { try { const v = localStorage.getItem(clave); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
  function escribir(clave, v) { try { localStorage.setItem(clave, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } }

  let tokenEnMemoria = '';
  function token() { try { return localStorage.getItem(CLAVE_TOKEN) || tokenEnMemoria; } catch (e) { return tokenEnMemoria; } }
  function ponerToken(t) {
    tokenEnMemoria = t;
    try { if (t) localStorage.setItem(CLAVE_TOKEN, t); else localStorage.removeItem(CLAVE_TOKEN); } catch (e) { /* queda en memoria */ }
  }

  const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  function hoy() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function elemento(tag, attrs, texto) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, v);
    if (texto) el.textContent = texto;
    return el;
  }

  // Deduce usuario, repositorio y ruta a partir de https://usuario.github.io/repositorio/ruta
  function configurar(loc, op) {
    const partes = loc.pathname.split('/').filter(Boolean).map(p => { try { return decodeURIComponent(p); } catch (e) { return p; } });
    let usuario = '', repo = '';
    if (/\.github\.io$/i.test(loc.hostname)) {
      usuario = loc.hostname.split('.')[0];
      repo = partes.shift() || '';
    }
    if (op.repo) [usuario, repo] = op.repo.split('/');
    let ruta = op.ruta || partes.join('/');
    if (!op.ruta) {
      if (!ruta) ruta = 'index.html';
      else if (loc.pathname.endsWith('/')) ruta += '/index.html';
      else if (!/\.[^./]+$/.test(ruta)) ruta += '.html';
    }
    return {
      usuario, repo, ruta,
      rama: op.rama || '',
      api: (op.api || 'https://api.github.com').replace(/\/+$/, ''),
      contenedor: op.contenedor || 'main',
    };
  }

  function fondoClaro() {
    for (const el of [document.body, document.documentElement]) {
      const m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+)(%?))?/.exec(getComputedStyle(el).backgroundColor);
      if (!m) continue;
      const alfa = m[4] === undefined ? 1 : parseFloat(m[4]) / (m[5] ? 100 : 1);
      if (alfa < 0.5) continue;
      const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      return 0.2126 * lin(+m[1]) + 0.7152 * lin(+m[2]) + 0.0722 * lin(+m[3]) > 0.35;
    }
    return true;
  }

  /* ---------- la página ---------- */

  function iniciar() {
    const cfg = configurar(location, OPCIONES);
    const raiz = document.querySelector(cfg.contenedor) || document.body;
    const clave = 'marcas:' + cfg.usuario + '/' + cfg.repo + '/' + cfg.ruta;
    const CLAVE_PEND = clave + ':pendientes';
    const CLAVE_CACHE = clave + ':cache';
    const nombre = cfg.ruta.split('/').pop();
    const puedeGuardar = !!(cfg.usuario && cfg.repo);

    let ix = indexar(raiz);
    let base = vacio();
    let pendientes = leer(CLAVE_PEND, []);
    if (!Array.isArray(pendientes)) pendientes = [];
    let posiciones = new Map();
    let sinUbicar = 0, posProgreso = null;
    let seleccion = null, marcaActiva = null, punteroAbajo = false, enInterfaz = false;
    let estado = 'reposo', detalle = '', guardando = false, repetir = false;
    let tGuardar = 0, tSel = 0, tReintento = 0, tAviso = 0;
    let vigilandoSeguir = false;

    /* interfaz */
    const estilo = document.createElement('style');
    estilo.id = 'marcas-estilo';
    estilo.textContent = CSS;
    document.head.appendChild(estilo);

    const barra = elemento('div', { id: 'marcas-barra', role: 'toolbar', 'aria-label': 'Colorear el texto', hidden: '' });
    for (const c of COLORES) barra.appendChild(elemento('button', { type: 'button', class: 'marcas-punto', 'data-color': c, title: NOMBRES[c], 'aria-label': NOMBRES[c] }));
    const bLeido = barra.appendChild(elemento('button', { type: 'button', class: 'marcas-txt', 'data-accion': 'leido', title: 'Marcar como leído todo lo anterior' }, '✓ hasta aquí'));
    const bBorrar = barra.appendChild(elemento('button', { type: 'button', class: 'marcas-txt', 'data-accion': 'borrar', title: 'Quitar el color', 'aria-label': 'Quitar el color' }, '✕'));
    const panel = elemento('div', { id: 'marcas-panel', hidden: '' });
    const chip = elemento('button', { id: 'marcas-estado', type: 'button', hidden: '' });
    const seguir = elemento('button', { id: 'marcas-seguir', type: 'button', hidden: '' }, '↓ Seguir donde lo dejé');
    document.body.append(barra, panel, chip, seguir);

    const revisarFondo = () => document.documentElement.setAttribute('data-marcas-fondo', fondoClaro() ? 'claro' : 'oscuro');
    revisarFondo();
    const vigiaFondo = new MutationObserver(revisarFondo);
    vigiaFondo.observe(document.body, { attributes: true, attributeFilter: ['class', 'style'] });
    vigiaFondo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] });

    /* pintar las marcas en el texto */
    function limpiar() {
      const spans = raiz.querySelectorAll('span.marca');
      if (!spans.length) return;
      for (const s of spans) s.replaceWith(...s.childNodes);
      raiz.normalize();
    }

    function envolver(ini, fin, id, color) {
      const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
      const trozos = [];
      let pos = 0;
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        const a = pos, b = pos + n.data.length;
        pos = b;
        if (b <= ini) continue;
        if (a >= fin) break;
        trozos.push([n, Math.max(ini, a) - a, Math.min(fin, b) - a]);
      }
      for (const [n, s, e] of trozos) {
        let t = n;
        if (e < t.data.length) t.splitText(e);
        if (s > 0) t = t.splitText(s);
        if (!/\S/.test(t.data) && CONTENEDOR.test(t.parentNode.nodeName)) continue;
        const sp = document.createElement('span');
        sp.className = 'marca';
        sp.setAttribute('data-marca', id);
        sp.setAttribute('data-color', color);
        t.parentNode.insertBefore(sp, t);
        sp.appendChild(t);
      }
    }

    function pintar() {
      const d = aplicar(base, pendientes);
      limpiar();
      posiciones = new Map();
      sinUbicar = 0;
      posProgreso = null;
      if (d.progreso) {
        const p = anclarProgreso(d.progreso, ix);
        if (p == null) sinUbicar++;
        else { posProgreso = p; envolver(0, p, 'leido', 'leido'); }
      }
      for (const m of d.marcas) {
        const r = anclarMarca(m, ix);
        if (!r) { sinUbicar++; continue; }
        posiciones.set(m.id, r);
        envolver(r[0], r[1], m.id, COLORES.includes(m.color) ? m.color : COLORES[0]);
      }
    }

    function marcasEn(ini, fin) {
      const ids = [];
      for (const [id, [a, z]] of posiciones) if (a < fin && z > ini) ids.push(id);
      return ids;
    }

    function crearMarca(ini, fin, color) {
      const a = ix.r2n[ini], b = ix.r2n[fin];
      return {
        id: nuevoId(), color,
        texto: ix.norm.slice(a, b),
        antes: ix.norm.slice(Math.max(0, a - CONTEXTO), a),
        despues: ix.norm.slice(b, b + CONTEXTO),
        inicio: ini, fin, fecha: hoy(),
      };
    }

    function crearProgreso(pos) {
      const n = ix.r2n[pos];
      return { pos, antes: ix.norm.slice(Math.max(0, n - CONTEXTO), n), despues: ix.norm.slice(n, n + CONTEXTO), fecha: hoy() };
    }

    /* selección → posiciones en el texto (ajustadas a palabras completas) */
    function offsetsDe(rango) {
      const todo = document.createRange();
      todo.selectNodeContents(raiz);
      let ci, cf;
      try {
        ci = todo.comparePoint(rango.startContainer, rango.startOffset);
        cf = todo.comparePoint(rango.endContainer, rango.endOffset);
      } catch (e) { return null; }
      if (ci > 0 || cf < 0) return null;
      const hasta = (nodo, off) => { const r = document.createRange(); r.setStart(raiz, 0); r.setEnd(nodo, off); return r.toString().length; };
      const t = ix.raw;
      let ini = ci < 0 ? 0 : hasta(rango.startContainer, rango.startOffset);
      let fin = cf > 0 ? t.length : hasta(rango.endContainer, rango.endOffset);
      while (ini < fin && BLANCO.test(t[ini])) ini++;
      while (fin > ini && BLANCO.test(t[fin - 1])) fin--;
      if (ini >= fin) return null;
      while (ini > 0 && LETRA.test(t[ini]) && LETRA.test(t[ini - 1])) ini--;
      while (fin < t.length && LETRA.test(t[fin - 1]) && LETRA.test(t[fin])) fin++;
      return [ini, fin];
    }

    /* barra flotante */
    function ocultarBarra() { barra.hidden = true; marcaActiva = null; seleccion = null; }

    function prepararBarra(conLeido, conBorrar, colorActivo) {
      bLeido.hidden = !conLeido;
      bBorrar.hidden = !conBorrar;
      for (const b of barra.querySelectorAll('.marcas-punto')) b.setAttribute('aria-pressed', String(b.getAttribute('data-color') === colorActivo));
    }

    function colocarBarra(primero, ultimo) {
      barra.hidden = false;
      const bw = barra.offsetWidth, bh = barra.offsetHeight;
      const vw = document.documentElement.clientWidth, vh = window.innerHeight;
      const tactil = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
      let ref = ultimo, y;
      if (tactil) {
        // en el móvil, debajo de la selección (el menú del sistema suele salir encima)
        y = ultimo.bottom + 30;
        if (y + bh > vh - 8) { ref = primero; y = primero.top - bh - 70; }
        if (y < 8) { ref = ultimo; y = vh - bh - 8; }
      } else {
        ref = primero;
        y = primero.top - bh - 10;
        if (y < 8) { ref = ultimo; y = ultimo.bottom + 10; }
        if (y + bh > vh - 8) y = vh - bh - 8;
      }
      const x = Math.max(8, Math.min(ref.left + ref.width / 2 - bw / 2, vw - bw - 8));
      barra.style.left = Math.round(x + window.scrollX) + 'px';
      barra.style.top = Math.round(y + window.scrollY) + 'px';
    }

    function revisarSeleccion(porCambio) {
      const sel = window.getSelection();
      if (!sel || !sel.rangeCount || sel.isCollapsed) {
        // la selección ha desaparecido (p. ej. «Copiar» del menú del móvil): fuera la barra
        if (porCambio === true && seleccion && !enInterfaz) ocultarBarra();
        return;
      }
      const rango = sel.getRangeAt(0);
      if (raiz.textContent !== ix.raw) ix = indexar(raiz);
      const off = offsetsDe(rango);
      if (!off) return;
      seleccion = off;
      marcaActiva = null;
      prepararBarra(true, marcasEn(off[0], off[1]).length > 0, null);
      const rects = [...rango.getClientRects()].filter(r => r.width > 0 && r.height > 0);
      const caja = rango.getBoundingClientRect();
      colocarBarra(rects[0] || caja, rects[rects.length - 1] || caja);
    }

    function alPulsarTexto(e) {
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed) return;
      const sp = e.target && e.target.closest ? e.target.closest('span.marca') : null;
      if (!sp || sp.getAttribute('data-marca') === 'leido') return;
      marcaActiva = sp.getAttribute('data-marca');
      seleccion = null;
      prepararBarra(false, true, sp.getAttribute('data-color'));
      const rects = [...sp.getClientRects()];
      const r = rects.find(q => e.clientY >= q.top - 2 && e.clientY <= q.bottom + 2) || rects[0] || sp.getBoundingClientRect();
      colocarBarra(r, r);
    }

    function alPulsarBarra(e) {
      const b = e.target.closest('button');
      if (!b) return;
      const color = b.getAttribute('data-color'), accion = b.getAttribute('data-accion');
      const ops = [];
      if (marcaActiva) {
        if (color) ops.push({ tipo: 'color', id: marcaActiva, color });
        else if (accion === 'borrar') ops.push({ tipo: 'borrar', id: marcaActiva });
      } else if (seleccion) {
        const [ini, fin] = seleccion;
        if (color) {
          for (const [id, [a, z]] of posiciones) if (a >= ini && z <= fin) ops.push({ tipo: 'borrar', id });
          ops.push({ tipo: 'nueva', marca: crearMarca(ini, fin, color) });
        } else if (accion === 'borrar') {
          for (const id of marcasEn(ini, fin)) ops.push({ tipo: 'borrar', id });
        } else if (accion === 'leido') {
          ops.push({ tipo: 'progreso', valor: crearProgreso(fin) });
        }
      }
      const sel = window.getSelection();
      if (sel) sel.removeAllRanges();
      ocultarBarra();
      operar(ops);
    }

    function operar(ops) {
      if (!ops.length) return;
      for (const op of ops) { op.oid = nuevoId(); pendientes.push(op); }
      escribir(CLAVE_PEND, pendientes);
      pintar();
      clearTimeout(tReintento);
      if (estado === 'error') { estado = 'reposo'; detalle = ''; }
      pintarEstado();
      programar();
    }

    /* guardar en GitHub */
    function programar(ms) {
      clearTimeout(tGuardar);
      if (pendientes.length && token() && puedeGuardar) tGuardar = setTimeout(guardar, ms == null ? ESPERA_MS : ms);
    }

    const rutaApi = () => '/repos/' + encodeURIComponent(cfg.usuario) + '/' + encodeURIComponent(cfg.repo) +
      '/contents/' + cfg.ruta.split('/').map(encodeURIComponent).join('/');

    function api(ruta, op) {
      op = op || {};
      const cab = Object.assign({ Accept: 'application/vnd.github+json' }, op.headers || {});
      const t = token();
      if (t) cab.Authorization = 'Bearer ' + t;
      if (op.body) cab['Content-Type'] = 'application/json';
      return fetch(cfg.api + ruta, { method: op.method || 'GET', headers: cab, body: op.body, cache: 'no-store' });
    }

    async function fallo(r) {
      let msg = '';
      try { msg = (await r.json()).message || ''; } catch (e) { /* sin cuerpo */ }
      const err = new Error(msg || 'HTTP ' + r.status);
      err.status = r.status;
      return err;
    }

    async function leerArchivo() {
      const consulta = cfg.rama ? '?ref=' + encodeURIComponent(cfg.rama) : '';
      const r = await api(rutaApi() + consulta);
      if (!r.ok) throw await fallo(r);
      const j = await r.json();
      if (!j || j.type !== 'file') throw Object.assign(new Error('la ruta del repositorio no es un archivo'), { status: -1 });
      let bytes;
      if (j.encoding === 'base64' && typeof j.content === 'string' && (j.content || !j.size)) bytes = bytesDeBase64(j.content);
      else {
        const rr = await api(rutaApi() + consulta, { headers: { Accept: 'application/vnd.github.raw+json' } });
        if (!rr.ok) throw await fallo(rr);
        bytes = new Uint8Array(await rr.arrayBuffer());
      }
      let texto;
      try { texto = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes); }
      catch (e) { throw Object.assign(new Error('el archivo no está en UTF-8; no lo toco'), { status: -1 }); }
      return { texto, sha: j.sha };
    }

    function cambiarBase(nueva) {
      const antes = visible(aplicar(base, pendientes));
      base = nueva;
      escribir(CLAVE_CACHE, base);
      if (visible(aplicar(base, pendientes)) !== antes) pintar();
    }

    function quitarHechas(lote) {
      const hechas = new Set(lote.map(o => o.oid));
      pendientes = pendientes.filter(o => !hechas.has(o.oid));
      escribir(CLAVE_PEND, pendientes);
    }

    async function guardar() {
      clearTimeout(tGuardar);
      clearTimeout(tReintento);
      if (!pendientes.length || !puedeGuardar || !token()) { pintarEstado(); return; }
      if (guardando) { repetir = true; return; }
      guardando = true;
      ponerEstado('guardando');
      try {
        for (let intento = 0; ; intento++) {
          const lote = pendientes.slice();
          const f = await leerArchivo();
          const remoto = extraer(f.texto);
          const nuevo = aplicar(remoto, lote);
          if (visible(nuevo) === visible(remoto)) { quitarHechas(lote); cambiarBase(remoto); break; }
          nuevo.rev = (remoto.rev || 0) + 1;
          nuevo.actualizado = new Date().toISOString();
          const cuerpo = { message: 'Marcas de lectura: ' + nombre, content: aBase64(incrustar(f.texto, nuevo)), sha: f.sha };
          if (cfg.rama) cuerpo.branch = cfg.rama;
          const r = await api(rutaApi(), { method: 'PUT', body: JSON.stringify(cuerpo) });
          if (r.ok) { quitarHechas(lote); cambiarBase(nuevo); break; }
          const err = await fallo(r);
          const conflicto = r.status === 409 || (r.status === 422 && /sha/i.test(err.message));
          if (!conflicto || intento >= 3) throw err;
        }
        ponerEstado('reposo');
      } catch (err) {
        ponerEstado('error', explicar(err));
        const reintentar = err.status === undefined || err.status >= 500 || err.status === 409 || err.status === 429;
        if (reintentar) tReintento = setTimeout(guardar, 60000);
      } finally {
        guardando = false;
        if (repetir) { repetir = false; programar(1500); }
      }
    }

    async function sincronizar() {
      if (!puedeGuardar || !token()) { pintarEstado(); return; }
      try {
        const f = await leerArchivo();
        cambiarBase(extraer(f.texto));
        if (window.scrollY < 100) ofrecerSeguir();
        if (pendientes.length) await guardar(); else ponerEstado('reposo');
      } catch (err) { ponerEstado('error', explicar(err)); }
    }

    function explicar(err) {
      if (err.status === undefined) return 'sin conexión; se guardará en cuanto se pueda';
      if (err.status === 401) return 'GitHub no acepta el token (¿ha caducado?)';
      if (err.status === 403) return 'el token no tiene permiso de escritura en ' + cfg.repo;
      if (err.status === 404) return 'no encuentro ' + cfg.ruta + ' en ' + cfg.usuario + '/' + cfg.repo;
      if (err.status === 409) return 'conflicto con otro cambio; lo reintento en un minuto';
      if (err.status === -1) return err.message;
      return 'error ' + err.status + (err.message ? ': ' + err.message : '');
    }

    /* estado, panel y avisos */
    function ponerEstado(e, d) { estado = e; detalle = d || ''; pintarEstado(); }

    function pintarEstado() {
      clearTimeout(tAviso);
      const hayToken = !!token();
      const n = pendientes.length;
      let texto = '✓', titulo = 'Marcas guardadas en GitHub', aviso = false;
      if (n && !puedeGuardar) { texto = 'Marcas guardadas solo en este navegador'; titulo = texto; }
      else if (estado === 'guardando') { texto = 'Guardando…'; titulo = texto; }
      else if (estado === 'error') { texto = '⚠ ' + detalle; titulo = detalle; aviso = true; }
      else if (n && !hayToken) { texto = '⚠ Sin guardar en GitHub: falta el token'; titulo = texto; aviso = true; }
      else if (n) { texto = 'Cambios pendientes…'; titulo = texto; }
      chip.textContent = texto;
      chip.title = titulo;
      chip.classList.toggle('marcas-aviso', aviso);
      chip.classList.toggle('marcas-mini', texto === '✓');
      chip.hidden = !(hayToken || n);
    }

    function avisar(msg) {
      chip.hidden = false;
      chip.textContent = msg;
      chip.classList.remove('marcas-mini', 'marcas-aviso');
      clearTimeout(tAviso);
      tAviso = setTimeout(pintarEstado, 2500);
    }

    function abrirPanel() {
      if (!panel.hidden) { panel.hidden = true; return; }
      ocultarBarra();
      const d = aplicar(base, pendientes);
      const hayToken = !!token();
      let info = d.marcas.length === 1 ? '1 pasaje marcado' : d.marcas.length + ' pasajes marcados';
      if (sinUbicar) info += ' (' + sinUbicar + ' sin ubicar en el texto actual)';
      if (!puedeGuardar) info += '. No sé en qué repositorio está esta página: las marcas solo se guardan en este navegador.';
      else if (!hayToken) info += '. Sin token, las marcas solo se guardan en este navegador.';
      else if (estado === 'error') info += '. ' + detalle.charAt(0).toUpperCase() + detalle.slice(1) + '.';
      else if (pendientes.length) info += '. Hay cambios pendientes de guardar.';
      else info += '. Todo guardado en GitHub.';
      panel.textContent = '';
      panel.appendChild(elemento('p', {}, info));
      const boton = (texto, fn) => {
        const b = elemento('button', { type: 'button' }, texto);
        b.addEventListener('click', () => { panel.hidden = true; fn(); });
        panel.appendChild(b);
      };
      if (posProgreso != null) boton('↓ Ir a donde lo dejé', irAlProgreso);
      if (d.progreso) boton('Quitar «leído hasta aquí»', () => operar([{ tipo: 'progreso', valor: null }]));
      if (d.marcas.length) boton('Copiar los pasajes marcados', copiarPasajes);
      if (hayToken && puedeGuardar && (pendientes.length || estado === 'error')) boton('Guardar ahora', guardar);
      if (puedeGuardar) boton(hayToken ? 'Cambiar o quitar el token…' : 'Poner el token de GitHub…', pedirToken);
      panel.hidden = false;
    }

    function pedirToken() {
      const t = window.prompt('Token de GitHub (fine-grained) con acceso solo a «' + cfg.repo + '» y permiso Contents: Read and write.\n' +
        'Se guarda solo en este navegador. Déjalo vacío para quitarlo.', '');
      if (t === null) return;
      ponerToken(t.trim());
      estado = 'reposo';
      detalle = '';
      if (t.trim()) sincronizar(); else pintarEstado();
    }

    function copiarPasajes() {
      const d = aplicar(base, pendientes);
      const orden = m => (posiciones.get(m.id) || [Infinity])[0];
      const lista = d.marcas.slice().sort((a, b) => orden(a) - orden(b)).map(m => '«' + m.texto + '»');
      const texto = document.title + '\n\n' + lista.join('\n\n') + '\n';
      const aMano = () => window.prompt('Copia el texto:', texto);
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texto).then(() => avisar('Pasajes copiados'), aMano);
      else aMano();
    }

    /* seguir leyendo */
    function rangoEn(ini, fin) {
      const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
      const r = document.createRange();
      let pos = 0, puesto = false;
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        const len = n.data.length;
        if (!puesto && ini <= pos + len) { r.setStart(n, ini - pos); puesto = true; }
        if (puesto && fin <= pos + len) { r.setEnd(n, fin - pos); return r; }
        pos += len;
      }
      return null;
    }

    function alturaProgreso() {
      if (posProgreso == null) return null;
      const r = rangoEn(Math.max(0, posProgreso - 1), posProgreso);
      return r ? r.getBoundingClientRect().top : null;
    }

    function irAlProgreso() {
      seguir.hidden = true;
      const top = alturaProgreso();
      if (top != null) window.scrollTo({ top: Math.max(0, top + window.scrollY - window.innerHeight * 0.35), behavior: 'smooth' });
    }

    function ofrecerSeguir() {
      const top = alturaProgreso();
      seguir.hidden = top == null || top < window.innerHeight;
      if (seguir.hidden || vigilandoSeguir) return;
      vigilandoSeguir = true;
      const alDesplazar = () => {
        const t = alturaProgreso();
        if (t == null || t < window.innerHeight) {
          seguir.hidden = true;
          vigilandoSeguir = false;
          window.removeEventListener('scroll', alDesplazar);
        }
      };
      window.addEventListener('scroll', alDesplazar, { passive: true });
    }

    /* eventos */
    const esInterfaz = t => barra.contains(t) || panel.contains(t) || chip.contains(t) || seguir.contains(t);
    document.addEventListener('pointerdown', e => {
      if (esInterfaz(e.target)) { enInterfaz = true; return; }
      punteroAbajo = true;
      ocultarBarra();
      panel.hidden = true;
    }, true);
    document.addEventListener('pointerup', () => { punteroAbajo = false; enInterfaz = false; setTimeout(revisarSeleccion, 10); }, true);
    document.addEventListener('pointercancel', () => { punteroAbajo = false; enInterfaz = false; }, true);
    document.addEventListener('selectionchange', () => {
      clearTimeout(tSel);
      tSel = setTimeout(() => { if (!punteroAbajo) revisarSeleccion(true); }, 300);
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { ocultarBarra(); panel.hidden = true; } });
    raiz.addEventListener('click', alPulsarTexto);
    barra.addEventListener('mousedown', e => e.preventDefault());
    barra.addEventListener('click', alPulsarBarra);
    chip.addEventListener('click', abrirPanel);
    seguir.addEventListener('click', irAlProgreso);
    window.addEventListener('online', () => { if (pendientes.length) guardar(); });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden' && pendientes.length && !guardando) guardar();
    });

    /* arranque: bloque del HTML (o la copia local, si es más reciente) y luego GitHub */
    let incrustado = vacio();
    const el = document.getElementById(ID_BLOQUE);
    if (el) { try { incrustado = validar(JSON.parse(el.textContent)); } catch (e) { /* bloque dañado */ } }
    const copia = validar(leer(CLAVE_CACHE, null));
    base = copia.rev > incrustado.rev ? copia : incrustado;
    pintar();
    pintarEstado();
    ofrecerSeguir();
    if (token() && puedeGuardar) sincronizar();

    window.marcasJS = {
      config: cfg,
      datos: () => aplicar(base, pendientes),
      pendientes: () => pendientes.slice(),
      sinUbicar: () => sinUbicar,
      guardar,
    };
  }

  function arrancar() {
    try { iniciar(); } catch (e) { console.error('[marcas.js]', e); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar, { once: true });
  else arrancar();
})();
