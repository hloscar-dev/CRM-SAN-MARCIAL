document.addEventListener("DOMContentLoaded", () => {
    const formCategoria = document.getElementById("formCategoria");
    const buscarCategoria = document.getElementById("buscarCategoria");

    if (formCategoria) {
        formCategoria.addEventListener("submit", guardarCategoria);
    }

    if (buscarCategoria) {
        buscarCategoria.addEventListener("keyup", listarCategorias);
    }
});

function guardarCategoria(e) {
    e.preventDefault();

    const idCategoria = document.getElementById("id_categoria_cat").value;
    const nomCategoria = document.getElementById("nom_categoria").value.trim();
    const descripcion = document.getElementById("descripcion_categoria").value.trim();

    if (!validarCategoria(nomCategoria, descripcion)) {
        return;
    }

    const datos = new FormData();
    datos.append("accion", "guardar");
    datos.append("id_categoria", idCategoria);
    datos.append("nom_categoria", nomCategoria);
    datos.append("descripcion", descripcion);

    fetch("php/categorias.php", {
        method: "POST",
        body: datos
    })
    .then(respuesta => respuesta.text())
    .then(texto => {
        console.log("Respuesta PHP categoría:", texto);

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
            limpiarFormularioCategoria();
            listarCategorias();

            if (typeof listarCategoriasProductos === "function") {
                listarCategoriasProductos();
            }
        }
    })
    .catch(error => {
        console.error("Error:", error);
        alert("Error al guardar la categoría");
    });
}

function validarCategoria(nomCategoria, descripcion) {
    const textoValido = /^[A-Za-zÁÉÍÓÚáéíóúÑñ0-9\s.,-]+$/;

    if (nomCategoria === "" || descripcion === "") {
        alert("Todos los campos son obligatorios");
        return false;
    }

    if (nomCategoria.length < 2) {
        alert("El nombre de la categoría debe tener al menos 2 caracteres");
        return false;
    }

    if (!textoValido.test(nomCategoria)) {
        alert("El nombre de la categoría contiene caracteres no válidos");
        return false;
    }

    if (!textoValido.test(descripcion)) {
        alert("La descripción contiene caracteres no válidos");
        return false;
    }

    return true;
}

function listarCategorias() {
    const busqueda = document.getElementById("buscarCategoria")?.value || "";

    fetch("php/categorias.php?accion=listar&buscar=" + encodeURIComponent(busqueda))
        .then(respuesta => respuesta.json())
        .then(data => {
            const tabla = document.getElementById("tablaCategorias");
            tabla.innerHTML = "";

            if (data.estado !== "ok") {
                tabla.innerHTML = `
                    <tr>
                        <td colspan="3">${data.mensaje}</td>
                    </tr>
                `;
                return;
            }

            if (data.datos.length === 0) {
                tabla.innerHTML = `
                    <tr>
                        <td colspan="3">No hay categorías registradas</td>
                    </tr>
                `;
                return;
            }

            data.datos.forEach(categoria => {
                tabla.innerHTML += `
                    <tr>
                        <td>${categoria.nom_categoria}</td>
                        <td>${categoria.descripcion}</td>
                        <td>
                            <button class="btn-edit" onclick='editarCategoria(${JSON.stringify(categoria)})'>Editar</button>
                            <button class="btn-delete" onclick="eliminarCategoria(${categoria.id_categoria})">Eliminar</button>
                        </td>
                    </tr>
                `;
            });
        })
        .catch(error => {
            console.error("Error:", error);
            alert("Error al listar categorías");
        });
}

function editarCategoria(categoria) {
    document.getElementById("id_categoria_cat").value = categoria.id_categoria;
    document.getElementById("nom_categoria").value = categoria.nom_categoria;
    document.getElementById("descripcion_categoria").value = categoria.descripcion;

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

function eliminarCategoria(idCategoria) {
    if (!confirm("¿Seguro que quieres eliminar esta categoría?")) {
        return;
    }

    const datos = new FormData();
    datos.append("accion", "eliminar");
    datos.append("id_categoria", idCategoria);

    fetch("php/categorias.php", {
        method: "POST",
        body: datos
    })
    .then(respuesta => respuesta.json())
    .then(data => {
        alert(data.mensaje);

        if (data.estado === "ok") {
            listarCategorias();

            if (typeof listarCategoriasProductos === "function") {
                listarCategoriasProductos();
            }
        }
    })
    .catch(error => {
        console.error("Error:", error);
        alert("Error al eliminar la categoría");
    });
}

function limpiarFormularioCategoria() {
    document.getElementById("id_categoria_cat").value = "";
    document.getElementById("nom_categoria").value = "";
    document.getElementById("descripcion_categoria").value = "";
}