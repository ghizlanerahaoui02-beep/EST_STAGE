<?php

declare(strict_types=1);

require_once __DIR__ . '/../../lib/bootstrap.php';

$user = requireRole(['etudiant']);
$pdo = db();

function studentProfile(PDO $pdo, int $userId): ?array
{
    $stmt = $pdo->prepare(
        'SELECT et.id, et.utilisateur_id, u.nom, u.prenom, u.email, et.filiere, et.niveau, u.statut, u.created_at
         FROM Etudiant et
         INNER JOIN Utilisateur u ON u.id = et.utilisateur_id
         WHERE et.utilisateur_id = :uid
         LIMIT 1'
    );
    $stmt->execute(['uid' => $userId]);
    $profile = $stmt->fetch();

    return $profile ?: null;
}

function castStudentProfile(array $profile): array
{
    $profile['id'] = (int) $profile['id'];
    $profile['utilisateur_id'] = (int) $profile['utilisateur_id'];

    return $profile;
}

if (method() === 'GET') {
    $profile = studentProfile($pdo, (int) $user['id']);
    if (!$profile) {
        errorResponse('Profil étudiant introuvable.', 404);
    }

    jsonResponse(['data' => castStudentProfile($profile)]);
}

if (method() === 'PATCH') {
    $profile = studentProfile($pdo, (int) $user['id']);
    if (!$profile) {
        errorResponse('Profil étudiant introuvable.', 404);
    }

    $body = readJsonBody();

    // Mise à jour partielle : les champs absents conservent leur valeur actuelle.
    $nom = array_key_exists('nom', $body) ? readString($body, 'nom', 100, true) : $profile['nom'];
    $prenom = array_key_exists('prenom', $body) ? readString($body, 'prenom', 100, true) : $profile['prenom'];
    $email = array_key_exists('email', $body) ? readEmail($body, 'email', true) : $profile['email'];
    $filiere = array_key_exists('filiere', $body) ? readString($body, 'filiere', 100) : $profile['filiere'];
    $niveau = array_key_exists('niveau', $body) ? readString($body, 'niveau', 100) : $profile['niveau'];

    if (strlen($email) > 190) {
        errorResponse('Adresse e-mail trop longue.', 422);
    }

    $stmt = $pdo->prepare('SELECT id FROM Utilisateur WHERE email = :email AND id <> :id LIMIT 1');
    $stmt->execute(['email' => $email, 'id' => (int) $user['id']]);
    if ($stmt->fetch()) {
        errorResponse('Cet e-mail est déjà utilisé.', 409);
    }

    try {
        $pdo->beginTransaction();

        $updateUser = $pdo->prepare(
            'UPDATE Utilisateur SET nom = :nom, prenom = :prenom, email = :email WHERE id = :id'
        );
        $updateUser->execute([
            'nom' => $nom,
            'prenom' => $prenom,
            'email' => $email,
            'id' => (int) $user['id'],
        ]);

        $updateEtudiant = $pdo->prepare(
            'UPDATE Etudiant SET filiere = :filiere, niveau = :niveau WHERE utilisateur_id = :uid'
        );
        $updateEtudiant->execute([
            'filiere' => $filiere,
            'niveau' => $niveau,
            'uid' => (int) $user['id'],
        ]);

        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        if ($e instanceof PDOException && ($e->errorInfo[1] ?? null) === 1062) {
            errorResponse('Cet e-mail est déjà utilisé.', 409);
        }
        errorResponse('Impossible de mettre à jour le profil.', 500);
    }

    $updated = castStudentProfile(studentProfile($pdo, (int) $user['id']));

    // La session contient nom/prénom/e-mail : on la synchronise avec le profil modifié.
    setCurrentUser(array_merge($user, [
        'nom' => $updated['nom'],
        'prenom' => $updated['prenom'],
        'email' => $updated['email'],
    ]));

    jsonResponse(['data' => $updated]);
}

requireMethod(['GET', 'PATCH']);
