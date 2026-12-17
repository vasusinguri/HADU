@echo off
setlocal
set SCRIPT_DIR=%~dp0
set VBS_TARGET=%SCRIPT_DIR%HADU-Launcher.vbs
set SHORTCUT_PATH=%USERPROFILE%\Desktop\HADU.lnk

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ws = New-Object -ComObject WScript.Shell; " ^
  "$s = $ws.CreateShortcut('%SHORTCUT_PATH%'); " ^
  "$s.TargetPath = 'wscript.exe'; " ^
  "$s.Arguments = '\"%VBS_TARGET%\"'; " ^
  "$s.WorkingDirectory = '%SCRIPT_DIR%'; " ^
  "$s.Description = 'Launch HADU E-Book Reader'; " ^
  "$s.Save()"

echo =======================================================
echo [SUCCESS] HADU Desktop Shortcut created successfully!
echo You can now open HADU directly from your Desktop icon:
echo %SHORTCUT_PATH%
echo No terminal command needed!
echo =======================================================

