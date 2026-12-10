#define MyAppName "本地报价查询系统"
#define MyAppVersion "3.0.0"
[Setup]
AppId={{9A1E6F5B-0F36-4A5E-9C20-6E0E7A3B0030}}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
DefaultDirName={autopf}\本地报价查询系统
DefaultGroupName={#MyAppName}
OutputDir=dist
OutputBaseFilename=本地报价查询系统_Windows_安装包
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
PrivilegesRequired=lowest
Uninstallable=yes
; 不把用户数据目录放入安装目录；卸载程序不会删除用户报价数据库。
[Files]
Source: "dist\QuoteLookup\*"; DestDir: "{app}"; Flags: recursesubdirs createallsubdirs
[Icons]
Name: "{group}\本地报价查询系统"; Filename: "{app}\QuoteLookup.exe"
Name: "{autodesktop}\本地报价查询系统"; Filename: "{app}\QuoteLookup.exe"
[Run]
Filename: "{app}\QuoteLookup.exe"; Description: "启动本地报价查询系统"; Flags: postinstall nowait skipifsilent
