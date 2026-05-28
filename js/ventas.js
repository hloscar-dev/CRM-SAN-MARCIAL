let productosVenta = [];
let carritoVenta = [];
let productoSeleccionadoVenta = null;

let puntosDisponiblesCliente = 0;
let puntosCanjeadosVenta = 0;
let descuentoPuntosVenta = 0;

let puntosSugeridosVenta = 0;
let descuentoSugeridoVenta = 0;

const IVA_PORCENTAJE = 0.16;
const PUNTOS_POR_BLOQUE = 50;
const DESCUENTO_POR_BLOQUE = 5;
const LIMITE_DESCUENTO_PUNTOS = 0.50;

document.addEventListener("DOMContentLoaded", () => {
    const telefonoVenta = document.getElementById("telefono_venta");
    const buscarProductoVenta = document.getElementById("buscar_producto_venta");

    if (telefonoVenta) {
        telefonoVenta.addEventListener("input", () => {
            telefonoVenta.value = telefonoVenta.value.replace(/\D/g, "").slice(0, 10);
        });
    }

    if (buscarProductoVenta) {
        buscarProductoVenta.addEventListener("input", buscarProductoVentaTexto);
    }
});

function buscarClienteVenta() {
    const telefono = document.getElementById("telefono_venta").value.trim();

    if (telefono === "") {
        alert("Ingresa el teléfono del cliente");
        return;
    }

    if (!/^[0-9]{10}$/.test(telefono)) {
        alert("El teléfono debe tener exactamente 10 dígitos");
        return;
    }

    fetch("php/compras.php?accion=buscar_cliente&telefono=" + encodeURIComponent(telefono))
        .then(respuesta => respuesta.json())
        .then(data => {
            if (data.estado !== "ok") {
                alert(data.mensaje);

                document.getElementById("id_cliente_venta").value = "";
                document.getElementById("nombre_cliente_venta").value = "";

                puntosDisponiblesCliente = 0;
                puntosCanjeadosVenta = 0;
                descuentoPuntosVenta = 0;
                puntosSugeridosVenta = 0;
                descuentoSugeridoVenta = 0;

                calcularTotalesVenta();
                return;
            }

            puntosDisponiblesCliente = Number(data.cliente.puntos_acumulados);

            document.getElementById("id_cliente_venta").value = data.cliente.id_cliente;
            document.getElementById("nombre_cliente_venta").value =
                data.cliente.nombre + " " + data.cliente.apellido + " | Puntos: " + puntosDisponiblesCliente;

            puntosCanjeadosVenta = 0;
            descuentoPuntosVenta = 0;

            calcularTotalesVenta();
        })
        .catch(error => {
            console.error("Error:", error);
            alert("Error al buscar cliente");
        });
}

function cargarProductosVenta() {
    fetch("php/compras.php?accion=listar_productos")
        .then(respuesta => respuesta.text())
        .then(texto => {
            console.log("Respuesta productos venta:", texto);

            let data;

            try {
                data = JSON.parse(texto);
            } catch (error) {
                console.error("PHP no devolvió JSON válido:", texto);
                alert("Error al cargar productos. Revisa la consola.");
                return;
            }

            if (data.estado !== "ok") {
                alert(data.mensaje);
                return;
            }

            productosVenta = data.datos;
            console.log("Productos cargados:", productosVenta);
        })
        .catch(error => {
            console.error("Error:", error);
            alert("Error al cargar productos");
        });
}

