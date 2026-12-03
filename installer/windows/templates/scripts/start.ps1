$ErrorActionPreference = "Stop"

$RootDir = Split-Path -Parent $PSScriptRoot
$ConfigDir = Join-Path $RootDir "config"
$ConfigFile = Join-Path $ConfigDir "bamba-aqua.env"
$DataDir = Join-Path $RootDir "data"
$LogDir = Join-Path $RootDir "logs"
$BackupDir = Join-Path $RootDir "backups"

$PgBin = Join-Path $RootDir "runtime\postgres17\bin"
$JavaExe = Join-Path $RootDir "runtime\jre21\bin\javaw.exe"
$NginxDir = Join-Path $RootDir "runtime\nginx"
$NginxExe = Join-Path $NginxDir "nginx.exe"
$BackendJar = Join-Path $RootDir "app\backend.jar"
$BackendPidFile = Join-Path $LogDir "backend.pid"

$AppPort = "8085"
$BackendPort = "18080"
$DbPort = "5433"
$DbName = "storedb"
$DbUser = "postgres"
$AppUrl = "http://localhost:$AppPort"

foreach ($d in @($ConfigDir, $LogDir, $BackupDir, (Join-Path $NginxDir "logs"), (Join-Path $NginxDir "temp"))) {
    if (-not (Test-Path $d)) { New-Item -ItemType Directory -Path $d -Force | Out-Null }
}

function New-RandomSecretBase64([int]$ByteLength = 32) {
    $bytes = New-Object byte[] $ByteLength
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($bytes)
    $rng.Dispose()
    return [Convert]::ToBase64String($bytes)
}

function New-RandomPassword([int]$Length = 24) {
    $chars = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    $bytes = New-Object byte[] $Length
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($bytes)
    $rng.Dispose()
    $sb = New-Object System.Text.StringBuilder
    foreach ($b in $bytes) {
        [void]$sb.Append($chars[$b % $chars.Length])
    }
    return $sb.ToString()
}

function Read-EnvMap($Path) {
    $map = @{}
    if (Test-Path $Path) {
        Get-Content $Path | ForEach-Object {
            $line = $_.Trim()
            if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
                $idx = $line.IndexOf("=")
                $map[$line.Substring(0, $idx).Trim()] = $line.Substring($idx + 1).Trim()
            }
        }
    }
    return $map
}

function Test-TcpPort([int]$Port) {
    try {
        $client = New-Object System.Net.Sockets.TcpClient
        $iar = $client.BeginConnect("127.0.0.1", $Port, $null, $null)
        $ok = $iar.AsyncWaitHandle.WaitOne(350, $false)
        if ($ok -and $client.Connected) {
            $client.EndConnect($iar)
            $client.Close()
            return $true
        }
        $client.Close()
        return $false
    } catch {
        return $false
    }
}

Write-Host ""
Write-Host "====================================================" -ForegroundColor Cyan
Write-Host "            BAMBA AQUA - GESTAO DE LOJA             " -ForegroundColor Cyan
Write-Host "====================================================" -ForegroundColor Cyan
Write-Host ""

# Se ja estiver rodando, apenas abre o navegador imediatamente
if ((Test-TcpPort ([int]$AppPort)) -and (Test-TcpPort ([int]$BackendPort))) {
    Write-Host "O Bamba Aqua ja esta em execucao! Abrindo o navegador..." -ForegroundColor Green
    Start-Process $AppUrl
    Start-Sleep -Seconds 2
    exit 0
}

# 1. Configuracao unica automatica na primeira execucao
if (-not (Test-Path $ConfigFile)) {
    Write-Host "[1/4] Gerando configuracao segura local (primeira execucao)..." -ForegroundColor Yellow
    $generatedDbPass = New-RandomPassword 24
    $generatedJwtSecret = New-RandomSecretBase64 32
    @"
# Configuracao local gerada automaticamente pelo Bamba Aqua
DB_PORT=$DbPort
DB_NAME=$DbName
DB_USER=$DbUser
DB_PASSWORD=$generatedDbPass
BACKEND_PORT=$BackendPort
APP_PORT=$AppPort
JWT_SECRET=$generatedJwtSecret
INITIAL_ADMIN_USERNAME=bamba
INITIAL_ADMIN_PASSWORD=bamba1234
"@ | Set-Content -Path $ConfigFile -Encoding UTF8
}

