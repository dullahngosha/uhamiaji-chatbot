; Installer ya Kalenda ya Mjue Jirani Yako (Windows)
; Jenga: makensis -DSRC=dist/win-unpacked -DOUT=dist/MjueJiraniYako-Setup-1.5.0.exe build/kalenda.nsi
Target amd64-unicode
SetCompressor /SOLID lzma
!include "MUI2.nsh"
!include "FileFunc.nsh"

!define APPNAME "Kalenda ya Mjue Jirani Yako"
!define EXE "MjueJiraniYako.exe"
!define SCRN "Mjue Jirani Yako.scr"
!define VERSION "1.5.0"
!define UNKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\MjueJiraniYako"
!ifndef SRC
  !define SRC "..\dist\win-unpacked"
!endif
!ifndef OUT
  !define OUT "..\dist\MjueJiraniYako-Setup-${VERSION}.exe"
!endif

Name "${APPNAME}"
OutFile "${OUT}"
InstallDir "$LOCALAPPDATA\Programs\${APPNAME}"
InstallDirRegKey HKCU "Software\MjueJiraniYako" "InstallDir"
RequestExecutionLevel user
BrandingText "Ngosha Multimedia"
VIProductVersion "1.5.0.0"
VIAddVersionKey "ProductName" "${APPNAME}"
VIAddVersionKey "FileDescription" "Installer ya ${APPNAME}"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "CompanyName" "Ngosha Multimedia"
VIAddVersionKey "LegalCopyright" "Ngosha Multimedia"

!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "Karibu: ${APPNAME}"
!define MUI_WELCOMEPAGE_TEXT "Kalenda nzuri ya mezani yenye saa, tarehe ya leo, picha zinazozunguka, kazi, alarm, vikumbusho, Mjue Jirani Yako na tips.$\r$\n$\r$\nInstaller hii pia itaweka ${APPNAME} kuwa Screen Saver ya Windows yako.$\r$\n$\r$\nBonyeza Next kuendelea."
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "Fungua ${APPNAME} sasa"
!define MUI_FINISHPAGE_TITLE "Imekamilika"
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
  nsExec::Exec 'taskkill /IM KalendaUhamiaji.exe /F'
  nsExec::Exec 'taskkill /IM kuwall.exe /F'
  nsExec::Exec 'taskkill /IM "${SCRN}" /F'
  Sleep 600
  ; ondoa toleo la zamani lenye jina "Kalenda ya Uhamiaji" (data za mtumiaji zinabaki)
  ReadRegStr $2 HKCU "Software\KalendaUhamiaji" "InstallDir"
  StrCmp $2 "" oldDone
    ; futa folda tu kama ni ile ya app (jina lake linaishia "Kalenda ya Uhamiaji")
    StrCpy $3 $2 "" -19
    StrCmp $3 "Kalenda ya Uhamiaji" 0 oldReg
    IfFileExists "$2\KalendaUhamiaji.exe" 0 oldReg
      RMDir /r "$2"
    oldReg:
    DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\KalendaUhamiaji"
    DeleteRegKey HKCU "Software\KalendaUhamiaji"
  oldDone:
  ; njia za mkato za jina la zamani zinaondolewa kila mara
  Delete "$DESKTOP\Kalenda ya Uhamiaji.lnk"
  Delete "$DESKTOP\Kalenda Uhamiaji.lnk"
  RMDir /r "$SMPROGRAMS\Kalenda ya Uhamiaji"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "KalendaUhamiaji"
  SetOutPath "$INSTDIR"
  File /r "${SRC}\*.*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"

  CreateShortcut "$DESKTOP\${APPNAME}.lnk" "$INSTDIR\${EXE}"
  CreateDirectory "$SMPROGRAMS\${APPNAME}"
  CreateShortcut "$SMPROGRAMS\${APPNAME}\${APPNAME}.lnk" "$INSTDIR\${EXE}"
  CreateShortcut "$SMPROGRAMS\${APPNAME}\Skrini Nzima (Screen saver).lnk" "$INSTDIR\${EXE}" "/s"
  CreateShortcut "$SMPROGRAMS\${APPNAME}\Ondoa ${APPNAME}.lnk" "$INSTDIR\Uninstall.exe"

  WriteRegStr HKCU "Software\MjueJiraniYako" "InstallDir" "$INSTDIR"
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
  GetFullPathName /SHORT $1 "$INSTDIR\${SCRN}"
  WriteRegStr HKCU "Control Panel\Desktop" "SCRNSAVE.EXE" "$1"
  WriteRegStr HKCU "Control Panel\Desktop" "ScreenSaveActive" "1"
  ReadRegStr $0 HKCU "Control Panel\Desktop" "ScreenSaveTimeOut"
  StrCmp $0 "" 0 +2
    WriteRegStr HKCU "Control Panel\Desktop" "ScreenSaveTimeOut" "300"
  StrCmp $0 "0" 0 +2
    WriteRegStr HKCU "Control Panel\Desktop" "ScreenSaveTimeOut" "300"
  ; Anza pamoja na Windows (kimya, kwenye tray) ili alarm zilie
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "MjueJiraniYako" '"$INSTDIR\${EXE}" --hidden'
SectionEnd

Section "Uninstall"
  nsExec::Exec 'taskkill /IM ${EXE} /F'
  nsExec::Exec 'taskkill /IM kuwall.exe /F'
  Sleep 600
  GetFullPathName /SHORT $1 "$INSTDIR\${SCRN}"
  ReadRegStr $0 HKCU "Control Panel\Desktop" "SCRNSAVE.EXE"
  StrCmp $0 $1 0 +3
    DeleteRegValue HKCU "Control Panel\Desktop" "SCRNSAVE.EXE"
    WriteRegStr HKCU "Control Panel\Desktop" "ScreenSaveActive" "0"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "MjueJiraniYako"
  Delete "$DESKTOP\${APPNAME}.lnk"
  RMDir /r "$SMPROGRAMS\${APPNAME}"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "${UNKEY}"
  DeleteRegKey HKCU "Software\MjueJiraniYako"
SectionEnd
