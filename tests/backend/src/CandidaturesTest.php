<?php

declare(strict_types=1);

namespace ESTStage\Tests;

final class CandidaturesTest extends ApiTestCase
{
    public function testEtudiantCanApplyToValidatedOffer(): void
    {
        self::$pdo->exec("INSERT INTO Offre_Stage (id, titre, description, lieu, date_depot, statut, entreprise_id) VALUES
            (20, 'Stage Web', 'Desc', 'Casa', '2026-05-01', 'validee', 1)");

        $cookie = $this->loginAs('sara@est.ma');
        $response = $this->apiRequest('POST', '/candidatures/index.php', [
            'offre_id' => 20,
        ], $cookie);

        $this->assertSame(201, $response['status']);
        $this->assertNotEmpty($response['json']['data']['id'] ?? null);

        $stmt = self::$pdo->query("SELECT statut, etudiant_id, offre_id FROM Candidature WHERE offre_id = 20");
        $row = $stmt->fetch();
        $this->assertSame('en_attente', $row['statut'] ?? null);
        $this->assertSame(1, (int) ($row['etudiant_id'] ?? 0));
    }

    public function testEntrepriseCanAcceptCandidatureAndStageIsCreated(): void
    {
        self::$pdo->exec("INSERT INTO Offre_Stage (id, titre, description, lieu, date_depot, statut, entreprise_id) VALUES
            (21, 'Stage Web', 'Desc', 'Casa', '2026-05-01', 'validee', 1)");
        self::$pdo->exec("INSERT INTO Candidature (id, date_candidature, statut, etudiant_id, offre_id) VALUES
            (30, '2026-05-10', 'en_attente', 1, 21)");

        $cookie = $this->loginAs('contact@techmaroc.ma');
        $response = $this->apiRequest('PATCH', '/candidatures/index.php?id=30', [
            'statut' => 'acceptee',
        ], $cookie);

        $this->assertSame(200, $response['status']);
        $this->assertSame('acceptee', $response['json']['data']['statut'] ?? null);

        $stmt = self::$pdo->query("SELECT statut FROM Candidature WHERE id = 30");
        $this->assertSame('acceptee', $stmt->fetchColumn());

        $stmt = self::$pdo->query("SELECT candidature_id, statut FROM Stage WHERE candidature_id = 30");
        $stage = $stmt->fetch();
        $this->assertNotFalse($stage);
        $this->assertSame('en_cours', $stage['statut'] ?? null);
    }

    public function testEtudiantCannotUpdateCandidatureStatus(): void
    {
        self::$pdo->exec("INSERT INTO Offre_Stage (id, titre, description, lieu, date_depot, statut, entreprise_id) VALUES
            (22, 'Stage Web', 'Desc', 'Casa', '2026-05-01', 'validee', 1)");
        self::$pdo->exec("INSERT INTO Candidature (id, date_candidature, statut, etudiant_id, offre_id) VALUES
            (31, '2026-05-10', 'en_attente', 1, 22)");

        $cookie = $this->loginAs('sara@est.ma');
        $response = $this->apiRequest('PATCH', '/candidatures/index.php?id=31', [
            'statut' => 'acceptee',
        ], $cookie);

        $this->assertSame(403, $response['status']);
    }
}