$envMap = Read-EnvMap $ConfigFile
$DbPort = if ($envMap["DB_PORT"]) { $envMap["DB_PORT"] } else { $DbPort }
$DbName = if ($envMap["DB_NAME"]) { $envMap["DB_NAME"] } else { $DbName }
$DbUser = if ($envMap["DB_USER"]) { $envMap["DB_USER"] } else { $DbUser }
$DbPass = $envMap["DB_PASSWORD"]
$JwtSecret = $envMap["JWT_SECRET"]
$InitAdminUser = if ($envMap["INITIAL_ADMIN_USERNAME"]) { $envMap["INITIAL_ADMIN_USERNAME"] } else { "bamba" }
$InitAdminPass = if ($envMap["INITIAL_ADMIN_PASSWORD"]) { $envMap["INITIAL_ADMIN_PASSWORD"] } else { "bamba1234" }

# 2. Inicializa PostgreSQL na primeira vez
$initDbExe = Join-Path $PgBin "initdb.exe"
$pgCtlExe = Join-Path $PgBin "pg_ctl.exe"
$pgIsReadyExe = Join-Path $PgBin "pg_isready.exe"
$createdbExe = Join-Path $PgBin "createdb.exe"

$isFirstDbInit = -not (Test-Path (Join-Path $DataDir "PG_VERSION"))
if ($isFirstDbInit) {
    Write-Host "[1/4] Inicializando banco de dados PostgreSQL local..." -ForegroundColor Yellow
    if (-not (Test-Path $DataDir)) { New-Item -ItemType Directory -Path $DataDir -Force | Out-Null }
    $pwFile = Join-Path $ConfigDir ".pgpass.tmp"
    [System.IO.File]::WriteAllText($pwFile, $DbPass)
    try {
        & $initDbExe -D $DataDir -U $DbUser --encoding=UTF8 --auth=scram-sha-256 --pwfile=$pwFile --no-locale | Out-File -FilePath (Join-Path $LogDir "initdb.log") -Encoding UTF8
        if ($LASTEXITCODE -ne 0) {
            throw "Falha ao inicializar o banco de dados PostgreSQL. Verifique logs\initdb.log."
        }
    } finally {
        Remove-Item $pwFile -Force -ErrorAction SilentlyContinue
    }
}

# 3. Inicia PostgreSQL
& $pgIsReadyExe -h 127.0.0.1 -p $DbPort -q 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "[2/4] Iniciando banco de dados PostgreSQL..." -ForegroundColor Cyan
    $pgLog = Join-Path $LogDir "postgres.log"
    Start-Process -FilePath $pgCtlExe `
        -ArgumentList @("start", "-D", "`"$DataDir`"", "-l", "`"$pgLog`"", "-o", "`"-p $DbPort -h 127.0.0.1`"") `
        -WindowStyle Hidden

    $pgReady = $false
    for ($p = 0; $p -lt 20; $p++) {
        Start-Sleep -Milliseconds 500
        & $pgIsReadyExe -h 127.0.0.1 -p $DbPort -q 2>$null
        if ($LASTEXITCODE -eq 0) {
            $pgReady = $true
            break
        }
    }
    if (-not $pgReady) {
        throw "Nao foi possivel iniciar o PostgreSQL. Verifique logs\postgres.log."
    }
}

if ($isFirstDbInit) {
    $env:PGPASSWORD = $DbPass
    & $createdbExe -h 127.0.0.1 -p $DbPort -U $DbUser $DbName 2>$null
    Remove-Item Env:\PGPASSWORD -ErrorAction SilentlyContinue
} else {
    # Backup diario automatico (1x por dia na abertura)
    $backupScript = Join-Path $RootDir "scripts\backup.ps1"
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $backupScript -DailyOnly -Silent
}

