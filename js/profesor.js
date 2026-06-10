document.addEventListener('DOMContentLoaded', function() {
    verificarSesionYPanel();
});

// ==========================================
// 1. CARGA DEL PANEL DEL PROFESOR
// ==========================================
function verificarSesionYPanel() {
    const usuarioActivo = JSON.parse(localStorage.getItem('usuarioActivo'));
    const menuUsuario = document.getElementById('menu-usuario');

    if (usuarioActivo) {
        // Actualizar Navbar superior
        if (menuUsuario) {
            menuUsuario.innerHTML = `
                <span class="text-white me-3 fw-bold">👋 Hola, ${usuarioActivo.nombre}</span>
                <button class="btn btn-sm btn-danger fw-bold" onclick="cerrarSesion()">Cerrar sesión</button>
            `;
        }

        // Mostrar Panel y Ocultar Mensaje de Restricción
        document.getElementById('panel-contenido').style.display = 'block';
        document.getElementById('mensaje-login').style.display = 'none';
        document.getElementById('saludo-profesor').innerText = `Bienvenido, Profesor ${usuarioActivo.nombre}`;

        // Cargar los datos del profesor
        cargarDatosProfesor(usuarioActivo.nombre);
    }
}

function cargarDatosProfesor(nombreProfesor) {
    // 1. Cargar solicitudes que fueron "Aceptadas" en el panel Admin para ESTE profesor
    const solicitudes = JSON.parse(localStorage.getItem('solicitudes')) || [];
    const misAlumnos = solicitudes.filter(s => s.profesorNombre === nombreProfesor && s.estado === 'Aceptada');

    const listaUI = document.getElementById('lista-mis-alumnos');
    const selectUI = document.getElementById('select-alumno');

    listaUI.innerHTML = '';
    selectUI.innerHTML = '<option value="">Elige un alumno...</option>';

    if (misAlumnos.length === 0) {
        listaUI.innerHTML = '<li class="list-group-item text-muted border-0 px-0">Aún no tienes alumnos asignados.</li>';
    } else {
        misAlumnos.forEach(sol => {
            // Llenar lista visual
            listaUI.innerHTML += `
                <li class="list-group-item d-flex justify-content-between align-items-center bg-light mb-2 rounded border">
                    <span class="fw-bold text-primary">${sol.alumnoNombre}</span>
                    <span class="small text-muted">${sol.fecha}</span>
                </li>`;
            
            // Llenar formulario (desplegable)
            selectUI.innerHTML += `<option value="${sol.alumnoNombre}">${sol.alumnoNombre}</option>`;
        });
    }

    // 2. Cargar historial de resúmenes de este profesor
    cargarHistorial(nombreProfesor);
}

// ==========================================
// 2. GUARDAR EL RESUMEN DE LA CLASE
// ==========================================
const formResumen = document.getElementById('form-resumen');
if (formResumen) {
    formResumen.addEventListener('submit', function(event) {
        event.preventDefault();
        const usuarioActivo = JSON.parse(localStorage.getItem('usuarioActivo'));

        const nuevoResumen = {
            idResumen: Date.now(),
            profesorNombre: usuarioActivo.nombre,
            alumnoNombre: document.getElementById('select-alumno').value,
            fecha: document.getElementById('fecha-clase').value,
            texto: document.getElementById('resumen-clase').value
        };

        // Guardar en LocalStorage
        let historial = JSON.parse(localStorage.getItem('historialClases')) || [];
        historial.push(nuevoResumen);
        localStorage.setItem('historialClases', JSON.stringify(historial));

        alert("✅ Resumen guardado exitosamente. Ahora el admin puede ver tu actividad.");
        this.reset();
        
        // Refrescar la tabla de abajo
        cargarHistorial(usuarioActivo.nombre);
    });
}

function cargarHistorial(nombreProfesor) {
    const historial = JSON.parse(localStorage.getItem('historialClases')) || [];
    const misClases = historial.filter(h => h.profesorNombre === nombreProfesor);
    const tabla = document.getElementById('tabla-resumenes');

    tabla.innerHTML = '';
    if (misClases.length === 0) {
        tabla.innerHTML = '<tr><td colspan="3" class="text-center text-muted py-4">No has reportado ninguna clase aún.</td></tr>';
        return;
    }

    // Usamos reverse() para que el resumen más nuevo salga arriba
    misClases.reverse().forEach(clase => {
        tabla.innerHTML += `
            <tr>
                <td class="text-muted">${clase.fecha}</td>
                <td class="fw-bold text-dark">${clase.alumnoNombre}</td>
                <td>${clase.texto}</td>
            </tr>
        `;
    });
}

// ==========================================
// 3. LÓGICA DE LOGIN Y REGISTRO (Auth común)
// ==========================================
// (Incluimos esto aquí para que los profes puedan loguearse directamente en esta página)
const formLogin = document.getElementById('form-login');
if (formLogin) {
    formLogin.addEventListener('submit', function(event) {
        event.preventDefault();
        const correo = document.getElementById('login-correo').value;
        const pass = document.getElementById('login-pass').value;
        const usuarios = JSON.parse(localStorage.getItem('usuarios')) || [];
        
        const usuarioEncontrado = usuarios.find(user => user.correo === correo && user.contrasena === pass);

        if (usuarioEncontrado) {
            localStorage.setItem('usuarioActivo', JSON.stringify(usuarioEncontrado));
            window.location.reload(); // Recarga la página para mostrar el panel
        } else {
            alert("Credenciales incorrectas.");
        }
    });
}

// Lógica para registrar usuario nuevo
const formRegistro = document.getElementById('form-registro');
if (formRegistro) {
    formRegistro.addEventListener('submit', function(event) {
        event.preventDefault();
        const nombre = document.getElementById('reg-nombre').value;
        const correo = document.getElementById('reg-correo').value;
        const contrasena = document.getElementById('reg-pass').value;
        let usuarios = JSON.parse(localStorage.getItem('usuarios')) || [];

        if (usuarios.find(user => user.correo === correo)) {
            alert("El correo ya existe."); return;
        }

        const nuevoUser = { id: Date.now(), nombre, correo, contrasena };
        usuarios.push(nuevoUser);
        localStorage.setItem('usuarios', JSON.stringify(usuarios));
        localStorage.setItem('usuarioActivo', JSON.stringify(nuevoUser));
        window.location.reload();
    });
}

function cerrarSesion() {
    localStorage.removeItem('usuarioActivo');
    window.location.reload();
}