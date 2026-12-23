<?php

declare(strict_types=1);

$host = getenv('TEST_API_HOST') ?: '127.0.0.1';
$port = (int) (getenv('TEST_API_PORT') ?: 8010);
$docRoot = realpath(__DIR__ . '/../../../backend'); // tests/backend/src -> backend
$phpBin = getenv('PHP_BIN') ?: (PHP_BINARY ?: 'php');

$descriptorSpec = [
    0 => ['pipe', 'r'],
    1 => ['file', sys_get_temp_dir() . '/est_stage_phpserver.out', 'a'],
    2 => ['file', sys_get_temp_dir() . '/est_stage_phpserver.err', 'a'],
];

$cmd = [$phpBin, '-S', "{$host}:{$port}", '-t', $docRoot];
$env = $_ENV;
foreach ($_SERVER as $k => $v) {
    if (is_string($v) && !isset($env[$k])) {
        $env[$k] = $v;
    }
}
foreach (['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASS', 'DB_CHARSET', 'FRONTEND_ORIGIN', 'CV_UPLOAD_DIR'] as $key) {
    $val = getenv($key);
    if ($val !== false) {
        $env[$key] = $val;
    }
}

$process = proc_open($cmd, $descriptorSpec, $pipes, $docRoot, $env);
if (!is_resource($process)) {
    fwrite(STDERR, "Impossible de démarrer le serveur PHP de test.\n");
    exit(1);
}

$GLOBALS['__PHP_SERVER_PROCESS'] = $process;
$GLOBALS['__PHP_SERVER_PIPES'] = $pipes;

$baseUrl = "http://{$host}:{$port}/api";
putenv('TEST_API_BASE_URL=' . $baseUrl);
$_ENV['TEST_API_BASE_URL'] = $baseUrl;

$ready = false;
for ($i = 0; $i < 40; $i++) {
    $ch = curl_init($baseUrl . '/index.php');
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 1,
        CURLOPT_CONNECTTIMEOUT => 1,
    ]);
    $res = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    if ($res !== false && $status > 0) {
        $ready = true;
        break;
    }
    usleep(100000);
}

if (!$ready) {
    fwrite(STDERR, "Le serveur PHP de test ne répond pas sur {$baseUrl}.\n");
    if (is_resource($process)) {
        @proc_terminate($process);
        @proc_close($process);
    }
    exit(1);
}

register_shutdown_function(static function (): void {
    $proc = $GLOBALS['__PHP_SERVER_PROCESS'] ?? null;
    $pipes = $GLOBALS['__PHP_SERVER_PIPES'] ?? [];
    if (is_resource($proc)) {
        @proc_terminate($proc);
        @proc_close($proc);
    }
    foreach ($pipes as $pipe) {
        if (is_resource($pipe)) {
            @fclose($pipe);
        }
    }
});

require_once __DIR__ . '/ApiTestCase.php';
