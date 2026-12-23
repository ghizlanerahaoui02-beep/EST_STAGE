<?php

declare(strict_types=1);

require_once __DIR__ . '/../../lib/bootstrap.php';

$pdo = db();
$current = currentUser();
$method = method();

if ($method === 'GET') {
    $statut = isset($_GET['statut']) ? trim((string) $_GET['statut']) : null;
    $q = isset($_GET['q']) ? trim((string) $_GET['q']) : null;
    $lieu = isset($_GET['lieu']) ? trim((string) $_GET['lieu']) : null;
    $entreprise = isset($_GET['entreprise']) ? trim((string) $_GET['entreprise']) : null;

    $isAdmin = $current && ($current['role'] ?? '') === 'admin';

    // Détail d'une offre : GET /offers/index.php?id=...
    if (isset($_GET['id'])) {
        $id = (int) $_GET['id'];
        if ($id <= 0) {
            errorResponse('Identifiant offre invalide.', 422);
        }

        $sql =
            'SELECT o.id, o.titre, o.description, o.lieu, o.date_depot, o.statut, o.entreprise_id,
                    e.nom_entreprise AS entreprise, e.adresse AS entreprise_adresse
             FROM Offre_Stage o
             LEFT JOIN Entreprise e ON e.id = o.entreprise_id
             WHERE o.id = :id';
        if (!$isAdmin) {
            $sql .= " AND o.statut = 'validee'";
        }
        $sql .= ' LIMIT 1';

        $stmt = $pdo->prepare($sql);
        $stmt->execute(['id' => $id]);
        $offer = $stmt->fetch();
        if (!$offer) {
            errorResponse('Offre introuvable.', 404);
        }

        $offer['id'] = (int) $offer['id'];
        $offer['entreprise_id'] = $offer['entreprise_id'] !== null ? (int) $offer['entreprise_id'] : null;

        jsonResponse(['data' => $offer]);
    }

    $where = [];
    $params = [];

    // Public/liste par défaut: offres validées. L'admin peut filtrer explicitement.
    if ($isAdmin) {
        if ($statut !== null && $statut !== '') {
            if (!in_array($statut, ['en_attente', 'validee', 'refusee'], true)) {
                errorResponse('Statut invalide.', 422);
            }
            $where[] = 'o.statut = :statut';
            $params['statut'] = $statut;
        }
    } else {
        $where[] = "o.statut = 'validee'";
    }

    if ($q !== null && $q !== '') {
        if (mb_strlen($q) > 100) {
            errorResponse('Recherche trop longue.', 422);
        }
        // Placeholders distincts : MySQL refuse un même paramètre nommé répété en prepares natifs.
        $where[] = '(o.titre LIKE :q_titre OR o.description LIKE :q_description OR o.lieu LIKE :q_lieu OR e.nom_entreprise LIKE :q_entreprise)';
        $like = '%' . $q . '%';
        $params['q_titre'] = $like;
        $params['q_description'] = $like;
        $params['q_lieu'] = $like;
        $params['q_entreprise'] = $like;
    }

    if ($lieu !== null && $lieu !== '') {
        if (mb_strlen($lieu) > 150) {
            errorResponse('Filtre de lieu trop long.', 422);
        }
        $where[] = 'o.lieu LIKE :lieu';
        $params['lieu'] = '%' . $lieu . '%';
    }

    if ($entreprise !== null && $entreprise !== '') {
        if (mb_strlen($entreprise) > 150) {
            errorResponse("Filtre d'entreprise trop long.", 422);
        }
        $where[] = 'e.nom_entreprise LIKE :entreprise';
        $params['entreprise'] = '%' . $entreprise . '%';
    }

    $sql =
        'SELECT o.id, o.titre, o.description, o.lieu, o.date_depot, o.statut, o.entreprise_id,
                e.nom_entreprise AS entreprise
         FROM Offre_Stage o
         LEFT JOIN Entreprise e ON e.id = o.entreprise_id';
    if ($where) {
        $sql .= ' WHERE ' . implode(' AND ', $where);
    }
    $sql .= ' ORDER BY o.date_depot DESC, o.id DESC';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $offers = $stmt->fetchAll();
    foreach ($offers as &$row) {
        $row['id'] = (int) $row['id'];
        $row['entreprise_id'] = $row['entreprise_id'] !== null ? (int) $row['entreprise_id'] : null;
    }

    jsonResponse(['data' => $offers]);
}

