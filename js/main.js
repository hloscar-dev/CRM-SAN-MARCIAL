
const btnMenu = document.getElementById("btnMenu");
const sidebar = document.getElementById("sidebar");

btnMenu.addEventListener("click", () => {
    sidebar.classList.toggle("hide");
});

function mostrarSeccion(seccion) {
    document.querySelectorAll(".seccion").forEach(item => {
        item.classList.remove("activa");
    });

    const seccionActiva = document.getElementById("seccion-" + seccion);
    if (seccionActiva) {
        seccionActiva.classList.add("activa");
    }

    document.querySelectorAll(".menu-link").forEach(link => {
        link.classList.remove("active");
    });

    const linkActivo = document.querySelector(`.menu-link[onclick="mostrarSeccion('${seccion}')"]`);
    if (linkActivo) {
        linkActivo.classList.add("active");
    }

    if (seccion === "clientes") {
        listarClientes();
    }

    if (seccion === "productos") {
    listarCategoriasProductos();
    listarProductos();
}

    if (seccion === "categorias") {
        listarCategorias();
    }

    if (seccion === "ventas") {
        cargarProductosVenta();
    }
    
    if (seccion === "puntos") {
        limpiarHistorialPuntos();
    }

    if (seccion === "dashboard") {
        cargarDashboard();
    }

    document.addEventListener("DOMContentLoaded", () => {
    cargarDashboard();
});

    if (seccion === "reportes") {
        listarReportes();
    }

    if (seccion === "canjes") {
        listarCanjes();
    }
}