<?php

declare(strict_types=1);

require_once __DIR__ . '/../../lib/bootstrap.php';

$user = requireRole(['entreprise']);
$pdo = db();

function companyProfile(PDO $pdo, int $userId): ?array
{
    $stmt = $pdo->prepare(
        'SELECT e.id, e.utilisateur_id, u.nom, u.prenom, u.email, e.nom_entreprise, e.adresse, u.statut, u.created_at
         FROM Entreprise e
         INNER JOIN Utilisateur u ON u.id = e.utilisateur_id
         WHERE e.utilisateur_id = :uid
         LIMIT 1'
    );
    $stmt->execute(['uid' => $userId]);
    $profile = $stmt->fetch();

    return $profile ?: null;
}

function castCompanyProfile(array $profile): array
{
    $profile['id'] = (int) $profile['id'];
    $profile['utilisateur_id'] = (int) $profile['utilisateur_id'];

    return $profile;
}

if (method() === 'GET') {
    $profile = companyProfile($pdo, (int) $user['id']);
    if (!$profile) {
        errorResponse('Profil entreprise introuvable.', 404);
    }

    jsonResponse(['data' => castCompanyProfile($profile)]);
}

if (method() === 'PATCH') {
    $profile = companyProfile($pdo, (int) $user['id']);
    if (!$profile) {
        errorResponse('Profil entreprise introuvable.', 404);
    }

    $body = readJsonBody();

    // Mise à jour partielle : les champs absents conservent leur valeur actuelle.
    $nom = array_key_exists('nom', $body) ? readString($body, 'nom', 100, true) : $profile['nom'];
    $prenom = array_key_exists('prenom', $body) ? readString($body, 'prenom', 100, true) : $profile['prenom'];
    $email = array_key_exists('email', $body) ? readEmail($body, 'email', true) : $profile['email'];
    $nomEntreprise = array_key_exists('nom_entreprise', $body)
        ? readString($body, 'nom_entreprise', 150, true)
        : $profile['nom_entreprise'];
    $adresse = array_key_exists('adresse', $body) ? readString($body, 'adresse', 255) : $profile['adresse'];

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

        $updateEntreprise = $pdo->prepare(
            'UPDATE Entreprise SET nom_entreprise = :nom_entreprise, adresse = :adresse WHERE utilisateur_id = :uid'
        );
        $updateEntreprise->execute([
            'nom_entreprise' => $nomEntreprise,
            'adresse' => $adresse,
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

    $updated = castCompanyProfile(companyProfile($pdo, (int) $user['id']));

    // Synchroniser la session avec les informations modifiées.
    setCurrentUser(array_merge($user, [
        'nom' => $updated['nom'],
        'prenom' => $updated['prenom'],
        'email' => $updated['email'],
    ]));

    jsonResponse(['data' => $updated]);
}

requireMethod(['GET', 'PATCH']);
