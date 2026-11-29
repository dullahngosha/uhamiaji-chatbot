; Installer ya Kalenda ya Uhamiaji (Windows)
; Jenga: makensis -DSRC=dist/win-unpacked -DOUT=dist/KalendaUhamiaji-Setup-1.0.0.exe build/kalenda.nsi
Target amd64-unicode
SetCompressor /SOLID lzma
!include "MUI2.nsh"
!include "FileFunc.nsh"

!define APPNAME "Kalenda ya Uhamiaji"
!define EXE "KalendaUhamiaji.exe"
!define VERSION "1.2.0"
!define UNKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\KalendaUhamiaji"
!ifndef SRC
  !define SRC "..\dist\win-unpacked"
!endif
!ifndef OUT
  !define OUT "..\dist\KalendaUhamiaji-Setup-${VERSION}.exe"
!endif

Name "${APPNAME}"
OutFile "${OUT}"
InstallDir "$LOCALAPPDATA\Programs\${APPNAME}"
InstallDirRegKey HKCU "Software\KalendaUhamiaji" "InstallDir"
RequestExecutionLevel user
BrandingText "Uhamiaji, Usalama na Maendeleo"
VIProductVersion "1.2.0.0"
VIAddVersionKey "ProductName" "${APPNAME}"
VIAddVersionKey "FileDescription" "Installer ya ${APPNAME}"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "CompanyName" "Ngosha Multimedia"
VIAddVersionKey "LegalCopyright" "${APPNAME}"

!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "Karibu: ${APPNAME}"
!define MUI_WELCOMEPAGE_TEXT "Kalenda nzuri ya mezani yenye saa, tarehe ya leo, picha zinazozunguka, kazi, alarm, vikumbusho, Mjue Jirani Yako na tips za elimu ya uhamiaji.$\r$\n$\r$\nInstaller hii pia itaweka Kalenda ya Uhamiaji kuwa Screen Saver ya Windows yako.$\r$\n$\r$\nBonyeza Next kuendelea."
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "Fungua Kalenda ya Uhamiaji sasa"
!define MUI_FINISHPAGE_TITLE "Imekamilika!"
!define MUI_FINISHPAGE_TEXT "${APPNAME} imesakinishwa. Utaipata kwenye Desktop na Start Menu.$\r$\n$\r$\nScreen saver imewekwa. Kuibadilisha: Settings > Personalization > Lock screen > Screen saver."

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

Section "Install"
  ; funga app kama inaendelea kufanya kazi
  nsExec::Exec 'taskkill /IM ${EXE} /F'
  Sleep 600
  SetOutPath "$INSTDIR"
  File /r "${SRC}\*.*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"

  CreateShortcut "$DESKTOP\${APPNAME}.lnk" "$INSTDIR\${EXE}"
  CreateDirectory "$SMPROGRAMS\${APPNAME}"
  CreateShortcut "$SMPROGRAMS\${APPNAME}\${APPNAME}.lnk" "$INSTDIR\${EXE}"
  CreateShortcut "$SMPROGRAMS\${APPNAME}\Skrini Nzima (Screen saver).lnk" "$INSTDIR\${EXE}" "/s"
  CreateShortcut "$SMPROGRAMS\${APPNAME}\Ondoa ${APPNAME}.lnk" "$INSTDIR\Uninstall.exe"

  WriteRegStr HKCU "Software\KalendaUhamiaji" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "${UNKEY}" "DisplayName" "${APPNAME}"
  WriteRegStr HKCU "${UNKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UNKEY}" "Publisher" "Ngosha Multimedia"
  WriteRegStr HKCU "${UNKEY}" "DisplayIcon" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${UNKEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${UNKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNKEY}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  WriteRegDWORD HKCU "${UNKEY}" "EstimatedSize" $0

  ; Screen saver ya Windows
  GetFullPathName /SHORT $1 "$INSTDIR\KalendaUhamiaji.scr"
  WriteRegStr HKCU "Control Panel\Desktop" "SCRNSAVE.EXE" "$1"
  WriteRegStr HKCU "Control Panel\Desktop" "ScreenSaveActive" "1"
  ReadRegStr $0 HKCU "Control Panel\Desktop" "ScreenSaveTimeOut"
  StrCmp $0 "" 0 +2
    WriteRegStr HKCU "Control Panel\Desktop" "ScreenSaveTimeOut" "300"
  StrCmp $0 "0" 0 +2
    WriteRegStr HKCU "Control Panel\Desktop" "ScreenSaveTimeOut" "300"
  ; Anza pamoja na Windows (kimya, kwenye tray) ili alarm zilie
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "KalendaUhamiaji" '"$INSTDIR\${EXE}" --hidden'
SectionEnd

Section "Uninstall"
  nsExec::Exec 'taskkill /IM ${EXE} /F'
  Sleep 600
  GetFullPathName /SHORT $1 "$INSTDIR\KalendaUhamiaji.scr"
  ReadRegStr $0 HKCU "Control Panel\Desktop" "SCRNSAVE.EXE"
  StrCmp $0 $1 0 +3
    DeleteRegValue HKCU "Control Panel\Desktop" "SCRNSAVE.EXE"
    WriteRegStr HKCU "Control Panel\Desktop" "ScreenSaveActive" "0"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "KalendaUhamiaji"
  Delete "$DESKTOP\${APPNAME}.lnk"
  RMDir /r "$SMPROGRAMS\${APPNAME}"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "${UNKEY}"
  DeleteRegKey HKCU "Software\KalendaUhamiaji"
SectionEnd
