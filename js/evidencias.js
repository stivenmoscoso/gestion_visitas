let fotosRack = [];
let canvas = null;
let ctx = null;
let dibujando = false;
let haDibujado = false;

export function obtenerFotos() {
    return fotosRack;
}

export function limpiarFotos() {
    fotosRack = [];
    renderizarGaleria();
}

export function inicializarEvidencias() {
    const inputFoto = document.getElementById('input_foto_rack');
    if (inputFoto) {
        inputFoto.addEventListener('change', procesarFotos);
    }

    canvas = document.getElementById('firma_canvas');
    if (canvas) {
        ctx = canvas.getContext('2d');
        window.addEventListener('resize', redimensionarCanvas);
        setTimeout(redimensionarCanvas, 200);

        canvas.addEventListener('mousedown', iniciarTrazo);
        canvas.addEventListener('mousemove', moverTrazo);
        window.addEventListener('mouseup', () => { dibujando = false; });

        canvas.addEventListener('touchstart', (e) => { e.preventDefault(); iniciarTrazo(e); }, { passive: false });
        canvas.addEventListener('touchmove', (e) => { e.preventDefault(); moverTrazo(e); }, { passive: false });
        window.addEventListener('touchend', () => { dibujando = false; });
    }
}

function procesarFotos(event) {
    const files = Array.from(event.target.files || []);
    const categoria = document.getElementById('foto_categoria').value;
    if (!files.length) return;

    files.forEach(file => {
        const reader = new FileReader();
        reader.onload = e => {
            const img = new Image();
            img.onload = () => {
                const maxAncho = 1024;
                let w = img.width;
                let h = img.height;
                if (w > maxAncho) {
                    h = Math.round((h * maxAncho) / w);
                    w = maxAncho;
                }
                const c = document.createElement('canvas');
                c.width = w;
                c.height = h;
                c.getContext('2d').drawImage(img, 0, 0, w, h);
                const compressedDataUrl = c.toDataURL('image/jpeg', 0.72);
                fotosRack.push({
                    id: Date.now() + Math.floor(Math.random() * 1000),
                    categoria,
                    dataUrl: compressedDataUrl
                });
                renderizarGaleria();
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    });
    event.target.value = '';
}

export function eliminarFoto(id) {
    fotosRack = fotosRack.filter(f => f.id !== id);
    renderizarGaleria();
}

export function renderizarGaleria() {
    const cont = document.getElementById('galeria_fotos_rack');
    const badge = document.getElementById('badge_fotos');
    if (badge) badge.innerText = fotosRack.length;
    if (!cont) return;

    if (!fotosRack.length) {
        cont.innerHTML = `<p class="col-span-2 sm:col-span-4 text-center text-xs text-slate-400 self-center py-3">Aún no se han adjuntado evidencias fotográficas.</p>`;
        return;
    }

    cont.innerHTML = fotosRack.map(f => `
        <div class="relative bg-white rounded-lg border border-slate-200 overflow-hidden shadow-sm group">
            <img src="${f.dataUrl}" class="w-full h-28 object-cover" alt="${f.categoria}">
            <div class="p-1.5 flex items-center justify-between bg-slate-50 border-t border-slate-100">
                <span class="text-[10px] font-bold text-[#0B1B54] truncate">${f.categoria}</span>
                <button type="button" data-remove-foto="${f.id}" class="text-rose-600 hover:text-rose-800 text-sm font-bold px-1 leading-none">&times;</button>
            </div>
        </div>
    `).join('');

    cont.querySelectorAll('[data-remove-foto]').forEach(btn => {
        btn.addEventListener('click', () => eliminarFoto(Number(btn.dataset.removeFoto)));
    });
}

function redimensionarCanvas() {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const dpr = window.devicePixelRatio || 1;
    let respaldo = null;
    if (haDibujado && canvas.width > 0 && canvas.height > 0) {
        respaldo = document.createElement('canvas');
        respaldo.width = canvas.width;
        respaldo.height = canvas.height;
        respaldo.getContext('2d').drawImage(canvas, 0, 0);
    }

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2.5;

    if (respaldo) {
        ctx.drawImage(respaldo, 0, 0, respaldo.width, respaldo.height, 0, 0, rect.width, rect.height);
    }
}

function obtenerCoordenadas(e) {
    const r = canvas.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: cx - r.left, y: cy - r.top };
}

function iniciarTrazo(e) {
    dibujando = true;
    haDibujado = true;
    const p = obtenerCoordenadas(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    actualizarEstadoFirma(true);
}

function moverTrazo(e) {
    if (!dibujando) return;
    const p = obtenerCoordenadas(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
}

export function actualizarEstadoFirma(ok) {
    const b = document.getElementById('firma_estado');
    if (!b) return;
    b.innerText = ok ? '✓ Firma capturada' : 'Pendiente de firma';
    b.className = ok ? 'text-[11px] font-semibold text-emerald-600' : 'text-[11px] font-semibold text-amber-600';
}

export function limpiarFirma() {
    if (!canvas || !ctx) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    haDibujado = false;
    actualizarEstadoFirma(false);
}

export function tieneFirma() {
    return haDibujado;
}

export function obtenerFirmaBase64() {
    if (!canvas || !haDibujado) return '';
    const temp = document.createElement('canvas');
    temp.width = canvas.width;
    temp.height = canvas.height;
    const tCtx = temp.getContext('2d');
    tCtx.fillStyle = '#FFFFFF';
    tCtx.fillRect(0, 0, temp.width, temp.height);
    tCtx.drawImage(canvas, 0, 0);
    return temp.toDataURL('image/png');
}