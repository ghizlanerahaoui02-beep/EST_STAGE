<?php

declare(strict_types=1);

namespace ESTStage\Tests;

final class EntrepriseModuleTest extends ApiTestCase
{
    /** @var string[] */
    private array $uploadedCvs = [];

    protected function tearDown(): void
    {
        foreach ($this->uploadedCvs as $relativePath) {
            $fullPath = dirname(__DIR__, 3) . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $relativePath);
            if (is_file($fullPath)) {
                @unlink($fullPath);
            }
        }
        parent::tearDown();
    }

    private function createTempPdf(string $name = 'cv.pdf'): string
    {
        $path = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'est_stage_ent_' . bin2hex(random_bytes(6)) . '_' . $name;
        file_put_contents($path, "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n");

        return $path;
    }

    public function testEntrepriseCanViewAndUpdateOwnProfile(): void
    {
        $cookie = $this->loginAs('contact@techmaroc.ma');

        $get = $this->apiRequest('GET', '/entreprise/profil.php', null, $cookie);
        $this->assertSame(200, $get['status'], $get['raw']);
        $this->assertSame('TechMaroc', $get['json']['data']['nom_entreprise'] ?? null);
        $this->assertSame('Casablanca', $get['json']['data']['adresse'] ?? null);

        $patch = $this->apiRequest('PATCH', '/entreprise/profil.php', [
            'nom' => 'Benjelloun',
            'prenom' => 'Amine',
            'email' => 'rh@techmaroc.ma',
            'nom_entreprise' => 'TechMaroc SA',
            'adresse' => 'Technopark Casablanca',
        ], $cookie);
        $this->assertSame(200, $patch['status'], $patch['raw']);
        $this->assertSame('TechMaroc SA', $patch['json']['data']['nom_entreprise'] ?? null);
        $this->assertSame('Technopark Casablanca', $patch['json']['data']['adresse'] ?? null);
        $this->assertSame('rh@techmaroc.ma', $patch['json']['data']['email'] ?? null);

        // La session est synchronisée.
        $me = $this->apiRequest('GET', '/auth/me.php', null, $patch['cookie']);
        $this->assertSame(200, $me['status']);
        $this->assertSame('rh@techmaroc.ma', $me['json']['user']['email'] ?? null);
        $this->assertSame('Amine', $me['json']['user']['prenom'] ?? null);

        // Doublon d'email refusé.
        $dup = $this->apiRequest('PATCH', '/entreprise/profil.php', [
            'email' => 'contact@secureit.ma',
        ], $patch['cookie']);
        $this->assertSame(409, $dup['status']);

        // Non autorisé pour étudiant, admin, anonyme.
        $this->assertSame(401, $this->apiRequest('GET', '/entreprise/profil.php')['status']);
        $this->assertSame(403, $this->apiRequest('GET', '/entreprise/profil.php', null, $this->loginAs('sara@est.ma'))['status']);
        $this->assertSame(403, $this->apiRequest('GET', '/entreprise/profil.php', null, $this->loginAs('admin@est.ma'))['status']);
    }

    public function testEntrepriseOfferOwnershipListUpdateAndDelete(): void
    {
        self::$pdo->exec("INSERT INTO Offre_Stage (id, titre, description, lieu, date_depot, statut, entreprise_id) VALUES
            (101, 'Offre Tech Validée', 'Desc 1', 'Casablanca', '2026-05-01', 'validee', 1),
            (102, 'Offre Tech Attente', 'Desc 2', 'Casablanca', '2026-05-02', 'en_attente', 1),
            (103, 'Offre Tech Refusée', 'Desc 3', 'Rabat', '2026-05-03', 'refusee', 1),
            (104, 'Offre Secure Attente', 'Desc 4', 'Rabat', '2026-05-04', 'en_attente', 2)");

        $techCookie = $this->loginAs('contact@techmaroc.ma');
        $secureCookie = $this->loginAs('contact@secureit.ma');
        $studentCookie = $this->loginAs('sara@est.ma');

        // GET ?mine=1 retourne uniquement les offres de TechMaroc (tous statuts).
        $mine = $this->apiRequest('GET', '/offers/index.php?mine=1', null, $techCookie);
        $this->assertSame(200, $mine['status'], $mine['raw']);
        $titles = array_column($mine['json']['data'] ?? [], 'titre');
        $this->assertCount(3, $titles);
        $this->assertContains('Offre Tech Validée', $titles);
        $this->assertContains('Offre Tech Attente', $titles);
        $this->assertContains('Offre Tech Refusée', $titles);
        $this->assertNotContains('Offre Secure Attente', $titles);

        // Filtre par statut sur mine=1.
        $minePending = $this->apiRequest('GET', '/offers/index.php?mine=1&statut=en_attente', null, $techCookie);
        $this->assertSame(['Offre Tech Attente'], array_column($minePending['json']['data'] ?? [], 'titre'));

        // Étudiant interdit sur ?mine=1.
        $this->assertSame(403, $this->apiRequest('GET', '/offers/index.php?mine=1', null, $studentCookie)['status']);

        // TechMaroc peut voir le détail de sa propre offre en attente, mais pas celle de SecureIT.
        $this->assertSame(200, $this->apiRequest('GET', '/offers/index.php?id=102', null, $techCookie)['status']);
        $this->assertSame(404, $this->apiRequest('GET', '/offers/index.php?id=104', null, $techCookie)['status']);

        // TechMaroc peut modifier sa propre offre validée -> repasse en_attente.
        $updated = $this->apiRequest('PATCH', '/offers/index.php?id=101', [
            'titre' => 'Offre Tech Modifiée',
            'lieu' => 'Tanger',
            'description' => 'Nouvelle description',
        ], $techCookie);
        $this->assertSame(200, $updated['status'], $updated['raw']);
        $this->assertSame('Offre Tech Modifiée', $updated['json']['data']['titre'] ?? null);
        $this->assertSame('Tanger', $updated['json']['data']['lieu'] ?? null);
        $this->assertSame('en_attente', $updated['json']['data']['statut'] ?? null);

        // Entreprise ne peut pas forcer le statut ni réassigner l'offre.
        $statusHack = $this->apiRequest('PATCH', '/offers/index.php?id=102', [
            'statut' => 'validee',
        ], $techCookie);
        $this->assertSame(403, $statusHack['status']);

        // SecureIT ne peut ni modifier ni supprimer l'offre de TechMaroc.
        $crossUpdate = $this->apiRequest('PATCH', '/offers/index.php?id=101', [
            'titre' => 'Piratage',
        ], $secureCookie);
        $this->assertSame(403, $crossUpdate['status']);

        $crossDelete = $this->apiRequest('DELETE', '/offers/index.php?id=101', null, $secureCookie);
        $this->assertSame(403, $crossDelete['status']);

        // Étudiant ne peut pas supprimer d'offre.
        $this->assertSame(403, $this->apiRequest('DELETE', '/offers/index.php?id=101', null, $studentCookie)['status']);

        // TechMaroc peut supprimer sa propre offre.
        $deleted = $this->apiRequest('DELETE', '/offers/index.php?id=103', null, $techCookie);
        $this->assertSame(200, $deleted['status'], $deleted['raw']);
        $this->assertSame(0, (int) self::$pdo->query('SELECT COUNT(*) FROM Offre_Stage WHERE id = 103')->fetchColumn());
    }

    public function testCvAccessAuthorizationAndDownload(): void
    {
        self::$pdo->exec("INSERT INTO Offre_Stage (id, titre, description, lieu, date_depot, statut, entreprise_id) VALUES
            (201, 'Stage Dev', 'Desc', 'Casa', '2026-05-01', 'validee', 1)");

        $studentCookie = $this->loginAs('sara@est.ma');
        $otherStudentCookie = $this->loginAs('youssef@est.ma');
        $ownerCompanyCookie = $this->loginAs('contact@techmaroc.ma');
        $otherCompanyCookie = $this->loginAs('contact@secureit.ma');

        $pdf = $this->createTempPdf();
        try {
            $apply = $this->apiRequest('POST', '/candidatures/index.php', ['offre_id' => '201'], $studentCookie, [
                'cv' => ['path' => $pdf, 'name' => 'CV_Sara.pdf', 'mime' => 'application/pdf'],
            ]);
        } finally {
            @unlink($pdf);
        }

        $this->assertSame(201, $apply['status'], $apply['raw']);
        $cid = (int) $apply['json']['data']['id'];
        $this->uploadedCvs[] = (string) $apply['json']['data']['cv_fichier'];

        // L'entreprise propriétaire consulte (inline) et télécharge (attachment).
        $inline = $this->apiRequest('GET', "/candidatures/cv.php?id={$cid}", null, $ownerCompanyCookie);
        $this->assertSame(200, $inline['status']);
        $this->assertStringContainsString('application/pdf', $inline['headers']);
        $this->assertStringContainsString('inline;', $inline['headers']);
        $this->assertStringStartsWith('%PDF-', $inline['raw']);

        $download = $this->apiRequest('GET', "/candidatures/cv.php?id={$cid}&download=1", null, $ownerCompanyCookie);
        $this->assertSame(200, $download['status']);
        $this->assertStringContainsString('attachment;', $download['headers']);

        // L'étudiant propriétaire peut aussi voir son CV.
        $own = $this->apiRequest('GET', "/candidatures/cv.php?id={$cid}", null, $studentCookie);
        $this->assertSame(200, $own['status']);

        // Sécurité : refusé pour anonyme, autre entreprise et autre étudiant.
        $this->assertSame(401, $this->apiRequest('GET', "/candidatures/cv.php?id={$cid}")['status']);
        $this->assertSame(403, $this->apiRequest('GET', "/candidatures/cv.php?id={$cid}", null, $otherCompanyCookie)['status']);
        $this->assertSame(403, $this->apiRequest('GET', "/candidatures/cv.php?id={$cid}", null, $otherStudentCookie)['status']);
    }

    public function testDecisionCreatesAutomaticNotificationAndIsolatesAccess(): void
    {
        self::$pdo->exec("INSERT INTO Offre_Stage (id, titre, description, lieu, date_depot, statut, entreprise_id) VALUES
            (301, 'Stage PHP', 'Desc', 'Casa', '2026-05-01', 'validee', 1),
            (302, 'Stage Data', 'Desc', 'Rabat', '2026-05-02', 'validee', 1)");
        self::$pdo->exec("INSERT INTO Candidature (id, date_candidature, statut, etudiant_id, offre_id) VALUES
            (311, '2026-05-10', 'en_attente', 1, 301),
            (312, '2026-05-11', 'en_attente', 1, 302)");

        $companyCookie = $this->loginAs('contact@techmaroc.ma');
        $otherCompanyCookie = $this->loginAs('contact@secureit.ma');
        $studentCookie = $this->loginAs('sara@est.ma');
        $otherStudentCookie = $this->loginAs('youssef@est.ma');

        // Autre entreprise bloquée.
        $this->assertSame(403, $this->apiRequest('PATCH', '/candidatures/index.php?id=311', ['statut' => 'acceptee'], $otherCompanyCookie)['status']);

        // Acceptation -> notification succes + stage créé.
        $acc = $this->apiRequest('PATCH', '/candidatures/index.php?id=311', ['statut' => 'acceptee'], $companyCookie);
        $this->assertSame(200, $acc['status'], $acc['raw']);
        $this->assertTrue($acc['json']['data']['notification_sent'] ?? false);

        // Répéter le même statut ne duplique pas la notification.
        $accAgain = $this->apiRequest('PATCH', '/candidatures/index.php?id=311', ['statut' => 'acceptee'], $companyCookie);
        $this->assertFalse($accAgain['json']['data']['notification_sent'] ?? true);

        // Refus -> notification refus.
        $ref = $this->apiRequest('PATCH', '/candidatures/index.php?id=312', ['statut' => 'refusee'], $companyCookie);
        $this->assertSame(200, $ref['status'], $ref['raw']);
        $this->assertTrue($ref['json']['data']['notification_sent'] ?? false);

        // L'étudiant voit ses 2 notifications non lues.
        $list = $this->apiRequest('GET', '/notifications/index.php', null, $studentCookie);
        $this->assertSame(200, $list['status'], $list['raw']);
        $this->assertSame(2, $list['json']['unread_count'] ?? null);
        $types = array_column($list['json']['data'] ?? [], 'type');
        $this->assertContains('succes', $types);
        $this->assertContains('refus', $types);

        $firstNotifId = (int) $list['json']['data'][0]['id'];

        // Youssef ne voit pas les notifications de Sara et ne peut pas les marquer lues.
        $otherList = $this->apiRequest('GET', '/notifications/index.php', null, $otherStudentCookie);
        $this->assertSame([], $otherList['json']['data'] ?? null);
        $this->assertSame(403, $this->apiRequest('PATCH', "/notifications/index.php?id={$firstNotifId}", [], $otherStudentCookie)['status']);

        // Sara marque une notification comme lue, puis toutes.
        $readOne = $this->apiRequest('PATCH', "/notifications/index.php?id={$firstNotifId}", [], $studentCookie);
        $this->assertSame(200, $readOne['status']);
        $readAll = $this->apiRequest('PATCH', '/notifications/index.php', ['all' => true], $studentCookie);
        $this->assertSame(200, $readAll['status']);
        $after = $this->apiRequest('GET', '/notifications/index.php', null, $studentCookie);
        $this->assertSame(0, $after['json']['unread_count'] ?? null);
    }

    public function testStageDetailsAndTrackingUpdateWithOwnershipAndDateValidation(): void
    {
        self::$pdo->exec("INSERT INTO Offre_Stage (id, titre, description, lieu, date_depot, statut, entreprise_id) VALUES
            (401, 'Stage Fullstack', 'Mission React et PHP', 'Casablanca', '2026-05-01', 'validee', 1)");
        self::$pdo->exec("INSERT INTO Candidature (id, date_candidature, statut, etudiant_id, offre_id) VALUES
            (411, '2026-05-10', 'acceptee', 1, 401)");
        self::$pdo->exec("INSERT INTO Stage (id, candidature_id, statut, date_debut, date_fin) VALUES
            (421, 411, 'en_cours', NULL, NULL)");

        $companyCookie = $this->loginAs('contact@techmaroc.ma');
        $otherCompanyCookie = $this->loginAs('contact@secureit.ma');

        // Détail enrichi.
        $detail = $this->apiRequest('GET', '/stages/index.php?id=421', null, $companyCookie);
        $this->assertSame(200, $detail['status'], $detail['raw']);
        $this->assertSame('Mission React et PHP', $detail['json']['data']['offre_description'] ?? null);
        $this->assertSame('GI', $detail['json']['data']['etudiant_filiere'] ?? null);
        $this->assertSame('DUT2', $detail['json']['data']['etudiant_niveau'] ?? null);

        // Sécurité cross-entreprise.
        $this->assertSame(403, $this->apiRequest('GET', '/stages/index.php?id=421', null, $otherCompanyCookie)['status']);
        $this->assertSame(403, $this->apiRequest('PATCH', '/stages/index.php?id=421', ['statut' => 'termine'], $otherCompanyCookie)['status']);

        // Dates incohérentes rejetées.
        $badDates = $this->apiRequest('PATCH', '/stages/index.php?id=421', [
            'date_debut' => '2026-08-01',
            'date_fin' => '2026-07-01',
        ], $companyCookie);
        $this->assertSame(422, $badDates['status']);

        // Format date invalide rejeté.
        $badFormat = $this->apiRequest('PATCH', '/stages/index.php?id=421', [
            'date_debut' => '01/06/2026',
        ], $companyCookie);
        $this->assertSame(422, $badFormat['status']);

        // Mise à jour valide.
        $updated = $this->apiRequest('PATCH', '/stages/index.php?id=421', [
            'statut' => 'termine',
            'date_debut' => '2026-06-01',
            'date_fin' => '2026-08-31',
        ], $companyCookie);
        $this->assertSame(200, $updated['status'], $updated['raw']);
        $this->assertSame('termine', $updated['json']['data']['statut'] ?? null);
        $this->assertSame('2026-06-01', $updated['json']['data']['date_debut'] ?? null);
        $this->assertSame('2026-08-31', $updated['json']['data']['date_fin'] ?? null);
    }
}
