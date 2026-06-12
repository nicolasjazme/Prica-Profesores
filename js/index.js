// ==========================================
// VARIABLES GLOBALES
// ==========================================
let map; 
let markersGroup; // Grupo para manejar los pines y poder borrarlos al filtrar

// ==========================================
// 1. INICIALIZACIÓN AL CARGAR LA PÁGINA
// ==========================================
document.addEventListener('DOMContentLoaded', function() {
    // A. Verificar si el usuario ya inició sesión
    verificarSesion(); 

    const contenedor = document.getElementById('lista-profesores');

    // B. Mostrar esqueletos de carga inicialmente
    if (contenedor) {
        mostrarEsqueletos(contenedor);
    }

    // C. Inicializar el mapa (Validando que exista el div #map en la página)
    if (document.getElementById('map')) {
        map = L.map('map').setView([-33.4489, -70.6693], 13); 
        
        // Usamos Google Maps temporalmente para evitar el bloqueo local (file:///)
        L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
            attribution: '&copy; Google Maps',
            maxZoom: 20
        }).addTo(map);

        // Inicializamos el grupo de marcadores
        markersGroup = L.layerGroup().addTo(map);
    }

    // D. Simular un pequeño retraso de carga (1.5 segundos) para mostrar datos
    setTimeout(async () => {
    try {
        const respuesta = await fetch('http://localhost:3000/api/profesores');
        const profesoresGuardados = await respuesta.json();
        
        const contenedor = document.getElementById('lista-profesores');
        if (contenedor) {
            renderizarProfesores(contenedor, profesoresGuardados);
        }
        if (map) {
            renderizarMapaConProfesores(profesoresGuardados);
        }
    } catch (error) {
        console.error("Error al conectar con la base de datos:", error);
        document.getElementById('lista-profesores').innerHTML = '<p class="text-center text-danger">Error al cargar profesores desde la nube.</p>';
    }
}, 1000);
});

// ==========================================
// 2. FUNCIONES DE RENDERIZADO (DISEÑO)
// ==========================================
function mostrarEsqueletos(contenedor) {
    contenedor.innerHTML = ''; 
    for (let i = 0; i < 3; i++) { 
        // El esqueleto debe ser puramente visual, sin botones reales
        contenedor.innerHTML += `
            <div class="col-md-4 mb-4">
                <div class="card h-100 border-0 shadow-sm p-3">
                    <div class="skeleton skeleton-title"></div>
                    <div class="skeleton skeleton-text"></div>
                    <div class="skeleton skeleton-text"></div>
                    <div class="skeleton skeleton-button"></div>
                </div>
            </div>`;
    }
}

function renderizarProfesores(contenedor, lista) {
    contenedor.innerHTML = ''; 
    
    if (lista.length === 0) {
        contenedor.innerHTML = '<p class="text-center text-muted">No hay profesores en esta área o registrados aún.</p>';
        return;
    }

    lista.forEach(prof => {
        // Tarjeta real con el botón conectado a los datos del profesor
        const card = `
            <div class="col-md-4 mb-4 profesor-card">
                <div class="card h-100 shadow-sm">
                    <div class="card-body">
                        <h5 class="card-title text-primary">${prof.nombre}</h5>
                        <p class="card-text"><strong>Materia:</strong> ${prof.especialidad}</p>
                        <p class="card-text text-success"><strong>$${prof.precio} / hora</strong></p>
                        <button class="btn btn-outline-primary w-100 fw-bold" onclick="contactarProfesor(${prof.id}, '${prof.nombre}')">Contactar</button>
                    </div>
                </div>
            </div>`;
        contenedor.innerHTML += card;
    });
}

function renderizarMapaConProfesores(profesores) {
    markersGroup.clearLayers(); // Limpiamos pines anteriores por si estamos filtrando

    profesores.forEach(prof => {
        if (prof.lat && prof.lng) {
            const marker = L.marker([prof.lat, prof.lng]);
            marker.bindPopup(`
                <b>${prof.nombre}</b><br>
                ${prof.especialidad}<br>
                <button class="btn btn-sm btn-primary mt-2">Ver Perfil</button>
            `);
            markersGroup.addLayer(marker); // Añadimos el pin al grupo
        }
    });
}

// ==========================================
// 3. FUNCIONES DE GEOLOCALIZACIÓN Y MAPA
// ==========================================
function obtenerUbicacion() {
    if (!navigator.geolocation) {
        alert("Tu navegador no soporta geolocalización");
        return;
    }

    navigator.geolocation.getCurrentPosition(position => {
        const { latitude, longitude } = position.coords;
        
        // Centrar mapa en el usuario
        map.setView([latitude, longitude], 14);
        
        // Marcador del usuario 
        L.marker([latitude, longitude]).addTo(map).bindPopup("<b>¡Estás aquí!</b>").openPopup();

        // Obtener el radio seleccionado del desplegable
        const radioSeleccionado = document.getElementById('radio-busqueda') ? document.getElementById('radio-busqueda').value : 5;

        // Filtrar profesores en el radio elegido
        filtrarPorRadio(latitude, longitude, radioSeleccionado);
    }, () => {
        alert("No pudimos obtener tu ubicación. Asegúrate de darle permisos al navegador.");
    });
}

