export function exportarExcel(payload) {
    const wb = XLSX.utils.book_new();
    const fila = { ...payload };
    delete fila.Firma_Base64;
    delete fila.Fotos_Data;

    const wsResumen = XLSX.utils.json_to_sheet([fila]);
    wsResumen['!cols'] = Object.keys(fila).map(() => ({ wch: 22 }));
    XLSX.utils.book_append_sheet(wb, wsResumen, 'Datos_Visita');

    const nombre = `Reporte_Visita_${payload.Tienda || 'TIENDA'}_${payload.Fecha}.xlsx`;
    XLSX.writeFile(wb, nombre);
}

export function generarHtmlCorreo(p) {
    const color = { 'ÓPTIMO': '#10b981', 'ADVERTENCIA': '#f59e0b', 'CRÍTICO': '#f43f5e' };
    const badge = (est) => `<span style="background:${color[est]};color:#fff;padding:2px 8px;border-radius:4px;font-size:11px;font-weight:bold;">${est}</span>`;

    return `
    <div style="font-family:Segoe UI,Arial,sans-serif;color:#1e293b;line-height:1.5;">
        <div style="background:#0B1B54;color:#fff;padding:14px 18px;border-radius:8px;border-bottom:3px solid #00B4D8;margin-bottom:14px;">
            <h3 style="margin:0;font-size:15px;">Informe Técnico IT — ${p.Tienda} (${p.Fecha} ${p.Hora})</h3>
        </div>
        <p>Estimado equipo, comparto el resultado de la visita técnica realizada al punto de venta <b>${p.Tienda}</b>:</p>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:14px;margin:12px 0;">
            <p style="margin:0 0 8px 0;"><b>ESTADO GLOBAL:</b> ${badge(p.Estado_Global)}</p>
            <ul style="list-style:none;padding:0;margin:0;">
                <li>📶 Red Wi-Fi: ${badge(p.Estado_WiFi)}</li>
                <li>🗄️ Centro de Cómputo / Rack: ${badge(p.Estado_Rack)}</li>
                <li>🛒 Frente de Cajas (POS): ${badge(p.Estado_Cajas)}</li>
                <li>💻 Equipos Móviles / Admin: ${badge(p.Estado_Equipos)}</li>
            </ul>
        </div>
        <p><b>Extintor:</b> ${p.Extintor_Estado} (${p.Extintor_Vencimiento || 'Sin fecha'}) | <b>Evidencias fotográficas:</b> ${p.Fotos_Count} foto(s)</p>
        <p><b>Observaciones Rack:</b> ${p.Observaciones_Rack || 'Sin novedades'}</p>
        <p><b>Validado por:</b> ${p.Firmante_Tienda || 'Pendiente'}</p>
        ${p.Firma_Base64 ? `<img src="${p.Firma_Base64}" alt="Firma" style="max-width:240px;border:1px dashed #94a3b8;border-radius:6px;margin-top:6px;">` : ''}
    </div>`;
}

export function generarTextoPPT(p) {
    return [
        `ESTRUCTURA DE DIAPOSITIVAS — TEKNOLOGÍA (${p.Tienda})`,
        `====================================================`,
        `DIAPOSITIVA 1: Portada`,
        `- Punto de Venta: ${p.Tienda} | Fecha: ${p.Fecha} ${p.Hora}`,
        ``,
        `DIAPOSITIVA 2: Dashboard de Salud`,
        `- Estado Global: [${p.Estado_Global}]`,
        `- Wi-Fi: ${p.Estado_WiFi} | Rack: ${p.Estado_Rack} | Cajas: ${p.Estado_Cajas} | Equipos: ${p.Estado_Equipos}`,
        ``,
        `DIAPOSITIVA 3: Red Wi-Fi`,
        `- Cuenta con Wi-Fi: ${p.Cuenta_Con_WiFi}`,
        `- Bajada: ${p.Vel_Bajada_Mbps ?? 'N/A'} Mbps | Subida: ${p.Vel_Subida_Mbps ?? 'N/A'} Mbps | Latencia: ${p.Latencia_ms ?? 'N/A'} ms | Señal: ${p.Senal_RSSI_dBm ?? 'N/A'} dBm`,
        ``,
        `DIAPOSITIVA 4: Auditoría Centro de Cómputo y Rack`,
        `- Extintor: ${p.Extintor_Estado} (Vence: ${p.Extintor_Vencimiento || 'N/A'})`,
        `- Equipos en Rack: ${p.Equipos_En_Rack} | Fuera de Rack: ${p.Equipos_Fuera_Rack}`,
        `- Fotos de Evidencia: ${p.Fotos_Count} (${p.Fotos_Categorias || 'Ninguna'})`,
        `- Observaciones: ${p.Observaciones_Rack || 'Sin observaciones'}`,
        ``,
        `DIAPOSITIVA 5: Cierre y Conformidad`,
        `- Validado por: ${p.Firmante_Tienda || 'Pendiente'} (Firma digital registrada)`
    ].join('\n');
}