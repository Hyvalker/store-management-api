param(
    [switch]$SkipBackup
)

$ErrorActionPreference = "SilentlyContinue"

$RootDir = Split-Path -Parent $PSScriptRoot
$LogDir = Join-Path $RootDir "logs"
$DataDir = Join-Path $RootDir "data"
$PgBin = Join-Path $RootDir "runtime\postgres17\bin"
$NginxDir = Join-Path $RootDir "runtime\nginx"
$NginxExe = Join-Path $NginxDir "nginx.exe"
$BackendPidFile = Join-Path $LogDir "backend.pid"
$BackupLoopPidFile = Join-Path $LogDir "backup-loop.pid"

Write-Host "Encerrando Bamba Aqua com seguranca..." -ForegroundColor Cyan

# 1. Backup de fechamento antes de desligar o banco
if (-not $SkipBackup) {
    $backupScript = Join-Path $RootDir "scripts\backup.ps1"
    if (Test-Path $backupScript) {
        Write-Host "Gerando backup de seguranca..." -ForegroundColor Yellow
        & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $backupScript
    }
}

# 2. Encerra agendador de backup
if (Test-Path $BackupLoopPidFile) {
    $loopPid = (Get-Content $BackupLoopPidFile | Select-Object -First 1).Trim()
    if ($loopPid) { Stop-Process -Id $loopPid -Force -ErrorAction SilentlyContinue }
    Remove-Item $BackupLoopPidFile -Force -ErrorAction SilentlyContinue
}

# 3. Encerra Nginx
if (Test-Path $NginxExe) {
    & $NginxExe -p $NginxDir -c "conf/nginx.conf" -s quit 2>$null
    Start-Sleep -Milliseconds 500
    Get-Process nginx -ErrorAction SilentlyContinue | Where-Object {
        $_.Path -like "$RootDir*"
    } | Stop-Process -Force -ErrorAction SilentlyContinue
}

# 4. Encerra Backend Java
if (Test-Path $BackendPidFile) {
    $bPid = (Get-Content $BackendPidFile | Select-Object -First 1).Trim()
    if ($bPid) { Stop-Process -Id $bPid -Force -ErrorAction SilentlyContinue }
    Remove-Item $BackendPidFile -Force -ErrorAction SilentlyContinue
}
Get-Process javaw, java -ErrorAction SilentlyContinue | Where-Object {
    $_.Path -like "$RootDir*"
} | Stop-Process -Force -ErrorAction SilentlyContinue

# 5. Encerra PostgreSQL com seguranca
$pgCtl = Join-Path $PgBin "pg_ctl.exe"
if ((Test-Path $pgCtl) -and (Test-Path (Join-Path $DataDir "PG_VERSION"))) {
    Start-Process -FilePath $pgCtl `
        -ArgumentList @("stop", "-D", "`"$DataDir`"", "-m", "fast", "-w") `
        -WindowStyle Hidden -Wait | Out-Null
}

Write-Host "Bamba Aqua encerrado com seguranca!" -ForegroundColor Green
Start-Sleep -Seconds 2
