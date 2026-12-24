<?php

declare(strict_types=1);

namespace ESTStage\Tests;

use PDO;
use PHPUnit\Framework\TestCase;

abstract class ApiTestCase extends TestCase
{
    protected static PDO $pdo;
    protected static string $apiBase;

    public static function setUpBeforeClass(): void
    {
        $host = getenv('DB_HOST') ?: '127.0.0.1';
        $port = getenv('DB_PORT') ?: '3306';
        $dbName = getenv('DB_NAME') ?: 'est_stage_test';
        $user = getenv('DB_USER') ?: 'root';
        $pass = getenv('DB_PASS') ?: '';
        $charset = getenv('DB_CHARSET') ?: 'utf8mb4';

        $serverDsn = "mysql:host={$host};port={$port};charset={$charset}";
        $options = [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ];

        $serverPdo = new PDO($serverDsn, $user, $pass, $options);
        $serverPdo->exec("CREATE DATABASE IF NOT EXISTS `{$dbName}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");

        self::$pdo = new PDO("mysql:host={$host};port={$port};dbname={$dbName};charset={$charset}", $user, $pass, $options);
        self::migrate();

        $base = getenv('TEST_API_BASE_URL');
        if (!$base) {
            throw new \RuntimeException('TEST_API_BASE_URL manquant. Lancez les tests via phpunit.xml ou en définissant la variable.');
        }
        self::$apiBase = rtrim($base, '/');
    }

    protected function setUp(): void
    {
        $this->resetDatabase();
    }

