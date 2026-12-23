<?php
// Point d'entrée API (placeholder).
// Les routes admin prévues :
// - POST   /api/auth/login.php
// - GET    /api/admin/users.php
// - PATCH  /api/admin/users.php?id=...
// - GET    /api/admin/offers.php
// - PATCH  /api/admin/offers.php?id=...
//
// Ce fichier existe pour documenter la structure attendue côté backend.
http_response_code(200);
header('Content-Type: application/json; charset=utf-8');
echo json_encode([
    'status' => 'ok',
    'message' => 'API EST Stage - backend à implémenter'
]);
