<#
.SYNOPSIS
    Empacota o sistema Bamba Aqua completo (JRE 21 + PostgreSQL 17 + Nginx + Backend + Frontend)
    em um pacote portatil (.zip) e, se Inno Setup 6 estiver disponivel, gera o instalador Instalar-BambaAqua.exe.
#>
param(
    [switch]$SkipAppBuild,
    [switch]$SkipZip
)

$ErrorActionPreference = "Stop"

$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..")
$CacheDir = Join-Path $RepoRoot "installer\.cache"
$OutDir = Join-Path $RepoRoot "dist-release"
$StagingDir = Join-Path $OutDir "staging"
$TemplatesDir = Join-Path $PSScriptRoot "templates"

foreach ($d in @($CacheDir, $OutDir)) {
    if (-not (Test-Path $d)) { New-Item -ItemType Directory -Path $d -Force | Out-Null }
}

# Detecta JAVA_HOME (usa JBR do IntelliJ se nao estiver definido)
if (-not $env:JAVA_HOME) {
    $jbrCandidates = @(
        "C:\Users\hyva\AppData\Local\Programs\IntelliJ IDEA 2026.2.1\jbr",
        "C:\Program Files\Eclipse Adoptium\jdk-21*"
    )
    foreach ($c in $jbrCandidates) {
        $resolved = Get-Item $c -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($resolved) { $env:JAVA_HOME = $resolved.FullName; break }
    }
}

Write-Host "=== 1/6 Compilando Backend (Spring Boot JAR) e Frontend (React) ===" -ForegroundColor Cyan
if (-not $SkipAppBuild) {
    Push-Location (Join-Path $RepoRoot "backend\store-management-api")
    try {
        & .\mvnw.cmd -o package -DskipTests
        if ($LASTEXITCODE -ne 0) { throw "Falha ao compilar backend JAR." }
    } finally {
        Pop-Location
    }

    Push-Location (Join-Path $RepoRoot "frontend\store-management-web")
    try {
        $env:VITE_API_URL = "/api"
        & npm run build
        if ($LASTEXITCODE -ne 0) { throw "Falha ao compilar frontend React." }
    } finally {
        Pop-Location
    }
}

$backendJarSrc = Get-ChildItem (Join-Path $RepoRoot "backend\store-management-api\target") -Filter "*.jar" |
    Where-Object { $_.Name -notlike "*.original" -and $_.Name -notlike "*-plain.jar" } |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 1
if (-not $backendJarSrc) { throw "JAR do backend nao encontrado em target/." }

$frontendDistSrc = Join-Path $RepoRoot "frontend\store-management-web\dist"
if (-not (Test-Path (Join-Path $frontendDistSrc "index.html"))) { throw "Build do frontend nao encontrado em dist/." }

Write-Host "=== 2/6 Baixando runtimes portateis (com cache local) ===" -ForegroundColor Cyan

function Download-IfMissing($Url, $DestPath, $Label) {
    if (Test-Path $DestPath) {
        Write-Host "  [cache] $Label" -ForegroundColor Gray
        return
    }
    Write-Host "  [download] $Label..." -ForegroundColor Yellow
    $tmp = "$DestPath.tmp"
    & curl.exe -fL --retry 3 -o $tmp $Url
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path $tmp)) {
        throw "Falha ao baixar $Label de $Url"
    }
    Move-Item -Path $tmp -Destination $DestPath -Force
}

$jreZip = Join-Path $CacheDir "temurin-jre21-win-x64.zip"
$pgZip = Join-Path $CacheDir "postgresql-17.4-1-windows-x64-binaries.zip"
$nginxZip = Join-Path $CacheDir "nginx-1.26.3-win.zip"

Download-IfMissing "https://api.adoptium.net/v3/binary/latest/21/ga/windows/x64/jre/hotspot/normal/eclipse" $jreZip "Eclipse Temurin JRE 21 (Windows x64)"
Download-IfMissing "https://get.enterprisedb.com/postgresql/postgresql-17.4-1-windows-x64-binaries.zip" $pgZip "PostgreSQL 17.4 Portatil (Windows x64)"
Download-IfMissing "https://nginx.org/download/nginx-1.26.3.zip" $nginxZip "Nginx 1.26.3 (Windows)"

Write-Host "=== 3/6 Montando pasta staging ===" -ForegroundColor Cyan
if (Test-Path $StagingDir) { Remove-Item -Path $StagingDir -Recurse -Force }
New-Item -ItemType Directory -Path $StagingDir -Force | Out-Null

foreach ($sub in @("runtime", "app\frontend", "assets", "scripts", "data", "backups", "config", "logs")) {
    New-Item -ItemType Directory -Path (Join-Path $StagingDir $sub) -Force | Out-Null
}

function Extract-ZipFast($ZipPath, $DestDir) {
    if (Test-Path $DestDir) { Remove-Item $DestDir -Recurse -Force }
    New-Item -ItemType Directory -Path $DestDir -Force | Out-Null
    & tar.exe -xf $ZipPath -C $DestDir
    if ($LASTEXITCODE -ne 0) { throw "Falha ao extrair $ZipPath" }
}

# Extrai JRE 21
$jreExtract = Join-Path $CacheDir "extract-jre"
Extract-ZipFast $jreZip $jreExtract
$jreInner = Get-ChildItem $jreExtract -Directory | Select-Object -First 1
Move-Item -Path $jreInner.FullName -Destination (Join-Path $StagingDir "runtime\jre21")
Remove-Item $jreExtract -Recurse -Force

