<?php

declare(strict_types=1);

namespace ESTStage\Tests;

final class StudentProfileTest extends ApiTestCase
{
    public function testEtudiantCanViewOwnProfile(): void
    {
        $cookie = $this->loginAs('sara@est.ma');
        $response = $this->apiRequest('GET', '/etudiant/profil.php', null, $cookie);

        $this->assertSame(200, $response['status'], $response['raw']);
        $data = $response['json']['data'] ?? [];
        $this->assertSame('Sara', $data['prenom'] ?? null);
        $this->assertSame('Etudiant', $data['nom'] ?? null);
        $this->assertSame('sara@est.ma', $data['email'] ?? null);
        $this->assertSame('GI', $data['filiere'] ?? null);
        $this->assertSame('DUT2', $data['niveau'] ?? null);
    }

    public function testEtudiantCanUpdateOwnProfile(): void
    {
        $cookie = $this->loginAs('sara@est.ma');
        $response = $this->apiRequest('PATCH', '/etudiant/profil.php', [
            'nom' => 'El Idrissi',
            'prenom' => 'Sara',
            'email' => 'sara.idrissi@est.ma',
            'filiere' => 'Génie Logiciel',
            'niveau' => 'DUT3',
        ], $cookie);

        $this->assertSame(200, $response['status'], $response['raw']);
        $this->assertSame('El Idrissi', $response['json']['data']['nom'] ?? null);
        $this->assertSame('sara.idrissi@est.ma', $response['json']['data']['email'] ?? null);
        $this->assertSame('Génie Logiciel', $response['json']['data']['filiere'] ?? null);
        $this->assertSame('DUT3', $response['json']['data']['niveau'] ?? null);

        // La session régénérée doit refléter les nouvelles informations.
        $me = $this->apiRequest('GET', '/auth/me.php', null, $response['cookie']);
        $this->assertSame(200, $me['status']);
        $this->assertSame('El Idrissi', $me['json']['user']['nom'] ?? null);
        $this->assertSame('sara.idrissi@est.ma', $me['json']['user']['email'] ?? null);

        $row = self::$pdo->query('SELECT nom, email FROM Utilisateur WHERE id = 2')->fetch();
        $this->assertSame('El Idrissi', $row['nom']);
        $this->assertSame('sara.idrissi@est.ma', $row['email']);

        $etudiant = self::$pdo->query('SELECT filiere, niveau FROM Etudiant WHERE utilisateur_id = 2')->fetch();
        $this->assertSame('Génie Logiciel', $etudiant['filiere']);
        $this->assertSame('DUT3', $etudiant['niveau']);
    }

    public function testProfileUpdateRejectsDuplicateEmailAndInvalidData(): void
    {
        $cookie = $this->loginAs('sara@est.ma');

        $duplicate = $this->apiRequest('PATCH', '/etudiant/profil.php', [
            'email' => 'youssef@est.ma',
        ], $cookie);
        $this->assertSame(409, $duplicate['status']);

        $invalid = $this->apiRequest('PATCH', '/etudiant/profil.php', [
            'nom' => '',
            'email' => 'pas-un-email',
        ], $cookie);
        $this->assertSame(422, $invalid['status']);

        // Aucune modification partielle ne doit avoir été appliquée.
        $email = self::$pdo->query('SELECT email FROM Utilisateur WHERE id = 2')->fetchColumn();
        $this->assertSame('sara@est.ma', $email);
        $nom = self::$pdo->query('SELECT nom FROM Utilisateur WHERE id = 2')->fetchColumn();
        $this->assertSame('Etudiant', $nom);
    }

    public function testProfileIsForbiddenForOtherRolesAndAnonymous(): void
    {
        $anonymous = $this->apiRequest('GET', '/etudiant/profil.php');
        $this->assertSame(401, $anonymous['status']);

        $entreprise = $this->loginAs('contact@techmaroc.ma');
        $response = $this->apiRequest('GET', '/etudiant/profil.php', null, $entreprise);
        $this->assertSame(403, $response['status']);

        $admin = $this->loginAs('admin@est.ma');
        $response = $this->apiRequest('PATCH', '/etudiant/profil.php', ['nom' => 'Hack'], $admin);
        $this->assertSame(403, $response['status']);
    }
}