function buscarProductoVentaTexto() {
    const input = document.getElementById("buscar_producto_venta");
    const contenedor = document.getElementById("resultados_productos_venta");
    const inputOculto = document.getElementById("producto_venta");

    if (!input || !contenedor || !inputOculto) {
        console.error("Faltan elementos del buscador de productos.");
        return;
    }

    const texto = input.value.trim().toLowerCase();

    productoSeleccionadoVenta = null;
    inputOculto.value = "";

    if (texto === "") {
        contenedor.style.display = "none";
        contenedor.innerHTML = "";
        return;
    }

    if (productosVenta.length === 0) {
        contenedor.style.display = "block";
        contenedor.innerHTML = `
            <div class="resultado-producto">
                No hay productos cargados. Entra nuevamente a Compras.
            </div>
        `;
        return;
    }

    const resultados = productosVenta.filter(producto => {
        const id = String(producto.id_producto);
        const nombre = String(producto.nom_producto).toLowerCase();

        return id.includes(texto) || nombre.includes(texto);
    });

    contenedor.innerHTML = "";

    if (resultados.length === 0) {
        contenedor.style.display = "block";
        contenedor.innerHTML = `
            <div class="resultado-producto">
                No se encontraron productos
            </div>
        `;
        return;
    }

    resultados.forEach(producto => {
        contenedor.innerHTML += `
            <div class="resultado-producto" onclick="seleccionarProductoVenta(${producto.id_producto})">
                <strong>ID: ${producto.id_producto}</strong> | ${producto.nom_producto}
            </div>
        `;
    });

    contenedor.style.display = "block";
}

function seleccionarProductoVenta(idProducto) {
    const producto = productosVenta.find(p => p.id_producto == idProducto);

    if (!producto) {
        alert("Producto no encontrado");
        return;
    }

    if (producto.estado !== "Activo") {
        alert("Este producto está inactivo");
        return;
    }

    if (Number(producto.stock) <= 0) {
        alert("Este producto no tiene stock disponible");
        return;
    }

    productoSeleccionadoVenta = producto;

    document.getElementById("producto_venta").value = producto.id_producto;
    document.getElementById("buscar_producto_venta").value = producto.nom_producto;

    const contenedor = document.getElementById("resultados_productos_venta");
    contenedor.style.display = "none";
    contenedor.innerHTML = "";
}

function agregarProductoVenta() {
    const idProducto = document.getElementById("producto_venta").value;
    const cantidad = document.getElementById("cantidad_venta").value.trim();

    if (idProducto === "" || productoSeleccionadoVenta === null) {
        alert("Selecciona un producto de la lista de resultados");
        return;
    }

    if (cantidad === "") {
        alert("Ingresa la cantidad");
        return;
    }

    if (isNaN(cantidad) || Number(cantidad) <= 0) {
        alert("La cantidad debe ser mayor a 0");
        return;
    }

    if (!Number.isInteger(Number(cantidad))) {
        alert("La cantidad debe ser un número entero");
        return;
    }

    const producto = productoSeleccionadoVenta;
    const cantidadNumero = Number(cantidad);

    if (cantidadNumero > Number(producto.stock)) {
        alert("No hay suficiente stock disponible");
        return;
    }

    const productoExistente = carritoVenta.find(item => item.id_producto == idProducto);

    if (productoExistente) {
        const nuevaCantidad = productoExistente.cantidad + cantidadNumero;

        if (nuevaCantidad > Number(producto.stock)) {
            alert("No puedes agregar más unidades que el stock disponible");
            return;
        }

        productoExistente.cantidad = nuevaCantidad;
        productoExistente.subtotal = productoExistente.cantidad * productoExistente.precio_unitario;
    } else {
        carritoVenta.push({
            id_producto: producto.id_producto,
            nom_producto: producto.nom_producto,
            precio_unitario: Number(producto.precio),
            stock: Number(producto.stock),
            cantidad: cantidadNumero,
            subtotal: cantidadNumero * Number(producto.precio)
        });
    }

    document.getElementById("producto_venta").value = "";
    document.getElementById("buscar_producto_venta").value = "";
    document.getElementById("cantidad_venta").value = "";

    productoSeleccionadoVenta = null;

    // Si se cambia la venta, se quita el descuento aplicado
    // y se recalcula la sugerencia automáticamente.
    puntosCanjeadosVenta = 0;
    descuentoPuntosVenta = 0;

    mostrarDetalleVenta();
}

