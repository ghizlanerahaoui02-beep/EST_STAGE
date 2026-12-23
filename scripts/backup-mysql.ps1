# Sauvegarde MySQL pour EST-Stage (PowerShell).
# Usage:
#   $env:DB_HOST='127.0.0.1'; $env:DB_NAME='est_stage'; $env:DB_USER='root'; $env:DB_PASS='secret'; ./scripts/backup-mysql.ps1
# Ou avec un fichier d'environnement (non versionné):
#   ./scripts/backup-mysql.ps1 -EnvFile frontend/backend/.env

param(
  [string]$EnvFile = ""
)

$ErrorActionPreference = "Stop"

if ($EnvFile -ne "" -and (Test-Path $EnvFile)) {
  Get-Content $EnvFile | ForEach-Object {
    $line = $_.Trim()
    if ($line -eq "" -or $line.StartsWith("#") -or -not $line.Contains("=")) { return }
    $parts = $line.Split("=", 2)
    $name = $parts[0].Trim()
    $value = $parts[1].Trim().Trim('"').Trim("'")
    if ($name -ne "") { [Environment]::SetEnvironmentVariable($name, $value, "Process") }
  }
}

$DbHost = if ($env:DB_HOST) { $env:DB_HOST } else { "127.0.0.1" }
$DbPort = if ($env:DB_PORT) { $env:DB_PORT } else { "3306" }
$DbName = if ($env:DB_NAME) { $env:DB_NAME } else { "est_stage" }
$DbUser = if ($env:DB_USER) { $env:DB_USER } else { "root" }
$DbPass = if ($env:DB_PASS) { $env:DB_PASS } else { "" }
$BackupDir = if ($env:BACKUP_DIR) { $env:BACKUP_DIR } else { "backups" }
$Timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$Output = Join-Path $BackupDir "${DbName}_${Timestamp}.sql"

New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null

$env:MYSQL_PWD = $DbPass
& mysqldump --host=$DbHost --port=$DbPort --user=$DbUser --single-transaction --routines --triggers --no-tablespaces $DbName | Out-File -FilePath $Output -Encoding utf8
Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue

Write-Host "Sauvegarde créée: $Output"
