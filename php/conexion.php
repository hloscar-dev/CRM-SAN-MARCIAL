<?php
$servidor = "localhost";
$usuario = "root";
$password = "";
$base_datos = "crm_san_marcial";

$conexion = new mysqli($servidor, $usuario, $password, $base_datos);

if ($conexion->connect_error) {
    die("Error de conexión: " . $conexion->connect_error);
}

$conexion->set_charset("utf8mb4");
?>