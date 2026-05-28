document.addEventListener("DOMContentLoaded", () => {
    const buscarCanje = document.getElementById("buscarCanje");

    if (buscarCanje) {
        buscarCanje.addEventListener("keyup", listarCanjes);
    }
});

function listarCanjes() {
    const buscarCanje = document.getElementById("buscarCanje");
    const busqueda = buscarCanje ? buscarCanje.value.trim() : "";

    fetch("php/canjes.php?accion=listar&buscar=" + encodeURIComponent(busqueda))
        .then(respuesta => respuesta.text())
        .then(texto => {
            console.log("Respuesta PHP canjes:", texto);

            let data;

            try {
                data = JSON.parse(texto);
            } catch (error) {
                console.error("PHP no devolvió JSON válido:", texto);
                alert("Error en PHP de canjes. Revisa la consola.");
                return;
            }

            if (data.estado !== "ok") {
                alert(data.mensaje);
                return;
            }

            mostrarResumenCanjes(data.resumen);
            mostrarTablaCanjes(data.canjes);
        })
        .catch(error => {
            console.error("Error al listar canjes:", error);
            alert("Error al listar canjes");
        });
}

function mostrarResumenCanjes(resumen) {
    document.getElementById("total_canjes").textContent = resumen.total_canjes;
    document.getElementById("total_puntos_usados_canjes").textContent = resumen.total_puntos_usados;
    document.getElementById("total_descuento_canjes").textContent = "$" + Number(resumen.total_descuento).toFixed(2);
    document.getElementById("canjes_hoy").textContent = resumen.canjes_hoy;
}

function mostrarTablaCanjes(canjes) {
    const tabla = document.getElementById("tablaCanjes");

    if (!tabla) {
        console.error("No se encontró tablaCanjes");
        return;
    }

    tabla.innerHTML = "";

    if (!canjes || canjes.length === 0) {
        tabla.innerHTML = `
            <tr>
                <td colspan="7">No hay canjes registrados</td>
            </tr>
        `;
        return;
    }

    canjes.forEach(canje => {
        tabla.innerHTML += `
            <tr>
                <td>${canje.fecha_compra}</td>
                <td>${canje.nombre} ${canje.apellido}</td>
                <td>${canje.num_telefono}</td>
                <td>#${canje.id_compra}</td>
                <td><span class="estado-inactivo">-${canje.puntos_canjeados}</span></td>
                <td>$${Number(canje.descuento_puntos).toFixed(2)}</td>
                <td>$${Number(canje.total_final).toFixed(2)}</td>
            </tr>
        `;
    });
}

function limpiarBusquedaCanjes() {
    const buscarCanje = document.getElementById("buscarCanje");

    if (buscarCanje) {
        buscarCanje.value = "";
    }

    listarCanjes();
}