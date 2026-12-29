Option Explicit

Dim fso, shell, target, command
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
target = fso.BuildPath(fso.GetParentFolderName(WScript.ScriptFullName), "app\Ouvrir Second Brain.vbs")
command = """" & WScript.FullName & """ //nologo """ & target & """"
shell.Run command, 0, False
