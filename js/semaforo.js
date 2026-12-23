export function evaluarWiFi(tieneWifi, subida, bajada, latencia, rssi) {
    if (!tieneWifi) return 'ÓPTIMO';

    const s = parseFloat(subida);
    const b = parseFloat(bajada);
    const l = parseFloat(latencia);
    const r = rssi !== '' ? -Math.abs(parseFloat(rssi)) : NaN;

    if ([s, b, l, r].every(isNaN)) return 'ÓPTIMO';

    if ((!isNaN(s) && s < 3) || (!isNaN(b) && b < 10) || (!isNaN(l) && l > 80) || (!isNaN(r) && r < -75)) {
        return 'CRÍTICO';
    }
    if ((!isNaN(s) && s < 10) || (!isNaN(b) && b < 25) || (!isNaN(l) && l >= 30) || (!isNaN(r) && r < -65)) {
        return 'ADVERTENCIA';
    }
    return 'ÓPTIMO';
}

export function evaluarRack(rack) {
    const esCritico =
        rack.alarmasServidores ||
        rack.alarmasSwitches ||
        rack.aireFallas ||
        rack.cajasInflamables ||
        rack.extintorEstado === 'No Existe' ||
        rack.extintorEstado === 'Existe - Vencido';

    if (esCritico) return 'CRÍTICO';

    let fallas = 0;
    if (rack.aseoPiso === 'Mal Estado') fallas++;
    if (rack.aseoPintura === 'Mal Estado') fallas++;
    if (rack.puertaEstado === 'Mal Estado') fallas++;
    if (rack.iluminacionEstado === 'Mal Estado') fallas++;
    if (rack.estadoRack === 'Mal Estado') fallas++;
    if (rack.estadoServidores === 'Mal Estado') fallas++;
    if (rack.upsEstado === 'Mal Estado') fallas++;
    if (!rack.bitacorasAlDia) fallas++;
    if (rack.cableadoPeinar) fallas++;
    if (rack.cableadoMarquillar) fallas++;

    if (fallas >= 3) return 'CRÍTICO';
    if (fallas >= 1) return 'ADVERTENCIA';
    return 'ÓPTIMO';
}

export function evaluarGrupoSelects(valores) {
    if (valores.includes('Crítico')) return 'CRÍTICO';
    if (valores.includes('Mantenimiento')) return 'ADVERTENCIA';
    return 'ÓPTIMO';
}

export function evaluarGlobal(estados) {
    if (estados.includes('CRÍTICO')) return 'CRÍTICO';
    if (estados.includes('ADVERTENCIA')) return 'ADVERTENCIA';
    return 'ÓPTIMO';
}


