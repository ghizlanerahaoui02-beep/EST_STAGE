<?php

declare(strict_types=1);

require_once __DIR__ . '/../../lib/bootstrap.php';

requireMethod(['POST']);
clearCurrentUser();
jsonResponse(['ok' => true]);
