; Kalenda ya Uhamiaji: kusajili screen saver ya Windows wakati wa kusakinisha
!macro customInstall
  GetFullPathName /SHORT $1 "$INSTDIR\KalendaUhamiaji.scr"
  WriteRegStr HKCU "Control Panel\Desktop" "SCRNSAVE.EXE" "$1"
  WriteRegStr HKCU "Control Panel\Desktop" "ScreenSaveActive" "1"
  ReadRegStr $0 HKCU "Control Panel\Desktop" "ScreenSaveTimeOut"
  StrCmp $0 "" 0 +2
    WriteRegStr HKCU "Control Panel\Desktop" "ScreenSaveTimeOut" "300"
  StrCmp $0 "0" 0 +2
    WriteRegStr HKCU "Control Panel\Desktop" "ScreenSaveTimeOut" "300"
!macroend

!macro customUnInstall
  GetFullPathName /SHORT $1 "$INSTDIR\KalendaUhamiaji.scr"
  ReadRegStr $0 HKCU "Control Panel\Desktop" "SCRNSAVE.EXE"
  StrCmp $0 $1 0 +3
    DeleteRegValue HKCU "Control Panel\Desktop" "SCRNSAVE.EXE"
    WriteRegStr HKCU "Control Panel\Desktop" "ScreenSaveActive" "0"
!macroend
