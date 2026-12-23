<?php

declare(strict_types=1);

require_once __DIR__ . '/../../lib/bootstrap.php';

requireMethod(['GET']);
$user = currentUser();
if ($user === null) {
    errorResponse('Non authentifiÃ©.', 401);
}
jsonResponse(['user' => $user]);
