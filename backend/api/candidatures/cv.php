<?php

declare(strict_types=1);

require_once __DIR__ . '/../../lib/bootstrap.php';

requireMethod(['GET']);

$user = requireAuth();
$pdo = db();
$role = $user['role'] ?? '';

$id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
if ($id <= 0) {
    errorResponse('Identifiant candidature invalide.', 422);
}

$stmt = $pdo->prepare(
    'SELECT c.id, c.cv_fichier, c.etudiant_id,
            et.utilisateur_id AS etudiant_utilisateur_id,
            o.entreprise_id,
            u.nom AS etudiant_nom, u.prenom AS etudiant_prenom
     FROM Candidature c
     INNER JOIN Offre_Stage o ON o.id = c.offre_id
     INNER JOIN Etudiant et ON et.id = c.etudiant_id
     INNER JOIN Utilisateur u ON u.id = et.utilisateur_id
     WHERE c.id = :id
     LIMIT 1'
);
$stmt->execute(['id' => $id]);
$row = $stmt->fetch();
if (!$row) {
    errorResponse('Candidature introuvable.', 404);
}

$authorized = false;
if ($role === 'admin') {
    $authorized = true;
} elseif ($role === 'etudiant') {
    $authorized = (int) $row['etudiant_utilisateur_id'] === (int) $user['id'];
} elseif ($role === 'entreprise') {
    $entStmt = $pdo->prepare('SELECT id FROM Entreprise WHERE utilisateur_id = :uid LIMIT 1');
    $entStmt->execute(['uid' => $user['id']]);
    $entreprise = $entStmt->fetch();
    $authorized = $entreprise && (int) $entreprise['id'] === (int) $row['entreprise_id'];
}

if (!$authorized) {
    errorResponse('Accès interdit.', 403);
}

$relativePath = (string) ($row['cv_fichier'] ?? '');
if ($relativePath === '') {
    errorResponse('Aucun CV associé à cette candidature.', 404);
}

// Protection anti path-traversal : seul le nom de fichier stocké dans cvUploadsDir() est lu.
$storedName = basename($relativePath);
if ($storedName === '' || !preg_match('/^[a-zA-Z0-9._-]+\.pdf$/i', $storedName)) {
    errorResponse('Fichier CV introuvable.', 404);
}

$fullPath = cvUploadsDir() . DIRECTORY_SEPARATOR . $storedName;
if (!is_file($fullPath) || !is_readable($fullPath)) {
    errorResponse('Fichier CV introuvable sur le serveur.', 404);
}

$download = isset($_GET['download']) && in_array(strtolower(trim((string) $_GET['download'])), ['1', 'true', 'yes'], true);
$rawLabel = trim(($row['etudiant_prenom'] ?? '') . '_' . ($row['etudiant_nom'] ?? ''));
$safeLabel = preg_replace('/[^a-zA-Z0-9_-]+/', '_', $rawLabel) ?: 'candidat';
$downloadName = "CV_{$safeLabel}_{$id}.pdf";

$size = filesize($fullPath);
header('Content-Type: application/pdf');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: private, max-age=0, must-revalidate');
header('Content-Disposition: ' . ($download ? 'attachment' : 'inline') . '; filename="' . $downloadName . '"');
if ($size !== false) {
    header('Content-Length: ' . $size);
}

readfile($fullPath);
exit;
