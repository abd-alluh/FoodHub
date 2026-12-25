$ErrorActionPreference = 'Stop'

$pgCtl = 'C:\Program Files\PostgreSQL\19\bin\pg_ctl.exe'
$dataDir = Join-Path $PSScriptRoot 'data'

& $pgCtl status -D $dataDir *> $null
if ($LASTEXITCODE -ne 0) {
  Write-Output 'FoodHub database is already stopped.'
  return
}

& $pgCtl stop -D $dataDir -m fast -w
if ($LASTEXITCODE -ne 0) {
  throw 'Could not stop the FoodHub database.'
}
