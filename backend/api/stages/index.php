<?php

declare(strict_types=1);

require_once __DIR__ . '/../../lib/bootstrap.php';

$user = requireAuth();
$pdo = db();
$role = $user['role'] ?? '';
$method = method();

function stageSelectSql(): string
{
    return 'SELECT s.id, s.candidature_id, s.statut, s.date_debut, s.date_fin,
                   c.offre_id, c.etudiant_id, c.date_candidature, c.cv_fichier,
                   o.titre AS offre_titre, o.description AS offre_description, o.lieu AS offre_lieu, o.entreprise_id,
                   e.nom_entreprise AS entreprise, e.adresse AS entreprise_adresse,
                   et.filiere AS etudiant_filiere, et.niveau AS etudiant_niveau,
                   u.nom AS etudiant_nom, u.prenom AS etudiant_prenom, u.email AS etudiant_email
            FROM Stage s
            INNER JOIN Candidature c ON c.id = s.candidature_id
            INNER JOIN Offre_Stage o ON o.id = c.offre_id
            LEFT JOIN Entreprise e ON e.id = o.entreprise_id
            INNER JOIN Etudiant et ON et.id = c.etudiant_id
            INNER JOIN Utilisateur u ON u.id = et.utilisateur_id';
}

function castStageRow(array $row): array
{
    $row['id'] = (int) $row['id'];
    $row['candidature_id'] = (int) $row['candidature_id'];
    $row['offre_id'] = (int) $row['offre_id'];
    $row['etudiant_id'] = (int) $row['etudiant_id'];
    $row['entreprise_id'] = $row['entreprise_id'] !== null ? (int) $row['entreprise_id'] : null;
    $row['has_cv'] = !empty($row['cv_fichier']);

    return $row;
}

function readOptionalDate(array $body, string $key): ?string
{
    if (!array_key_exists($key, $body) || $body[$key] === null || trim((string) $body[$key]) === '') {
        return null;
    }
    if (!is_string($body[$key])) {
        errorResponse("Date invalide pour '{$key}'.", 422);
    }
    $value = trim($body[$key]);
    $dt = DateTimeImmutable::createFromFormat('Y-m-d', $value);
    $errors = DateTimeImmutable::getLastErrors();
    if ($dt === false || ($errors !== false && ($errors['warning_count'] > 0 || $errors['error_count'] > 0)) || $dt->format('Y-m-d') !== $value) {
        errorResponse("Format de date invalide pour '{$key}' (YYYY-MM-DD attendu).", 422);
    }

    return $value;
}

function fetchStageById(PDO $pdo, int $id): ?array
{
    $stmt = $pdo->prepare(stageSelectSql() . ' WHERE s.id = :id LIMIT 1');
    $stmt->execute(['id' => $id]);
    $row = $stmt->fetch();

    return $row ? castStageRow($row) : null;
}

if ($method === 'GET') {
    if (isset($_GET['id'])) {
        $id = (int) $_GET['id'];
        if ($id <= 0) {
            errorResponse('Identifiant stage invalide.', 422);
        }

        $stage = fetchStageById($pdo, $id);
        if (!$stage) {
            errorResponse('Stage introuvable.', 404);
        }

        if ($role === 'admin') {
            // autorisé
        } elseif ($role === 'etudiant') {
            $stmt = $pdo->prepare('SELECT id FROM Etudiant WHERE utilisateur_id = :uid LIMIT 1');
            $stmt->execute(['uid' => $user['id']]);
            $etudiant = $stmt->fetch();
            if (!$etudiant || (int) $etudiant['id'] !== $stage['etudiant_id']) {
                errorResponse('Accès interdit.', 403);
            }
        } elseif ($role === 'entreprise') {
            $stmt = $pdo->prepare('SELECT id FROM Entreprise WHERE utilisateur_id = :uid LIMIT 1');
            $stmt->execute(['uid' => $user['id']]);
            $entreprise = $stmt->fetch();
            if (!$entreprise || (int) $entreprise['id'] !== (int) $stage['entreprise_id']) {
                errorResponse('Accès interdit.', 403);
            }
        } else {
            errorResponse('Accès interdit.', 403);
        }

        jsonResponse(['data' => $stage]);
    }

    $params = [];
    $where = [];
    $sql = stageSelectSql();

    if ($role === 'admin') {
        // no role filter
    } elseif ($role === 'etudiant') {
        $stmt = $pdo->prepare('SELECT id FROM Etudiant WHERE utilisateur_id = :uid LIMIT 1');
        $stmt->execute(['uid' => $user['id']]);
        $etudiant = $stmt->fetch();
        if (!$etudiant) {
            jsonResponse(['data' => []]);
        }
        $where[] = 'c.etudiant_id = :etudiant_id';
        $params['etudiant_id'] = (int) $etudiant['id'];
    } elseif ($role === 'entreprise') {
        $stmt = $pdo->prepare('SELECT id FROM Entreprise WHERE utilisateur_id = :uid LIMIT 1');
        $stmt->execute(['uid' => $user['id']]);
        $entreprise = $stmt->fetch();
        if (!$entreprise) {
            jsonResponse(['data' => []]);
        }
        $where[] = 'o.entreprise_id = :entreprise_id';
        $params['entreprise_id'] = (int) $entreprise['id'];
    } else {
        errorResponse('Accès interdit.', 403);
    }

    if (isset($_GET['statut']) && trim((string) $_GET['statut']) !== '') {
        $statutFilter = trim((string) $_GET['statut']);
        if (!in_array($statutFilter, ['en_cours', 'termine', 'annule'], true)) {
            errorResponse('Statut invalide.', 422);
        }
        $where[] = 's.statut = :statut_filter';
        $params['statut_filter'] = $statutFilter;
    }

    if ($where) {
        $sql .= ' WHERE ' . implode(' AND ', $where);
    }

    $sql .= ' ORDER BY s.id DESC';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll();
    foreach ($rows as &$row) {
        $row = castStageRow($row);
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

    $sql = 'SELECT s.id, s.statut, s.date_debut, s.date_fin, o.entreprise_id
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

    $statut = array_key_exists('statut', $body)
        ? readEnum($body, 'statut', ['en_cours', 'termine', 'annule'], true)
        : $stage['statut'];
    $dateDebut = array_key_exists('date_debut', $body)
        ? readOptionalDate($body, 'date_debut')
        : $stage['date_debut'];
    $dateFin = array_key_exists('date_fin', $body)
        ? readOptionalDate($body, 'date_fin')
        : $stage['date_fin'];

    if ($dateDebut !== null && $dateFin !== null && $dateFin < $dateDebut) {
        errorResponse('La date de fin ne peut pas être antérieure à la date de début.', 422);
    }

    $update = $pdo->prepare(
        'UPDATE Stage SET statut = :statut, date_debut = :date_debut, date_fin = :date_fin WHERE id = :id'
    );
    $update->execute([
        'statut' => $statut,
        'date_debut' => $dateDebut,
        'date_fin' => $dateFin,
        'id' => $id,
    ]);

    jsonResponse(['data' => fetchStageById($pdo, $id)]);
}

requireMethod(['GET', 'PATCH']);