function filtrarPorRadio(userLat, userLon, radioKm) {
    const profesoresGuardados = JSON.parse(localStorage.getItem('profesores')) || [];
    
    // Filtramos la lista usando la fórmula matemática
    const profesoresCerca = profesoresGuardados.filter(prof => {
        if (!prof.lat || !prof.lng) return false; // Ignorar si no tiene coordenadas
        const distancia = calcularDistancia(userLat, userLon, prof.lat, prof.lng);
        return distancia <= radioKm;
    });

    // Actualizamos la lista HTML y el Mapa con los profesores filtrados
    const contenedor = document.getElementById('lista-profesores');
    if (contenedor) renderizarProfesores(contenedor, profesoresCerca);
    if (map) renderizarMapaConProfesores(profesoresCerca);

    alert(`Se encontraron ${profesoresCerca.length} profesores en un radio de ${radioKm}km.`);
}

function calcularDistancia(lat1, lon1, lat2, lon2) {
    const R = 6371; // Radio de la Tierra en km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
}

// ==========================================
// 4. LÓGICA DE USUARIOS (REGISTRO Y LOGIN)
// ==========================================
document.addEventListener('DOMContentLoaded', function() {
    
    // --- REGISTRO DE NUEVO USUARIO ---
    const formRegistro = document.getElementById('form-registro');
    if (formRegistro) {
        formRegistro.addEventListener('submit', function(event) {
            event.preventDefault(); // Evita que la página se recargue

            const nombre = document.getElementById('reg-nombre').value;
            const correo = document.getElementById('reg-correo').value;
            const contrasena = document.getElementById('reg-pass').value;

            let usuarios = JSON.parse(localStorage.getItem('usuarios')) || [];

            const correoExiste = usuarios.find(user => user.correo === correo);
            if (correoExiste) {
                alert("Este correo ya está registrado. Por favor, inicia sesión.");
                return;
            }

            const nuevoUsuario = { id: Date.now(), nombre, correo, contrasena };
            usuarios.push(nuevoUsuario);
            
            localStorage.setItem('usuarios', JSON.stringify(usuarios));
            localStorage.setItem('usuarioActivo', JSON.stringify(nuevoUsuario));

            alert(`¡Cuenta creada con éxito! Bienvenido/a, ${nombre}.`);
            
            verificarSesion();
            this.reset();
            
            const modalElement = document.getElementById('modalRegistro');
            if(modalElement) {
                const modalInstance = bootstrap.Modal.getInstance(modalElement) || new bootstrap.Modal(modalElement);
                modalInstance.hide();
            }
        });
    }

    // --- INICIO DE SESIÓN (LOGIN) ---
    const formLogin = document.getElementById('form-login');
    if (formLogin) {
        formLogin.addEventListener('submit', function(event) {
            event.preventDefault(); // Evita que la página se recargue

            const correo = document.getElementById('login-correo').value;
            const pass = document.getElementById('login-pass').value;

            const usuarios = JSON.parse(localStorage.getItem('usuarios')) || [];
            
            const usuarioEncontrado = usuarios.find(user => user.correo === correo && user.contrasena === pass);

            if (usuarioEncontrado) {
                localStorage.setItem('usuarioActivo', JSON.stringify(usuarioEncontrado));
                alert(`¡Bienvenido de nuevo, ${usuarioEncontrado.nombre}!`);
                
                verificarSesion();
                this.reset();

                const modalElement = document.getElementById('modalLogin');
                if(modalElement) {
                    const modalInstance = bootstrap.Modal.getInstance(modalElement) || new bootstrap.Modal(modalElement);
                    modalInstance.hide();
                }
            } else {
                alert("Correo o contraseña incorrectos. Por favor, intenta de nuevo.");
            }
        });
    }
});

// ==========================================
// 5. FUNCIONES AUXILIARES DE SESIÓN Y CONTACTO
// ==========================================
function verificarSesion() {
    const usuarioActivo = JSON.parse(localStorage.getItem('usuarioActivo'));
    const menuUsuario = document.getElementById('menu-usuario');

    // Si hay alguien logueado, cambiamos los botones por su nombre
    if (usuarioActivo && menuUsuario) {
        menuUsuario.innerHTML = `
            <span class="text-white me-3 fw-bold">👋 Hola, ${usuarioActivo.nombre}</span>
            <button class="btn btn-sm btn-danger fw-bold" onclick="cerrarSesion()">Cerrar sesión</button>
        `;
    }
}

function cerrarSesion() {
    localStorage.removeItem('usuarioActivo'); // Borra al usuario actual
    window.location.reload(); // Recarga la página para mostrar "Ingresar/Registrarse"
}

async function contactarProfesor(profesorId, profesorNombre) {
    const usuarioActivo = JSON.parse(localStorage.getItem('usuarioActivo'));

    if (!usuarioActivo) {
        const modalElement = document.getElementById('modalRegistro');
        if (modalElement) {
            const modalInstance = bootstrap.Modal.getInstance(modalElement) || new bootstrap.Modal(modalElement);
            modalInstance.show();
        }
        return;
    }

    const nuevaSolicitud = {
        profesorId: profesorId,
        profesorNombre: profesorNombre,
        alumnoId: usuarioActivo.id,
        alumnoNombre: usuarioActivo.nombre,
        alumnoCorreo: usuarioActivo.correo,
        fecha: new Date().toLocaleDateString(),
        estado: 'Pendiente'
    };

    try {
        // Enviar la solicitud a MongoDB
        const respuesta = await fetch('http://localhost:3000/api/solicitudes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(nuevaSolicitud)
        });

        if (respuesta.ok) {
            alert(`¡Solicitud enviada con éxito!\nHemos registrado tu interés en tomar clases con ${profesorNombre}. Pronto nos contactaremos a ${usuarioActivo.correo}.`);
        }
    } catch (error) {
        console.error("Error:", error);
        alert("Hubo un error al enviar la solicitud al servidor.");
    }
}