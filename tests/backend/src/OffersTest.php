<?php

declare(strict_types=1);

namespace ESTStage\Tests;

final class OffersTest extends ApiTestCase
{
    public function testPublicListShowsOnlyValidatedOffers(): void
    {
        $pdo = self::$pdo;
        $pdo->exec("INSERT INTO Offre_Stage (titre, description, lieu, date_depot, statut, entreprise_id) VALUES
            ('Offre validee', 'Desc', 'Casa', '2026-05-01', 'validee', 1),
            ('Offre en attente', 'Desc', 'Rabat', '2026-05-02', 'en_attente', 1)");

        $response = $this->apiRequest('GET', '/offers/index.php');

        $this->assertSame(200, $response['status']);
        $titles = array_column($response['json']['data'] ?? [], 'titre');
        $this->assertContains('Offre validee', $titles);
        $this->assertNotContains('Offre en attente', $titles);
    }

    public function testEntrepriseCanCreateOffer(): void
    {
        $cookie = $this->loginAs('contact@techmaroc.ma');

        $response = $this->apiRequest('POST', '/offers/index.php', [
            'titre' => 'Stage PHP',
            'description' => 'Mission backend',
            'lieu' => 'Casablanca',
        ], $cookie);

        $this->assertSame(201, $response['status']);
        $this->assertSame('en_attente', $response['json']['data']['statut'] ?? null);
        $this->assertSame('Stage PHP', $response['json']['data']['titre'] ?? null);

        $stmt = self::$pdo->query("SELECT COUNT(*) FROM Offre_Stage WHERE titre = 'Stage PHP'");
        $this->assertSame('1', (string) $stmt->fetchColumn());
    }

    public function testEtudiantCannotCreateOffer(): void
    {
        $cookie = $this->loginAs('sara@est.ma');

        $response = $this->apiRequest('POST', '/offers/index.php', [
            'titre' => 'Interdit',
            'description' => 'Ne doit pas passer',
            'lieu' => 'Casa',
        ], $cookie);

        $this->assertSame(403, $response['status']);
    }

    public function testAdminCanValidateOffer(): void
    {
        self::$pdo->exec("INSERT INTO Offre_Stage (id, titre, description, lieu, date_depot, statut, entreprise_id) VALUES
            (10, 'A valider', 'Desc', 'Casa', '2026-05-01', 'en_attente', 1)");

        $cookie = $this->loginAs('admin@est.ma');
        $response = $this->apiRequest('PATCH', '/offers/index.php?id=10', [
            'statut' => 'validee',
        ], $cookie);

        $this->assertSame(200, $response['status']);
        $this->assertSame('validee', $response['json']['data']['statut'] ?? null);

        $stmt = self::$pdo->query('SELECT statut FROM Offre_Stage WHERE id = 10');
        $this->assertSame('validee', $stmt->fetchColumn());
    }
}
