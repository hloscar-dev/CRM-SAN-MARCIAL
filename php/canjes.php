<?php
header("Content-Type: application/json; charset=UTF-8");
include "conexion.php";

$accion = $_POST["accion"] ?? $_GET["accion"] ?? "";

if ($accion === "listar") {
    $buscar = trim($_GET["buscar"] ?? "");
    $busqueda = "%$buscar%";

    $sqlCanjes = "SELECT
                    co.id_compra,
                    co.id_cliente,
                    co.fecha_compra,
                    co.puntos_canjeados,
                    co.descuento_puntos,
                    co.total_final,
                    c.nombre,
                    c.apellido,
                    c.num_telefono
                    FROM compra co
                    INNER JOIN cliente c ON co.id_cliente = c.id_cliente
                    WHERE co.puntos_canjeados > 0
                    AND (
                        c.nombre LIKE ?
                        OR c.apellido LIKE ?
                        OR c.num_telefono LIKE ?
                        OR co.id_compra LIKE ?
                    )
                    ORDER BY co.fecha_compra DESC, co.id_compra DESC";

    $stmtCanjes = $conexion->prepare($sqlCanjes);

    if (!$stmtCanjes) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Error al preparar consulta de canjes: " . $conexion->error
        ]);
        exit;
    }

    $stmtCanjes->bind_param("ssss", $busqueda, $busqueda, $busqueda, $busqueda);
    $stmtCanjes->execute();

    $resultadoCanjes = $stmtCanjes->get_result();

    $canjes = [];

    while ($fila = $resultadoCanjes->fetch_assoc()) {
        $canjes[] = [
            "id_compra" => intval($fila["id_compra"]),
            "id_cliente" => intval($fila["id_cliente"]),
            "fecha_compra" => $fila["fecha_compra"],
            "puntos_canjeados" => intval($fila["puntos_canjeados"]),
            "descuento_puntos" => floatval($fila["descuento_puntos"]),
            "total_final" => floatval($fila["total_final"]),
            "nombre" => $fila["nombre"],
            "apellido" => $fila["apellido"],
            "num_telefono" => $fila["num_telefono"]
        ];
    }

    $sqlResumen = "SELECT
                    COUNT(id_compra) AS total_canjes,
                    COALESCE(SUM(puntos_canjeados), 0) AS total_puntos_usados,
                    COALESCE(SUM(descuento_puntos), 0) AS total_descuento,
                    SUM(CASE 
                        WHEN DATE(fecha_compra) = CURDATE() THEN 1 
                        ELSE 0 
                    END) AS canjes_hoy
                    FROM compra
                    WHERE puntos_canjeados > 0";

    $resultadoResumen = $conexion->query($sqlResumen);

    if (!$resultadoResumen) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Error al consultar resumen de canjes: " . $conexion->error
        ]);
        exit;
    }

    $resumenBD = $resultadoResumen->fetch_assoc();

    $resumen = [
        "total_canjes" => intval($resumenBD["total_canjes"]),
        "total_puntos_usados" => intval($resumenBD["total_puntos_usados"]),
        "total_descuento" => floatval($resumenBD["total_descuento"]),
        "canjes_hoy" => intval($resumenBD["canjes_hoy"])
    ];

    echo json_encode([
        "estado" => "ok",
        "resumen" => $resumen,
        "canjes" => $canjes
    ]);
    exit;
}

echo json_encode([
    "estado" => "error",
    "mensaje" => "Acción no válida"
]);
?>