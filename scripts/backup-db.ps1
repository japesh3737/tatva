param(
  [string]$OutDir = ".\backups"
)

if (-not $env:DATABASE_URL) {
  Write-Error "DATABASE_URL environment variable is not set."
  exit 1
}

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backupFile = Join-Path $OutDir "tatva-db-$timestamp.sql"

Write-Host "Creating PostgreSQL backup at $backupFile ..."
pg_dump $env:DATABASE_URL --no-owner --no-acl -f $backupFile
if ($LASTEXITCODE -ne 0) {
  Write-Error "pg_dump failed with exit code $LASTEXITCODE"
  exit $LASTEXITCODE
}

Write-Host "Backup completed: $backupFile"
