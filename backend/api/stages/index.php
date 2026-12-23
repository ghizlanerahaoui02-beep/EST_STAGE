<?php

declare(strict_types=1);

require_once __DIR__ . '/../../lib/bootstrap.php';

$pdo = db();
$user = requireAuth();
$role = $user['role'] ?? '';
$method = method();

if ($method === 'GET') {
    $params = [];
    $sql =
        'SELECT s.id, s.candidature_id, s.statut, s.date_debut, s.date_fin,
                c.offre_id, c.etudiant_id,
                o.titre AS offre_titre, o.entreprise_id,
                e.nom_entreprise AS entreprise,
                u.nom AS etudiant_nom, u.prenom AS etudiant_prenom, u.email AS etudiant_email
         FROM Stage s
         INNER JOIN Candidature c ON c.id = s.candidature_id
         INNER JOIN Offre_Stage o ON o.id = c.offre_id
         LEFT JOIN Entreprise e ON e.id = o.entreprise_id
         INNER JOIN Etudiant et ON et.id = c.etudiant_id
         INNER JOIN Utilisateur u ON u.id = et.utilisateur_id';

    if ($role === 'admin') {
        // no filter
    } elseif ($role === 'etudiant') {
        $stmt = $pdo->prepare('SELECT id FROM Etudiant WHERE utilisateur_id = :uid LIMIT 1');
        $stmt->execute(['uid' => $user['id']]);
        $etudiant = $stmt->fetch();
        if (!$etudiant) {
            jsonResponse(['data' => []]);
        }
        $sql .= ' WHERE c.etudiant_id = :etudiant_id';
        $params['etudiant_id'] = (int) $etudiant['id'];
    } elseif ($role === 'entreprise') {
        $stmt = $pdo->prepare('SELECT id FROM Entreprise WHERE utilisateur_id = :uid LIMIT 1');
        $stmt->execute(['uid' => $user['id']]);
        $entreprise = $stmt->fetch();
        if (!$entreprise) {
            jsonResponse(['data' => []]);
        }
        $sql .= ' WHERE o.entreprise_id = :entreprise_id';
        $params['entreprise_id'] = (int) $entreprise['id'];
    } else {
        errorResponse('Accès interdit.', 403);
    }

    $sql .= ' ORDER BY s.id DESC';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll();
    foreach ($rows as &$row) {
        $row['id'] = (int) $row['id'];
        $row['candidature_id'] = (int) $row['candidature_id'];
        $row['offre_id'] = (int) $row['offre_id'];
        $row['etudiant_id'] = (int) $row['etudiant_id'];
        $row['entreprise_id'] = $row['entreprise_id'] !== null ? (int) $row['entreprise_id'] : null;
    }
    jsonResponse(['data' => $rows]);
}

if ($method === 'PATCH') {
    requireRole(['admin', 'entreprise']);
    $id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
    if ($id <= 0) {
        errorResponse('Identifiant stage invalide.', 422);
    }
    $body = readJsonBody();
    $statut = readEnum($body, 'statut', ['en_cours', 'termine', 'annule'], true);

    $sql = 'SELECT s.id, o.entreprise_id
            FROM Stage s
            INNER JOIN Candidature c ON c.id = s.candidature_id
            INNER JOIN Offre_Stage o ON o.id = c.offre_id
            WHERE s.id = :id LIMIT 1';
    $stmt = $pdo->prepare($sql);
    $stmt->execute(['id' => $id]);
    $stage = $stmt->fetch();
    if (!$stage) {
        errorResponse('Stage introuvable.', 404);
    }

    if ($role === 'entreprise') {
        $stmt = $pdo->prepare('SELECT id FROM Entreprise WHERE utilisateur_id = :uid LIMIT 1');
        $stmt->execute(['uid' => $user['id']]);
        $entreprise = $stmt->fetch();
        if (!$entreprise || (int) $entreprise['id'] !== (int) $stage['entreprise_id']) {
            errorResponse('Accès interdit.', 403);
        }
    }

    $update = $pdo->prepare('UPDATE Stage SET statut = :statut WHERE id = :id');
    $update->execute(['statut' => $statut, 'id' => $id]);

    jsonResponse(['data' => ['id' => $id, 'statut' => $statut]]);
}

requireMethod(['GET', 'PATCH']);
