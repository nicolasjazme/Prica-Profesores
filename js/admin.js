let mapAdmin;
let markerAdmin;

// 1. Inicializar el mapa al cargar la página
document.addEventListener('DOMContentLoaded', function() {
    // Centrado por defecto (ejemplo: Santiago de Chile)
    mapAdmin = L.map('map-admin').setView([-33.4489, -70.6693], 13);
    
    // Usamos CartoDB para evitar el bloqueo de acceso por Referer
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap &copy; CARTO'
    }).addTo(mapAdmin);

    renderizarSolicitudes();   // Dibuja la tabla que hicimos antes
    actualizarEstadisticas(); // Actualiza los números del panel superior
});

// 2. Función para convertir dirección en coordenadas (Geocodificación)
async function buscarDireccion() {
    const dir = document.getElementById('direccion').value;
    if (dir.length < 5) return alert("Por favor, escribe una dirección más completa.");

    try {
        const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(dir)}`);
        const data = await response.json();

        if (data.length > 0) {
            const { lat, lon } = data[0];
            
            // Guardamos las coordenadas en los campos ocultos para el formulario
            document.getElementById('lat').value = lat;
            document.getElementById('lng').value = lon;

            const coords = [lat, lon];
            mapAdmin.setView(coords, 16);
            
            // Actualizar o crear el marcador en el mapa
            if (markerAdmin) {
                markerAdmin.setLatLng(coords);
            } else {
                markerAdmin = L.marker(coords).addTo(mapAdmin);
            }
            markerAdmin.bindPopup("<b>Ubicación encontrada</b>").openPopup();
        } else {
            alert("No se encontró la dirección. Intenta añadir la ciudad o país.");
        }
    } catch (error) {
        console.error("Error en la búsqueda:", error);
        alert("Hubo un problema al conectar con el servicio de mapas.");
    }
}

// 3. Evento para guardar al profesor en LocalStorage
document.getElementById('form-admin').addEventListener('submit', function(event) {
    event.preventDefault();

    const lat = document.getElementById('lat').value;
    const lng = document.getElementById('lng').value;

    // Validación: No dejamos guardar si no se ha verificado la dirección
    if (!lat || !lng) {
        alert("Debes presionar 'Verificar' en el mapa para obtener la ubicación exacta.");
        return;
    }

    const nuevoProfesor = {
        id: Date.now(),
        nombre: document.getElementById('nombre').value,
        especialidad: document.getElementById('especialidad').value,
        precio: document.getElementById('precio').value,
        direccionTexto: document.getElementById('direccion').value, // Guardamos el texto de la dirección 
        lat: parseFloat(lat),
        lng: parseFloat(lng)
    };

    // Obtener lista actual, agregar el nuevo y guardar [cite: 111]
    let profesores = JSON.parse(localStorage.getItem('profesores')) || [];
    profesores.push(nuevoProfesor);
    localStorage.setItem('profesores', JSON.stringify(profesores));

    alert("✅ Profesor guardado correctamente y visible en el mapa.");
    
    // Limpiar formulario y mapa
    this.reset();
    document.getElementById('lat').value = "";
    document.getElementById('lng').value = "";
    if (markerAdmin) {
        mapAdmin.removeLayer(markerAdmin);
        markerAdmin = null;
    }
});

// ==========================================
// LÓGICA DE SOLICITUDES DE CLASES (ADMIN)
// ==========================================

document.addEventListener('DOMContentLoaded', function() {
    renderizarSolicitudes(); // Ejecutar al cargar la página
});

function renderizarSolicitudes() {
    const tabla = document.getElementById('tabla-solicitudes');
    if (!tabla) return; // Si no estamos en la página correcta, detenemos la función

    // Obtener solicitudes de la memoria (o una lista vacía si no hay)
    const solicitudes = JSON.parse(localStorage.getItem('solicitudes')) || [];
    tabla.innerHTML = ''; // Limpiar la tabla

    if (solicitudes.length === 0) {
        tabla.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-4">No hay solicitudes pendientes en este momento.</td></tr>';
        return;
    }

    // Invertimos la lista para que las solicitudes más nuevas aparezcan arriba (.reverse)
    solicitudes.reverse().forEach(solicitud => {
        
        // Colores dinámicos para los estados
        let badgeClass = 'bg-warning text-dark';
        if (solicitud.estado === 'Aceptada') badgeClass = 'bg-success';
        if (solicitud.estado === 'Rechazada') badgeClass = 'bg-danger';

        // Estructura de cada fila de la tabla
        const row = `
            <tr>
                <td>
                    <strong class="text-primary">${solicitud.alumnoNombre}</strong><br>
                    <small class="text-muted">${solicitud.alumnoCorreo}</small>
                </td>
                <td class="fw-bold">${solicitud.profesorNombre}</td>
                <td>${solicitud.fecha}</td>
                <td><span class="badge ${badgeClass}">${solicitud.estado}</span></td>
                <td>
                    ${solicitud.estado === 'Pendiente' ? `
                        <button class="btn btn-sm btn-success me-1 fw-bold" title="Aceptar" onclick="cambiarEstadoSolicitud(${solicitud.idSolicitud}, 'Aceptada')">✓</button>
                        <button class="btn btn-sm btn-danger fw-bold" title="Rechazar" onclick="cambiarEstadoSolicitud(${solicitud.idSolicitud}, 'Rechazada')">✗</button>
                    ` : `
                        <button class="btn btn-sm btn-outline-secondary" disabled>Procesada</button>
                    `}
                </td>
            </tr>
        `;
        tabla.innerHTML += row;
    });
}

function cambiarEstadoSolicitud(idSolicitud, nuevoEstado) {
    // 1. Obtener la lista
    let solicitudes = JSON.parse(localStorage.getItem('solicitudes')) || [];
    
    // 2. Buscar exactamente la solicitud que el admin clickeó
    const index = solicitudes.findIndex(s => s.idSolicitud === idSolicitud);

    if (index !== -1) {
        // 3. Cambiar el estado
        solicitudes[index].estado = nuevoEstado;
        
        // 4. Guardar los cambios en la memoria
        localStorage.setItem('solicitudes', JSON.stringify(solicitudes));
        
        // 5. Recargar la tabla instantáneamente
        renderizarSolicitudes(); 
    }
}


// ==========================================
// LÓGICA DE ESTADÍSTICAS (PANEL SUPERIOR)
// ==========================================
function actualizarEstadisticas() {
    // 1. Traer las listas desde la memoria (o listas vacías si no hay nada)
    const usuarios = JSON.parse(localStorage.getItem('usuarios')) || [];
    const profesores = JSON.parse(localStorage.getItem('profesores')) || [];
    const solicitudes = JSON.parse(localStorage.getItem('solicitudes')) || [];

    // 2. Contar cuántos elementos hay en cada lista (.length)
    const cantidadAlumnos = usuarios.length;
    const cantidadProfesores = profesores.length;
    const cantidadSolicitudes = solicitudes.length;

    // 3. Inyectar los números reales en el HTML
    const panelAlumnos = document.getElementById('total-alumnos');
    const panelProfesores = document.getElementById('total-profesores');
    const panelSolicitudes = document.getElementById('total-solicitudes');

    if (panelAlumnos) panelAlumnos.innerText = cantidadAlumnos;
    if (panelProfesores) panelProfesores.innerText = cantidadProfesores;
    if (panelSolicitudes) panelSolicitudes.innerText = cantidadSolicitudes;
}