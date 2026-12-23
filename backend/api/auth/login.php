<?php

declare(strict_types=1);

require_once __DIR__ . '/../../lib/bootstrap.php';

requireMethod(['POST']);

$body = readJsonBody();
$email = readEmail($body, 'email', true);
$password = readString($body, 'password', 255, true);

$pdo = db();
$stmt = $pdo->prepare(
    'SELECT id, nom, prenom, email, mot_de_passe, role, statut
     FROM Utilisateur
     WHERE email = :email
     LIMIT 1'
);
$stmt->execute(['email' => $email]);
$user = $stmt->fetch();

if (!$user || !password_verify($password, $user['mot_de_passe'])) {
    errorResponse('Identifiants invalides.', 401);
}

if (($user['statut'] ?? '') !== 'actif') {
    errorResponse('Ce compte est dÃ©sactivÃ©.', 403);
}

$payload = [
    'id' => (int) $user['id'],
    'nom' => $user['nom'],
    'prenom' => $user['prenom'],
    'email' => $user['email'],
    'role' => $user['role'],
    'statut' => $user['statut'],
];

setCurrentUser($payload);

jsonResponse(['user' => $payload]);
