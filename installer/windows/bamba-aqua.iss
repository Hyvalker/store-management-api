; ============================================================================
; Inno Setup Script — Instalador Oficial Bamba Aqua (Windows x64)
; ============================================================================

#define MyAppName "Bamba Aqua"
#define MyAppVersion "1.0.0"
#define MyAppPublisher "Bamba Aqua"
#define MyAppExeName "Abrir-BambaAqua.bat"

[Setup]
AppId={{8F7B4E21-6C9A-4D2B-9E11-5B2A8C4F1029}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
DefaultDirName={localappdata}\BambaAqua
DefaultGroupName={#MyAppName}
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir=..\..\dist-release
OutputBaseFilename=Instalar-BambaAqua
SetupIconFile=..\..\dist-release\staging\assets\bamba-aqua.ico
UninstallDisplayIcon={app}\assets\bamba-aqua.ico
Compression=lzma2/fast
SolidCompression=yes
WizardStyle=modern
CloseApplications=no

[Languages]
Name: "brazilianportuguese"; MessagesFile: "compiler:Languages\BrazilianPortuguese.isl"

[Tasks]
Name: "desktopicon"; Description: "Criar atalho do Bamba Aqua na Area de Trabalho"; GroupDescription: "Atalhos:"; Flags: checkedonce

[Files]
; Copia toda a estrutura da aplicacao, runtimes e scripts (sem nunca sobrescrever data/config/backups)
Source: "..\..\dist-release\staging\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Dirs]
Name: "{app}\data"
Name: "{app}\backups"
Name: "{app}\config"
Name: "{app}\logs"

[Icons]
; Atalho na Area de Trabalho
Name: "{autodesktop}\Bamba Aqua"; Filename: "{app}\Abrir-BambaAqua.bat"; WorkingDir: "{app}"; IconFilename: "{app}\assets\bamba-aqua.ico"; Comment: "Abrir Sistema Bamba Aqua"; Tasks: desktopicon

; Atalhos no Menu Iniciar
Name: "{group}\Abrir Bamba Aqua"; Filename: "{app}\Abrir-BambaAqua.bat"; WorkingDir: "{app}"; IconFilename: "{app}\assets\bamba-aqua.ico"
Name: "{group}\Fazer Backup Agora"; Filename: "{app}\Fazer-Backup.bat"; WorkingDir: "{app}"; IconFilename: "{app}\assets\bamba-aqua.ico"
Name: "{group}\Pasta de Backups"; Filename: "{app}\backups"
Name: "{group}\Parar Bamba Aqua"; Filename: "{app}\Parar-BambaAqua.bat"; WorkingDir: "{app}"; IconFilename: "{app}\assets\bamba-aqua.ico"
Name: "{group}\Desinstalar Bamba Aqua"; Filename: "{uninstallexe}"

[Run]
Filename: "{app}\Abrir-BambaAqua.bat"; Description: "Iniciar o Bamba Aqua agora"; Flags: nowait postinstall skipifsilent shellexec

[UninstallRun]
Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -File ""{app}\scripts\stop.ps1"" -SkipBackup"; Flags: runhidden; RunOnceId: "StopBambaAqua"
