document.addEventListener("DOMContentLoaded", () => {
    const telefonoPuntos = document.getElementById("telefono_puntos");

    if (telefonoPuntos) {
        telefonoPuntos.addEventListener("input", () => {
            telefonoPuntos.value = telefonoPuntos.value.replace(/\D/g, "").slice(0, 10);
        });
    }
});

function buscarHistorialPuntos() {
    const telefono = document.getElementById("telefono_puntos").value.trim();

    if (telefono === "") {
        alert("Ingresa el teléfono del cliente");
        return;
    }

    if (!/^[0-9]{10}$/.test(telefono)) {
        alert("El teléfono debe tener exactamente 10 dígitos");
        return;
    }

    fetch("php/puntos.php?accion=historial&telefono=" + encodeURIComponent(telefono))
        .then(respuesta => respuesta.text())
        .then(texto => {
            console.log("Respuesta PHP puntos:", texto);

            let data;

            try {
                data = JSON.parse(texto);
            } catch (error) {
                console.error("PHP no devolvió JSON válido:", texto);
                alert("Error en PHP. Revisa la consola.");
                return;
            }

            if (data.estado !== "ok") {
                alert(data.mensaje);
                limpiarDatosPuntos();
                return;
            }

            mostrarDatosPuntos(data);
        })
        .catch(error => {
            console.error("Error:", error);
            alert("Error al consultar historial de puntos");
        });
}

function mostrarDatosPuntos(data) {
    const cliente = data.cliente;
    const movimientos = data.movimientos;

    document.getElementById("cliente_puntos").value =
        cliente.nombre + " " + cliente.apellido + " | Tel: " + cliente.num_telefono;

    document.getElementById("puntos_actuales_cliente").textContent = cliente.puntos_acumulados;

    const tabla = document.getElementById("tablaHistorialPuntos");
    tabla.innerHTML = "";

    let totalGanados = 0;
    let totalCanjeados = 0;

    if (movimientos.length === 0) {
        document.getElementById("total_puntos_ganados").textContent = "0";
        document.getElementById("total_puntos_canjeados").textContent = "0";
        document.getElementById("total_movimientos_puntos").textContent = "0";

        tabla.innerHTML = `
            <tr>
                <td colspan="4">Este cliente todavía no tiene movimientos de puntos</td>
            </tr>
        `;
        return;
    }

    movimientos.forEach(movimiento => {
        const tipoTexto = String(movimiento.tipo_movimiento || "").trim().toLowerCase();
        const descripcionTexto = String(movimiento.descripcion || "").trim().toLowerCase();
        const puntos = Math.abs(Number(movimiento.puntos || 0));

        const esGanancia =
            tipoTexto === "ganancia" ||
            descripcionTexto.includes("ganados") ||
            descripcionTexto.includes("ganado") ||
            descripcionTexto.includes("puntos ganados");

        const esCanje =
            tipoTexto === "canje" ||
            descripcionTexto.includes("canjeados") ||
            descripcionTexto.includes("canjeado") ||
            descripcionTexto.includes("canje") ||
            descripcionTexto.includes("descuento");

        let clasePuntos = "";
        let signo = "";

        if (esGanancia) {
            totalGanados += puntos;
            clasePuntos = "estado-activo";
            signo = "+";
        } else if (esCanje) {
            totalCanjeados += puntos;
            clasePuntos = "estado-inactivo";
            signo = "-";
        } else {
            clasePuntos = "estado-activo";
            signo = "+";
            totalGanados += puntos;
        }

        const compraTexto = movimiento.id_compra ? `#${movimiento.id_compra}` : "-";

        tabla.innerHTML += `
            <tr>
                <td>${movimiento.fecha}</td>
                <td><span class="${clasePuntos}">${signo}${puntos}</span></td>
                <td>${compraTexto}</td>
                <td>${movimiento.descripcion}</td>
            </tr>
        `;
    });

    document.getElementById("total_puntos_ganados").textContent = totalGanados;
    document.getElementById("total_puntos_canjeados").textContent = totalCanjeados;
    document.getElementById("total_movimientos_puntos").textContent = movimientos.length;
}

function limpiarHistorialPuntos() {
    document.getElementById("telefono_puntos").value = "";
    limpiarDatosPuntos();
}

function limpiarDatosPuntos() {
    document.getElementById("cliente_puntos").value = "";

    document.getElementById("puntos_actuales_cliente").textContent = "0";
    document.getElementById("total_puntos_ganados").textContent = "0";
    document.getElementById("total_puntos_canjeados").textContent = "0";
    document.getElementById("total_movimientos_puntos").textContent = "0";

    document.getElementById("tablaHistorialPuntos").innerHTML = `
        <tr>
            <td colspan="4">Busca un cliente para ver su historial de puntos</td>
        </tr>
    `;
}