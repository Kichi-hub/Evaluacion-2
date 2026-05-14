// Función principal que valida y calcula la distribución
function calcularDistribucion() {
    // Limpiar errores previos
    const erroresDiv = document.getElementById('errores');
    erroresDiv.innerHTML = '';
    
    // Ocultar resultado mientras haya errores
    const resultadoDiv = document.getElementById('resultado');
    resultadoDiv.classList.add('oculto');
    
    // 1. Obtener nombre del cliente y presupuesto total
    const nombreCliente = document.getElementById('nombreCliente').value.trim();
    const presupuestoTotalInput = document.getElementById('presupuestoTotal').value;
    const presupuestoTotal = parseFloat(presupuestoTotalInput);
    
    // Validar nombre
    if (nombreCliente === '') {
        mostrarError('El nombre del cliente es obligatorio.');
        return;
    }
    
    // Validar presupuesto total (>0)
    if (isNaN(presupuestoTotal) || presupuestoTotal <= 0) {
        mostrarError('El presupuesto total debe ser un número mayor que 0.');
        return;
    }
    
    // 2. Obtener todas las filas de canales
    const filas = document.querySelectorAll('.fila-canal');
    if (filas.length !== 5) {
        mostrarError('Error interno: número de canales incorrecto.');
        return;
    }
    
    let canales = [];
    let sumaPorcentajes = 0;
    let hayError = false;
    
    // Recorrer cada fila para validar nombres, porcentajes y CPC
    for (let i = 0; i < filas.length; i++) {
        const fila = filas[i];
        const nombreInput = fila.querySelector('.canal-nombre');
        const porcentajeInput = fila.querySelector('.canal-porcentaje');
        const cpcInput = fila.querySelector('.canal-cpc');
        
        const nombreCanal = nombreInput.value.trim();
        const porcentaje = parseFloat(porcentajeInput.value);
        const cpc = parseFloat(cpcInput.value);
        
        // Validar nombre del canal
        if (nombreCanal === '') {
            mostrarError(`El canal ${i+1} debe tener un nombre.`);
            hayError = true;
            break;
        }
        
        // Validar porcentaje (0 a 100)
        if (isNaN(porcentaje)) {
            mostrarError(`El % del canal "${nombreCanal}" no es un número válido.`);
            hayError = true;
            break;
        }
        if (porcentaje < 0 || porcentaje > 100) {
            mostrarError(`El % del canal "${nombreCanal}" debe estar entre 0 y 100 (actual: ${porcentaje}).`);
            hayError = true;
            break;
        }
        
        // Validar CPC (>0)
        if (isNaN(cpc) || cpc <= 0) {
            mostrarError(`El CPC del canal "${nombreCanal}" debe ser mayor que 0.`);
            hayError = true;
            break;
        }
        
        canales.push({
            nombre: nombreCanal,
            porcentaje: porcentaje,
            cpc: cpc,
            monto: 0,
            clics: 0,
            categoria: ''
        });
        
        sumaPorcentajes += porcentaje;
    }
    
    if (hayError) return;
    
    // Validar suma de porcentajes = 100% (con tolerancia 0.01 por punto flotante)
    sumaPorcentajes = Math.round(sumaPorcentajes * 100) / 100;
    if (Math.abs(sumaPorcentajes - 100) > 0.01) {
        mostrarError(`Los porcentajes deben sumar 100% (actual: ${sumaPorcentajes}%). Ajusta los valores.`);
        return;
    }
    
    // 3. Calcular monto y clics por canal
    let totalClics = 0;
    for (let i = 0; i < canales.length; i++) {
        const canal = canales[i];
        canal.monto = (presupuestoTotal * canal.porcentaje) / 100;
        canal.clics = canal.monto / canal.cpc;
        // Redondear clics a entero (según requerimiento)
        canal.clics = Math.round(canal.clics);
        totalClics += canal.clics;
    }
    
    // 4. Asignar categoría a cada canal según su porcentaje de clics sobre el total
    if (totalClics > 0) {
        for (let i = 0; i < canales.length; i++) {
            const porcentajeClics = (canales[i].clics / totalClics) * 100;
            if (porcentajeClics > 50) {
                canales[i].categoria = 'Canal Estrella';
            } else if (porcentajeClics >= 20) {
                canales[i].categoria = 'Canal Principal';
            } else if (porcentajeClics >= 10) {
                canales[i].categoria = 'Canal Secundario';
            } else {
                canales[i].categoria = 'Canal Marginal';
            }
        }
    } else {
        // Si no hay clics (posible solo si todos los montos son 0, pero suma %=100 y presupuesto>0 => algún monto>0)
        for (let i = 0; i < canales.length; i++) {
            canales[i].categoria = 'Sin clics';
        }
    }
    
    // 5. Encontrar canal con más clics (para destacar)
    let maxClics = -1;
    let indiceMax = -1;
    for (let i = 0; i < canales.length; i++) {
        if (canales[i].clics > maxClics) {
            maxClics = canales[i].clics;
            indiceMax = i;
        }
    }
    
    // 6. Mostrar resultados en el DOM
    mostrarResultados(canales, totalClics, indiceMax, nombreCliente);
}

// Función para mostrar errores dentro del div#errores
function mostrarError(mensaje) {
    const erroresDiv = document.getElementById('errores');
    const parrafo = document.createElement('p');
    parrafo.textContent = `❌ ${mensaje}`;
    erroresDiv.appendChild(parrafo);
    
    const resultadoDiv = document.getElementById('resultado');
    resultadoDiv.classList.add('oculto');
}

// Función para formatear moneda CLP con dos decimales (ej: $1.250.000,00)
function formatearMonedaCLP(valor) {
    return new Intl.NumberFormat('es-CL', {
        style: 'currency',
        currency: 'CLP',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(valor);
}

// Mostrar tabla de resultados con formato y fila destacada
function mostrarResultados(canales, totalClics, indiceMax, nombreCliente) {
    const resultadoDiv = document.getElementById('resultado');
    const contenedorTabla = document.getElementById('resultadoTabla');
    const spanTotalClics = document.getElementById('totalClics');
    
    // Crear tabla dinámica
    let tablaHTML = `
        <table class="tabla-resultados">
            <thead>
                <tr>
                    <th>Canal</th>
                    <th>Monto invertido (CLP)</th>
                    <th>Clics estimados</th>
                    <th>Categoría</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    for (let i = 0; i < canales.length; i++) {
        const c = canales[i];
        const filaDestacada = (i === indiceMax) ? 'fila-destacada' : '';
        tablaHTML += `
            <tr class="${filaDestacada}">
                <td><strong>${escapeHTML(c.nombre)}</strong></td>
                <td>${formatearMonedaCLP(c.monto)}</td>
                <td>${c.clics.toLocaleString('es-CL')}</td>
                <td>${c.categoria}</td>
            </tr>
        `;
    }
    
    tablaHTML += `
            </tbody>
        </table>
    `;
    
    contenedorTabla.innerHTML = tablaHTML;
    spanTotalClics.textContent = totalClics.toLocaleString('es-CL') + ' clics';
    
    // Mostrar bloque de resultado
    resultadoDiv.classList.remove('oculto');
}

// Pequeña función para evitar XSS en nombres de canales
function escapeHTML(str) {
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

// Asignar evento al botón cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    const btn = document.getElementById('calcularBtn');
    btn.addEventListener('click', calcularDistribucion);
});