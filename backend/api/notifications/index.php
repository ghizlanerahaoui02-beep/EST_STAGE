<?php

declare(strict_types=1);

require_once __DIR__ . '/../../lib/bootstrap.php';

$user = requireAuth();
$pdo = db();
$userId = (int) $user['id'];
$method = method();

if ($method === 'GET') {
    $stmt = $pdo->prepare(
        'SELECT id, utilisateur_id, candidature_id, titre, message, type, lu, created_at
         FROM Notification
         WHERE utilisateur_id = :uid
         ORDER BY created_at DESC, id DESC'
    );
    $stmt->execute(['uid' => $userId]);
    $rows = $stmt->fetchAll();

    $unreadCount = 0;
    foreach ($rows as &$row) {
        $row['id'] = (int) $row['id'];
        $row['utilisateur_id'] = (int) $row['utilisateur_id'];
        $row['candidature_id'] = $row['candidature_id'] !== null ? (int) $row['candidature_id'] : null;
        $row['lu'] = (bool) $row['lu'];
        if (!$row['lu']) {
            $unreadCount++;
        }
    }

    jsonResponse([
        'data' => $rows,
        'unread_count' => $unreadCount,
    ]);
}

if ($method === 'PATCH') {
    $body = readJsonBody();
    $markAll = !empty($body['all']);

    if ($markAll) {
        $stmt = $pdo->prepare('UPDATE Notification SET lu = 1 WHERE utilisateur_id = :uid AND lu = 0');
        $stmt->execute(['uid' => $userId]);
        jsonResponse(['data' => ['updated' => $stmt->rowCount(), 'all' => true]]);
    }

    $id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
    if ($id <= 0) {
        errorResponse('Identifiant notification invalide.', 422);
    }

    $stmt = $pdo->prepare('SELECT id, utilisateur_id FROM Notification WHERE id = :id LIMIT 1');
    $stmt->execute(['id' => $id]);
    $notif = $stmt->fetch();
    if (!$notif) {
        errorResponse('Notification introuvable.', 404);
    }
    if ((int) $notif['utilisateur_id'] !== $userId) {
        errorResponse('Accès interdit.', 403);
    }

    $update = $pdo->prepare('UPDATE Notification SET lu = 1 WHERE id = :id AND utilisateur_id = :uid');
    $update->execute(['id' => $id, 'uid' => $userId]);

    jsonResponse(['data' => ['id' => $id, 'lu' => true]]);
}

requireMethod(['GET', 'PATCH']);
