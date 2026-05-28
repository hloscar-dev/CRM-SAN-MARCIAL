document.addEventListener("DOMContentLoaded", () => {
    cargarDashboard();
});

function cargarDashboard() {
    fetch("php/dashboard.php?accion=resumen")
        .then(respuesta => respuesta.text())
        .then(texto => {
            console.log("Respuesta PHP dashboard:", texto);

            let data;

            try {
                data = JSON.parse(texto);
            } catch (error) {
                console.error("PHP no devolvió JSON válido:", texto);
                alert("Error en PHP del dashboard. Revisa la consola.");
                return;
            }

            if (data.estado !== "ok") {
                console.error(data.mensaje);
                return;
            }

            mostrarDashboard(data.datos);
        })
        .catch(error => {
            console.error("Error al cargar dashboard:", error);
        });
}

function mostrarDashboard(datos) {
    const clientes = document.getElementById("dash_clientes_registrados");
    const ventasDia = document.getElementById("dash_ventas_dia");
    const puntos = document.getElementById("dash_puntos_generados");
    const canjes = document.getElementById("dash_canjes_realizados");

    if (clientes) {
        clientes.textContent = datos.clientes_registrados;
    }

    if (ventasDia) {
        ventasDia.textContent = "$" + Number(datos.ventas_dia).toFixed(2);
    }

    if (puntos) {
        puntos.textContent = datos.puntos_generados;
    }

    if (canjes) {
        canjes.textContent = datos.canjes_realizados;
    }

    mostrarClientesFrecuentes(datos.clientes_frecuentes || []);
}

function mostrarClientesFrecuentes(clientesFrecuentes) {
    const tabla = document.getElementById("tablaClientesFrecuentes");

    if (!tabla) {
        console.error("No se encontró el tbody con id tablaClientesFrecuentes");
        return;
    }

    tabla.innerHTML = "";

    if (clientesFrecuentes.length === 0) {
        tabla.innerHTML = `
            <tr>
                <td colspan="4">No hay clientes frecuentes todavía</td>
            </tr>
        `;
        return;
    }

    clientesFrecuentes.forEach(cliente => {
        tabla.innerHTML += `
            <tr>
                <td>${cliente.nombre} ${cliente.apellido}</td>
                <td>${cliente.num_telefono}</td>
                <td>${cliente.puntos_acumulados}</td>
                <td>${cliente.total_compras}</td>
            </tr>
        `;
    });
}