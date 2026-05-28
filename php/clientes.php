<?php
header("Content-Type: application/json; charset=UTF-8");
include "conexion.php";

$accion = $_POST["accion"] ?? $_GET["accion"] ?? "";

if ($accion === "listar") {
    $buscar = $_GET["buscar"] ?? "";

    $sql = "SELECT * FROM cliente 
            WHERE nombre LIKE ? 
            OR apellido LIKE ? 
            OR num_telefono LIKE ?
            ORDER BY id_cliente DESC";

    $busqueda = "%$buscar%";

    $stmt = $conexion->prepare($sql);
    $stmt->bind_param("sss", $busqueda, $busqueda, $busqueda);
    $stmt->execute();

    $resultado = $stmt->get_result();

    $clientes = [];

    while ($fila = $resultado->fetch_assoc()) {
        $clientes[] = $fila;
    }

    echo json_encode($clientes);
    exit;
}

if ($accion === "guardar") {
    $id_cliente = $_POST["id_cliente"] ?? "";
    $nombre = trim($_POST["nombre"] ?? "");
    $apellido = trim($_POST["apellido"] ?? "");
    $num_telefono = trim($_POST["num_telefono"] ?? "");

    if ($nombre === "" || $apellido === "" || $num_telefono === "") {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Todos los campos son obligatorios"
        ]);
        exit;
    }

    if (!preg_match("/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/u", $nombre)) {
    echo json_encode([
        "estado" => "error",
        "mensaje" => "El nombre solo debe contener letras y espacios"
    ]);
    exit;
}

if (!preg_match("/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/u", $apellido)) {
    echo json_encode([
        "estado" => "error",
        "mensaje" => "El apellido solo debe contener letras y espacios"
    ]);
    exit;
}

if (!preg_match("/^[0-9]+$/", $num_telefono)) {
    echo json_encode([
        "estado" => "error",
        "mensaje" => "El teléfono solo debe contener números"
    ]);
    exit;
}

if (strlen($num_telefono) !== 10) {
    echo json_encode([
        "estado" => "error",
        "mensaje" => "El teléfono debe tener exactamente 10 dígitos"
    ]);
    exit;
}

    if ($id_cliente === "") {
        $sql = "INSERT INTO cliente (nombre, apellido, num_telefono, puntos_acumulados, estado)
                VALUES (?, ?, ?, 0, 'Activo')";

        $stmt = $conexion->prepare($sql);
        $stmt->bind_param("sss", $nombre, $apellido, $num_telefono);

        if ($stmt->execute()) {
            echo json_encode([
                "estado" => "ok",
                "mensaje" => "Cliente registrado correctamente"
            ]);
        } else {
            echo json_encode([
                "estado" => "error",
                "mensaje" => "No se pudo registrar. Verifica si el teléfono ya existe."
            ]);
        }

        exit;
    } else {
        $sql = "UPDATE cliente 
                SET nombre = ?, apellido = ?, num_telefono = ?
                WHERE id_cliente = ?";

        $stmt = $conexion->prepare($sql);
        $stmt->bind_param("sssi", $nombre, $apellido, $num_telefono, $id_cliente);

        if ($stmt->execute()) {
            echo json_encode([
                "estado" => "ok",
                "mensaje" => "Cliente actualizado correctamente"
            ]);
        } else {
            echo json_encode([
                "estado" => "error",
                "mensaje" => "No se pudo actualizar el cliente"
            ]);
        }

        exit;
    }
}

if ($accion === "desactivar") {
    $id_cliente = $_POST["id_cliente"] ?? "";

    $sql = "UPDATE cliente SET estado = 'Inactivo' WHERE id_cliente = ?";
    $stmt = $conexion->prepare($sql);
    $stmt->bind_param("i", $id_cliente);

    if ($stmt->execute()) {
        echo json_encode([
            "estado" => "ok",
            "mensaje" => "Cliente desactivado correctamente"
        ]);
    } else {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "No se pudo desactivar el cliente"
        ]);
    }

    exit;
}

if ($accion === "activar") {
    $id_cliente = $_POST["id_cliente"] ?? "";

    $sql = "UPDATE cliente SET estado = 'Activo' WHERE id_cliente = ?";
    $stmt = $conexion->prepare($sql);
    $stmt->bind_param("i", $id_cliente);

    if ($stmt->execute()) {
        echo json_encode([
            "estado" => "ok",
            "mensaje" => "Cliente activado correctamente"
        ]);
    } else {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "No se pudo activar el cliente"
        ]);
    }

    exit;
}

if ($accion === "eliminar") {
    $id_cliente = $_POST["id_cliente"] ?? "";

    $sql = "DELETE FROM cliente WHERE id_cliente = ?";
    $stmt = $conexion->prepare($sql);
    $stmt->bind_param("i", $id_cliente);

    if ($stmt->execute()) {
        echo json_encode([
            "estado" => "ok",
            "mensaje" => "Cliente eliminado correctamente"
        ]);
    } else {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "No se pudo eliminar el cliente. Puede que tenga compras registradas."
        ]);
    }

    exit;
}

echo json_encode([
    "estado" => "error",
    "mensaje" => "Acción no válida"
]);
?>