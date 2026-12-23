<?php

declare(strict_types=1);

require_once __DIR__ . '/../lib/bootstrap.php';
require_once __DIR__ . '/Exceptions/AuthException.php';
require_once __DIR__ . '/Repositories/UserRepository.php';
require_once __DIR__ . '/Services/AuthService.php';
require_once __DIR__ . '/Controllers/AuthController.php';

function authController(): AuthController
{
    return new AuthController(new AuthService(new UserRepository(db())));
}
