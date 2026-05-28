document.addEventListener("DOMContentLoaded", () => {
    const formProducto = document.getElementById("formProducto");
    const buscarProducto = document.getElementById("buscarProducto");

    if (formProducto) {
        formProducto.addEventListener("submit", guardarProducto);
    }

    if (buscarProducto) {
        buscarProducto.addEventListener("keyup", listarProductos);
    }
});

function guardarProducto(e) {
    e.preventDefault();

    const idProducto = document.getElementById("id_producto").value;
    const idCategoria = document.getElementById("id_categoria").value;
    const nomProducto = document.getElementById("nom_producto").value.trim();
    const precio = document.getElementById("precio").value.trim();
    const marca = document.getElementById("marca").value.trim();
    const stock = document.getElementById("stock").value.trim();

    if (!validarProducto(idCategoria, nomProducto, precio, marca, stock)) {
        return;
    }

    const datos = new FormData();
    datos.append("accion", "guardar");
    datos.append("id_producto", idProducto);
    datos.append("id_categoria", idCategoria);
    datos.append("nom_producto", nomProducto);
    datos.append("precio", precio);
    datos.append("marca", marca);
    datos.append("stock", stock);

    fetch("php/productos.php", {
        method: "POST",
        body: datos
    })
    .then(respuesta => respuesta.json())
    .then(data => {
        alert(data.mensaje);

        if (data.estado === "ok") {
            limpiarFormularioProducto();
            listarProductos();
        }
    })
    .catch(error => {
        console.error("Error:", error);
        alert("Error al guardar el producto");
    });
}

function validarProducto(idCategoria, nomProducto, precio, marca, stock) {
    const textoValido = /^[A-Za-zÁÉÍÓÚáéíóúÑñ0-9\s.,-]+$/;

    if (idCategoria === "" || nomProducto === "" || precio === "" || marca === "" || stock === "") {
        alert("Todos los campos son obligatorios");
        return false;
    }

    if (!textoValido.test(nomProducto)) {
        alert("El nombre del producto contiene caracteres no válidos");
        return false;
    }

    if (!textoValido.test(marca)) {
        alert("La marca contiene caracteres no válidos");
        return false;
    }

    if (nomProducto.length < 2) {
        alert("El nombre del producto debe tener al menos 2 caracteres");
        return false;
    }

    if (marca.length < 2) {
        alert("La marca debe tener al menos 2 caracteres");
        return false;
    }

    if (isNaN(precio) || Number(precio) <= 0) {
        alert("El precio debe ser mayor a 0");
        return false;
    }

    if (isNaN(stock) || Number(stock) < 0) {
        alert("El stock no puede ser negativo");
        return false;
    }

    if (!Number.isInteger(Number(stock))) {
        alert("El stock debe ser un número entero");
        return false;
    }

    return true;
}

function listarCategoriasProductos() {
    fetch("php/productos.php?accion=listar_categorias")
        .then(respuesta => respuesta.json())
        .then(data => {
            const select = document.getElementById("id_categoria");

            if (!select) {
                return;
            }

            select.innerHTML = `<option value="">Seleccione una categoría</option>`;

            if (data.estado !== "ok") {
                alert(data.mensaje);
                return;
            }

            if (data.datos.length === 0) {
                select.innerHTML += `<option value="">No hay categorías registradas</option>`;
                return;
            }

            data.datos.forEach(categoria => {
                select.innerHTML += `
                    <option value="${categoria.id_categoria}">
                        ${categoria.nom_categoria}
                    </option>
                `;
            });
        })
        .catch(error => {
            console.error("Error al cargar categorías:", error);
            alert("Error al cargar las categorías");
        });
}

