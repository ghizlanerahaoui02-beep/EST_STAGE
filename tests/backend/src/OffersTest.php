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

    public function testOfferListCanBeFilteredByKeywordLocationAndCompany(): void
    {
        self::$pdo->exec("INSERT INTO Offre_Stage (titre, description, lieu, date_depot, statut, entreprise_id) VALUES
            ('Stage Web React', 'Frontend', 'Casablanca', '2026-05-01', 'validee', 1),
            ('Stage Data', 'Analyse', 'Rabat', '2026-05-02', 'validee', 1),
            ('Stage Sécurité', 'Réseau', 'Casablanca', '2026-05-03', 'validee', 2)");

        $lieu = $this->apiRequest('GET', '/offers/index.php?lieu=casa');
        $this->assertSame(200, $lieu['status'], $lieu['raw']);
        $this->assertSame(['Stage Sécurité', 'Stage Web React'], array_column($lieu['json']['data'], 'titre'));

        $entreprise = $this->apiRequest('GET', '/offers/index.php?entreprise=Secure');
        $this->assertSame(['Stage Sécurité'], array_column($entreprise['json']['data'], 'titre'));

        $q = $this->apiRequest('GET', '/offers/index.php?q=Data');
        $this->assertSame(['Stage Data'], array_column($q['json']['data'], 'titre'));

        $combined = $this->apiRequest('GET', '/offers/index.php?lieu=Casa&entreprise=TechMaroc&q=Web');
        $this->assertSame(['Stage Web React'], array_column($combined['json']['data'], 'titre'));

        $none = $this->apiRequest('GET', '/offers/index.php?lieu=Agadir');
        $this->assertSame(200, $none['status']);
        $this->assertSame([], $none['json']['data']);
    }

    public function testOfferDetailReturnsCompanyInfoAndHidesNonValidatedOffers(): void
    {
        self::$pdo->exec("INSERT INTO Offre_Stage (id, titre, description, lieu, date_depot, statut, entreprise_id) VALUES
            (30, 'Offre validée', 'Description complète', 'Casablanca', '2026-05-01', 'validee', 1),
            (31, 'Offre en attente', 'Pas encore visible', 'Rabat', '2026-05-02', 'en_attente', 1)");

        $detail = $this->apiRequest('GET', '/offers/index.php?id=30');
        $this->assertSame(200, $detail['status'], $detail['raw']);
        $this->assertSame('Offre validée', $detail['json']['data']['titre'] ?? null);
        $this->assertSame('Description complète', $detail['json']['data']['description'] ?? null);
        $this->assertSame('TechMaroc', $detail['json']['data']['entreprise'] ?? null);
        $this->assertSame('Casablanca', $detail['json']['data']['entreprise_adresse'] ?? null);
        $this->assertSame('Casablanca', $detail['json']['data']['lieu'] ?? null);
        $this->assertSame(1, $detail['json']['data']['entreprise_id'] ?? null);

        $hidden = $this->apiRequest('GET', '/offers/index.php?id=31');
        $this->assertSame(404, $hidden['status']);

        $missing = $this->apiRequest('GET', '/offers/index.php?id=999');
        $this->assertSame(404, $missing['status']);

        $invalid = $this->apiRequest('GET', '/offers/index.php?id=abc');
        $this->assertSame(422, $invalid['status']);

        // L'admin peut consulter le détail d'une offre non validée.
        $adminCookie = $this->loginAs('admin@est.ma');
        $adminDetail = $this->apiRequest('GET', '/offers/index.php?id=31', null, $adminCookie);
        $this->assertSame(200, $adminDetail['status']);
        $this->assertSame('en_attente', $adminDetail['json']['data']['statut'] ?? null);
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
