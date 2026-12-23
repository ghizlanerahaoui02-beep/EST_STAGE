<?php

declare(strict_types=1);

namespace ESTStage\Tests;

final class CandidaturesTest extends ApiTestCase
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

    private function createTempFile(string $name, string $content): string
    {
        $path = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'est_stage_' . bin2hex(random_bytes(6)) . '_' . $name;
        file_put_contents($path, $content);

        return $path;
    }

    private function validPdfContent(): string
    {
        return "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n";
    }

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

    public function testEtudiantCannotApplyTwiceToSameOffer(): void
    {
        self::$pdo->exec("INSERT INTO Offre_Stage (id, titre, description, lieu, date_depot, statut, entreprise_id) VALUES
            (23, 'Stage Web', 'Desc', 'Casa', '2026-05-01', 'validee', 1)");

        $cookie = $this->loginAs('sara@est.ma');
        $first = $this->apiRequest('POST', '/candidatures/index.php', ['offre_id' => 23], $cookie);
        $this->assertSame(201, $first['status'], $first['raw']);

        $second = $this->apiRequest('POST', '/candidatures/index.php', ['offre_id' => 23], $cookie);
        $this->assertSame(409, $second['status'], $second['raw']);
        $this->assertStringContainsString('déjà postulé', (string) ($second['json']['error'] ?? ''));

        $count = (int) self::$pdo->query('SELECT COUNT(*) FROM Candidature WHERE etudiant_id = 1 AND offre_id = 23')->fetchColumn();
        $this->assertSame(1, $count);

        // La contrainte UNIQUE en base refuse aussi un doublon inséré directement.
        try {
            self::$pdo->exec("INSERT INTO Candidature (date_candidature, statut, etudiant_id, offre_id) VALUES (CURDATE(), 'en_attente', 1, 23)");
            $this->fail('La contrainte UNIQUE aurait dû refuser le doublon.');
        } catch (\PDOException $e) {
            $this->assertSame(1062, $e->errorInfo[1] ?? null);
        }
    }

    public function testEtudiantCanApplyWithPdfCvUpload(): void
    {
        self::$pdo->exec("INSERT INTO Offre_Stage (id, titre, description, lieu, date_depot, statut, entreprise_id) VALUES
            (24, 'Stage Web', 'Desc', 'Casa', '2026-05-01', 'validee', 1)");
        $cookie = $this->loginAs('sara@est.ma');
        $pdf = $this->createTempFile('cv.pdf', $this->validPdfContent());

        try {
            $response = $this->apiRequest('POST', '/candidatures/index.php', ['offre_id' => '24'], $cookie, [
                'cv' => ['path' => $pdf, 'name' => 'CV_Sara.pdf', 'mime' => 'application/pdf'],
            ]);
        } finally {
            @unlink($pdf);
        }

        $this->assertSame(201, $response['status'], $response['raw']);
        $cvFichier = $response['json']['data']['cv_fichier'] ?? null;
        $this->assertIsString($cvFichier);
        $this->assertMatchesRegularExpression('#^uploads/cvs/[a-f0-9]{32}\.pdf$#', $cvFichier);
        $this->uploadedCvs[] = $cvFichier;

        $storedFile = dirname(__DIR__, 3) . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $cvFichier);
        $this->assertFileExists($storedFile);
        $this->assertSame($this->validPdfContent(), file_get_contents($storedFile));

        $row = self::$pdo->query('SELECT cv_fichier, statut, etudiant_id, offre_id FROM Candidature WHERE offre_id = 24')->fetch();
        $this->assertSame($cvFichier, $row['cv_fichier']);
        $this->assertSame('en_attente', $row['statut']);
        $this->assertSame(1, (int) $row['etudiant_id']);
        $this->assertSame(24, (int) $row['offre_id']);

        $list = $this->apiRequest('GET', '/candidatures/index.php', null, $cookie);
        $this->assertSame(200, $list['status'], $list['raw']);
        $this->assertSame($cvFichier, $list['json']['data'][0]['cv_fichier'] ?? null);
    }

    public function testCvUploadRejectsInvalidFiles(): void
    {
        self::$pdo->exec("INSERT INTO Offre_Stage (id, titre, description, lieu, date_depot, statut, entreprise_id) VALUES
            (25, 'Stage Web', 'Desc', 'Casa', '2026-05-01', 'validee', 1)");
        $cookie = $this->loginAs('sara@est.ma');

        $txt = $this->createTempFile('cv.txt', 'Ceci est un fichier texte.');
        $fakePdf = $this->createTempFile('fake.pdf', 'Ceci nest pas un vrai PDF.');
        $bigPdf = $this->createTempFile('big.pdf', '%PDF-1.4' . str_repeat('0', 2 * 1024 * 1024 + 10));

        try {
            $notPdf = $this->apiRequest('POST', '/candidatures/index.php', ['offre_id' => '25'], $cookie, [
                'cv' => ['path' => $txt, 'name' => 'cv.txt', 'mime' => 'text/plain'],
            ]);
            $this->assertSame(422, $notPdf['status'], $notPdf['raw']);
            $this->assertStringContainsString('PDF', (string) ($notPdf['json']['error'] ?? ''));

            $fake = $this->apiRequest('POST', '/candidatures/index.php', ['offre_id' => '25'], $cookie, [
                'cv' => ['path' => $fakePdf, 'name' => 'cv.pdf', 'mime' => 'application/pdf'],
            ]);
            $this->assertSame(422, $fake['status'], $fake['raw']);

            $tooBig = $this->apiRequest('POST', '/candidatures/index.php', ['offre_id' => '25'], $cookie, [
                'cv' => ['path' => $bigPdf, 'name' => 'cv.pdf', 'mime' => 'application/pdf'],
            ]);
            $this->assertSame(413, $tooBig['status'], $tooBig['raw']);
            $this->assertStringContainsString('2 Mo', (string) ($tooBig['json']['error'] ?? ''));

            $missing = $this->apiRequest('POST', '/candidatures/index.php', ['offre_id' => '25'], $cookie, [
                'autre' => ['path' => $txt, 'name' => 'cv.txt', 'mime' => 'text/plain'],
            ]);
            $this->assertSame(422, $missing['status'], $missing['raw']);
            $this->assertStringContainsString('CV', (string) ($missing['json']['error'] ?? ''));
        } finally {
            @unlink($txt);
            @unlink($fakePdf);
            @unlink($bigPdf);
        }

        $count = (int) self::$pdo->query('SELECT COUNT(*) FROM Candidature WHERE offre_id = 25')->fetchColumn();
        $this->assertSame(0, $count);
    }

    public function testApplyingTwiceWithCvDoesNotStoreSecondFile(): void
    {
        self::$pdo->exec("INSERT INTO Offre_Stage (id, titre, description, lieu, date_depot, statut, entreprise_id) VALUES
            (26, 'Stage Web', 'Desc', 'Casa', '2026-05-01', 'validee', 1)");
        $cookie = $this->loginAs('sara@est.ma');
        $pdf = $this->createTempFile('cv.pdf', $this->validPdfContent());
        $uploadDir = dirname(__DIR__, 3) . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . 'cvs';

        try {
            $first = $this->apiRequest('POST', '/candidatures/index.php', ['offre_id' => '26'], $cookie, [
                'cv' => ['path' => $pdf, 'name' => 'cv.pdf', 'mime' => 'application/pdf'],
            ]);
            $this->assertSame(201, $first['status'], $first['raw']);
            $cvFichier = (string) ($first['json']['data']['cv_fichier'] ?? '');
            $this->uploadedCvs[] = $cvFichier;
            $filesAfterFirst = glob($uploadDir . DIRECTORY_SEPARATOR . '*.pdf') ?: [];

            $second = $this->apiRequest('POST', '/candidatures/index.php', ['offre_id' => '26'], $cookie, [
                'cv' => ['path' => $pdf, 'name' => 'cv.pdf', 'mime' => 'application/pdf'],
            ]);
            $this->assertSame(409, $second['status'], $second['raw']);

            $filesAfterSecond = glob($uploadDir . DIRECTORY_SEPARATOR . '*.pdf') ?: [];
            $this->assertSame($filesAfterFirst, $filesAfterSecond);
        } finally {
            @unlink($pdf);
        }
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
