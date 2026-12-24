; Makes HubClubs-Setup.exe. build.mjs runs this and passes the version along.
Unicode true
!ifndef VERSION
  !error "Run npm run build instead of makensis"
!endif
!include MUI2.nsh
!include LogicLib.nsh
Name "HubClubs"
OutFile "dist/HubClubs-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\HubClubs"
RequestExecutionLevel user
SetCompressor /SOLID lzma
BrandingText " "
ShowInstDetails nevershow
ShowUninstDetails nevershow
AutoCloseWindow true
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "HubClubs"
VIAddVersionKey "FileDescription" "HubClubs Setup"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "HubClubs"
!define MUI_ICON "app/icon.ico"
!define MUI_UNICON "app/icon.ico"
!define MUI_BGCOLOR "000000"
!define MUI_TEXTCOLOR "F7F7F3"
!define MUI_INSTFILESPAGE_COLORS "B4FF1F 000000"
!define MUI_INSTFILESPAGE_PROGRESSBAR "colored"
!define MUI_PAGE_HEADER_TEXT "Installing HubClubs"
!define MUI_PAGE_HEADER_SUBTEXT "It opens by itself when it's done."
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
!define RUN "Software\Microsoft\Windows\CurrentVersion\Run"
!define UN "Software\Microsoft\Windows\CurrentVersion\Uninstall\HubClubs"
Section
  nsExec::Exec 'taskkill /F /IM HubClubs.exe'
  ; The app was called BudHub until version 2. Its settings and login move along, and the old copy goes.
  nsExec::Exec 'taskkill /F /IM BudHub.exe'
  Sleep 1500
  ${IfNot} ${FileExists} "$APPDATA\HubClubs\*.*"
  ${AndIf} ${FileExists} "$APPDATA\BudHub\*.*"
    Rename "$APPDATA\BudHub" "$APPDATA\HubClubs"
  ${EndIf}
  ReadRegStr $0 HKCU "${RUN}" "net.budhub.desktop"
  ${If} $0 != ""
    WriteRegStr HKCU "${RUN}" "net.hubclubs.desktop" '"$INSTDIR\HubClubs.exe" --quiet'
    DeleteRegValue HKCU "${RUN}" "net.budhub.desktop"
  ${EndIf}
  ${If} ${FileExists} "$LOCALAPPDATA\Programs\BudHub\resources\app.asar"
    Delete "$DESKTOP\BudHub.lnk"
    Delete "$SMPROGRAMS\BudHub.lnk"
    DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\BudHub"
    RMDir /r "$LOCALAPPDATA\Programs\BudHub\resources"
    RMDir /r "$LOCALAPPDATA\Programs\BudHub\locales"
    Delete "$LOCALAPPDATA\Programs\BudHub\*.*"
    RMDir "$LOCALAPPDATA\Programs\BudHub"
  ${EndIf}
  SetOutPath "$INSTDIR"
  File /r "dist/HubClubs-win32-x64/*.*"
  WriteUninstaller "$INSTDIR\Uninstall HubClubs.exe"
  CreateShortcut "$DESKTOP\HubClubs.lnk" "$INSTDIR\HubClubs.exe"
  CreateShortcut "$SMPROGRAMS\HubClubs.lnk" "$INSTDIR\HubClubs.exe"
  WriteRegStr HKCU "${UN}" "DisplayName" "HubClubs"
  WriteRegStr HKCU "${UN}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UN}" "Publisher" "HubClubs"
  WriteRegStr HKCU "${UN}" "DisplayIcon" "$INSTDIR\HubClubs.exe"
  WriteRegStr HKCU "${UN}" "UninstallString" '"$INSTDIR\Uninstall HubClubs.exe"'
  WriteRegDWORD HKCU "${UN}" "NoModify" 1
  WriteRegDWORD HKCU "${UN}" "NoRepair" 1
  Exec '"$INSTDIR\HubClubs.exe"'
SectionEnd
Section Uninstall
  ${IfNot} ${FileExists} "$INSTDIR\resources\app.asar"
    Abort
  ${EndIf}
  nsExec::Exec 'taskkill /F /IM HubClubs.exe'
  Sleep 800
  Delete "$DESKTOP\HubClubs.lnk"
  Delete "$SMPROGRAMS\HubClubs.lnk"
  DeleteRegKey HKCU "${UN}"
  DeleteRegValue HKCU "${RUN}" "net.hubclubs.desktop"
  RMDir /r "$INSTDIR\resources"
  RMDir /r "$INSTDIR\locales"
  Delete "$INSTDIR\*.*"
  RMDir "$INSTDIR"
SectionEnd
