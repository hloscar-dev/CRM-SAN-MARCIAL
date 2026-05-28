<?php
header("Content-Type: application/json; charset=UTF-8");
include "conexion.php";

$accion = $_POST["accion"] ?? $_GET["accion"] ?? "";

if ($accion === "historial") {
    $telefono = $_GET["telefono"] ?? "";

    if ($telefono === "" || !preg_match("/^[0-9]{10}$/", $telefono)) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Teléfono no válido"
        ]);
        exit;
    }

    $sqlCliente = "SELECT 
                    id_cliente,
                    nombre,
                    apellido,
                    num_telefono,
                    puntos_acumulados,
                    estado
                    FROM cliente
                    WHERE num_telefono = ?
                    LIMIT 1";

    $stmtCliente = $conexion->prepare($sqlCliente);

    if (!$stmtCliente) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Error al preparar búsqueda de cliente: " . $conexion->error
        ]);
        exit;
    }

    $stmtCliente->bind_param("s", $telefono);
    $stmtCliente->execute();

    $resultadoCliente = $stmtCliente->get_result();

    if ($resultadoCliente->num_rows === 0) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Cliente no encontrado"
        ]);
        exit;
    }

    $cliente = $resultadoCliente->fetch_assoc();

    $id_cliente = intval($cliente["id_cliente"]);

    $sqlResumen = "SELECT
                COALESCE(SUM(CASE 
                    WHEN LOWER(TRIM(tipo_movimiento)) = 'ganancia' 
                    THEN ABS(puntos) 
                    ELSE 0 
                END), 0) AS total_ganados,
                
                COALESCE(SUM(CASE 
                    WHEN LOWER(TRIM(tipo_movimiento)) = 'canje' 
                    THEN ABS(puntos) 
                    ELSE 0 
                END), 0) AS total_canjeados,
                
                COUNT(id_movimiento) AS total_movimientos
                FROM movimiento_puntos
                WHERE id_cliente = ?";

    $stmtResumen = $conexion->prepare($sqlResumen);

    if (!$stmtResumen) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Error al preparar resumen de puntos: " . $conexion->error
        ]);
        exit;
    }

    $stmtResumen->bind_param("i", $id_cliente);
    $stmtResumen->execute();

    $resultadoResumen = $stmtResumen->get_result();
    $resumen = $resultadoResumen->fetch_assoc();

    $sqlMovimientos = "SELECT
                        id_movimiento,
                        id_cliente,
                        id_compra,
                        TRIM(tipo_movimiento) AS tipo_movimiento,
                        puntos,
                        fecha,
                        descripcion
                        FROM movimiento_puntos
                        WHERE id_cliente = ?
                        ORDER BY fecha DESC, id_movimiento DESC";

    $stmtMovimientos = $conexion->prepare($sqlMovimientos);

    if (!$stmtMovimientos) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Error al preparar historial de puntos: " . $conexion->error
        ]);
        exit;
    }

    $stmtMovimientos->bind_param("i", $id_cliente);
    $stmtMovimientos->execute();

    $resultadoMovimientos = $stmtMovimientos->get_result();

    $movimientos = [];

    while ($fila = $resultadoMovimientos->fetch_assoc()) {
        $movimientos[] = $fila;
    }

    echo json_encode([
        "estado" => "ok",
        "cliente" => $cliente,
        "resumen" => [
            "total_ganados" => intval($resumen["total_ganados"]),
            "total_canjeados" => intval($resumen["total_canjeados"]),
            "total_movimientos" => intval($resumen["total_movimientos"])
        ],
        "movimientos" => $movimientos
    ]);
    exit;
}

echo json_encode([
    "estado" => "error",
    "mensaje" => "Acción no válida"
]);
?>