if ($method === 'POST') {
    $user = requireRole(['entreprise', 'admin']);
    $body = readJsonBody();

    $titre = readString($body, 'titre', 150, true);
    $description = readString($body, 'description', 5000, true);
    $lieu = readString($body, 'lieu', 150, true);

    $entrepriseId = null;
    if (($user['role'] ?? '') === 'admin') {
        $entrepriseId = readInt($body, 'entreprise_id', true);
    } else {
        $stmt = $pdo->prepare('SELECT id FROM Entreprise WHERE utilisateur_id = :uid LIMIT 1');
        $stmt->execute(['uid' => $user['id']]);
        $entreprise = $stmt->fetch();
        if (!$entreprise) {
            errorResponse("Profil entreprise introuvable pour cet utilisateur.", 422);
        }
        $entrepriseId = (int) $entreprise['id'];
    }

    $stmt = $pdo->prepare('SELECT id FROM Entreprise WHERE id = :id LIMIT 1');
    $stmt->execute(['id' => $entrepriseId]);
    if (!$stmt->fetch()) {
        errorResponse('Entreprise introuvable.', 422);
    }

    $insert = $pdo->prepare(
        'INSERT INTO Offre_Stage (titre, description, lieu, date_depot, statut, entreprise_id)
         VALUES (:titre, :description, :lieu, CURDATE(), :statut, :entreprise_id)'
    );
    $insert->execute([
        'titre' => $titre,
        'description' => $description,
        'lieu' => $lieu,
        'statut' => 'en_attente',
        'entreprise_id' => $entrepriseId,
    ]);

    $id = (int) $pdo->lastInsertId();
    $stmt = $pdo->prepare(
        'SELECT o.id, o.titre, o.description, o.lieu, o.date_depot, o.statut, o.entreprise_id,
                e.nom_entreprise AS entreprise
         FROM Offre_Stage o
         LEFT JOIN Entreprise e ON e.id = o.entreprise_id
         WHERE o.id = :id'
    );
    $stmt->execute(['id' => $id]);
    $offer = $stmt->fetch();
    $offer['id'] = (int) $offer['id'];
    $offer['entreprise_id'] = $offer['entreprise_id'] !== null ? (int) $offer['entreprise_id'] : null;

    jsonResponse(['data' => $offer], 201);
}

if ($method === 'PATCH') {
    requireRole(['admin']);
    $id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
    if ($id <= 0) {
        errorResponse('Identifiant offre invalide.', 422);
    }
    $body = readJsonBody();
    $statut = readEnum($body, 'statut', ['en_attente', 'validee', 'refusee'], true);

    $stmt = $pdo->prepare('SELECT id FROM Offre_Stage WHERE id = :id LIMIT 1');
    $stmt->execute(['id' => $id]);
    if (!$stmt->fetch()) {
        errorResponse('Offre introuvable.', 404);
    }

    $update = $pdo->prepare('UPDATE Offre_Stage SET statut = :statut WHERE id = :id');
    $update->execute(['statut' => $statut, 'id' => $id]);

    $stmt = $pdo->prepare(
        'SELECT o.id, o.titre, o.description, o.lieu, o.date_depot, o.statut, o.entreprise_id,
                e.nom_entreprise AS entreprise
         FROM Offre_Stage o
         LEFT JOIN Entreprise e ON e.id = o.entreprise_id
         WHERE o.id = :id'
    );
    $stmt->execute(['id' => $id]);
    $offer = $stmt->fetch();
    $offer['id'] = (int) $offer['id'];
    $offer['entreprise_id'] = $offer['entreprise_id'] !== null ? (int) $offer['entreprise_id'] : null;

    jsonResponse(['data' => $offer]);
}

requireMethod(['GET', 'POST', 'PATCH']);
