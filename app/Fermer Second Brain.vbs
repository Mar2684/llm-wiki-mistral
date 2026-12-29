Option Explicit

Dim fso, shell, scriptDir, rootDir, appDir, runtimeFile, noBrowser
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
scriptDir = fso.GetParentFolderName(WScript.ScriptFullName)
If LCase(fso.GetFileName(scriptDir)) = "app" Then
    appDir = scriptDir
    rootDir = fso.GetParentFolderName(scriptDir)
Else
    rootDir = scriptDir
    appDir = fso.BuildPath(rootDir, "app")
End If
runtimeFile = fso.BuildPath(fso.BuildPath(appDir, "data"), "server.ini")
noBrowser = (LCase(shell.Environment("PROCESS")("SECOND_BRAIN_NO_BROWSER")) = "1")

Function ReadTextFile(path)
    Dim file
    Set file = fso.OpenTextFile(path, 1, False)
    ReadTextFile = file.ReadAll
    file.Close
End Function

Function ReadValue(content, key)
    Dim lines, line, position
    lines = Split(Replace(content, vbCr, ""), vbLf)
    For Each line In lines
        position = InStr(line, "=")
        If position > 0 Then
            If LCase(Left(line, position - 1)) = LCase(key) Then
                ReadValue = Mid(line, position + 1)
                Exit Function
            End If
        End If
    Next
    ReadValue = ""
End Function

Sub DeleteFileIfExists(path)
    If fso.FileExists(path) Then fso.DeleteFile path, True
End Sub

Function ProcessCommand(pid)
    Dim services, items, item
    ProcessCommand = ""
    If Not IsNumeric(pid) Then Exit Function
    On Error Resume Next
    Set services = GetObject("winmgmts:root\cimv2")
    Set items = services.ExecQuery("SELECT CommandLine FROM Win32_Process WHERE ProcessId = " & CLng(pid))
    For Each item In items
        ProcessCommand = item.CommandLine
    Next
    On Error GoTo 0
End Function

Function IsOurServer(pid)
    Dim command
    command = LCase(ProcessCommand(pid))
    IsOurServer = False
    If command = "" Then Exit Function
    If InStr(command, "serve.py") > 0 And InStr(command, LCase(appDir)) > 0 Then
        IsOurServer = True
    End If
End Function

Sub Notify(message, kind)
    If Not noBrowser Then MsgBox message, kind
End Sub

Dim content, pid, command
If Not fso.FileExists(runtimeFile) Then
    Notify "Second Brain n'est pas ouvert.", vbInformation
    WScript.Quit 0
End If

content = ReadTextFile(runtimeFile)
pid = ReadValue(content, "pid")
command = ProcessCommand(pid)
If command = "" Then
    DeleteFileIfExists runtimeFile
    Notify "Second Brain etait deja ferme.", vbInformation
    WScript.Quit 0
End If

If Not IsOurServer(pid) Then
    Notify "Le serveur est encore actif, mais il n'a pas pu etre identifie. Aucun processus n'a ete ferme.", vbExclamation
    WScript.Quit 1
End If

shell.Run "taskkill.exe /PID " & CLng(pid) & " /T /F", 0, True
DeleteFileIfExists runtimeFile
Notify "Second Brain est ferme.", vbInformation
