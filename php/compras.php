<?php
header("Content-Type: application/json; charset=UTF-8");
include "conexion.php";

$accion = $_POST["accion"] ?? $_GET["accion"] ?? "";

if ($accion === "buscar_cliente") {
    $telefono = $_GET["telefono"] ?? "";

    if ($telefono === "" || !preg_match("/^[0-9]{10}$/", $telefono)) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Teléfono no válido"
        ]);
        exit;
    }

    $sql = "SELECT id_cliente, nombre, apellido, num_telefono, puntos_acumulados, estado
            FROM cliente
            WHERE num_telefono = ?
            LIMIT 1";

    $stmt = $conexion->prepare($sql);

    if (!$stmt) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Error al preparar búsqueda de cliente: " . $conexion->error
        ]);
        exit;
    }

    $stmt->bind_param("s", $telefono);
    $stmt->execute();

    $resultado = $stmt->get_result();

    if ($resultado->num_rows === 0) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Cliente no encontrado. Regístralo primero en el módulo Clientes."
        ]);
        exit;
    }

    $cliente = $resultado->fetch_assoc();

    if ($cliente["estado"] !== "Activo") {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Este cliente está inactivo. Actívalo antes de registrar una compra."
        ]);
        exit;
    }

    echo json_encode([
        "estado" => "ok",
        "cliente" => $cliente
    ]);
    exit;
}

if ($accion === "listar_productos") {
    $sql = "SELECT 
                id_producto, 
                nom_producto, 
                precio,
                stock, 
                estado
            FROM producto
            WHERE estado = 'Activo'
            AND stock > 0
            ORDER BY nom_producto ASC";

    $resultado = $conexion->query($sql);

    if (!$resultado) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Error al consultar productos: " . $conexion->error
        ]);
        exit;
    }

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

