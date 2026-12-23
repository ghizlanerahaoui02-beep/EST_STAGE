<?php

declare(strict_types=1);

require_once __DIR__ . '/../../src/auth_module.php';

requireMethod(['POST']);
authController()->register();
