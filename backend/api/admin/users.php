<?php

declare(strict_types=1);

require_once __DIR__ . '/../../lib/bootstrap.php';

$user = requireRole(['admin']);
$pdo = db();

if (method() === 'GET') {
    $stmt = $pdo->query(
        'SELECT id, nom, prenom, email, role, statut
         FROM Utilisateur
         ORDER BY id DESC'
    );
    $users = $stmt->fetchAll();
    foreach ($users as &$row) {
        $row['id'] = (int) $row['id'];
    }
    jsonResponse(['data' => $users]);
}

if (method() === 'PATCH') {
    $id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
    if ($id <= 0) {
        errorResponse('Identifiant utilisateur invalide.', 422);
    }

    $body = readJsonBody();
    $statut = readEnum($body, 'statut', ['actif', 'inactif'], true);

    if ($id === (int) $user['id'] && $statut !== 'actif') {
        errorResponse('Vous ne pouvez pas désactiver votre propre compte.', 422);
    }

    $stmt = $pdo->prepare('SELECT id, role FROM Utilisateur WHERE id = :id LIMIT 1');
    $stmt->execute(['id' => $id]);
    $target = $stmt->fetch();
    if (!$target) {
        errorResponse('Utilisateur introuvable.', 404);
    }
    if (($target['role'] ?? '') === 'admin' && $statut !== 'actif') {
        errorResponse('Le compte administrateur ne peut pas être désactivé.', 422);
    }

    $update = $pdo->prepare('UPDATE Utilisateur SET statut = :statut WHERE id = :id');
    $update->execute(['statut' => $statut, 'id' => $id]);

    $stmt = $pdo->prepare('SELECT id, nom, prenom, email, role, statut FROM Utilisateur WHERE id = :id LIMIT 1');
    $stmt->execute(['id' => $id]);
    $updated = $stmt->fetch();
    $updated['id'] = (int) $updated['id'];
    jsonResponse(['data' => $updated]);
}

requireMethod(['GET', 'PATCH']);
