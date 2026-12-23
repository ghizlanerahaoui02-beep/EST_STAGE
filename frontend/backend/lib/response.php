<?php

declare(strict_types=1);

require_once __DIR__ . '/env.php';

loadEnv(dirname(__DIR__) . '/.env');

function jsonResponse(mixed $data, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function errorResponse(string $message, int $status = 400, array $extra = []): void
{
    jsonResponse(array_merge(['error' => $message, 'message' => $message], $extra), $status);
}

function readJsonBody(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }
    $data = json_decode($raw, true);
    if (!is_array($data)) {
        errorResponse('Corps JSON invalide.', 400);
    }
    return $data;
}

function method(): string
{
    return strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
}

function requireMethod(array $allowed): void
{
    $current = method();
    if (!in_array($current, $allowed, true)) {
        header('Allow: ' . implode(', ', $allowed));
        errorResponse('Méthode non autorisée.', 405);
    }
}
