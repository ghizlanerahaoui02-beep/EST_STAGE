<?php

declare(strict_types=1);

require_once __DIR__ . '/../../lib/bootstrap.php';

$pdo = db();
$current = currentUser();
$method = method();

function studentIdForUser(PDO $pdo, array $user): ?int
{
    if (($user['role'] ?? '') !== 'etudiant') {
        return null;
    }
    $stmt = $pdo->prepare('SELECT id FROM Etudiant WHERE utilisateur_id = :uid LIMIT 1');
    $stmt->execute(['uid' => $user['id']]);
    $row = $stmt->fetch();

    return $row ? (int) $row['id'] : null;
}

function companyIdForUser(PDO $pdo, array $user): ?int
{
    if (($user['role'] ?? '') !== 'entreprise') {
        return null;
    }
    $stmt = $pdo->prepare('SELECT id FROM Entreprise WHERE utilisateur_id = :uid LIMIT 1');
    $stmt->execute(['uid' => $user['id']]);
    $row = $stmt->fetch();

    return $row ? (int) $row['id'] : null;
}

function fetchOfferById(PDO $pdo, int $id): ?array
{
    $stmt = $pdo->prepare(
        'SELECT o.id, o.titre, o.description, o.lieu, o.date_depot, o.statut, o.entreprise_id,
                e.nom_entreprise AS entreprise, e.adresse AS entreprise_adresse
         FROM Offre_Stage o
         LEFT JOIN Entreprise e ON e.id = o.entreprise_id
         WHERE o.id = :id
         LIMIT 1'
    );
    $stmt->execute(['id' => $id]);
    $offer = $stmt->fetch();
    if (!$offer) {
        return null;
    }
    $offer['id'] = (int) $offer['id'];
    $offer['entreprise_id'] = $offer['entreprise_id'] !== null ? (int) $offer['entreprise_id'] : null;

    return $offer;
}