if ($accion === "registrar_venta") {
    $id_usuario = 1;

    $id_cliente = $_POST["id_cliente"] ?? "";
    $metodo_pago = $_POST["metodo_pago"] ?? "";
    $productos_json = $_POST["productos"] ?? "";

    $puntos_canjeados = intval($_POST["puntos_canjeados"] ?? 0);
    $descuento_puntos = floatval($_POST["descuento_puntos"] ?? 0);

    $estado = "Finalizada";

    if ($id_cliente === "" || $metodo_pago === "" || $productos_json === "") {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Datos incompletos para registrar la venta"
        ]);
        exit;
    }

    if (!is_numeric($id_cliente)) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Cliente no válido"
        ]);
        exit;
    }

    $metodosPermitidos = ["Efectivo", "Tarjeta", "Transferencia"];

    if (!in_array($metodo_pago, $metodosPermitidos)) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "Método de pago no válido"
        ]);
        exit;
    }

    $productos = json_decode($productos_json, true);

    if (!is_array($productos) || count($productos) === 0) {
        echo json_encode([
            "estado" => "error",
            "mensaje" => "No hay productos en la venta"
        ]);
        exit;
    }

    $id_cliente = intval($id_cliente);

    $conexion->begin_transaction();

    try {
        $verificarCliente = $conexion->prepare("SELECT id_cliente, puntos_acumulados FROM cliente WHERE id_cliente = ? AND estado = 'Activo' FOR UPDATE");

        if (!$verificarCliente) {
            throw new Exception("Error al verificar cliente: " . $conexion->error);
        }

        $verificarCliente->bind_param("i", $id_cliente);
        $verificarCliente->execute();
        $resultadoCliente = $verificarCliente->get_result();

        if ($resultadoCliente->num_rows === 0) {
            throw new Exception("El cliente no existe o está inactivo");
        }

        $clienteBD = $resultadoCliente->fetch_assoc();
        $puntosDisponibles = intval($clienteBD["puntos_acumulados"]);

        $subtotalCalculado = 0;
        $productosValidados = [];

        foreach ($productos as $producto) {
            if (!isset($producto["id_producto"]) || !isset($producto["cantidad"])) {
                throw new Exception("Datos de producto incompletos");
            }

            $id_producto = intval($producto["id_producto"]);
            $cantidad = intval($producto["cantidad"]);

            if ($id_producto <= 0 || $cantidad <= 0) {
                throw new Exception("Producto o cantidad no válida");
            }

            $verificarStock = $conexion->prepare("SELECT id_producto, nom_producto, stock, precio, estado 
                                                FROM producto 
                                                WHERE id_producto = ? 
                                                FOR UPDATE");

            if (!$verificarStock) {
                throw new Exception("Error al verificar producto: " . $conexion->error);
            }

            $verificarStock->bind_param("i", $id_producto);
            $verificarStock->execute();
            $resultadoStock = $verificarStock->get_result();

            if ($resultadoStock->num_rows === 0) {
                throw new Exception("Uno de los productos no existe");
            }

            $productoBD = $resultadoStock->fetch_assoc();

            if ($productoBD["estado"] !== "Activo") {
                throw new Exception("El producto " . $productoBD["nom_producto"] . " está inactivo");
            }

            if (intval($productoBD["stock"]) < $cantidad) {
                throw new Exception("No hay suficiente stock para " . $productoBD["nom_producto"]);
            }

            $precio_unitario = floatval($productoBD["precio"]);
            $subtotal_producto = $precio_unitario * $cantidad;

            $subtotalCalculado += $subtotal_producto;

            $productosValidados[] = [
                "id_producto" => $id_producto,
                "cantidad" => $cantidad,
                "precio_unitario" => $precio_unitario,
                "subtotal" => $subtotal_producto
            ];
        }

        $ivaPorcentaje = 0.16;
        $subtotal = $subtotalCalculado;
        $iva = $subtotal * $ivaPorcentaje;
        $total = $subtotal + $iva;

        if ($puntos_canjeados < 0 || $descuento_puntos < 0) {
            throw new Exception("Los puntos canjeados o el descuento no son válidos");
        }

        if ($puntos_canjeados > 0) {
            if ($puntos_canjeados > $puntosDisponibles) {
                throw new Exception("El cliente no tiene suficientes puntos para el canje");
            }

            if ($puntos_canjeados % 50 !== 0) {
                throw new Exception("Los puntos canjeados deben ser múltiplos de 50");
            }

            $descuentoCalculado = ($puntos_canjeados / 50) * 5;

            $limiteDescuento = $total * 0.50;
            
            if ($descuentoCalculado > $limiteDescuento) {
                throw new Exception("El descuento por puntos no puede superar el 50% del total de la compra");
}

            if (abs($descuentoCalculado - $descuento_puntos) > 0.01) {
                throw new Exception("El descuento por puntos no coincide con la regla de canje");
            }

            if ($descuento_puntos > $total) {
                throw new Exception("El descuento no puede ser mayor al total de la compra");
            }
        }

        $total_final = $total - $descuento_puntos;

        if ($total_final < 0) {
            $total_final = 0;
        }

        $puntos_ganados = $total_final >= 50 ? floor($total_final / 50) * 10 : 0;

        $sqlCompra = "INSERT INTO compra
            (id_usuario, id_cliente, fecha_compra, subtotal, iva, total, puntos_ganados, puntos_canjeados, descuento_puntos, total_final, metodo_pago, estado)
            VALUES (?, ?, NOW(), ?, ?, ?, ?, ?, ?, ?, ?, ?)";

        $stmtCompra = $conexion->prepare($sqlCompra);

        if (!$stmtCompra) {
            throw new Exception("Error al preparar compra: " . $conexion->error);
        }

        $stmtCompra->bind_param(
            "iidddiiddss",
            $id_usuario,
            $id_cliente,
            $subtotal,
            $iva,
            $total,
            $puntos_ganados,
            $puntos_canjeados,
            $descuento_puntos,
            $total_final,
            $metodo_pago,
            $estado
        );

        if (!$stmtCompra->execute()) {
            throw new Exception("Error al registrar compra: " . $stmtCompra->error);
        }

        $id_compra = $conexion->insert_id;

        foreach ($productosValidados as $producto) {
            $id_producto = $producto["id_producto"];
            $cantidad = $producto["cantidad"];
            $precio_unitario = $producto["precio_unitario"];
            $subtotal_producto = $producto["subtotal"];

            $sqlDetalle = "INSERT INTO detalle_venta
                (id_compra, id_producto, cantidad, precio_unitario, subtotal)
                VALUES (?, ?, ?, ?, ?)";

            $stmtDetalle = $conexion->prepare($sqlDetalle);

            if (!$stmtDetalle) {
                throw new Exception("Error al preparar detalle: " . $conexion->error);
            }

            $stmtDetalle->bind_param(
                "iiidd",
                $id_compra,
                $id_producto,
                $cantidad,
                $precio_unitario,
                $subtotal_producto
            );

            if (!$stmtDetalle->execute()) {
                throw new Exception("Error al guardar detalle de venta: " . $stmtDetalle->error);
            }

            $sqlStock = "UPDATE producto
                        SET stock = stock - ?
                        WHERE id_producto = ?";

            $stmtStock = $conexion->prepare($sqlStock);

            if (!$stmtStock) {
                throw new Exception("Error al preparar actualización de stock: " . $conexion->error);
            }

            $stmtStock->bind_param("ii", $cantidad, $id_producto);

            if (!$stmtStock->execute()) {
                throw new Exception("Error al actualizar stock: " . $stmtStock->error);
            }
        }

        if ($puntos_canjeados > 0) {
            $sqlRestarPuntos = "UPDATE cliente
                                SET puntos_acumulados = puntos_acumulados - ?
                                WHERE id_cliente = ?";

            $stmtRestarPuntos = $conexion->prepare($sqlRestarPuntos);

            if (!$stmtRestarPuntos) {
                throw new Exception("Error al preparar descuento de puntos: " . $conexion->error);
            }

            $stmtRestarPuntos->bind_param("ii", $puntos_canjeados, $id_cliente);

            if (!$stmtRestarPuntos->execute()) {
                throw new Exception("Error al descontar puntos del cliente: " . $stmtRestarPuntos->error);
            }

            $tipo_movimiento = "Canje";
            $puntosMovimiento = $puntos_canjeados;
            $descripcion = "Puntos canjeados por descuento de $" . number_format($descuento_puntos, 2);

            $sqlMovimientoCanje = "INSERT INTO movimiento_puntos
                (id_cliente, id_compra, tipo_movimiento, puntos, fecha, descripcion)
                VALUES (?, ?, ?, ?, NOW(), ?)";

            $stmtMovimientoCanje = $conexion->prepare($sqlMovimientoCanje);

            if (!$stmtMovimientoCanje) {
                throw new Exception("Error al preparar movimiento de canje: " . $conexion->error);
            }

            $stmtMovimientoCanje->bind_param(
                "iisis",
                $id_cliente,
                $id_compra,
                $tipo_movimiento,
                $puntosMovimiento,
                $descripcion
            );

            if (!$stmtMovimientoCanje->execute()) {
                throw new Exception("Error al registrar movimiento de canje: " . $stmtMovimientoCanje->error);
            }
        }

        if ($puntos_ganados > 0) {
            $sqlPuntosCliente = "UPDATE cliente
                                SET puntos_acumulados = puntos_acumulados + ?
                                WHERE id_cliente = ?";

            $stmtPuntosCliente = $conexion->prepare($sqlPuntosCliente);

            if (!$stmtPuntosCliente) {
                throw new Exception("Error al preparar actualización de puntos: " . $conexion->error);
            }

            $stmtPuntosCliente->bind_param("ii", $puntos_ganados, $id_cliente);

            if (!$stmtPuntosCliente->execute()) {
                throw new Exception("Error al actualizar puntos del cliente: " . $stmtPuntosCliente->error);
            }

            $tipo_movimiento = "Ganancia";
            $descripcion = "Puntos ganados por compra";

            $sqlMovimiento = "INSERT INTO movimiento_puntos
                (id_cliente, id_compra, tipo_movimiento, puntos, fecha, descripcion)
                VALUES (?, ?, ?, ?, NOW(), ?)";

            $stmtMovimiento = $conexion->prepare($sqlMovimiento);

            if (!$stmtMovimiento) {
                throw new Exception("Error al preparar movimiento de puntos: " . $conexion->error);
            }

            $stmtMovimiento->bind_param(
                "iisis",
                $id_cliente,
                $id_compra,
                $tipo_movimiento,
                $puntos_ganados,
                $descripcion
            );

            if (!$stmtMovimiento->execute()) {
                throw new Exception("Error al registrar movimiento de puntos: " . $stmtMovimiento->error);
            }
        }

        $conexion->commit();

        echo json_encode([
            "estado" => "ok",
            "mensaje" => "Compra registrada correctamente. Total final: $" . number_format($total_final, 2) . ". Puntos canjeados: " . $puntos_canjeados . ". Puntos ganados: " . $puntos_ganados
        ]);
        exit;

    } catch (Exception $e) {
        $conexion->rollback();

        echo json_encode([
            "estado" => "error",
            "mensaje" => $e->getMessage()
        ]);
        exit;
    }
}

echo json_encode([
    "estado" => "error",
    "mensaje" => "Acción no válida"
]);
?>