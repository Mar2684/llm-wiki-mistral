Option Explicit

Dim fso, shell, scriptDir, rootDir, appDir, runtimeFile, logFile, serveScript, noBrowser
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
logFile = fso.BuildPath(fso.BuildPath(appDir, "data"), "server.log")
serveScript = fso.BuildPath(appDir, "serve.py")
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

Sub OpenBrowser(url)
    If Not noBrowser Then
        CreateObject("Shell.Application").ShellExecute url, "", "", "open", 1
    End If
End Sub

Sub Notify(message, kind)
    If Not noBrowser Then MsgBox message, kind
End Sub

Function FindOnPath(fileName)
    Dim paths, path, candidate, index
    paths = Split(shell.Environment("PROCESS")("PATH"), ";")
    For index = 0 To UBound(paths)
        path = Trim(paths(index))
        If path <> "" Then
            candidate = fso.BuildPath(path, fileName)
            If fso.FileExists(candidate) Then
                FindOnPath = candidate
                Exit Function
            End If
        End If
    Next
    FindOnPath = ""
End Function

Function StartServer()
    Dim executable, arguments, command
    executable = FindOnPath("pyw.exe")
    If executable <> "" Then
        arguments = "-3 """ & serveScript & """ --no-browser"
    Else
        executable = FindOnPath("pythonw.exe")
        If executable <> "" Then
            arguments = """" & serveScript & """ --no-browser"
        Else
            executable = FindOnPath("py.exe")
            If executable <> "" Then
                arguments = "-3 """ & serveScript & """ --no-browser"
            Else
                executable = FindOnPath("python.exe")
                arguments = """" & serveScript & """ --no-browser"
            End If
        End If
    End If
    If executable = "" Then
        StartServer = False
        Exit Function
    End If
    command = """" & executable & """ " & arguments
    shell.Run command, 0, False
    StartServer = True
End Function

Dim content, pid, url, attempt
If fso.FileExists(runtimeFile) Then
    content = ReadTextFile(runtimeFile)
    pid = ReadValue(content, "pid")
    url = ReadValue(content, "url")
    If IsOurServer(pid) And url <> "" Then
        OpenBrowser url
        WScript.Quit 0
    End If
    DeleteFileIfExists runtimeFile
End If

If Not StartServer() Then
    Notify "Python est introuvable. Demandez a la personne qui a installe Second Brain de verifier Python.", vbCritical
    WScript.Quit 1
End If

If Not noBrowser Then shell.Popup "Demarrage de Second Brain...", 2, "Second Brain", 64
For attempt = 1 To 120
    If fso.FileExists(runtimeFile) Then
        content = ReadTextFile(runtimeFile)
        pid = ReadValue(content, "pid")
        url = ReadValue(content, "url")
        If IsOurServer(pid) And url <> "" Then
            OpenBrowser url
            WScript.Quit 0
        End If
    End If
    WScript.Sleep 500
Next

Notify "Second Brain n'a pas pu demarrer. Consultez le journal : " & logFile, vbCritical
WScript.Quit 1
