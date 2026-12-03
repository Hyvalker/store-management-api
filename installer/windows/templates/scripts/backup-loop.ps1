$ErrorActionPreference = "SilentlyContinue"

$RootDir = Split-Path -Parent $PSScriptRoot
$PgIsReady = Join-Path $RootDir "runtime\postgres17\bin\pg_isready.exe"
$BackupScript = Join-Path $RootDir "scripts\backup.ps1"
$ConfigFile = Join-Path $RootDir "config\bamba-aqua.env"
$PidFile = Join-Path $RootDir "logs\backup-loop.pid"

# Evita duplicar o agendador de backup
if (Test-Path $PidFile) {
    $oldPid = (Get-Content $PidFile -ErrorAction SilentlyContinue | Select-Object -First 1).Trim()
    if ($oldPid -and (Get-Process -Id $oldPid -ErrorAction SilentlyContinue)) {
        exit 0
    }
}
Set-Content -Path $PidFile -Value $PID

$dbPort = "5433"
if (Test-Path $ConfigFile) {
    Get-Content $ConfigFile | ForEach-Object {
        if ($_ -match "^DB_PORT=(.+)$") { $dbPort = $Matches[1].Trim() }
    }
}

try {
    while ($true) {
        # Aguarda 2 horas (7200 segundos), checando a cada 60 segundos se o banco ainda esta rodando
        for ($i = 0; $i -lt 120; $i++) {
            Start-Sleep -Seconds 60
            & $PgIsReady -h 127.0.0.1 -p $dbPort -q 2>$null
            if ($LASTEXITCODE -ne 0) {
                exit 0
            }
        }
        & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $BackupScript -Silent
    }
} finally {
    Remove-Item $PidFile -Force -ErrorAction SilentlyContinue
}
