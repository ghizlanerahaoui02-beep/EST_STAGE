<?php

declare(strict_types=1);

/** Couche accès aux données : uniquement du SQL. */
final class UserRepository
{
    public function __construct(private PDO $pdo)
    {
    }

    public function findByEmail(string $email): ?array
    {
        $stmt = $this->pdo->prepare(
            'SELECT id, nom, prenom, email, mot_de_passe, role, statut
             FROM Utilisateur WHERE email = :email LIMIT 1'
        );
        $stmt->execute(['email' => $email]);

        return $stmt->fetch() ?: null;
    }

    public function create(string $nom, string $prenom, string $email, string $hash, string $role): int
    {
        $stmt = $this->pdo->prepare(
            'INSERT INTO Utilisateur (nom, prenom, email, mot_de_passe, role)
             VALUES (:nom, :prenom, :email, :hash, :role)'
        );
        $stmt->execute(compact('nom', 'prenom', 'email', 'hash', 'role'));

        return (int) $this->pdo->lastInsertId();
    }

    public function createEtudiant(int $userId, ?string $filiere, ?string $niveau): void
    {
        $this->pdo->prepare(
            'INSERT INTO Etudiant (utilisateur_id, filiere, niveau) VALUES (?, ?, ?)'
        )->execute([$userId, $filiere, $niveau]);
    }

    public function createEntreprise(int $userId, string $nomEntreprise, ?string $adresse): void
    {
        $this->pdo->prepare(
            'INSERT INTO Entreprise (utilisateur_id, nom_entreprise, adresse) VALUES (?, ?, ?)'
        )->execute([$userId, $nomEntreprise, $adresse]);
    }

    public function transaction(callable $work): mixed
    {
        $this->pdo->beginTransaction();
        try {
            $result = $work();
            $this->pdo->commit();

            return $result;
        } catch (Throwable $e) {
            $this->pdo->rollBack();
            throw $e;
        }
    }
}
