import { TIENDAS_OFICIALES, STORAGE_KEY, POWER_AUTOMATE_URL } from './config.js';
import { evaluarWiFi, evaluarRack, evaluarGrupoSelects, evaluarGlobal } from './semaforo.js';
import { inicializarEvidencias, obtenerFotos, tieneFirma, obtenerFirmaBase64, limpiarFirma } from './evidencias.js';
import { exportarExcel, generarHtmlCorreo, generarTextoPPT } from './entregables.js';
import { renderizarDashboard } from './dashboard.js';

let tieneWifi = true;

function mostrarToast(mensaje, tipo = 'ok') {
    const toast = document.getElementById('tk_toast');
    if (!toast) return;
    toast.innerText = mensaje;
    toast.className = `fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-xl text-sm font-semibold text-white transition-all duration-300 ${tipo === 'error' ? 'bg-rose-600' : tipo === 'warn' ? 'bg-amber-500' : 'bg-[#0B1B54] border border-cyan-400'
        }`;
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), 3500);
}

function obtenerHistorial() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    } catch {
        return [];
    }
}

function actualizarContador() {
    const el = document.getElementById('contador_visitas_tab');
    if (el) el.innerText = obtenerHistorial().length;
}

function setBadge(id, estado) {
    const el = document.getElementById(id);
    if (!el) return;
    el.innerText = estado;
    el.className = 'px-2.5 py-1 rounded-full text-[10px] font-bold text-white uppercase tracking-wider ' +
        (estado === 'CRÍTICO' ? 'bg-rose-500' : estado === 'ADVERTENCIA' ? 'bg-amber-400' : 'bg-emerald-500');
}

function obtenerTodosLosCampos() {
    const datos = {};
    document.querySelectorAll('input, select, textarea').forEach(el => {
        const clave = el.id || el.name;
        if (!clave) return;

        if (el.type === 'checkbox') {
            datos[clave] = el.checked;
        } else if (el.type === 'radio') {
            if (el.checked) datos[clave] = el.value;
        } else if (el.type === 'file') {
            // Las fotos ya se envían aparte en Fotos_Data
            return;
        } else {
            datos[clave] = el.value;
        }
    });
    return datos;
}

function calcularTodo() {
    const eWifi = evaluarWiFi(
        tieneWifi,
        document.getElementById('wifi_carga').value,
        document.getElementById('wifi_descarga').value,
        document.getElementById('wifi_latencia').value,
        document.getElementById('wifi_senal').value
    );
    setBadge('badge_wifi', eWifi);

    const eRack = evaluarRack({
        alarmasServidores: document.getElementById('alarmas_servidores').checked,
        alarmasSwitches: document.getElementById('alarmas_switches').checked,
        aireFallas: document.getElementById('aire_fallas').checked,
        cajasInflamables: document.getElementById('cajas_inflamables').checked,
        extintorEstado: document.getElementById('extintor_estado').value,
        aseoPiso: document.getElementById('aseo_piso').value,
        aseoPintura: document.getElementById('aseo_pintura').value,
        puertaEstado: document.getElementById('puerta_estado').value,
        iluminacionEstado: document.getElementById('iluminacion_estado').value,
        estadoRack: document.getElementById('estado_rack').value,
        estadoServidores: document.getElementById('estado_servidores').value,
        upsEstado: document.getElementById('ups_estado').value,
        bitacorasAlDia: document.getElementById('rack_bitacora').checked,
        cableadoPeinar: document.getElementById('cableado_peinar').checked,
        cableadoMarquillar: document.getElementById('cableado_marquillar').checked
    });
    setBadge('badge_rack', eRack);

    const eCajas = evaluarGrupoSelects(
        ['caja_surepos', 'caja_cpu', 'caja_escaner', 'caja_pistola', 'caja_termica', 'caja_laser'].map(id => document.getElementById(id).value)
    );
    setBadge('badge_cajas', eCajas);

    const eEquipos = evaluarGrupoSelects(
        ['estado_tabletas', 'estado_pdas', 'estado_pcs'].map(id => document.getElementById(id).value)
    );
    setBadge('badge_equipos', eEquipos);

    const eGlobal = evaluarGlobal([eWifi, eRack, eCajas, eEquipos]);
    const circ = document.getElementById('semaforo_circulo');
    const txt = document.getElementById('semaforo_texto');
    if (txt) txt.innerText = eGlobal;
    if (circ) {
        circ.className = 'w-24 h-24 rounded-full flex items-center justify-center transition-all duration-300 ' +
            (eGlobal === 'CRÍTICO' ? 'semaforo-ring-critico' : eGlobal === 'ADVERTENCIA' ? 'semaforo-ring-advertencia' : 'semaforo-ring-optimo');
    }
}

