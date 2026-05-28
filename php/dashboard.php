<?php
header("Content-Type: application/json; charset=UTF-8");
include "conexion.php";

$accion = $_POST["accion"] ?? $_GET["accion"] ?? "";

if ($accion === "resumen") {

    $datos = [
        "clientes_registrados" => 0,
        "ventas_dia" => 0,
        "puntos_generados" => 0,
        "canjes_realizados" => 0,
        "clientes_frecuentes" => []
    ];

    // Clientes activos registrados
    $sqlClientes = "SELECT COUNT(id_cliente) AS total
                    FROM cliente
                    WHERE estado = 'Activo'";

    $resultadoClientes = $conexion->query($sqlClientes);

    if (!$resultadoClientes) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Error al consultar clientes: " . $conexion->error
        ]);
        exit;
    }

    $filaClientes = $resultadoClientes->fetch_assoc();
    $datos["clientes_registrados"] = intval($filaClientes["total"]);

    // Ventas del día
    $sqlVentasDia = "SELECT COALESCE(SUM(total_final), 0) AS total
                    FROM compra
                    WHERE DATE(fecha_compra) = CURDATE()";

    $resultadoVentasDia = $conexion->query($sqlVentasDia);

    if (!$resultadoVentasDia) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Error al consultar ventas del día: " . $conexion->error
        ]);
        exit;
    }

    $filaVentasDia = $resultadoVentasDia->fetch_assoc();
    $datos["ventas_dia"] = floatval($filaVentasDia["total"]);

    // Puntos generados del día
    $sqlPuntosGenerados = "SELECT COALESCE(SUM(puntos_ganados), 0) AS total
                          FROM compra
                          WHERE DATE(fecha_compra) = CURDATE()";

    $resultadoPuntosGenerados = $conexion->query($sqlPuntosGenerados);

    if (!$resultadoPuntosGenerados) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Error al consultar puntos generados: " . $conexion->error
        ]);
        exit;
    }

    $filaPuntosGenerados = $resultadoPuntosGenerados->fetch_assoc();
    $datos["puntos_generados"] = intval($filaPuntosGenerados["total"]);

    // Canjes realizados del día
    $sqlCanjes = "SELECT COUNT(id_compra) AS total
                 FROM compra
                 WHERE DATE(fecha_compra) = CURDATE()
                 AND puntos_canjeados > 0";

    $resultadoCanjes = $conexion->query($sqlCanjes);

    if (!$resultadoCanjes) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Error al consultar canjes realizados: " . $conexion->error
        ]);
        exit;
    }

    $filaCanjes = $resultadoCanjes->fetch_assoc();
    $datos["canjes_realizados"] = intval($filaCanjes["total"]);

    // Clientes frecuentes reales
    $sqlClientesFrecuentes = "SELECT 
                                c.id_cliente,
                                c.nombre,
                                c.apellido,
                                c.num_telefono,
                                c.puntos_acumulados,
                                COUNT(co.id_compra) AS total_compras
                              FROM cliente c
                              LEFT JOIN compra co ON c.id_cliente = co.id_cliente
                              WHERE c.estado = 'Activo'
                              GROUP BY 
                                c.id_cliente,
                                c.nombre,
                                c.apellido,
                                c.num_telefono,
                                c.puntos_acumulados
                              ORDER BY total_compras DESC, c.puntos_acumulados DESC
                              LIMIT 5";

    $resultadoClientesFrecuentes = $conexion->query($sqlClientesFrecuentes);

    if (!$resultadoClientesFrecuentes) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Error al consultar clientes frecuentes: " . $conexion->error
        ]);
        exit;
    }

    $clientesFrecuentes = [];

    while ($fila = $resultadoClientesFrecuentes->fetch_assoc()) {
        $clientesFrecuentes[] = [
            "id_cliente" => intval($fila["id_cliente"]),
            "nombre" => $fila["nombre"],
            "apellido" => $fila["apellido"],
            "num_telefono" => $fila["num_telefono"],
            "puntos_acumulados" => intval($fila["puntos_acumulados"]),
            "total_compras" => intval($fila["total_compras"])
        ];
    }

    $datos["clientes_frecuentes"] = $clientesFrecuentes;

    echo json_encode([
        "estado" => "ok",
        "datos" => $datos
    ]);
    exit;
}

echo json_encode([
    "estado" => "error",
    "mensaje" => "Acción no válida"
]);
?>