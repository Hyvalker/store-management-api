param(
    [switch]$DailyOnly,
    [switch]$OpenFolder,
    [switch]$Silent
)

$ErrorActionPreference = "Stop"

$RootDir = Split-Path -Parent $PSScriptRoot
$ConfigFile = Join-Path $RootDir "config\bamba-aqua.env"
$PgBin = Join-Path $RootDir "runtime\postgres17\bin"
$DataDir = Join-Path $RootDir "data"
$BackupDir = Join-Path $RootDir "backups"
$LogDir = Join-Path $RootDir "logs"

if (-not (Test-Path $BackupDir)) { New-Item -ItemType Directory -Path $BackupDir -Force | Out-Null }
if (-not (Test-Path $LogDir)) { New-Item -ItemType Directory -Path $LogDir -Force | Out-Null }

function Read-EnvMap($Path) {
    $map = @{}
    if (Test-Path $Path) {
        Get-Content $Path | ForEach-Object {
            $line = $_.Trim()
            if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
                $idx = $line.IndexOf("=")
                $k = $line.Substring(0, $idx).Trim()
                $v = $line.Substring($idx + 1).Trim()
                $map[$k] = $v
            }
        }
    }
    return $map
}

if (-not (Test-Path $ConfigFile) -or -not (Test-Path (Join-Path $DataDir "PG_VERSION"))) {
    if (-not $Silent) {
        Write-Host "Banco de dados ainda nao foi inicializado. Abra o Bamba Aqua pelo menos uma vez antes de fazer backup." -ForegroundColor Yellow
    }
    exit 0
}

$envMap = Read-EnvMap $ConfigFile
$dbPort = if ($envMap["DB_PORT"]) { $envMap["DB_PORT"] } else { "5433" }
$dbName = if ($envMap["DB_NAME"]) { $envMap["DB_NAME"] } else { "storedb" }
$dbUser = if ($envMap["DB_USER"]) { $envMap["DB_USER"] } else { "postgres" }
$dbPass = $envMap["DB_PASSWORD"]

$todayTag = Get-Date -Format "yyyy-MM-dd"
if ($DailyOnly) {
    $existingToday = Get-ChildItem -Path $BackupDir -Filter "bamba-aqua-$todayTag*.backup" -ErrorAction SilentlyContinue
    if ($existingToday) {
        exit 0
    }
}

$pgCtl = Join-Path $PgBin "pg_ctl.exe"
$pgDump = Join-Path $PgBin "pg_dump.exe"
$pgIsReady = Join-Path $PgBin "pg_isready.exe"

$startedTemporarily = $false
& $pgIsReady -h 127.0.0.1 -p $dbPort -q 2>$null
if ($LASTEXITCODE -ne 0) {
    if (-not $Silent) { Write-Host "Iniciando banco de dados temporariamente para realizar o backup..." -ForegroundColor Cyan }
    $pgLog = Join-Path $LogDir "postgres.log"
    Start-Process -FilePath $pgCtl `
        -ArgumentList @("start", "-D", "`"$DataDir`"", "-l", "`"$pgLog`"", "-o", "`"-p $dbPort -h 127.0.0.1`"") `
        -WindowStyle Hidden
    for ($p = 0; $p -lt 20; $p++) {
        Start-Sleep -Milliseconds 500
        & $pgIsReady -h 127.0.0.1 -p $dbPort -q 2>$null
        if ($LASTEXITCODE -eq 0) { break }
    }
    $startedTemporarily = $true
}

try {
    $timestamp = Get-Date -Format "yyyy-MM-dd_HH-mm-ss"
    $backupFile = Join-Path $BackupDir "bamba-aqua-$timestamp.backup"

    $env:PGPASSWORD = $dbPass
    & $pgDump -h 127.0.0.1 -p $dbPort -U $dbUser -F c -b -f $backupFile $dbName
    $exitCode = $LASTEXITCODE
    Remove-Item Env:\PGPASSWORD -ErrorAction SilentlyContinue

    if ($exitCode -ne 0 -or -not (Test-Path $backupFile)) {
        throw "Falha ao gerar arquivo de backup (codigo $exitCode)."
    }

    # Mantem apenas os ultimos 30 backups locais
    $allBackups = Get-ChildItem -Path $BackupDir -Filter "bamba-aqua-*.backup" | Sort-Object LastWriteTime -Descending
    if ($allBackups.Count -gt 30) {
        $allBackups | Select-Object -Skip 30 | Remove-Item -Force -ErrorAction SilentlyContinue
    }

    if (-not $Silent) {
        $sizeKb = [math]::Round((Get-Item $backupFile).Length / 1KB, 1)
        Write-Host "Backup criado com sucesso: $(Split-Path -Leaf $backupFile) ($sizeKb KB)" -ForegroundColor Green
        Write-Host "Pasta de backups: $BackupDir" -ForegroundColor Gray
    }

    if ($OpenFolder) {
        Start-Process explorer.exe -ArgumentList "`"$BackupDir`""
    }
} finally {
    if ($startedTemporarily) {
        Start-Process -FilePath $pgCtl `
            -ArgumentList @("stop", "-D", "`"$DataDir`"", "-m", "fast", "-w") `
            -WindowStyle Hidden -Wait | Out-Null
    }
}