function construirPayload() {
    calcularTodo();
    const fotos = obtenerFotos();
    const tienda = (document.getElementById('tienda').value || '').trim().toUpperCase();
    const fecha = document.getElementById('fecha').value;

    const payloadPrincipal = {
        ID_Visita: `VIS-${tienda || 'SIN'}-${fecha.replace(/-/g, '')}-${Date.now().toString().slice(-4)}`,
        Tienda: tienda,
        Fecha: fecha,
        Hora: document.getElementById('hora').value,
        Ingeniero_IT: (document.getElementById('nombre_ingeniero')?.value || '').trim(),
        Estado_Global: document.getElementById('semaforo_texto').innerText,
        Estado_WiFi: document.getElementById('badge_wifi').innerText,
        Estado_Rack: document.getElementById('badge_rack').innerText,
        Estado_Cajas: document.getElementById('badge_cajas').innerText,
        Estado_Equipos: document.getElementById('badge_equipos').innerText,
        Cuenta_Con_WiFi: tieneWifi ? 'SÍ' : 'NO',
        Vel_Bajada_Mbps: tieneWifi ? (parseFloat(document.getElementById('wifi_descarga').value) || 0) : null,
        Vel_Subida_Mbps: tieneWifi ? (parseFloat(document.getElementById('wifi_carga').value) || 0) : null,
        Latencia_ms: tieneWifi ? (parseFloat(document.getElementById('wifi_latencia').value) || 0) : null,
        Senal_RSSI_dBm: tieneWifi ? (parseFloat(document.getElementById('wifi_senal').value) || 0) : null,
        Extintor_Estado: document.getElementById('extintor_estado').value,
        Extintor_Vencimiento: document.getElementById('extintor_vencimiento').value,
        Equipos_En_Rack: document.getElementById('equipos_en_rack').value,
        Equipos_Fuera_Rack: document.getElementById('equipos_fuera_rack').value,
        Observaciones_Rack: document.getElementById('rack_observaciones').value.trim(),
        Notas_Encargado: document.getElementById('notas_encargado').value.trim(),
        Fotos_Count: fotos.length,
        Fotos_Categorias: fotos.map(f => f.categoria).join(', '),
        Fotos_Data: fotos.map(f => ({
            categoria: f.categoria,
            dataUrl: f.dataUrl,
        })),
        Firmante_Tienda: document.getElementById('nombre_firma').value.trim(),
        Firma_Base64: obtenerFirmaBase64()
    };

    return {
        ...obtenerTodosLosCampos(),
        ...payloadPrincipal
    };
}

function guardarRegistro() {
    const tienda = document.getElementById('tienda').value.trim();
    const ingeniero = (document.getElementById('nombre_ingeniero')?.value || '').trim();
    if (!tienda) {
        mostrarToast('⚠️ Ingresa el ID de la Tienda (Ej: KTPOB).', 'warn');
        document.getElementById('tienda').focus();
        return;
    }

    if (!ingeniero) {
        mostrarToast('Ingresa tu nombre como responsable del reporte.', 'warn');
        document.getElementById('nombre_ingeniero').focus();
        return;
    }
    localStorage.setItem('tk_ultimo_ingeniero', ingeniero);
    const firmante = document.getElementById('nombre_firma').value.trim();

    if (!firmante) {
        mostrarToast('⚠️ Ingresa el nombre de quien valida la visita.', 'warn');
        document.getElementById('nombre_firma').focus();
        return;
    }
    if (!tieneFirma()) {
        mostrarToast('⚠️ Registra la firma digital del encargado antes de guardar.', 'warn');
        document.getElementById('firma_contenedor').scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
    }

    const payload = construirPayload();
    const hist = obtenerHistorial();
    hist.unshift(payload);
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(hist));
        actualizarContador();
        mostrarToast(`✅ Visita ${payload.ID_Visita} guardada correctamente (${payload.Estado_Global}).`);

        if (POWER_AUTOMATE_URL && POWER_AUTOMATE_URL.startsWith('http')) {
            mostrarToast('⏳ Enviando informe a la nube...');
            fetch(POWER_AUTOMATE_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            })
                .then(res => {
                    if (res.ok) {
                        mostrarToast(`✅ Informe ${payload.ID_Visita} enviado a SharePoint y correo.`);
                    } else {
                        mostrarToast('⚠️ Guardado local, pero falló el envío a Power Automate.', 'warn');
                    }
                })
                .catch(() => mostrarToast('⚠️ Guardado local (sin conexión con Power Automate).', 'warn'));
        }
    } catch (e) {
        mostrarToast('⚠️ Memoria local llena. Exporta a Excel para respaldar.', 'error');
    }
}