# 4. Inicia Backend Spring Boot
if (-not (Test-TcpPort ([int]$BackendPort))) {
    Write-Host "[3/4] Iniciando servidor Bamba Aqua..." -ForegroundColor Cyan

    $env:SERVER_PORT = $BackendPort
    $env:SERVER_ADDRESS = "127.0.0.1"
    $env:SPRING_DATASOURCE_URL = "jdbc:postgresql://127.0.0.1:$DbPort/$DbName"
    $env:SPRING_DATASOURCE_USERNAME = $DbUser
    $env:SPRING_DATASOURCE_PASSWORD = $DbPass
    $env:SPRING_JPA_HIBERNATE_DDL_AUTO = "update"
    $env:SPRING_JPA_SHOW_SQL = "false"
    $env:SPRINGDOC_ENABLED = "false"
    $env:SECURITY_JWT_SECRET = $JwtSecret
    $env:SECURITY_JWT_EXPIRATION_MS = "43200000"
    $env:APP_CORS_ALLOWED_ORIGINS = "http://localhost:$AppPort,http://127.0.0.1:$AppPort"
    $env:APP_INIT_SINGLE_ADMIN_MODE = "true"
    $env:APP_INIT_ADMIN_USERNAME = $InitAdminUser
    $env:APP_INIT_ADMIN_PASSWORD = $InitAdminPass
    $env:APP_INIT_ADMIN_DISPLAY_NAME = "Administrador Bamba Aqua"

    $backendLog = Join-Path $LogDir "backend.log"
    $backendErr = Join-Path $LogDir "backend-error.log"

    $proc = Start-Process -FilePath $JavaExe `
        -ArgumentList @("-Xms256m", "-Xmx768m", "-Dfile.encoding=UTF-8", "-jar", "`"$BackendJar`"") `
        -WorkingDirectory $RootDir `
        -RedirectStandardOutput $backendLog `
        -RedirectStandardError $backendErr `
        -WindowStyle Hidden `
        -PassThru

    Set-Content -Path $BackendPidFile -Value $proc.Id
}

# 5. Inicia Nginx
if (-not (Test-TcpPort ([int]$AppPort))) {
    Write-Host "[4/4] Iniciando interface web..." -ForegroundColor Cyan
    Start-Process -FilePath $NginxExe `
        -ArgumentList @("-p", "`"$NginxDir`"", "-c", "conf/nginx.conf") `
        -WorkingDirectory $NginxDir `
        -WindowStyle Hidden
}

# Inicia agendador silencioso de backup periodico (a cada 2 horas)
$backupLoopScript = Join-Path $RootDir "scripts\backup-loop.ps1"
Start-Process -FilePath "powershell.exe" `
    -ArgumentList @("-NoProfile", "-ExecutionPolicy", "Bypass", "-WindowStyle", "Hidden", "-File", "`"$backupLoopScript`"") `
    -WindowStyle Hidden

# Aguarda API responder
Write-Host ""
Write-Host "Aguardando o sistema ficar pronto..." -ForegroundColor Gray -NoNewline
$ready = $false
for ($i = 0; $i -lt 60; $i++) {
    Start-Sleep -Seconds 1
    Write-Host "." -NoNewline -ForegroundColor Gray
    try {
        $resp = Invoke-WebRequest -Uri "http://127.0.0.1:$BackendPort/client-portal/settings" -UseBasicParsing -TimeoutSec 2
        if ($resp.StatusCode -eq 200) {
            $ready = $true
            break
        }
    } catch {
        # continua aguardando
    }
}
Write-Host ""

if ($ready) {
    Write-Host ""
    Write-Host "Bamba Aqua iniciado com sucesso!" -ForegroundColor Green
    Write-Host "Abrindo em: $AppUrl" -ForegroundColor Cyan
    if ($isFirstDbInit) {
        Write-Host ""
        Write-Host "Acesso inicial (Administrador):" -ForegroundColor Yellow
        Write-Host "  Usuario: $InitAdminUser" -ForegroundColor White
        Write-Host "  Senha:   $InitAdminPass" -ForegroundColor White
        Write-Host "(Voce pode alterar a senha ou criar outro administrador em Configuracoes)" -ForegroundColor Gray
    }
    Start-Process $AppUrl
    Start-Sleep -Seconds 3
} else {
    Write-Host ""
    Write-Host "O sistema demorou mais que o esperado para iniciar." -ForegroundColor Red
    Write-Host "Verifique os logs em: $LogDir\backend.log" -ForegroundColor Yellow
    Read-Host "Pressione ENTER para fechar"
}
