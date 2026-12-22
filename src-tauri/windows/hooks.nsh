!macro NSIS_HOOK_POSTINSTALL
  StrCmp $LANGUAGE "1055" mercek_pi_tr mercek_pi_en
  mercek_pi_tr:
    DetailPrint "Mercek Windows Varsayılan Uygulamalar kaydı ekleniyor..."
    WriteRegStr HKCU "Software\Classes\Mercek.Media" "" "Mercek Medya Dosyası"
    WriteRegStr HKCU "Software\Mercek\Capabilities" "ApplicationDescription" "Aynı klasördeki fotoğraf ve videoları ok tuşlarıyla akıcı açan modern galeri oynatıcısı"
    Goto mercek_pi_common
  mercek_pi_en:
    DetailPrint "Registering Mercek with Windows Default Apps..."
    WriteRegStr HKCU "Software\Classes\Mercek.Media" "" "Mercek Media File"
    WriteRegStr HKCU "Software\Mercek\Capabilities" "ApplicationDescription" "Fast native photo & video gallery, player, and crop/trim studio"
  mercek_pi_common:
  WriteRegStr HKCU "Software\Classes\Mercek.Media\DefaultIcon" "" '"$INSTDIR\${MAINBINARYNAME}.exe",0'
  WriteRegStr HKCU "Software\Classes\Mercek.Media\shell\open\command" "" '"$INSTDIR\${MAINBINARYNAME}.exe" "%1"'
  WriteRegStr HKCU "Software\Classes\Applications\${MAINBINARYNAME}.exe" "FriendlyAppName" "Mercek"
  WriteRegStr HKCU "Software\Classes\Applications\${MAINBINARYNAME}.exe\shell\open\command" "" '"$INSTDIR\${MAINBINARYNAME}.exe" "%1"'
  WriteRegStr HKCU "Software\Classes\Applications\${MAINBINARYNAME}.exe\SupportedTypes" ".jpg" ""
  WriteRegStr HKCU "Software\Classes\Applications\${MAINBINARYNAME}.exe\SupportedTypes" ".jpeg" ""
  WriteRegStr HKCU "Software\Classes\Applications\${MAINBINARYNAME}.exe\SupportedTypes" ".png" ""
  WriteRegStr HKCU "Software\Classes\Applications\${MAINBINARYNAME}.exe\SupportedTypes" ".webp" ""
  WriteRegStr HKCU "Software\Classes\Applications\${MAINBINARYNAME}.exe\SupportedTypes" ".gif" ""
  WriteRegStr HKCU "Software\Classes\Applications\${MAINBINARYNAME}.exe\SupportedTypes" ".bmp" ""
  WriteRegStr HKCU "Software\Classes\Applications\${MAINBINARYNAME}.exe\SupportedTypes" ".avif" ""
  WriteRegStr HKCU "Software\Classes\Applications\${MAINBINARYNAME}.exe\SupportedTypes" ".svg" ""
  WriteRegStr HKCU "Software\Classes\Applications\${MAINBINARYNAME}.exe\SupportedTypes" ".ico" ""
  WriteRegStr HKCU "Software\Classes\Applications\${MAINBINARYNAME}.exe\SupportedTypes" ".jfif" ""
  WriteRegStr HKCU "Software\Classes\Applications\${MAINBINARYNAME}.exe\SupportedTypes" ".mp4" ""
  WriteRegStr HKCU "Software\Classes\Applications\${MAINBINARYNAME}.exe\SupportedTypes" ".webm" ""
  WriteRegStr HKCU "Software\Classes\Applications\${MAINBINARYNAME}.exe\SupportedTypes" ".mov" ""
  WriteRegStr HKCU "Software\Classes\Applications\${MAINBINARYNAME}.exe\SupportedTypes" ".m4v" ""
  WriteRegStr HKCU "Software\Classes\Applications\${MAINBINARYNAME}.exe\SupportedTypes" ".mkv" ""
  WriteRegStr HKCU "Software\Classes\Applications\${MAINBINARYNAME}.exe\SupportedTypes" ".ogv" ""
  WriteRegStr HKCU "Software\Mercek\Capabilities" "ApplicationName" "Mercek"
  WriteRegStr HKCU "Software\Mercek\Capabilities\FileAssociations" ".jpg" "Mercek.Media"
  WriteRegStr HKCU "Software\Classes\.jpg\OpenWithProgids" "Mercek.Media" ""
  WriteRegStr HKCU "Software\Mercek\Capabilities\FileAssociations" ".jpeg" "Mercek.Media"
  WriteRegStr HKCU "Software\Classes\.jpeg\OpenWithProgids" "Mercek.Media" ""
  WriteRegStr HKCU "Software\Mercek\Capabilities\FileAssociations" ".png" "Mercek.Media"
  WriteRegStr HKCU "Software\Classes\.png\OpenWithProgids" "Mercek.Media" ""
  WriteRegStr HKCU "Software\Mercek\Capabilities\FileAssociations" ".webp" "Mercek.Media"
  WriteRegStr HKCU "Software\Classes\.webp\OpenWithProgids" "Mercek.Media" ""
  WriteRegStr HKCU "Software\Mercek\Capabilities\FileAssociations" ".gif" "Mercek.Media"
  WriteRegStr HKCU "Software\Classes\.gif\OpenWithProgids" "Mercek.Media" ""
  WriteRegStr HKCU "Software\Mercek\Capabilities\FileAssociations" ".bmp" "Mercek.Media"
  WriteRegStr HKCU "Software\Classes\.bmp\OpenWithProgids" "Mercek.Media" ""
  WriteRegStr HKCU "Software\Mercek\Capabilities\FileAssociations" ".avif" "Mercek.Media"
  WriteRegStr HKCU "Software\Classes\.avif\OpenWithProgids" "Mercek.Media" ""
  WriteRegStr HKCU "Software\Mercek\Capabilities\FileAssociations" ".svg" "Mercek.Media"
  WriteRegStr HKCU "Software\Classes\.svg\OpenWithProgids" "Mercek.Media" ""
  WriteRegStr HKCU "Software\Mercek\Capabilities\FileAssociations" ".ico" "Mercek.Media"
  WriteRegStr HKCU "Software\Classes\.ico\OpenWithProgids" "Mercek.Media" ""
  WriteRegStr HKCU "Software\Mercek\Capabilities\FileAssociations" ".jfif" "Mercek.Media"
  WriteRegStr HKCU "Software\Classes\.jfif\OpenWithProgids" "Mercek.Media" ""
  WriteRegStr HKCU "Software\Mercek\Capabilities\FileAssociations" ".mp4" "Mercek.Media"
  WriteRegStr HKCU "Software\Classes\.mp4\OpenWithProgids" "Mercek.Media" ""
  WriteRegStr HKCU "Software\Mercek\Capabilities\FileAssociations" ".webm" "Mercek.Media"
  WriteRegStr HKCU "Software\Classes\.webm\OpenWithProgids" "Mercek.Media" ""
  WriteRegStr HKCU "Software\Mercek\Capabilities\FileAssociations" ".mov" "Mercek.Media"
  WriteRegStr HKCU "Software\Classes\.mov\OpenWithProgids" "Mercek.Media" ""
  WriteRegStr HKCU "Software\Mercek\Capabilities\FileAssociations" ".m4v" "Mercek.Media"
  WriteRegStr HKCU "Software\Classes\.m4v\OpenWithProgids" "Mercek.Media" ""
  WriteRegStr HKCU "Software\Mercek\Capabilities\FileAssociations" ".mkv" "Mercek.Media"
  WriteRegStr HKCU "Software\Classes\.mkv\OpenWithProgids" "Mercek.Media" ""
  WriteRegStr HKCU "Software\Mercek\Capabilities\FileAssociations" ".ogv" "Mercek.Media"
  WriteRegStr HKCU "Software\Classes\.ogv\OpenWithProgids" "Mercek.Media" ""
  WriteRegStr HKCU "Software\RegisteredApplications" "Mercek" "Software\Mercek\Capabilities"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, i 0, i 0)'
  IfSilent mercek_skip_default_prompt
  StrCmp $LANGUAGE "1055" mercek_msg_tr mercek_msg_en
  mercek_msg_tr:
    MessageBox MB_YESNO|MB_ICONQUESTION "Mercek kuruldu ve Windows'a kaydedildi.$\r$\n$\r$\nFotoğraf ve videolar için varsayılan uygulama seçmek üzere Windows Varsayılan Uygulamalar ekranını şimdi açmak ister misiniz?" IDNO mercek_skip_default_prompt
    Goto mercek_open_defaults
  mercek_msg_en:
    MessageBox MB_YESNO|MB_ICONQUESTION "Mercek has been installed and registered with Windows.$\r$\n$\r$\nOpen Windows Default Apps now to associate photo and video formats with Mercek?" IDNO mercek_skip_default_prompt
  mercek_open_defaults:
  ExecShell "open" "ms-settings:defaultapps?registeredAppUser=Mercek"
  mercek_skip_default_prompt:
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  DeleteRegValue HKCU "Software\RegisteredApplications" "Mercek"
  DeleteRegKey HKCU "Software\Mercek"
  DeleteRegKey HKCU "Software\Classes\Mercek.Media"
  DeleteRegKey HKCU "Software\Classes\Applications\${MAINBINARYNAME}.exe"
  DeleteRegValue HKCU "Software\Classes\.jpg\OpenWithProgids" "Mercek.Media"
  DeleteRegValue HKCU "Software\Classes\.jpeg\OpenWithProgids" "Mercek.Media"
  DeleteRegValue HKCU "Software\Classes\.png\OpenWithProgids" "Mercek.Media"
  DeleteRegValue HKCU "Software\Classes\.webp\OpenWithProgids" "Mercek.Media"
  DeleteRegValue HKCU "Software\Classes\.gif\OpenWithProgids" "Mercek.Media"
  DeleteRegValue HKCU "Software\Classes\.bmp\OpenWithProgids" "Mercek.Media"
  DeleteRegValue HKCU "Software\Classes\.avif\OpenWithProgids" "Mercek.Media"
  DeleteRegValue HKCU "Software\Classes\.svg\OpenWithProgids" "Mercek.Media"
  DeleteRegValue HKCU "Software\Classes\.ico\OpenWithProgids" "Mercek.Media"
  DeleteRegValue HKCU "Software\Classes\.jfif\OpenWithProgids" "Mercek.Media"
  DeleteRegValue HKCU "Software\Classes\.mp4\OpenWithProgids" "Mercek.Media"
  DeleteRegValue HKCU "Software\Classes\.webm\OpenWithProgids" "Mercek.Media"
  DeleteRegValue HKCU "Software\Classes\.mov\OpenWithProgids" "Mercek.Media"
  DeleteRegValue HKCU "Software\Classes\.m4v\OpenWithProgids" "Mercek.Media"
  DeleteRegValue HKCU "Software\Classes\.mkv\OpenWithProgids" "Mercek.Media"
  DeleteRegValue HKCU "Software\Classes\.ogv\OpenWithProgids" "Mercek.Media"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, i 0, i 0)'
!macroend