function cambiarVista(vista) {
    const esForm = vista === 'form';
    document.getElementById('vista_formulario').classList.toggle('hidden', !esForm);
    document.getElementById('header_inputs_visita').classList.toggle('hidden', !esForm);
    document.getElementById('vista_dashboard').classList.toggle('hidden', esForm);

    document.getElementById('tab_btn_form').className = esForm
        ? 'tab-btn tab-active flex-1 sm:flex-none px-4 py-1.5 rounded-md text-xs'
        : 'tab-btn flex-1 sm:flex-none px-4 py-1.5 rounded-md text-xs text-slate-200 hover:text-white';

    document.getElementById('tab_btn_dash').className = !esForm
        ? 'tab-btn tab-active flex-1 sm:flex-none px-4 py-1.5 rounded-md text-xs'
        : 'tab-btn flex-1 sm:flex-none px-4 py-1.5 rounded-md text-xs text-slate-200 hover:text-white';

    if (!esForm) renderizarDashboard(obtenerHistorial());
}

function abrirModal(tipo) {
    const p = construirPayload();
    const modal = document.getElementById('modal');
    const titulo = document.getElementById('modal_titulo');
    const htmlPrev = document.getElementById('modal_preview_html');
    const textArea = document.getElementById('modal_texto');

    if (tipo === 'correo') {
        titulo.innerText = '📧 Resumen Ejecutivo para Correo';
        textArea.classList.add('hidden');
        htmlPrev.classList.remove('hidden');
        htmlPrev.innerHTML = generarHtmlCorreo(p);
    } else {
        titulo.innerText = '📊 Estructura de Diapositivas PPT';
        htmlPrev.classList.add('hidden');
        textArea.classList.remove('hidden');
        textArea.value = generarTextoPPT(p);
    }
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function cerrarModal() {
    const modal = document.getElementById('modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

async function copiarModal() {
    const htmlPrev = document.getElementById('modal_preview_html');
    const textArea = document.getElementById('modal_texto');

    if (!htmlPrev.classList.contains('hidden')) {
        try {
            const blobHtml = new Blob([htmlPrev.innerHTML], { type: 'text/html' });
            const blobText = new Blob([htmlPrev.innerText], { type: 'text/plain' });
            await navigator.clipboard.write([new ClipboardItem({ 'text/html': blobHtml, 'text/plain': blobText })]);
        } catch {
            const range = document.createRange();
            range.selectNodeContents(htmlPrev);
            const sel = window.getSelection();
            sel.removeAllRanges(); sel.addRange(range);
            document.execCommand('copy'); sel.removeAllRanges();
        }
        mostrarToast('📋 Correo ejecutivo copiado al portapapeles.');
    } else {
        textArea.select();
        document.execCommand('copy');
        mostrarToast('📋 Estructura de diapositivas PPT copiada.');
    }
}

document.addEventListener('DOMContentLoaded', () => {

    const ultimoIng = localStorage.getItem('tk_ultimo_ingeniero');
    if (ultimoIng && document.getElementById('nombre_ingeniero')) {
        document.getElementById('nombre_ingeniero').value = ultimoIng;
    }

    // Control de Modo Oscuro (Night Mode)
    const btnTheme = document.getElementById('btn_toggle_theme');
    const aplicarTema = (oscuro) => {
        document.body.classList.toggle('dark-mode', oscuro);
        if (btnTheme) btnTheme.innerText = oscuro ? 'Modo claro' : 'Modo oscuro';
    };

    const temaGuardado = localStorage.getItem('tk_dark_mode') === 'true';
    aplicarTema(temaGuardado);

    if (btnTheme) {
        btnTheme.addEventListener('click', () => {
            const nuevoEstado = !document.body.classList.contains('dark-mode');
            localStorage.setItem('tk_dark_mode', String(nuevoEstado));
            aplicarTema(nuevoEstado);
        });
    }
    // Cargar datalist de tiendas oficiales
    const dl = document.getElementById('lista_tiendas');
    if (dl) {
        dl.innerHTML = TIENDAS_OFICIALES.map(t => `<option value="${t}"></option>`).join('');
    }

    // Fecha y hora actuales
    const ahora = new Date();
    document.getElementById('fecha').value = ahora.toISOString().split('T')[0];
    document.getElementById('hora').value = ahora.toTimeString().slice(0, 5);

    // Eventos de Wi-Fi
    document.getElementById('btn_wifi_si').addEventListener('click', () => {
        tieneWifi = true;
        document.getElementById('btn_wifi_si').className = 'px-3.5 py-1 text-xs font-bold rounded-md bg-[#0B1B54] text-white';
        document.getElementById('btn_wifi_no').className = 'px-3.5 py-1 text-xs font-bold rounded-md text-slate-600';
        ['wifi_carga', 'wifi_descarga', 'wifi_latencia', 'wifi_senal'].forEach(id => {
            const el = document.getElementById(id);
            el.type = 'number'; if (el.value === 'N/A') el.value = ''; el.readOnly = false;
        });
        calcularTodo();
    });

    document.getElementById('btn_wifi_no').addEventListener('click', () => {
        tieneWifi = false;
        document.getElementById('btn_wifi_no').className = 'px-3.5 py-1 text-xs font-bold rounded-md bg-[#0B1B54] text-white';
        document.getElementById('btn_wifi_si').className = 'px-3.5 py-1 text-xs font-bold rounded-md text-slate-600';
        ['wifi_carga', 'wifi_descarga', 'wifi_latencia', 'wifi_senal'].forEach(id => {
            const el = document.getElementById(id);
            el.type = 'text'; el.value = 'N/A'; el.readOnly = true;
        });
        calcularTodo();
    });

    // Listeners reactivos para recalcular semáforos automáticamente
    document.querySelectorAll('input, select').forEach(el => {
        el.addEventListener('input', calcularTodo);
        el.addEventListener('change', calcularTodo);
    });

    // Botones principales
    document.getElementById('tab_btn_form').addEventListener('click', () => cambiarVista('form'));
    document.getElementById('tab_btn_dash').addEventListener('click', () => cambiarVista('dash'));
    document.getElementById('btn_limpiar_firma').addEventListener('click', limpiarFirma);
    document.querySelectorAll('[data-action="guardar"]').forEach(btn => btn.addEventListener('click', guardarRegistro));
    document.getElementById('btn_recalcular').addEventListener('click', () => { calcularTodo(); mostrarToast('🔄 Semáforos recalculados.'); });
    document.getElementById('btn_excel').addEventListener('click', () => { exportarExcel(construirPayload()); mostrarToast('📊 Reporte Excel generado.'); });
    document.getElementById('btn_correo').addEventListener('click', () => abrirModal('correo'));
    document.getElementById('btn_ppt').addEventListener('click', () => abrirModal('ppt'));
    document.getElementById('btn_modal_cerrar').addEventListener('click', cerrarModal);
    document.getElementById('btn_modal_cerrar_x').addEventListener('click', cerrarModal);
    document.getElementById('btn_modal_copiar').addEventListener('click', copiarModal);
    document.getElementById('btn_limpiar_hist').addEventListener('click', () => {
        if (!confirm('¿Eliminar el historial guardado en este navegador?')) return;
        localStorage.removeItem(STORAGE_KEY);
        actualizarContador();
        renderizarDashboard([]);
        mostrarToast('Historial local limpiado.');
    });

    inicializarEvidencias();
    actualizarContador();
    calcularTodo();
});