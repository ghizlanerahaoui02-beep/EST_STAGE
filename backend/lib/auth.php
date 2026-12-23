<?php

declare(strict_types=1);

require_once __DIR__ . '/response.php';

function startSessionSafe(): void
{
    if (session_status() !== PHP_SESSION_ACTIVE) {
        $secure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
        session_set_cookie_params([
            'lifetime' => 0,
            'path' => '/',
            'httponly' => true,
            'samesite' => 'Lax',
            'secure' => $secure,
        ]);
        session_start();
    }
}

function currentUser(): ?array
{
    startSessionSafe();
    return isset($_SESSION['user']) && is_array($_SESSION['user']) ? $_SESSION['user'] : null;
}

function requireAuth(): array
{
    $user = currentUser();
    if ($user === null) {
        errorResponse('Authentification requise.', 401);
    }
    return $user;
}

function requireRole(array $roles): array
{
    $user = requireAuth();
    $role = $user['role'] ?? null;
    if (!in_array($role, $roles, true)) {
        errorResponse('Accès interdit.', 403);
    }
    return $user;
}

function setCurrentUser(array $user): void
{
    startSessionSafe();
    session_regenerate_id(true);
    $_SESSION['user'] = $user;
}

function clearCurrentUser(): void
{
    startSessionSafe();
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'] ?? '', (bool) $params['secure'], (bool) $params['httponly']);
    }
    session_destroy();
}
