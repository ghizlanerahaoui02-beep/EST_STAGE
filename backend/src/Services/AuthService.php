<?php

declare(strict_types=1);

/** Couche métier : règles d'inscription et de connexion (sans HTTP ni SQL). */
final class AuthService
{
    public function __construct(private UserRepository $users)
    {
    }

    public function register(array $data): array
    {
        if ($this->users->findByEmail($data['email']) !== null) {
            throw new AuthException('Cet e-mail est déjà utilisé.', 409);
        }

        $hash = password_hash($data['password'], PASSWORD_DEFAULT);

        try {
            $id = $this->users->transaction(function () use ($data, $hash): int {
                $id = $this->users->create($data['nom'], $data['prenom'], $data['email'], $hash, $data['role']);

                if ($data['role'] === 'etudiant') {
                    $this->users->createEtudiant($id, $data['filiere'], $data['niveau']);
                } else {
                    $this->users->createEntreprise($id, $data['nom_entreprise'], $data['adresse']);
                }

                return $id;
            });
        } catch (PDOException $e) {
            // Deux inscriptions simultanées : la contrainte UNIQUE tranche (1062 = doublon).
            if (($e->errorInfo[1] ?? null) === 1062) {
                throw new AuthException('Cet e-mail est déjà utilisé.', 409);
            }
            throw $e;
        }

        return [
            'id' => $id,
            'nom' => $data['nom'],
            'prenom' => $data['prenom'],
            'email' => $data['email'],
            'role' => $data['role'],
            'statut' => 'actif',
        ];
    }

    public function authenticate(string $email, string $password): array
    {
        $user = $this->users->findByEmail($email);

        if ($user === null || !password_verify($password, $user['mot_de_passe'])) {
            throw new AuthException('Identifiants invalides.', 401);
        }
        if ($user['statut'] !== 'actif') {
            throw new AuthException('Ce compte est désactivé.', 403);
        }

        unset($user['mot_de_passe']);
        $user['id'] = (int) $user['id'];

        return $user;
    }
}
