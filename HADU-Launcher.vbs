Set WshShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
strDir = fso.GetParentFolderName(WScript.ScriptFullName)

' Check if port 3000 is already listening
Set objExec = WshShell.Exec("cmd /c netstat -ano | findstr :3000 | findstr LISTENING")
strOutput = objExec.StdOut.ReadAll()

If InStr(strOutput, "LISTENING") = 0 Then
  ' Not running yet: start Vite dev server silently in the background (0 = completely hidden window)
  WshShell.Run "cmd /c cd /d """ & strDir & """ && npm.cmd run dev", 0, False
  ' Wait 1.5 seconds for Vite to initialize
  WScript.Sleep 1500
End If

' Open default browser directly to HADU
WshShell.Run "http://localhost:3000"