if ($method === 'GET') {
    $statut = isset($_GET['statut']) ? trim((string) $_GET['statut']) : null;
    $q = isset($_GET['q']) ? trim((string) $_GET['q']) : null;
    $lieu = isset($_GET['lieu']) ? trim((string) $_GET['lieu']) : null;
    $entreprise = isset($_GET['entreprise']) ? trim((string) $_GET['entreprise']) : null;
    $mine = isset($_GET['mine']) && in_array(strtolower(trim((string) $_GET['mine'])), ['1', 'true', 'yes'], true);

    $isAdmin = $current && ($current['role'] ?? '') === 'admin';
    $entrepriseIdCurrent = $current ? companyIdForUser($pdo, $current) : null;

    // Détail d'une offre : GET /offers/index.php?id=...
    if (isset($_GET['id'])) {
        $id = (int) $_GET['id'];
        if ($id <= 0) {
            errorResponse('Identifiant offre invalide.', 422);
        }

        $etudiantId = $current ? studentIdForUser($pdo, $current) : null;
        $selectDejaPostule = $etudiantId !== null
            ? ', EXISTS(SELECT 1 FROM Candidature c WHERE c.offre_id = o.id AND c.etudiant_id = :etudiant_id) AS deja_postule'
            : '';

        $sql =
            'SELECT o.id, o.titre, o.description, o.lieu, o.date_depot, o.statut, o.entreprise_id,
                    e.nom_entreprise AS entreprise, e.adresse AS entreprise_adresse' . $selectDejaPostule . '
             FROM Offre_Stage o
             LEFT JOIN Entreprise e ON e.id = o.entreprise_id
             WHERE o.id = :id';
        $params = ['id' => $id];

        if ($isAdmin) {
            // L'admin voit toutes les offres.
        } elseif ($entrepriseIdCurrent !== null) {
            // Une entreprise voit les offres validées + ses propres offres quel que soit le statut.
            $sql .= " AND (o.statut = 'validee' OR o.entreprise_id = :owner_entreprise_id)";
            $params['owner_entreprise_id'] = $entrepriseIdCurrent;
        } else {
            $sql .= " AND o.statut = 'validee'";
        }
        $sql .= ' LIMIT 1';

        if ($etudiantId !== null) {
            $params['etudiant_id'] = $etudiantId;
        }

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $offer = $stmt->fetch();
        if (!$offer) {
            errorResponse('Offre introuvable.', 404);
        }

        $offer['id'] = (int) $offer['id'];
        $offer['entreprise_id'] = $offer['entreprise_id'] !== null ? (int) $offer['entreprise_id'] : null;
        $offer['deja_postule'] = (bool) ($offer['deja_postule'] ?? false);

        jsonResponse(['data' => $offer]);
    }

    $where = [];
    $params = [];

    if ($mine) {
        $authUser = requireRole(['entreprise']);
        $ownerId = companyIdForUser($pdo, $authUser);
        if ($ownerId === null) {
            jsonResponse(['data' => []]);
        }
        $where[] = 'o.entreprise_id = :owner_entreprise_id';
        $params['owner_entreprise_id'] = $ownerId;

        if ($statut !== null && $statut !== '') {
            if (!in_array($statut, ['en_attente', 'validee', 'refusee'], true)) {
                errorResponse('Statut invalide.', 422);
            }
            $where[] = 'o.statut = :statut';
            $params['statut'] = $statut;
        }
    } elseif ($isAdmin) {
        // L'admin peut filtrer explicitement par statut.
        if ($statut !== null && $statut !== '') {
            if (!in_array($statut, ['en_attente', 'validee', 'refusee'], true)) {
                errorResponse('Statut invalide.', 422);
            }
            $where[] = 'o.statut = :statut';
            $params['statut'] = $statut;
        }
    } else {
        // Public/liste par défaut: offres validées.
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

    $etudiantId = $current ? studentIdForUser($pdo, $current) : null;
    $selectDejaPostule = '';
    if ($etudiantId !== null) {
        $selectDejaPostule = ', EXISTS(SELECT 1 FROM Candidature c WHERE c.offre_id = o.id AND c.etudiant_id = :etudiant_id) AS deja_postule';
        $params['etudiant_id'] = $etudiantId;
    }

    $sql =
        'SELECT o.id, o.titre, o.description, o.lieu, o.date_depot, o.statut, o.entreprise_id,
                e.nom_entreprise AS entreprise' . $selectDejaPostule . '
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
        $row['deja_postule'] = (bool) ($row['deja_postule'] ?? false);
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

if ($method === 'PATCH' || $method === 'PUT') {
    $user = requireRole(['admin', 'entreprise']);
    $role = $user['role'] ?? '';
    $id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
    if ($id <= 0) {
        errorResponse('Identifiant offre invalide.', 422);
    }

    $stmt = $pdo->prepare(
        'SELECT id, titre, description, lieu, statut, entreprise_id
         FROM Offre_Stage
         WHERE id = :id
         LIMIT 1'
    );
    $stmt->execute(['id' => $id]);
    $existing = $stmt->fetch();
    if (!$existing) {
        errorResponse('Offre introuvable.', 404);
    }

    $body = readJsonBody();

    if ($role === 'entreprise') {
        $ownerId = companyIdForUser($pdo, $user);
        if ($ownerId === null || $ownerId !== (int) $existing['entreprise_id']) {
            errorResponse('Accès interdit.', 403);
        }

        // Une entreprise ne peut jamais modifier le statut de validation ni réassigner l'offre.
        if (array_key_exists('statut', $body) || array_key_exists('entreprise_id', $body)) {
            errorResponse('Vous ne pouvez pas modifier le statut ou le propriétaire de cette offre.', 403);
        }

        $isPut = $method === 'PUT';
        $titre = ($isPut || array_key_exists('titre', $body))
            ? readString($body, 'titre', 150, true)
            : $existing['titre'];
        $description = ($isPut || array_key_exists('description', $body))
            ? readString($body, 'description', 5000, true)
            : $existing['description'];
        $lieu = ($isPut || array_key_exists('lieu', $body))
            ? readString($body, 'lieu', 150, true)
            : $existing['lieu'];

        $contentChanged = (
            $titre !== $existing['titre']
            || $description !== $existing['description']
            || $lieu !== $existing['lieu']
        );
        // Toute modification du contenu repasse l'offre en attente de validation admin.
        $nextStatut = $contentChanged ? 'en_attente' : $existing['statut'];

        $update = $pdo->prepare(
            'UPDATE Offre_Stage
             SET titre = :titre, description = :description, lieu = :lieu, statut = :statut
             WHERE id = :id AND entreprise_id = :entreprise_id'
        );
        $update->execute([
            'titre' => $titre,
            'description' => $description,
            'lieu' => $lieu,
            'statut' => $nextStatut,
            'id' => $id,
            'entreprise_id' => $ownerId,
        ]);

        jsonResponse(['data' => fetchOfferById($pdo, $id)]);
    }

    // Admin : validation / refus (et mise à jour éventuelle des champs si fournis).
    $statut = array_key_exists('statut', $body)
        ? readEnum($body, 'statut', ['en_attente', 'validee', 'refusee'], true)
        : $existing['statut'];
    $titre = array_key_exists('titre', $body)
        ? readString($body, 'titre', 150, true)
        : $existing['titre'];
    $description = array_key_exists('description', $body)
        ? readString($body, 'description', 5000, true)
        : $existing['description'];
    $lieu = array_key_exists('lieu', $body)
        ? readString($body, 'lieu', 150, true)
        : $existing['lieu'];

    $update = $pdo->prepare(
        'UPDATE Offre_Stage
         SET titre = :titre, description = :description, lieu = :lieu, statut = :statut
         WHERE id = :id'
    );
    $update->execute([
        'titre' => $titre,
        'description' => $description,
        'lieu' => $lieu,
        'statut' => $statut,
        'id' => $id,
    ]);

    jsonResponse(['data' => fetchOfferById($pdo, $id)]);
}

if ($method === 'DELETE') {
    $user = requireRole(['admin', 'entreprise']);
    $role = $user['role'] ?? '';
    $id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
    if ($id <= 0) {
        errorResponse('Identifiant offre invalide.', 422);
    }

    $stmt = $pdo->prepare('SELECT id, entreprise_id FROM Offre_Stage WHERE id = :id LIMIT 1');
    $stmt->execute(['id' => $id]);
    $existing = $stmt->fetch();
    if (!$existing) {
        errorResponse('Offre introuvable.', 404);
    }

    if ($role === 'entreprise') {
        $ownerId = companyIdForUser($pdo, $user);
        if ($ownerId === null || $ownerId !== (int) $existing['entreprise_id']) {
            errorResponse('Accès interdit.', 403);
        }
    }

    // Récupère les CV liés avant la suppression en cascade SQL pour nettoyer le disque.
    $cvStmt = $pdo->prepare('SELECT cv_fichier FROM Candidature WHERE offre_id = :id AND cv_fichier IS NOT NULL');
    $cvStmt->execute(['id' => $id]);
    $cvPaths = $cvStmt->fetchAll(PDO::FETCH_COLUMN);

    $delete = $pdo->prepare('DELETE FROM Offre_Stage WHERE id = :id');
    $delete->execute(['id' => $id]);

    foreach ($cvPaths as $cvPath) {
        if (is_string($cvPath) && $cvPath !== '') {
            deleteStoredCv($cvPath);
        }
    }

    jsonResponse(['data' => ['id' => $id, 'deleted' => true]]);
}

requireMethod(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);
