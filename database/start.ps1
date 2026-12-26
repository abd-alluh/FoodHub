param(
  [switch]$UseLocalCluster
)

$ErrorActionPreference = 'Stop'

$pgBin = 'C:\Program Files\PostgreSQL\19\bin'
$pgCtl = Join-Path $pgBin 'pg_ctl.exe'
$pgIsReady = Join-Path $pgBin 'pg_isready.exe'
$dataDir = Join-Path $PSScriptRoot 'data'
$logFile = Join-Path $PSScriptRoot 'postgres.log'
$serviceName = 'postgresql-x64-19'

$port = '5432'
$dbName = 'foodhub'
$envFile = Join-Path (Split-Path $PSScriptRoot -Parent) '.env'
if (Test-Path $envFile) {
  foreach ($line in Get-Content $envFile) {
    if ($line -match '^DB_PORT=(\d+)$') { $port = $matches[1] }
    if ($line -match '^DB_NAME=([^\s#]+)$') { $dbName = $matches[1] }
  }
}

function Test-PostgresReady {
  if (-not (Test-Path $pgIsReady)) {
    return $false
  }
  $prev = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  & $pgIsReady -h localhost -p $port -d $dbName *> $null
  $ready = ($LASTEXITCODE -eq 0)
  $ErrorActionPreference = $prev
  return $ready
}

if (-not $UseLocalCluster -and (Test-PostgresReady)) {
  Write-Output "FoodHub database is already running and accepting connections on localhost:$port (db: $dbName)."
  return
}

$service = $null
if (-not $UseLocalCluster) {
  $service = Get-Service -Name $serviceName -ErrorAction SilentlyContinue
}

if ($service) {
  if ($service.Status -eq 'Running') {
    Write-Output "PostgreSQL service '$serviceName' is already running on localhost:$port."
    return
  }

  Write-Output "Starting Windows service '$serviceName'..."
  try {
    Start-Service -Name $serviceName -ErrorAction Stop
  } catch {
    throw "Could not start Windows service '$serviceName'. Run this terminal as Administrator or start '$serviceName' from services.msc. Details: $($_.Exception.Message)"
  }

  for ($i = 0; $i -lt 20; $i++) {
    if (Test-PostgresReady) {
      Write-Output "FoodHub database is running on localhost:$port via Windows service '$serviceName'."
      return
    }
    Start-Sleep -Milliseconds 500
  }

  throw "Windows service '$serviceName' started, but PostgreSQL is not accepting connections on localhost:$port."
}

# Fallback / explicit local cluster mode (database\data)
if (Test-PostgresReady) {
  throw "Port $port is already in use by another PostgreSQL instance (likely Windows service '$serviceName'). Stop '$serviceName' first, or run .\database\start.ps1 without -UseLocalCluster."
}

if (-not (Test-Path (Join-Path $dataDir 'PG_VERSION'))) {
  throw "PostgreSQL data directory not found: $dataDir"
}

$prev = $ErrorActionPreference
$ErrorActionPreference = 'Continue'
& $pgCtl status -D $dataDir *> $null
$statusCode = $LASTEXITCODE
$ErrorActionPreference = $prev

if ($statusCode -eq 0) {
  Write-Output "FoodHub local database cluster is already running on localhost:$port."
  return
}

# Remove stale postmaster.pid left over from a previous unclean shutdown if that PID is dead
$pidFile = Join-Path $dataDir 'postmaster.pid'
if (Test-Path $pidFile) {
  $firstLine = (Get-Content $pidFile -TotalCount 1 -ErrorAction SilentlyContinue)
  if ($firstLine -match '^\d+$') {
    $stalePid = [int]$firstLine
    if (-not (Get-Process -Id $stalePid -ErrorAction SilentlyContinue)) {
      Remove-Item $pidFile -Force -ErrorAction SilentlyContinue
    }
  }
}

& $pgCtl start -D $dataDir -l $logFile -w
if ($LASTEXITCODE -ne 0) {
  throw 'Could not start the FoodHub local database cluster. Check database\postgres.log.'
}

Write-Output "FoodHub local database cluster started on localhost:$port."
