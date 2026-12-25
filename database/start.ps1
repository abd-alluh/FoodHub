$ErrorActionPreference = 'Stop'

$pgCtl = 'C:\Program Files\PostgreSQL\19\bin\pg_ctl.exe'
$dataDir = Join-Path $PSScriptRoot 'data'
$logFile = Join-Path $PSScriptRoot 'postgres.log'

if (-not (Test-Path (Join-Path $dataDir 'PG_VERSION'))) {
  throw "PostgreSQL data directory not found: $dataDir"
}

& $pgCtl status -D $dataDir *> $null
if ($LASTEXITCODE -eq 0) {
  Write-Output 'FoodHub database is already running on localhost:5432.'
  return
}

& $pgCtl start -D $dataDir -l $logFile -w
if ($LASTEXITCODE -ne 0) {
  throw 'Could not start the FoodHub database. Check database\postgres.log.'
}