    protected static function migrate(): void
    {
        self::$pdo->exec('SET FOREIGN_KEY_CHECKS = 0');
        foreach (['Notification', 'Stage', 'Candidature', 'Offre_Stage', 'Entreprise', 'Etudiant', 'Utilisateur'] as $table) {
            self::$pdo->exec("DROP TABLE IF EXISTS `{$table}`");
        }
        self::$pdo->exec('SET FOREIGN_KEY_CHECKS = 1');

        self::$pdo->exec(
            "CREATE TABLE `Utilisateur` (
              `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
              `nom` VARCHAR(100) NOT NULL,
              `prenom` VARCHAR(100) NOT NULL,
              `email` VARCHAR(190) NOT NULL,
              `mot_de_passe` VARCHAR(255) NOT NULL,
              `role` ENUM('admin','etudiant','entreprise') NOT NULL,
              `statut` ENUM('actif','inactif') NOT NULL DEFAULT 'actif',
              `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
              PRIMARY KEY (`id`),
              UNIQUE KEY `uniq_utilisateur_email` (`email`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
        );

        self::$pdo->exec(
            "CREATE TABLE `Etudiant` (
              `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
              `utilisateur_id` INT UNSIGNED NOT NULL,
              `filiere` VARCHAR(100) DEFAULT NULL,
              `niveau` VARCHAR(100) DEFAULT NULL,
              PRIMARY KEY (`id`),
              UNIQUE KEY `uniq_etudiant_utilisateur` (`utilisateur_id`),
              CONSTRAINT `fk_etudiant_utilisateur` FOREIGN KEY (`utilisateur_id`) REFERENCES `Utilisateur` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
        );

        self::$pdo->exec(
            "CREATE TABLE `Entreprise` (
              `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
              `utilisateur_id` INT UNSIGNED NOT NULL,
              `nom_entreprise` VARCHAR(150) NOT NULL,
              `adresse` VARCHAR(255) DEFAULT NULL,
              PRIMARY KEY (`id`),
              UNIQUE KEY `uniq_entreprise_utilisateur` (`utilisateur_id`),
              CONSTRAINT `fk_entreprise_utilisateur` FOREIGN KEY (`utilisateur_id`) REFERENCES `Utilisateur` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
        );

        self::$pdo->exec(
            "CREATE TABLE `Offre_Stage` (
              `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
              `titre` VARCHAR(150) NOT NULL,
              `description` TEXT NOT NULL,
              `lieu` VARCHAR(150) NOT NULL,
              `date_depot` DATE NOT NULL,
              `statut` ENUM('en_attente','validee','refusee') NOT NULL DEFAULT 'en_attente',
              `entreprise_id` INT UNSIGNED NOT NULL,
              PRIMARY KEY (`id`),
              KEY `idx_offre_statut` (`statut`),
              KEY `idx_offre_entreprise` (`entreprise_id`),
              CONSTRAINT `fk_offre_entreprise` FOREIGN KEY (`entreprise_id`) REFERENCES `Entreprise` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
        );

        self::$pdo->exec(
            "CREATE TABLE `Candidature` (
              `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
              `date_candidature` DATE NOT NULL,
              `statut` ENUM('en_attente','acceptee','refusee') NOT NULL DEFAULT 'en_attente',
              `etudiant_id` INT UNSIGNED NOT NULL,
              `offre_id` INT UNSIGNED NOT NULL,
              `cv_fichier` VARCHAR(255) DEFAULT NULL,
              PRIMARY KEY (`id`),
              UNIQUE KEY `uniq_candidature` (`etudiant_id`, `offre_id`),
              KEY `idx_candidature_offre` (`offre_id`),
              KEY `idx_candidature_etudiant` (`etudiant_id`),
              CONSTRAINT `fk_candidature_etudiant` FOREIGN KEY (`etudiant_id`) REFERENCES `Etudiant` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
              CONSTRAINT `fk_candidature_offre` FOREIGN KEY (`offre_id`) REFERENCES `Offre_Stage` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
        );

        self::$pdo->exec(
            "CREATE TABLE `Stage` (
              `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
              `candidature_id` INT UNSIGNED NOT NULL,
              `statut` ENUM('en_cours','termine','annule') NOT NULL DEFAULT 'en_cours',
              `date_debut` DATE DEFAULT NULL,
              `date_fin` DATE DEFAULT NULL,
              PRIMARY KEY (`id`),
              UNIQUE KEY `uniq_stage_candidature` (`candidature_id`),
              CONSTRAINT `fk_stage_candidature` FOREIGN KEY (`candidature_id`) REFERENCES `Candidature` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
        );

        self::$pdo->exec(
            "CREATE TABLE `Notification` (
              `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
              `utilisateur_id` INT UNSIGNED NOT NULL,
              `candidature_id` INT UNSIGNED DEFAULT NULL,
              `titre` VARCHAR(150) NOT NULL,
              `message` TEXT NOT NULL,
              `type` ENUM('info','succes','refus') NOT NULL DEFAULT 'info',
              `lu` TINYINT(1) NOT NULL DEFAULT 0,
              `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
              PRIMARY KEY (`id`),
              KEY `idx_notification_user_lu` (`utilisateur_id`, `lu`),
              KEY `idx_notification_candidature` (`candidature_id`),
              CONSTRAINT `fk_notification_utilisateur` FOREIGN KEY (`utilisateur_id`) REFERENCES `Utilisateur` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
              CONSTRAINT `fk_notification_candidature` FOREIGN KEY (`candidature_id`) REFERENCES `Candidature` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
        );
    }

    protected function resetDatabase(): void
    {
        self::$pdo->exec('SET FOREIGN_KEY_CHECKS = 0');
        foreach (['Notification', 'Stage', 'Candidature', 'Offre_Stage', 'Entreprise', 'Etudiant', 'Utilisateur'] as $table) {
            self::$pdo->exec("TRUNCATE TABLE `{$table}`");
        }
        self::$pdo->exec('SET FOREIGN_KEY_CHECKS = 1');

        $hash = password_hash('Password123!', PASSWORD_DEFAULT);

        $stmt = self::$pdo->prepare(
            'INSERT INTO Utilisateur (id, nom, prenom, email, mot_de_passe, role, statut) VALUES
            (1, "Admin", "EST", "admin@est.ma", :h1, "admin", "actif"),
            (2, "Etudiant", "Sara", "sara@est.ma", :h2, "etudiant", "actif"),
            (3, "Etudiant", "Youssef", "youssef@est.ma", :h3, "etudiant", "actif"),
            (4, "RH", "TechMaroc", "contact@techmaroc.ma", :h4, "entreprise", "actif"),
            (5, "RH", "SecureIT", "contact@secureit.ma", :h5, "entreprise", "actif")'
        );
        $stmt->execute(['h1' => $hash, 'h2' => $hash, 'h3' => $hash, 'h4' => $hash, 'h5' => $hash]);

        self::$pdo->exec("INSERT INTO Etudiant (id, utilisateur_id, filiere, niveau) VALUES (1, 2, 'GI', 'DUT2'), (2, 3, 'GI', 'LP')");
        self::$pdo->exec("INSERT INTO Entreprise (id, utilisateur_id, nom_entreprise, adresse) VALUES (1, 4, 'TechMaroc', 'Casablanca'), (2, 5, 'SecureIT', 'Rabat')");
    }

    protected function apiRequest(string $method, string $path, ?array $body = null, string $cookie = '', array $files = []): array
    {
        $url = self::$apiBase . $path;
        $ch = curl_init($url);
        $headers = ['Accept: application/json'];
        $payload = null;
        if ($files !== []) {
            $payload = $body ?? [];
            foreach ($files as $field => $file) {
                $payload[$field] = new \CURLFile(
                    $file['path'],
                    $file['mime'] ?? 'application/pdf',
                    $file['name'] ?? basename($file['path'])
                );
            }
        } elseif ($body !== null) {
            $payload = json_encode($body);
            $headers[] = 'Content-Type: application/json';
        }

        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CUSTOMREQUEST => strtoupper($method),
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_HEADER => true,
            CURLOPT_TIMEOUT => 20,
        ]);

        if ($payload !== null) {
            curl_setopt($ch, CURLOPT_POSTFIELDS, $payload);
        }
        if ($cookie !== '') {
            curl_setopt($ch, CURLOPT_COOKIE, $cookie);
        }

        $raw = curl_exec($ch);
        if ($raw === false) {
            $error = curl_error($ch);
            curl_close($ch);
            $this->fail('Erreur cURL: ' . $error);
        }
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $headerSize = (int) curl_getinfo($ch, CURLINFO_HEADER_SIZE);
        curl_close($ch);

        $headerText = substr($raw, 0, $headerSize);
        $bodyText = substr($raw, $headerSize);
        $json = json_decode($bodyText, true);

        $cookies = [];
        foreach (preg_split('/\r\n|\n|\r/', $headerText) as $line) {
            if (stripos($line, 'Set-Cookie:') === 0) {
                $cookieValue = trim(substr($line, strlen('Set-Cookie:')));
                $cookieValue = explode(';', $cookieValue, 2)[0];
                if ($cookieValue !== '') {
                    $cookies[] = $cookieValue;
                }
            }
        }

        return [
            'status' => $status,
            'json' => $json,
            'raw' => $bodyText,
            'cookie' => implode('; ', $cookies),
            'headers' => $headerText,
        ];
    }

    protected function loginAs(string $email, string $password = 'Password123!'): string
    {
        $response = $this->apiRequest('POST', '/auth/login.php', [
            'email' => $email,
            'password' => $password,
        ]);
        $this->assertSame(200, $response['status'], 'Login échoué: ' . $response['raw']);
        $this->assertNotEmpty($response['cookie'], 'Cookie de session manquant.');
        return $response['cookie'];
    }
}
