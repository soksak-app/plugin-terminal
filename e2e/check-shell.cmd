@rem The terminal shell of the window checks on Windows. Windows has no POSIX shell, and its login shell is the command interpreter
@rem that ComSpec names, so this file starts that interpreter without its AutoRun commands (/d), which play the part of a profile, and
@rem with the fixed prompt check> instead of the prompt that shows the folder.
@"%ComSpec%" /d /k prompt check$G
