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
        'SELECT c.id, c.date_candidature, c.statut, c.etudiant_id, c.offre_id, c.cv_fichier,
                o.titre AS offre_titre, o.entreprise_id,
                e.nom_entreprise AS entreprise,
                u.nom AS etudiant_nom, u.prenom AS etudiant_prenom, u.email AS etudiant_email
         FROM Candidature c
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

    $sql .= ' ORDER BY c.date_candidature DESC, c.id DESC';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll();
    foreach ($rows as &$row) {
        $row['id'] = (int) $row['id'];
        $row['etudiant_id'] = (int) $row['etudiant_id'];
        $row['offre_id'] = (int) $row['offre_id'];
        $row['entreprise_id'] = $row['entreprise_id'] !== null ? (int) $row['entreprise_id'] : null;
    }
    jsonResponse(['data' => $rows]);
}

if ($method === 'POST') {
    requireRole(['etudiant']);

    $contentType = strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? ''));
    $isMultipart = str_starts_with($contentType, 'multipart/form-data') || !empty($_FILES);
    $body = $isMultipart ? $_POST : readJsonBody();
    $offreId = readInt($body, 'offre_id', true);

    $stmt = $pdo->prepare('SELECT id FROM Etudiant WHERE utilisateur_id = :uid LIMIT 1');
    $stmt->execute(['uid' => $user['id']]);
    $etudiant = $stmt->fetch();
    if (!$etudiant) {
        errorResponse("Profil étudiant introuvable pour cet utilisateur.", 422);
    }

    $stmt = $pdo->prepare("SELECT id, statut FROM Offre_Stage WHERE id = :id LIMIT 1");
    $stmt->execute(['id' => $offreId]);
    $offer = $stmt->fetch();
    if (!$offer) {
        errorResponse('Offre introuvable.', 404);
    }
    if (($offer['statut'] ?? '') !== 'validee') {
        errorResponse("Cette offre n'est pas disponible.", 422);
    }

    // Anti-doublon applicatif : la contrainte UNIQUE uniq_candidature reste le garde-fou final.
    $stmt = $pdo->prepare('SELECT id FROM Candidature WHERE etudiant_id = :etudiant_id AND offre_id = :offre_id LIMIT 1');
    $stmt->execute(['etudiant_id' => $etudiant['id'], 'offre_id' => $offreId]);
    if ($stmt->fetch()) {
        errorResponse('Vous avez déjà postulé à cette offre.', 409);
    }

    // CV requis pour le formulaire multipart. Le JSON sans CV reste accepté pour
    // préserver la compatibilité avec les clients existants de l'API.
    $cvFile = $_FILES['cv'] ?? null;
    $hasCvUpload = is_array($cvFile) && (int) ($cvFile['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE;
    if ($isMultipart && !$hasCvUpload) {
        errorResponse('Le fichier CV est requis.', 422);
    }

    $cvFichier = null;
    if ($hasCvUpload) {
        $cvFichier = storeCvUpload($cvFile);
    }

    try {
        $insert = $pdo->prepare(
            'INSERT INTO Candidature (date_candidature, statut, etudiant_id, offre_id, cv_fichier)
             VALUES (CURDATE(), :statut, :etudiant_id, :offre_id, :cv_fichier)'
        );
        $insert->execute([
            'statut' => 'en_attente',
            'etudiant_id' => (int) $etudiant['id'],
            'offre_id' => $offreId,
            'cv_fichier' => $cvFichier,
        ]);
    } catch (PDOException $e) {
        deleteStoredCv($cvFichier);
        // Deux candidatures simultanées : la contrainte UNIQUE (etudiant_id, offre_id) tranche.
        if (($e->errorInfo[1] ?? null) === 1062) {
            errorResponse('Vous avez déjà postulé à cette offre.', 409);
        }
        errorResponse("Impossible d'enregistrer la candidature.", 500);
    }

    jsonResponse(['data' => [
        'id' => (int) $pdo->lastInsertId(),
        'offre_id' => $offreId,
        'cv_fichier' => $cvFichier,
    ]], 201);
}

if ($method === 'PATCH') {
    requireRole(['admin', 'entreprise']);
    $id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
    if ($id <= 0) {
        errorResponse('Identifiant candidature invalide.', 422);
    }
    $body = readJsonBody();
    $statut = readEnum($body, 'statut', ['en_attente', 'acceptee', 'refusee'], true);

    $sql = 'SELECT c.id, c.statut, c.etudiant_id, c.offre_id, o.entreprise_id
            FROM Candidature c
            INNER JOIN Offre_Stage o ON o.id = c.offre_id
            WHERE c.id = :id LIMIT 1';
    $stmt = $pdo->prepare($sql);
    $stmt->execute(['id' => $id]);
    $candidature = $stmt->fetch();
    if (!$candidature) {
        errorResponse('Candidature introuvable.', 404);
    }

    if ($role === 'entreprise') {
        $stmt = $pdo->prepare('SELECT id FROM Entreprise WHERE utilisateur_id = :uid LIMIT 1');
        $stmt->execute(['uid' => $user['id']]);
        $entreprise = $stmt->fetch();
        if (!$entreprise || (int) $entreprise['id'] !== (int) $candidature['entreprise_id']) {
            errorResponse('Accès interdit.', 403);
        }
    }

    $pdo->beginTransaction();
    try {
        $update = $pdo->prepare('UPDATE Candidature SET statut = :statut WHERE id = :id');
        $update->execute(['statut' => $statut, 'id' => $id]);

        // Quand une candidature est acceptée, on crée un suivi de stage si absent.
        if ($statut === 'acceptee') {
            $check = $pdo->prepare('SELECT id FROM Stage WHERE candidature_id = :cid LIMIT 1');
            $check->execute(['cid' => $id]);
            if (!$check->fetch()) {
                $insertStage = $pdo->prepare(
                    'INSERT INTO Stage (candidature_id, statut, date_debut, date_fin)
                     VALUES (:cid, :statut, NULL, NULL)'
                );
                $insertStage->execute(['cid' => $id, 'statut' => 'en_cours']);
            }
        }

        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        errorResponse('Impossible de mettre à jour la candidature.', 500);
    }

    jsonResponse(['data' => ['id' => $id, 'statut' => $statut]]);
}

requireMethod(['GET', 'POST', 'PATCH']);
