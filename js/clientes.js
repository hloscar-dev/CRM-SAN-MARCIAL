document.addEventListener("DOMContentLoaded", () => {
    const formCliente = document.getElementById("formCliente");
    const buscarCliente = document.getElementById("buscarCliente");
    const telefonoInput = document.getElementById("num_telefono");

    if (formCliente) {
        formCliente.addEventListener("submit", guardarCliente);
    }

    if (buscarCliente) {
        buscarCliente.addEventListener("keyup", listarClientes);
    }

    if (telefonoInput) {
    telefonoInput.addEventListener("input", () => {
        telefonoInput.value = telefonoInput.value.replace(/\D/g, "").slice(0, 10);
    });
}
});

function guardarCliente(e) {
    e.preventDefault();

    const idCliente = document.getElementById("id_cliente").value;
    const nombre = document.getElementById("nombre").value.trim();
    const apellido = document.getElementById("apellido").value.trim();
    const numTelefono = document.getElementById("num_telefono").value.trim();

    if (!validarCliente(nombre, apellido, numTelefono)) {
        return;
    }

    const datos = new FormData();
    datos.append("accion", "guardar");
    datos.append("id_cliente", idCliente);
    datos.append("nombre", nombre);
    datos.append("apellido", apellido);
    datos.append("num_telefono", numTelefono);

    fetch("php/clientes.php", {
        method: "POST",
        body: datos
    })
    .then(respuesta => respuesta.json())
    .then(data => {
        alert(data.mensaje);

        if (data.estado === "ok") {
            limpiarFormularioCliente();
            listarClientes();
        }
    })
    //.catch(error => {
        //console.error("Error:", error);
       // alert("Error al guardar el cliente");
    //});
    .catch(error => {
    console.error("Error real:", error);
    alert("Error al guardar el cliente.");
});
}

function validarCliente(nombre, apellido, telefono) {
    const soloLetras = /^[A-Za-zÁÉÍÓÚáéíóúÑñ\s]+$/;
    const soloNumeros = /^[0-9]+$/;

    if (nombre === "" || apellido === "" || telefono === "") {
        alert("Todos los campos son obligatorios");
        return false;
    }

    if (!soloLetras.test(nombre)) {
        alert("El nombre solo debe contener letras y espacios");
        return false;
    }

    if (!soloLetras.test(apellido)) {
        alert("El apellido solo debe contener letras y espacios");
        return false;
    }

    if (!soloNumeros.test(telefono)) {
        alert("El número de teléfono solo debe contener números");
        return false;
    }

    if (telefono.length !== 10) {
        alert("El número de teléfono debe tener exactamente 10 dígitos");
        return false;
    }

    return true;
}

function listarClientes() {
    const busqueda = document.getElementById("buscarCliente")?.value || "";

    fetch("php/clientes.php?accion=listar&buscar=" + encodeURIComponent(busqueda))
        .then(respuesta => respuesta.json())
        .then(data => {
            const tabla = document.getElementById("tablaClientes");
            tabla.innerHTML = "";

            if (data.length === 0) {
                tabla.innerHTML = `
                    <tr>
                        <td colspan="6">No hay clientes registrados</td>
                    </tr>
                `;
                return;
            }

            data.forEach(cliente => {
                const estadoClase = cliente.estado === "Activo" ? "estado-activo" : "estado-inactivo";

                tabla.innerHTML += `
                    <tr>
                        <td>${cliente.nombre} ${cliente.apellido}</td>
                        <td>${cliente.num_telefono}</td>
                        <td>${cliente.puntos_acumulados}</td>
                        <td>${cliente.fecha_registro}</td>
                        <td><span class="${estadoClase}">${cliente.estado}</span></td>
                        <td>
                        <button class="btn-edit" onclick='editarCliente(${JSON.stringify(cliente)})'>Editar</button>
                        ${
                            cliente.estado === "Activo"
                            ? `<button class="btn-danger" onclick="desactivarCliente(${cliente.id_cliente})">Desactivar</button>`
                            : `<button class="btn-primary" onclick="activarCliente(${cliente.id_cliente})">Activar</button>`
                        }
                        <button class="btn-delete" onclick="eliminarCliente(${cliente.id_cliente})">Eliminar</button>
                        </td>
                    </tr>
                `;
            });
        })
        .catch(error => {
            console.error("Error:", error);
        });
}

function editarCliente(cliente) {
    document.getElementById("id_cliente").value = cliente.id_cliente;
    document.getElementById("nombre").value = cliente.nombre;
    document.getElementById("apellido").value = cliente.apellido;
    document.getElementById("num_telefono").value = cliente.num_telefono;

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

function desactivarCliente(idCliente) {
    if (!confirm("¿Seguro que quieres desactivar este cliente?")) {
        return;
    }

    const datos = new FormData();
    datos.append("accion", "desactivar");
    datos.append("id_cliente", idCliente);

    fetch("php/clientes.php", {
        method: "POST",
        body: datos
    })
    .then(respuesta => respuesta.json())
    .then(data => {
        alert(data.mensaje);
        listarClientes();
    })
    .catch(error => {
        console.error("Error:", error);
    });
}

function activarCliente(idCliente) {
    if (!confirm("¿Seguro que quieres activar este cliente?")) {
        return;
    }

    const datos = new FormData();
    datos.append("accion", "activar");
    datos.append("id_cliente", idCliente);

    fetch("php/clientes.php", {
        method: "POST",
        body: datos
    })
    .then(respuesta => respuesta.json())
    .then(data => {
        alert(data.mensaje);
        listarClientes();
    })
    .catch(error => {
        console.error("Error:", error);
        alert("Error al activar el cliente");
    });
}

function eliminarCliente(idCliente) {
    if (!confirm("¿Seguro que quieres eliminar este cliente definitivamente?")) {
        return;
    }

    const datos = new FormData();
    datos.append("accion", "eliminar");
    datos.append("id_cliente", idCliente);

    fetch("php/clientes.php", {
        method: "POST",
        body: datos
    })
    .then(respuesta => respuesta.json())
    .then(data => {
        alert(data.mensaje);
        listarClientes();
    })
    .catch(error => {
        console.error("Error:", error);
        alert("Error al eliminar el cliente");
    });
}

function limpiarFormularioCliente() {
    document.getElementById("id_cliente").value = "";
    document.getElementById("nombre").value = "";
    document.getElementById("apellido").value = "";
    document.getElementById("num_telefono").value = "";
}