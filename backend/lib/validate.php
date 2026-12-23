<?php

declare(strict_types=1);

require_once __DIR__ . '/response.php';

function readString(array $data, string $key, int $maxLength = 255, bool $required = false): ?string
{
    if (!array_key_exists($key, $data)) {
        if ($required) {
            errorResponse("Le champ '{$key}' est requis.", 422);
        }
        return null;
    }
    $value = $data[$key];
    if ($value === null || $value === '') {
        if ($required) {
            errorResponse("Le champ '{$key}' est requis.", 422);
        }
        return null;
    }
    if (!is_string($value) && !is_numeric($value)) {
        errorResponse("Le champ '{$key}' est invalide.", 422);
    }
    $value = trim((string) $value);
    if ($value === '' && $required) {
        errorResponse("Le champ '{$key}' est requis.", 422);
    }
    if (mb_strlen($value) > $maxLength) {
        errorResponse("Le champ '{$key}' est trop long.", 422);
    }
    return $value;
}

function readEmail(array $data, string $key = 'email', bool $required = true): ?string
{
    $email = readString($data, $key, 255, $required);
    if ($email === null || $email === '') {
        return null;
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        errorResponse('Adresse e-mail invalide.', 422);
    }
    return strtolower($email);
}

function readInt(array $data, string $key, bool $required = false): ?int
{
    if (!array_key_exists($key, $data) || $data[$key] === '' || $data[$key] === null) {
        if ($required) {
            errorResponse("Le champ '{$key}' est requis.", 422);
        }
        return null;
    }
    if (!is_numeric($data[$key])) {
        errorResponse("Le champ '{$key}' doit être un entier.", 422);
    }
    return (int) $data[$key];
}

function readEnum(array $data, string $key, array $allowed, bool $required = false): ?string
{
    $value = readString($data, $key, 50, $required);
    if ($value === null || $value === '') {
        return null;
    }
    if (!in_array($value, $allowed, true)) {
        errorResponse("Valeur invalide pour '{$key}'.", 422);
    }
    return $value;
}
