<?php
header("Content-Type: application/json; charset=UTF-8");
include "conexion.php";

$accion = $_POST["accion"] ?? $_GET["accion"] ?? "";

if ($accion === "listar_categorias") {
    $sql = "SELECT id_categoria, nom_categoria, descripcion
            FROM categoria
            ORDER BY nom_categoria ASC";

    $resultado = $conexion->query($sql);

    if (!$resultado) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Error al consultar categorías: " . $conexion->error
        ]);
        exit;
    }

    $categorias = [];

    while ($fila = $resultado->fetch_assoc()) {
        $categorias[] = $fila;
    }

    echo json_encode([
        "estado" => "ok",
        "datos" => $categorias
    ]);
    exit;
}

if ($accion === "listar") {
    $buscar = $_GET["buscar"] ?? "";
    $busqueda = "%$buscar%";

    $sql = "SELECT 
                p.id_producto,
                p.id_categoria,
                p.nom_producto,
                p.precio,
                p.marca,
                p.stock,
                p.estado,
                c.nom_categoria
            FROM producto p
            INNER JOIN categoria c ON p.id_categoria = c.id_categoria
            WHERE p.nom_producto LIKE ?
            OR p.marca LIKE ?
            OR c.nom_categoria LIKE ?
            ORDER BY p.id_producto DESC";

    $stmt = $conexion->prepare($sql);

    if (!$stmt) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Error en la consulta de productos: " . $conexion->error
        ]);
        exit;
    }

    $stmt->bind_param("sss", $busqueda, $busqueda, $busqueda);
    $stmt->execute();

    $resultado = $stmt->get_result();

    $productos = [];

    while ($fila = $resultado->fetch_assoc()) {
        $productos[] = $fila;
    }

    echo json_encode([
        "estado" => "ok",
        "datos" => $productos
    ]);
    exit;
}

if ($accion === "guardar") {
    $id_producto = $_POST["id_producto"] ?? "";
    $id_categoria = $_POST["id_categoria"] ?? "";
    $nom_producto = trim($_POST["nom_producto"] ?? "");
    $precio = $_POST["precio"] ?? "";
    $marca = trim($_POST["marca"] ?? "");
    $stock = $_POST["stock"] ?? "";

    if ($id_categoria === "" || $nom_producto === "" || $precio === "" || $marca === "" || $stock === "") {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Todos los campos son obligatorios"
        ]);
        exit;
    }

    if (!is_numeric($id_categoria)) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "La categoría seleccionada no es válida"
        ]);
        exit;
    }

    if (strlen($nom_producto) < 2) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "El nombre del producto debe tener al menos 2 caracteres"
        ]);
        exit;
    }

    if (strlen($marca) < 2) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "La marca debe tener al menos 2 caracteres"
        ]);
        exit;
    }

    if (!is_numeric($precio) || $precio <= 0) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "El precio debe ser mayor a 0"
        ]);
        exit;
    }

    if (!is_numeric($stock) || $stock < 0 || intval($stock) != $stock) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "El stock debe ser un número entero y no puede ser negativo"
        ]);
        exit;
    }

    $verificarCategoria = $conexion->prepare("SELECT id_categoria FROM categoria WHERE id_categoria = ?");
    $verificarCategoria->bind_param("i", $id_categoria);
    $verificarCategoria->execute();
    $resultadoCategoria = $verificarCategoria->get_result();

    if ($resultadoCategoria->num_rows === 0) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "La categoría seleccionada no existe"
        ]);
        exit;
    }

    if ($id_producto === "") {
        $sql = "INSERT INTO producto 
                (id_categoria, nom_producto, precio, marca, stock, estado)
                VALUES (?, ?, ?, ?, ?, 'Activo')";

        $stmt = $conexion->prepare($sql);
        $stmt->bind_param("isdsi", $id_categoria, $nom_producto, $precio, $marca, $stock);

        if ($stmt->execute()) {
            echo json_encode([
                "estado" => "ok",
                "mensaje" => "Producto registrado correctamente"
            ]);
        } else {
            echo json_encode([
                "estado" => "error",
                "mensaje" => "No se pudo registrar el producto: " . $conexion->error
            ]);
        }

        exit;
    } else {
        $sql = "UPDATE producto 
                SET id_categoria = ?, 
                    nom_producto = ?, 
                    precio = ?, 
                    marca = ?, 
                    stock = ?
                WHERE id_producto = ?";

        $stmt = $conexion->prepare($sql);
        $stmt->bind_param("isdsii", $id_categoria, $nom_producto, $precio, $marca, $stock, $id_producto);

        if ($stmt->execute()) {
            echo json_encode([
                "estado" => "ok",
                "mensaje" => "Producto actualizado correctamente"
            ]);
        } else {
            echo json_encode([
                "estado" => "error",
                "mensaje" => "No se pudo actualizar el producto: " . $conexion->error
            ]);
        }

        exit;
    }
}

if ($accion === "desactivar") {
    $id_producto = $_POST["id_producto"] ?? "";

    $sql = "UPDATE producto SET estado = 'Inactivo' WHERE id_producto = ?";
    $stmt = $conexion->prepare($sql);
    $stmt->bind_param("i", $id_producto);

    if ($stmt->execute()) {
        echo json_encode([
            "estado" => "ok",
            "mensaje" => "Producto desactivado correctamente"
        ]);
    } else {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "No se pudo desactivar el producto"
        ]);
    }

    exit;
}

if ($accion === "activar") {
    $id_producto = $_POST["id_producto"] ?? "";

    $sql = "UPDATE producto SET estado = 'Activo' WHERE id_producto = ?";
    $stmt = $conexion->prepare($sql);
    $stmt->bind_param("i", $id_producto);

    if ($stmt->execute()) {
        echo json_encode([
            "estado" => "ok",
            "mensaje" => "Producto activado correctamente"
        ]);
    } else {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "No se pudo activar el producto"
        ]);
    }

    exit;
}

if ($accion === "eliminar") {
    $id_producto = $_POST["id_producto"] ?? "";

    $sql = "DELETE FROM producto WHERE id_producto = ?";
    $stmt = $conexion->prepare($sql);
    $stmt->bind_param("i", $id_producto);

    if ($stmt->execute()) {
        echo json_encode([
            "estado" => "ok",
            "mensaje" => "Producto eliminado correctamente"
        ]);
    } else {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "No se pudo eliminar el producto. Puede que tenga ventas relacionadas."
        ]);
    }

    exit;
}

echo json_encode([
    "estado" => "error",
    "mensaje" => "Acción no válida"
]);
?>