function listarProductos() {
    const busqueda = document.getElementById("buscarProducto")?.value || "";

    fetch("php/productos.php?accion=listar&buscar=" + encodeURIComponent(busqueda))
        .then(respuesta => respuesta.json())
        .then(data => {
            const tabla = document.getElementById("tablaProductos");
            tabla.innerHTML = "";

            if (data.estado !== "ok") {
                tabla.innerHTML = `
                    <tr>
                        <td colspan="7">${data.mensaje}</td>
                    </tr>
                `;
                return;
            }

            if (data.datos.length === 0) {
                tabla.innerHTML = `
                    <tr>
                        <td colspan="7">No hay productos registrados</td>
                    </tr>
                `;
                return;
            }

            data.datos.forEach(producto => {
                const estadoClase = producto.estado === "Activo" ? "estado-activo" : "estado-inactivo";

                tabla.innerHTML += `
                    <tr>
                        <td>${producto.nom_producto}</td>
                        <td>${producto.nom_categoria}</td>
                        <td>$${Number(producto.precio).toFixed(2)}</td>
                        <td>${producto.marca}</td>
                        <td>${producto.stock}</td>
                        <td><span class="${estadoClase}">${producto.estado}</span></td>
                        <td>
                            <button class="btn-edit" onclick='editarProducto(${JSON.stringify(producto)})'>Editar</button>
                            ${
                                producto.estado === "Activo"
                                ? `<button class="btn-danger" onclick="desactivarProducto(${producto.id_producto})">Desactivar</button>`
                                : `<button class="btn-primary" onclick="activarProducto(${producto.id_producto})">Activar</button>`
                            }
                            <button class="btn-delete" onclick="eliminarProducto(${producto.id_producto})">Eliminar</button>
                        </td>
                    </tr>
                `;
            });
        })
        .catch(error => {
            console.error("Error:", error);
            alert("Error al listar productos");
        });
}

function editarProducto(producto) {
    document.getElementById("id_producto").value = producto.id_producto;
    document.getElementById("id_categoria").value = producto.id_categoria;
    document.getElementById("nom_producto").value = producto.nom_producto;
    document.getElementById("precio").value = producto.precio;
    document.getElementById("marca").value = producto.marca;
    document.getElementById("stock").value = producto.stock;

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

function desactivarProducto(idProducto) {
    if (!confirm("¿Seguro que quieres desactivar este producto?")) {
        return;
    }

    const datos = new FormData();
    datos.append("accion", "desactivar");
    datos.append("id_producto", idProducto);

    fetch("php/productos.php", {
        method: "POST",
        body: datos
    })
    .then(respuesta => respuesta.json())
    .then(data => {
        alert(data.mensaje);
        listarProductos();
    })
    .catch(error => {
        console.error("Error:", error);
        alert("Error al desactivar el producto");
    });
}

function activarProducto(idProducto) {
    if (!confirm("¿Seguro que quieres activar este producto?")) {
        return;
    }

    const datos = new FormData();
    datos.append("accion", "activar");
    datos.append("id_producto", idProducto);

    fetch("php/productos.php", {
        method: "POST",
        body: datos
    })
    .then(respuesta => respuesta.json())
    .then(data => {
        alert(data.mensaje);
        listarProductos();
    })
    .catch(error => {
        console.error("Error:", error);
        alert("Error al activar el producto");
    });
}

function eliminarProducto(idProducto) {
    if (!confirm("¿Seguro que quieres eliminar este producto definitivamente?")) {
        return;
    }

    const datos = new FormData();
    datos.append("accion", "eliminar");
    datos.append("id_producto", idProducto);

    fetch("php/productos.php", {
        method: "POST",
        body: datos
    })
    .then(respuesta => respuesta.json())
    .then(data => {
        alert(data.mensaje);

        if (data.estado === "ok") {
            listarProductos();
        }
    })
    .catch(error => {
        console.error("Error:", error);
        alert("Error al eliminar el producto");
    });
}

function limpiarFormularioProducto() {
    document.getElementById("id_producto").value = "";
    document.getElementById("id_categoria").value = "";
    document.getElementById("nom_producto").value = "";
    document.getElementById("precio").value = "";
    document.getElementById("marca").value = "";
    document.getElementById("stock").value = "";
}