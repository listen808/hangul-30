#define MyAppName "한글 30"
#define MyAppVersion "0.40.0"
#define MyAppPublisher "Hangul 30"
#define MyAppExeName "Hangul30.bat"

[Setup]
AppId={{C0E7B2A4-6D4F-4C9A-9B3E-1A2D5F8C7E60}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
DefaultDirName={localappdata}\Hangul30
DefaultGroupName={#MyAppName}
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
OutputDir=..\dist
OutputBaseFilename=Hangul30-0.40.0-windows-setup
SetupIconFile=..\brand\exports\app-icon.ico
UninstallDisplayIcon={app}\app.ico
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
UninstallDisplayName={#MyAppName}
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible

[Tasks]
Name: "desktopicon"; Description: "创建桌面快捷方式"; GroupDescription: "附加任务:"

[Files]
Source: "..\dist\windows\*"; DestDir: "{app}"; Flags: recursesubdirs createallsubdirs; Excludes: "profile\*"

[Icons]
Name: "{autoprograms}\{#MyAppName}"; Filename: "{code:EdgePath}"; Parameters: "--app=""{code:AppUrl}"" --user-data-dir=""{localappdata}\Hangul30\profile"" --window-size=1100,760"; WorkingDir: "{app}"; IconFilename: "{app}\app.ico"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{code:EdgePath}"; Parameters: "--app=""{code:AppUrl}"" --user-data-dir=""{localappdata}\Hangul30\profile"" --window-size=1100,760"; WorkingDir: "{app}"; IconFilename: "{app}\app.ico"; Tasks: desktopicon

[Run]
Filename: "{code:EdgePath}"; Parameters: "--app=""{code:AppUrl}"" --user-data-dir=""{localappdata}\Hangul30\profile"" --window-size=1100,760"; WorkingDir: "{app}"; Flags: nowait postinstall skipifsilent; Check: EdgeExists

[Code]
function EdgeExists: Boolean;
begin
  Result := FileExists('C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe') or
            FileExists('C:\Program Files\Microsoft\Edge\Application\msedge.exe');
end;

function EdgePath(Param: string): string;
begin
  Result := 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe';
  if not FileExists(Result) then
    Result := 'C:\Program Files\Microsoft\Edge\Application\msedge.exe';
end;

function AppUrl(Param: string): string;
var
  s: string;
begin
  s := ExpandConstant('{app}') + '\index.html';
  StringChangeEx(s, '\', '/', True);
  Result := 'file:///' + s;
end;


