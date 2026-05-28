<?php
header("Content-Type: application/json; charset=UTF-8");
include "conexion.php";

$accion = $_POST["accion"] ?? $_GET["accion"] ?? "";

if ($accion === "general") {

    $resumen = [
        "ventas_dia" => 0,
        "total_ventas" => 0,
        "puntos_generados" => 0,
        "canjes_realizados" => 0
    ];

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
    $resumen["ventas_dia"] = floatval($filaVentasDia["total"]);

    // Total de ventas registradas
    $sqlTotalVentas = "SELECT COUNT(id_compra) AS total
                    FROM compra";

    $resultadoTotalVentas = $conexion->query($sqlTotalVentas);

    if (!$resultadoTotalVentas) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Error al consultar total de ventas: " . $conexion->error
        ]);
        exit;
    }

    $filaTotalVentas = $resultadoTotalVentas->fetch_assoc();
    $resumen["total_ventas"] = intval($filaTotalVentas["total"]);

    // Puntos generados totales
    $sqlPuntos = "SELECT COALESCE(SUM(puntos_ganados), 0) AS total
                FROM compra";

    $resultadoPuntos = $conexion->query($sqlPuntos);

    if (!$resultadoPuntos) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Error al consultar puntos generados: " . $conexion->error
        ]);
        exit;
    }

    $filaPuntos = $resultadoPuntos->fetch_assoc();
    $resumen["puntos_generados"] = intval($filaPuntos["total"]);

    // Canjes realizados
    $sqlCanjes = "SELECT COUNT(id_compra) AS total
                    FROM compra
                    WHERE puntos_canjeados > 0";

    $resultadoCanjes = $conexion->query($sqlCanjes);

    if (!$resultadoCanjes) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Error al consultar canjes: " . $conexion->error
        ]);
        exit;
    }

    $filaCanjes = $resultadoCanjes->fetch_assoc();
    $resumen["canjes_realizados"] = intval($filaCanjes["total"]);

    // Productos más vendidos
    $sqlProductos = "SELECT 
                        p.nom_producto,
                        SUM(dv.cantidad) AS cantidad_vendida,
                        SUM(dv.subtotal) AS total_vendido
                        FROM detalle_venta dv
                        INNER JOIN producto p ON dv.id_producto = p.id_producto
                        GROUP BY p.id_producto, p.nom_producto
                        ORDER BY cantidad_vendida DESC
                        LIMIT 5";

    $resultadoProductos = $conexion->query($sqlProductos);

    if (!$resultadoProductos) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Error al consultar productos más vendidos: " . $conexion->error
        ]);
        exit;
    }

    $productos = [];

    while ($fila = $resultadoProductos->fetch_assoc()) {
        $productos[] = [
            "nom_producto" => $fila["nom_producto"],
            "cantidad_vendida" => intval($fila["cantidad_vendida"]),
            "total_vendido" => floatval($fila["total_vendido"])
        ];
    }

    // Clientes con más compras
    $sqlClientes = "SELECT 
                        c.nombre,
                        c.apellido,
                        c.num_telefono,
                        c.puntos_acumulados,
                        COUNT(co.id_compra) AS total_compras
                    FROM cliente c
                    INNER JOIN compra co ON c.id_cliente = co.id_cliente
                    GROUP BY 
                        c.id_cliente,
                        c.nombre,
                        c.apellido,
                        c.num_telefono,
                        c.puntos_acumulados
                    ORDER BY total_compras DESC
                    LIMIT 5";

    $resultadoClientes = $conexion->query($sqlClientes);

    if (!$resultadoClientes) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Error al consultar clientes con más compras: " . $conexion->error
        ]);
        exit;
    }

    $clientes = [];

    while ($fila = $resultadoClientes->fetch_assoc()) {
        $clientes[] = [
            "nombre" => $fila["nombre"],
            "apellido" => $fila["apellido"],
            "num_telefono" => $fila["num_telefono"],
            "puntos_acumulados" => intval($fila["puntos_acumulados"]),
            "total_compras" => intval($fila["total_compras"])
        ];
    }

    echo json_encode([
        "estado" => "ok",
        "resumen" => $resumen,
        "productos_mas_vendidos" => $productos,
        "clientes_mas_compras" => $clientes
    ]);
    exit;
}

echo json_encode([
    "estado" => "error",
    "mensaje" => "Acción no válida"
]);
?>