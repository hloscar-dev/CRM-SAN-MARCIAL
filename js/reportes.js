document.addEventListener("DOMContentLoaded", () => {
    if (document.getElementById("seccion-reportes")) {
        cargarReportes();
    }
});

function cargarReportes() {
    fetch("php/reportes.php?accion=general")
        .then(respuesta => respuesta.text())
        .then(texto => {
            console.log("Respuesta PHP reportes:", texto);

            let data;

            try {
                data = JSON.parse(texto);
            } catch (error) {
                console.error("PHP no devolvió JSON válido:", texto);
                alert("Error en PHP de reportes. Revisa la consola.");
                return;
            }

            if (data.estado !== "ok") {
                alert(data.mensaje);
                return;
            }

            mostrarResumenReportes(data.resumen);
            mostrarProductosMasVendidos(data.productos_mas_vendidos);
            mostrarClientesMasCompras(data.clientes_mas_compras);
        })
        .catch(error => {
            console.error("Error al cargar reportes:", error);
            alert("Error al cargar reportes");
        });
}

function mostrarResumenReportes(resumen) {
    document.getElementById("reporte_ventas_dia").textContent =
        "$" + Number(resumen.ventas_dia).toFixed(2);

    document.getElementById("reporte_total_ventas").textContent =
        resumen.total_ventas;

    document.getElementById("reporte_puntos_generados").textContent =
        resumen.puntos_generados;

    document.getElementById("reporte_canjes_realizados").textContent =
        resumen.canjes_realizados;
}

function mostrarProductosMasVendidos(productos) {
    const tabla = document.getElementById("tablaProductosMasVendidos");

    if (!tabla) {
        return;
    }

    tabla.innerHTML = "";

    if (!productos || productos.length === 0) {
        tabla.innerHTML = `
            <tr>
                <td colspan="3">No hay productos vendidos todavía</td>
            </tr>
        `;
        return;
    }

    productos.forEach(producto => {
        tabla.innerHTML += `
            <tr>
                <td>${producto.nom_producto}</td>
                <td>${producto.cantidad_vendida}</td>
                <td>$${Number(producto.total_vendido).toFixed(2)}</td>
            </tr>
        `;
    });
}

function mostrarClientesMasCompras(clientes) {
    const tabla = document.getElementById("tablaClientesMasCompras");

    if (!tabla) {
        return;
    }

    tabla.innerHTML = "";

    if (!clientes || clientes.length === 0) {
        tabla.innerHTML = `
            <tr>
                <td colspan="4">No hay clientes con compras todavía</td>
            </tr>
        `;
        return;
    }

    clientes.forEach(cliente => {
        tabla.innerHTML += `
            <tr>
                <td>${cliente.nombre} ${cliente.apellido}</td>
                <td>${cliente.num_telefono}</td>
                <td>${cliente.total_compras}</td>
                <td>${cliente.puntos_acumulados}</td>
            </tr>
        `;
    });
}