# Extrai PostgreSQL 17 (remove pgAdmin / docs / symbols para economizar ~120MB)
$pgExtract = Join-Path $CacheDir "extract-pg"
Extract-ZipFast $pgZip $pgExtract
$pgInner = Join-Path $pgExtract "pgsql"
foreach ($junk in @("pgAdmin 4", "doc", "include", "StackBuilder", "symbols")) {
    $jPath = Join-Path $pgInner $junk
    if (Test-Path $jPath) { Remove-Item $jPath -Recurse -Force }
}
Move-Item -Path $pgInner -Destination (Join-Path $StagingDir "runtime\postgres17")
Remove-Item $pgExtract -Recurse -Force

# Extrai Nginx
$nginxExtract = Join-Path $CacheDir "extract-nginx"
Extract-ZipFast $nginxZip $nginxExtract
$nginxInner = Get-ChildItem $nginxExtract -Directory | Select-Object -First 1
Move-Item -Path $nginxInner.FullName -Destination (Join-Path $StagingDir "runtime\nginx")
Remove-Item $nginxExtract -Recurse -Force

# Copia app, nginx.conf e scripts
Copy-Item -Path $backendJarSrc.FullName -Destination (Join-Path $StagingDir "app\backend.jar") -Force
Copy-Item -Path (Join-Path $frontendDistSrc "*") -Destination (Join-Path $StagingDir "app\frontend") -Recurse -Force
Copy-Item -Path (Join-Path $TemplatesDir "nginx-local.conf") -Destination (Join-Path $StagingDir "runtime\nginx\conf\nginx.conf") -Force
Copy-Item -Path (Join-Path $TemplatesDir "scripts\*") -Destination (Join-Path $StagingDir "scripts") -Force
Copy-Item -Path (Join-Path $TemplatesDir "*.bat") -Destination $StagingDir -Force
Copy-Item -Path (Join-Path $TemplatesDir "LEIA-ME.txt") -Destination $StagingDir -Force

Write-Host "=== 4/6 Gerando icone bamba-aqua.ico ===" -ForegroundColor Cyan
$logoPng = Join-Path $RepoRoot "frontend\store-management-web\public\bamba-logo.png"
$icoOut = Join-Path $StagingDir "assets\bamba-aqua.ico"
Add-Type -AssemblyName System.Drawing
$srcImg = [System.Drawing.Image]::FromFile($logoPng)
$bmp = New-Object System.Drawing.Bitmap(256, 256)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.DrawImage($srcImg, 0, 0, 256, 256)
$g.Dispose()
$srcImg.Dispose()

$pngStream = New-Object System.IO.MemoryStream
$bmp.Save($pngStream, [System.Drawing.Imaging.ImageFormat]::Png)
$pngBytes = $pngStream.ToArray()
$pngStream.Dispose()
$bmp.Dispose()

# Grava arquivo ICO valido (formato PNG-in-ICO 256x256 suportado nativamente desde Windows Vista+)
$fs = [System.IO.File]::Create($icoOut)
$bw = New-Object System.IO.BinaryWriter($fs)
$bw.Write([UInt16]0)   # Reserved
$bw.Write([UInt16]1)   # Type: Icon
$bw.Write([UInt16]1)   # Count: 1 image
$bw.Write([Byte]0)     # Width: 256 (0 = 256)
$bw.Write([Byte]0)     # Height: 256 (0 = 256)
$bw.Write([Byte]0)     # Color count
$bw.Write([Byte]0)     # Reserved
$bw.Write([UInt16]1)   # Planes
$bw.Write([UInt16]32)  # Bit count
$bw.Write([UInt32]$pngBytes.Length)
$bw.Write([UInt32]22)  # Offset (6 + 16)
$bw.Write($pngBytes)
$bw.Close()
$fs.Close()

Write-Host "=== 5/6 Compilando Instalador Windows (.exe) via Inno Setup ===" -ForegroundColor Cyan
$isccCandidates = @(
    "C:\Program Files (x86)\Inno Setup 6\ISCC.exe",
    "C:\Program Files\Inno Setup 6\ISCC.exe",
    (Join-Path $env:LOCALAPPDATA "Programs\Inno Setup 6\ISCC.exe")
)
$iscc = $isccCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1

if ($iscc) {
    & $iscc (Join-Path $PSScriptRoot "bamba-aqua.iss")
    if ($LASTEXITCODE -ne 0) { throw "Falha ao compilar instalador Inno Setup." }
    $exeFile = Join-Path $OutDir "Instalar-BambaAqua.exe"
    $exeMb = [math]::Round((Get-Item $exeFile).Length / 1MB, 1)
    Write-Host "  [OK] Instalador gerado: $exeFile ($exeMb MB)" -ForegroundColor Green
} else {
    Write-Host "  [AVISO] Inno Setup 6 nao encontrado; pulando geracao do .exe." -ForegroundColor Yellow
}

if (-not $SkipZip) {
    Write-Host "=== 6/6 Gerando pacote portatil (.zip) ===" -ForegroundColor Cyan
    $zipOut = Join-Path $OutDir "BambaAqua-Portatil.zip"
    if (Test-Path $zipOut) { Remove-Item $zipOut -Force }
    Compress-Archive -Path (Join-Path $StagingDir "*") -DestinationPath $zipOut -CompressionLevel Optimal
    $zipMb = [math]::Round((Get-Item $zipOut).Length / 1MB, 1)
    Write-Host "  [OK] Pacote portatil gerado: $zipOut ($zipMb MB)" -ForegroundColor Green
}

Write-Host ""
Write-Host "Concluido com sucesso!" -ForegroundColor Green
