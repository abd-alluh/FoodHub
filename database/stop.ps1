param(
  [switch]$UseLocalCluster
)

$ErrorActionPreference = 'Stop'

$pgCtl = 'C:\Program Files\PostgreSQL\19\bin\pg_ctl.exe'
$dataDir = Join-Path $PSScriptRoot 'data'
$serviceName = 'postgresql-x64-19'

$prev = $ErrorActionPreference
$ErrorActionPreference = 'Continue'
& $pgCtl status -D $dataDir *> $null
$localRunning = ($LASTEXITCODE -eq 0)
$ErrorActionPreference = $prev

if ($localRunning) {
  & $pgCtl stop -D $dataDir -m fast -w
  if ($LASTEXITCODE -ne 0) {
    throw 'Could not stop the FoodHub local database cluster.'
  }
  Write-Output 'FoodHub local database cluster stopped.'
  return
}

if ($UseLocalCluster) {
  Write-Output 'FoodHub local database cluster is already stopped.'
  return
}

$service = Get-Service -Name $serviceName -ErrorAction SilentlyContinue
if ($service -and $service.Status -eq 'Running') {
  Write-Output "Stopping Windows service '$serviceName'..."
  try {
    Stop-Service -Name $serviceName -ErrorAction Stop
    Write-Output "Windows service '$serviceName' stopped."
  } catch {
    throw "Could not stop Windows service '$serviceName'. Run this terminal as Administrator or stop '$serviceName' from services.msc. Details: $($_.Exception.Message)"
  }
  return
}

Write-Output 'FoodHub database is already stopped.'