function mostrarDetalleVenta() {
    const tabla = document.getElementById("tablaDetalleVenta");
    tabla.innerHTML = "";

    if (carritoVenta.length === 0) {
        tabla.innerHTML = `
            <tr>
                <td colspan="5">No hay productos agregados</td>
            </tr>
        `;
        calcularTotalesVenta();
        return;
    }

    carritoVenta.forEach((item, index) => {
        tabla.innerHTML += `
            <tr>
                <td>${item.nom_producto}</td>
                <td>$${item.precio_unitario.toFixed(2)}</td>
                <td>${item.cantidad}</td>
                <td>$${item.subtotal.toFixed(2)}</td>
                <td>
                    <button class="btn-delete" onclick="quitarProductoVenta(${index})">Quitar</button>
                </td>
            </tr>
        `;
    });

    calcularTotalesVenta();
}

function quitarProductoVenta(index) {
    carritoVenta.splice(index, 1);

    puntosCanjeadosVenta = 0;
    descuentoPuntosVenta = 0;

    mostrarDetalleVenta();
}

function calcularTotalesBase() {
    const subtotal = carritoVenta.reduce((acum, item) => acum + item.subtotal, 0);
    const iva = subtotal * IVA_PORCENTAJE;
    const total = subtotal + iva;

    return {
        subtotal,
        iva,
        total
    };
}

function calcularDescuentoSugerido(total) {
    if (puntosDisponiblesCliente < PUNTOS_POR_BLOQUE || total <= 0) {
        return {
            puntos: 0,
            descuento: 0,
            totalConDescuento: total
        };
    }

    const limiteDescuento = total * LIMITE_DESCUENTO_PUNTOS;

    const bloquesDisponibles = Math.floor(puntosDisponiblesCliente / PUNTOS_POR_BLOQUE);
    const descuentoMaximoPorPuntos = bloquesDisponibles * DESCUENTO_POR_BLOQUE;

    const descuentoAplicable = Math.min(descuentoMaximoPorPuntos, limiteDescuento);

    const bloquesUsados = Math.floor(descuentoAplicable / DESCUENTO_POR_BLOQUE);
    const puntosUsados = bloquesUsados * PUNTOS_POR_BLOQUE;
    const descuentoFinal = bloquesUsados * DESCUENTO_POR_BLOQUE;

    return {
        puntos: puntosUsados,
        descuento: descuentoFinal,
        totalConDescuento: total - descuentoFinal
    };
}

function aplicarPuntosVenta() {
    const idCliente = document.getElementById("id_cliente_venta").value;

    if (idCliente === "") {
        alert("Primero busca y selecciona un cliente");
        return;
    }

    if (carritoVenta.length === 0) {
        alert("Primero agrega productos a la venta");
        return;
    }

    const totales = calcularTotalesBase();
    const sugerencia = calcularDescuentoSugerido(totales.total);

    if (sugerencia.puntos <= 0 || sugerencia.descuento <= 0) {
        alert("El cliente no tiene puntos suficientes para aplicar descuento en esta compra");
        return;
    }

    const confirmar = confirm(
        "El cliente puede usar " + sugerencia.puntos +
        " puntos para obtener $" + sugerencia.descuento.toFixed(2) +
        " de descuento.\n\n" +
        "Total normal: $" + totales.total.toFixed(2) + "\n" +
        "Total con puntos: $" + sugerencia.totalConDescuento.toFixed(2) + "\n\n" +
        "¿Desea aplicar sus puntos?"
    );

    if (!confirmar) {
        return;
    }

    puntosCanjeadosVenta = sugerencia.puntos;
    descuentoPuntosVenta = sugerencia.descuento;

    calcularTotalesVenta();

    alert("Puntos aplicados correctamente.");
}

function quitarPuntosVenta() {
    puntosCanjeadosVenta = 0;
    descuentoPuntosVenta = 0;

    calcularTotalesVenta();
}

