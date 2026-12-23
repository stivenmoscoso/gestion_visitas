let chartEstados = null;
let chartWifi = null;

export function renderizarDashboard(historial) {
    const total = historial.length;
    const opt = historial.filter(v => v.Estado_Global === 'ÓPTIMO').length;
    const adv = historial.filter(v => v.Estado_Global === 'ADVERTENCIA').length;
    const cri = historial.filter(v => v.Estado_Global === 'CRÍTICO').length;

    document.getElementById('kpi_total').innerText = total;
    document.getElementById('kpi_optimo').innerText = opt;
    document.getElementById('kpi_advertencia').innerText = adv;
    document.getElementById('kpi_critico').innerText = cri;

    // Gráfico 1: Distribución por Estado Global
    if (chartEstados) chartEstados.destroy();
    const ctxEst = document.getElementById('chart_estados');
    if (ctxEst) {
        chartEstados = new Chart(ctxEst, {
            type: 'doughnut',
            data: {
                labels: ['Óptimo', 'Advertencia', 'Crítico'],
                datasets: [{
                    data: [opt, adv, cri],
                    backgroundColor: ['#10b981', '#f59e0b', '#f43f5e'],
                    borderWidth: 2,
                    borderColor: '#ffffff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom' } }
            }
        });
    }

    // Gráfico 2: Velocidad Wi-Fi (últimas 8 visitas con Wi-Fi)
    const conWifi = historial.filter(v => v.Cuenta_Con_WiFi === 'SÍ').slice(0, 8).reverse();
    if (chartWifi) chartWifi.destroy();
    const ctxWifi = document.getElementById('chart_wifi');
    if (ctxWifi) {
        chartWifi = new Chart(ctxWifi, {
            type: 'bar',
            data: {
                labels: conWifi.map(v => v.Tienda),
                datasets: [
                    { label: 'Bajada (Mbps)', data: conWifi.map(v => v.Vel_Bajada_Mbps || 0), backgroundColor: '#0B1B54', borderRadius: 4 },
                    { label: 'Subida (Mbps)', data: conWifi.map(v => v.Vel_Subida_Mbps || 0), backgroundColor: '#00B4D8', borderRadius: 4 }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom' } },
                scales: { y: { beginAtZero: true } }
            }
        });
    }

    // Tabla Historial
    const tbody = document.getElementById('tabla_historial_body');
    if (!tbody) return;
    if (!historial.length) {
        tbody.innerHTML = `<tr><td colspan="7" class="p-6 text-center text-slate-400">Aún no hay visitas registradas en este navegador.</td></tr>`;
        return;
    }

    tbody.innerHTML = historial.map(v => `
        <tr class="hover:bg-slate-50 transition-colors">
            <td class="p-2.5 whitespace-nowrap">${v.Fecha}</td>
            <td class="p-2.5 font-bold text-[#0B1B54]">${v.Tienda}</td>
            <td class="p-2.5">
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold text-white ${v.Estado_Global === 'CRÍTICO' ? 'bg-rose-500' : v.Estado_Global === 'ADVERTENCIA' ? 'bg-amber-400' : 'bg-emerald-500'}">
                    ${v.Estado_Global}
                </span>
            </td>
            <td class="p-2.5">${v.Estado_WiFi}</td>
            <td class="p-2.5">${v.Estado_Rack}</td>
            <td class="p-2.5 font-semibold">${v.Fotos_Count || 0} 📸</td>
            <td class="p-2.5">${v.Firmante_Tienda}</td>
        </tr>
    `).join('');
}