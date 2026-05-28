<?php
header("Content-Type: application/json; charset=UTF-8");
include "conexion.php";

$accion = $_POST["accion"] ?? $_GET["accion"] ?? "";

if ($accion === "listar") {
    $buscar = $_GET["buscar"] ?? "";
    $busqueda = "%$buscar%";

    $sql = "SELECT id_categoria, nom_categoria, descripcion
            FROM categoria
            WHERE nom_categoria LIKE ?
            OR descripcion LIKE ?
            ORDER BY id_categoria DESC";

    $stmt = $conexion->prepare($sql);

    if (!$stmt) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Error en la consulta: " . $conexion->error
        ]);
        exit;
    }

    $stmt->bind_param("ss", $busqueda, $busqueda);
    $stmt->execute();

    $resultado = $stmt->get_result();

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

if ($accion === "guardar") {
    $id_categoria = $_POST["id_categoria"] ?? "";
    $nom_categoria = trim($_POST["nom_categoria"] ?? "");
    $descripcion = trim($_POST["descripcion"] ?? "");

    if ($nom_categoria === "" || $descripcion === "") {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Todos los campos son obligatorios"
        ]);
        exit;
    }

    if (strlen($nom_categoria) < 2) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "El nombre de la categoría debe tener al menos 2 caracteres"
        ]);
        exit;
    }

    if ($id_categoria === "") {
        $sql = "INSERT INTO categoria (nom_categoria, descripcion)
                VALUES (?, ?)";

        $stmt = $conexion->prepare($sql);

        if (!$stmt) {
            echo json_encode([
                "estado" => "error",
                "mensaje" => "Error al preparar INSERT: " . $conexion->error
            ]);
            exit;
        }

        $stmt->bind_param("ss", $nom_categoria, $descripcion);

        if ($stmt->execute()) {
            echo json_encode([
                "estado" => "ok",
                "mensaje" => "Categoría registrada correctamente"
            ]);
        } else {
            echo json_encode([
                "estado" => "error",
                "mensaje" => "No se pudo registrar la categoría"
            ]);
        }

        exit;
    } else {
        if (!is_numeric($id_categoria)) {
            echo json_encode([
                "estado" => "error",
                "mensaje" => "Categoría no válida"
            ]);
            exit;
        }

        $sql = "UPDATE categoria
                SET nom_categoria = ?, descripcion = ?
                WHERE id_categoria = ?";

        $stmt = $conexion->prepare($sql);

        if (!$stmt) {
            echo json_encode([
                "estado" => "error",
                "mensaje" => "Error al preparar UPDATE: " . $conexion->error
            ]);
            exit;
        }

        $stmt->bind_param("ssi", $nom_categoria, $descripcion, $id_categoria);

        if ($stmt->execute()) {
            echo json_encode([
                "estado" => "ok",
                "mensaje" => "Categoría actualizada correctamente"
            ]);
        } else {
            echo json_encode([
                "estado" => "error",
                "mensaje" => "No se pudo actualizar la categoría"
            ]);
        }

        exit;
    }
}

if ($accion === "eliminar") {
    $id_categoria = $_POST["id_categoria"] ?? "";

    if ($id_categoria === "" || !is_numeric($id_categoria)) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Categoría no válida"
        ]);
        exit;
    }

    $verificar = $conexion->prepare("SELECT id_producto FROM producto WHERE id_categoria = ? LIMIT 1");
    $verificar->bind_param("i", $id_categoria);
    $verificar->execute();
    $resultado = $verificar->get_result();

    if ($resultado->num_rows > 0) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "No se puede eliminar esta categoría porque tiene productos registrados. Primero cambia esos productos a otra categoría."
        ]);
        exit;
    }

    $sql = "DELETE FROM categoria WHERE id_categoria = ?";
    $stmt = $conexion->prepare($sql);
    $stmt->bind_param("i", $id_categoria);

    if ($stmt->execute()) {
        echo json_encode([
            "estado" => "ok",
            "mensaje" => "Categoría eliminada correctamente"
        ]);
    } else {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "No se pudo eliminar la categoría"
        ]);
    }

    exit;
}

echo json_encode([
    "estado" => "error",
    "mensaje" => "Acción no válida"
]);
?>