function calcularTotalesVenta() {
    const totales = calcularTotalesBase();

    const sugerencia = calcularDescuentoSugerido(totales.total);

    puntosSugeridosVenta = sugerencia.puntos;
    descuentoSugeridoVenta = sugerencia.descuento;

    let totalFinal = totales.total - descuentoPuntosVenta;

    if (totalFinal < 0) {
        totalFinal = 0;
    }

    let puntosGanados = 0;

    if (totalFinal >= 50) {
        puntosGanados = Math.floor(totalFinal / 50) * 10;
    }

    document.getElementById("subtotal_venta").textContent = totales.subtotal.toFixed(2);
    document.getElementById("iva_venta").textContent = totales.iva.toFixed(2);
    document.getElementById("total_venta").textContent = totales.total.toFixed(2);

    document.getElementById("puntos_disponibles_venta").textContent = puntosDisponiblesCliente;

    document.getElementById("descuento_sugerido_venta").textContent = descuentoSugeridoVenta.toFixed(2);
    document.getElementById("total_con_puntos_sugerido").textContent = sugerencia.totalConDescuento.toFixed(2);
    document.getElementById("puntos_sugeridos_venta").textContent = puntosSugeridosVenta;

    document.getElementById("puntos_canjeados_venta").textContent = puntosCanjeadosVenta;
    document.getElementById("descuento_puntos_venta").textContent = descuentoPuntosVenta.toFixed(2);

    document.getElementById("total_final_venta").textContent = totalFinal.toFixed(2);
    document.getElementById("puntos_ganados_venta").textContent = puntosGanados;
}

function registrarVenta() {
    const idCliente = document.getElementById("id_cliente_venta").value;
    const metodoPago = document.getElementById("metodo_pago").value;

    if (idCliente === "") {
        alert("Primero busca y selecciona un cliente");
        return;
    }

    if (carritoVenta.length === 0) {
        alert("Agrega al menos un producto a la venta");
        return;
    }

    if (metodoPago === "") {
        alert("Selecciona un método de pago");
        return;
    }

    if (!confirm("¿Seguro que deseas registrar esta compra?")) {
        return;
    }

    const totales = calcularTotalesBase();
    const totalFinal = Math.max(totales.total - descuentoPuntosVenta, 0);
    const puntosGanados = totalFinal >= 50 ? Math.floor(totalFinal / 50) * 10 : 0;

    const datos = new FormData();
    datos.append("accion", "registrar_venta");
    datos.append("id_cliente", idCliente);
    datos.append("subtotal", totales.subtotal.toFixed(2));
    datos.append("iva", totales.iva.toFixed(2));
    datos.append("total", totales.total.toFixed(2));
    datos.append("puntos_ganados", puntosGanados);
    datos.append("puntos_canjeados", puntosCanjeadosVenta);
    datos.append("descuento_puntos", descuentoPuntosVenta.toFixed(2));
    datos.append("total_final", totalFinal.toFixed(2));
    datos.append("metodo_pago", metodoPago);
    datos.append("productos", JSON.stringify(carritoVenta));

    fetch("php/compras.php", {
        method: "POST",
        body: datos
    })
    .then(respuesta => respuesta.text())
    .then(texto => {
        console.log("Respuesta PHP venta:", texto);

        let data;

        try {
            data = JSON.parse(texto);
        } catch (error) {
            console.error("PHP no devolvió JSON válido:", texto);
            alert("Error en PHP. Revisa la consola.");
            return;
        }

        alert(data.mensaje);

        if (data.estado === "ok") {
            limpiarVenta();
            cargarProductosVenta();
        }
    })
    .catch(error => {
        console.error("Error:", error);
        alert("Error al registrar la venta");
    });
}

function limpiarVenta() {
    document.getElementById("id_cliente_venta").value = "";
    document.getElementById("telefono_venta").value = "";
    document.getElementById("nombre_cliente_venta").value = "";
    document.getElementById("producto_venta").value = "";
    document.getElementById("buscar_producto_venta").value = "";
    document.getElementById("cantidad_venta").value = "";
    document.getElementById("metodo_pago").value = "Efectivo";

    document.getElementById("resultados_productos_venta").innerHTML = "";
    document.getElementById("resultados_productos_venta").style.display = "none";

    puntosDisponiblesCliente = 0;
    puntosCanjeadosVenta = 0;
    descuentoPuntosVenta = 0;
    puntosSugeridosVenta = 0;
    descuentoSugeridoVenta = 0;

    productoSeleccionadoVenta = null;
    carritoVenta = [];

    mostrarDetalleVenta();
}