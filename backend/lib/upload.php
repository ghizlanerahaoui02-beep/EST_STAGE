<?php

declare(strict_types=1);

require_once __DIR__ . '/env.php';
require_once __DIR__ . '/response.php';

const CV_MAX_SIZE_BYTES = 2 * 1024 * 1024; // 2 Mo

function cvUploadsDir(): string
{
    $configured = env('CV_UPLOAD_DIR');
    if ($configured !== null && $configured !== '') {
        return rtrim($configured, '/\\');
    }

    // Hors de la racine web backend/ (backend est la docroot du serveur PHP).
    return dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . 'cvs';
}

function cvUploadErrorMessage(int $code): ?string
{
    return match ($code) {
        UPLOAD_ERR_OK => null,
        UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE => 'Le fichier CV est trop volumineux (2 Mo maximum).',
        UPLOAD_ERR_NO_FILE => 'Le fichier CV est requis.',
        UPLOAD_ERR_PARTIAL => 'Le téléversement du CV est incomplet. Veuillez réessayer.',
        default => 'Impossible de téléverser le CV. Veuillez réessayer.',
    };
}

/**
 * Valide un CV PDF (extension, type MIME, signature et taille) puis le stocke
 * sous un nom aléatoire. Retourne le chemin relatif à enregistrer en base.
 */
function storeCvUpload(array $file): string
{
    $errorCode = (int) ($file['error'] ?? UPLOAD_ERR_NO_FILE);
    $errorMessage = cvUploadErrorMessage($errorCode);
    if ($errorMessage !== null) {
        $status = in_array($errorCode, [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true) ? 413 : 422;
        errorResponse($errorMessage, $status);
    }

    $tmpName = (string) ($file['tmp_name'] ?? '');
    if ($tmpName === '' || !is_uploaded_file($tmpName)) {
        errorResponse('Fichier CV invalide.', 422);
    }

    $size = (int) ($file['size'] ?? 0);
    if ($size <= 0) {
        errorResponse('Le fichier CV est vide.', 422);
    }
    if ($size > CV_MAX_SIZE_BYTES) {
        errorResponse('Le fichier CV est trop volumineux (2 Mo maximum).', 413);
    }

    $extension = strtolower(pathinfo((string) ($file['name'] ?? ''), PATHINFO_EXTENSION));
    if ($extension !== 'pdf') {
        errorResponse('Le CV doit être un fichier PDF.', 422);
    }

    $mime = '';
    if (function_exists('finfo_open')) {
        $finfo = finfo_open(FILEINFO_MIME_TYPE);
        if ($finfo !== false) {
            $detected = finfo_file($finfo, $tmpName);
            if (is_string($detected)) {
                $mime = $detected;
            }
            finfo_close($finfo);
        }
    }
    if ($mime !== 'application/pdf') {
        errorResponse('Le CV doit être un fichier PDF valide.', 422);
    }

    $handle = @fopen($tmpName, 'rb');
    $signature = $handle !== false ? (string) fread($handle, 5) : '';
    if ($handle !== false) {
        fclose($handle);
    }
    if ($signature !== '%PDF-') {
        errorResponse('Le CV doit être un fichier PDF valide.', 422);
    }

    $uploadsDir = cvUploadsDir();
    if (!is_dir($uploadsDir) && !@mkdir($uploadsDir, 0775, true) && !is_dir($uploadsDir)) {
        errorResponse("Impossible d'enregistrer le CV.", 500);
    }

    $storedName = bin2hex(random_bytes(16)) . '.pdf';
    $targetPath = $uploadsDir . DIRECTORY_SEPARATOR . $storedName;
    if (!move_uploaded_file($tmpName, $targetPath)) {
        errorResponse("Impossible d'enregistrer le CV.", 500);
    }
    @chmod($targetPath, 0640);

    return 'uploads/cvs/' . $storedName;
}

function deleteStoredCv(?string $relativePath): void
{
    if ($relativePath === null || $relativePath === '') {
        return;
    }
    $fullPath = cvUploadsDir() . DIRECTORY_SEPARATOR . basename($relativePath);
    if (is_file($fullPath)) {
        @unlink($fullPath);
    }
}
