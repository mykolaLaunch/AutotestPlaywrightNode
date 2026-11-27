param(
    [Parameter(Mandatory = $true)]
    [string]$ProcessName,

    [Parameter(Mandatory = $true)]
    [AllowEmptyString()]
    [string]$TextBase64,

    [switch]$SubmitAndWait,

    [ValidateRange(30, 3600)]
    [int]$ResponseTimeoutSeconds = 600,

    [switch]$NewChatOnly,

    [switch]$InspectOnly
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes

Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;

namespace DesktopChatUi
{
    public sealed class WindowInfo
    {
        public long Handle { get; set; }
        public int ProcessId { get; set; }
        public string ProcessName { get; set; }
        public string Title { get; set; }
        public bool IsVisible { get; set; }
        public bool IsMinimized { get; set; }
    }

    public static class NativeWindow
    {
        private const int SwRestore = 9;
        private const uint MouseEventLeftDown = 0x0002;
        private const uint MouseEventLeftUp = 0x0004;

        [StructLayout(LayoutKind.Sequential)]
        private struct NativeRect
        {
            public int Left;
            public int Top;
            public int Right;
            public int Bottom;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct NativePoint
        {
            public int X;
            public int Y;
        }

        private delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

        [DllImport("user32.dll")]
        private static extern bool EnumWindows(EnumWindowsProc callback, IntPtr lParam);

        [DllImport("user32.dll")]
        private static extern bool IsWindowVisible(IntPtr hWnd);

        [DllImport("user32.dll")]
        private static extern bool IsIconic(IntPtr hWnd);

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        private static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);

        [DllImport("user32.dll")]
        private static extern int GetWindowTextLength(IntPtr hWnd);

        [DllImport("user32.dll")]
        private static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId);

        [DllImport("user32.dll")]
        private static extern bool ShowWindowAsync(IntPtr hWnd, int command);

        [DllImport("user32.dll")]
        private static extern bool SetForegroundWindow(IntPtr hWnd);

        [DllImport("user32.dll")]
        private static extern IntPtr GetForegroundWindow();

        [DllImport("kernel32.dll")]
        private static extern uint GetCurrentThreadId();

        [DllImport("user32.dll")]
        private static extern bool AttachThreadInput(uint attachThreadId, uint attachToThreadId, bool attach);

        [DllImport("user32.dll")]
        private static extern bool BringWindowToTop(IntPtr hWnd);

        [DllImport("user32.dll")]
        private static extern bool GetWindowRect(IntPtr hWnd, out NativeRect rect);

        [DllImport("user32.dll")]
        private static extern bool GetCursorPos(out NativePoint point);

        [DllImport("user32.dll")]
        private static extern bool SetCursorPos(int x, int y);

        [DllImport("user32.dll")]
        private static extern void mouse_event(uint flags, uint dx, uint dy, uint data, UIntPtr extraInfo);

        public static List<WindowInfo> GetWindows()
        {
            var windows = new List<WindowInfo>();

            EnumWindows((hWnd, _) =>
            {
                var titleLength = GetWindowTextLength(hWnd);
                var title = new StringBuilder(titleLength + 1);
                GetWindowText(hWnd, title, title.Capacity);
                uint processId;
                GetWindowThreadProcessId(hWnd, out processId);

                try
                {
                    using (Process process = Process.GetProcessById((int)processId))
                    {
                        windows.Add(new WindowInfo
                        {
                            Handle = hWnd.ToInt64(),
                            ProcessId = (int)processId,
                            ProcessName = process.ProcessName,
                            Title = title.ToString(),
                            IsVisible = IsWindowVisible(hWnd),
                            IsMinimized = IsIconic(hWnd)
                        });
                    }
                }
                catch (ArgumentException)
                {
                    // The process closed while its window was being inspected.
                }

                return true;
            }, IntPtr.Zero);

            return windows;
        }

        public static void Restore(long handle)
        {
            ShowWindowAsync(new IntPtr(handle), SwRestore);
        }

        public static bool Activate(long handle)
        {
            return SetForegroundWindow(new IntPtr(handle));
        }

        public static bool ActivateWithAttachedInput(long handle)
        {
            IntPtr targetWindow = new IntPtr(handle);
            IntPtr foregroundWindow = GetForegroundWindow();
            if (foregroundWindow == targetWindow)
            {
                return true;
            }

            uint foregroundProcessId;
            uint foregroundThread = foregroundWindow == IntPtr.Zero
                ? 0
                : GetWindowThreadProcessId(foregroundWindow, out foregroundProcessId);
            uint currentThread = GetCurrentThreadId();
            bool attached = foregroundThread != 0 && foregroundThread != currentThread &&
                AttachThreadInput(currentThread, foregroundThread, true);

            try
            {
                ShowWindowAsync(targetWindow, SwRestore);
                BringWindowToTop(targetWindow);
                SetForegroundWindow(targetWindow);
                return GetForegroundWindow() == targetWindow;
            }
            finally
            {
                if (attached)
                {
                    AttachThreadInput(currentThread, foregroundThread, false);
                }
            }
        }

        public static long GetForegroundHandle()
        {
            return GetForegroundWindow().ToInt64();
        }

        public static string GetForegroundProcessName()
        {
            IntPtr foregroundWindow = GetForegroundWindow();
            if (foregroundWindow == IntPtr.Zero)
            {
                return string.Empty;
            }

            uint processId;
            GetWindowThreadProcessId(foregroundWindow, out processId);

            try
            {
                using (Process process = Process.GetProcessById((int)processId))
                {
                    return process.ProcessName;
                }
            }
            catch (ArgumentException)
            {
                return string.Empty;
            }
        }

        public static void ClickComposerFallback(long handle)
        {
            NativeRect rect;
            if (!GetWindowRect(new IntPtr(handle), out rect))
            {
                throw new InvalidOperationException("Could not read the target window bounds.");
            }

            NativePoint previousCursor;
            GetCursorPos(out previousCursor);

            int width = rect.Right - rect.Left;
            int height = rect.Bottom - rect.Top;
            int x = rect.Left + (width / 2);
            int bottomOffset = Math.Min(150, Math.Max(80, height / 6));
            int y = rect.Bottom - bottomOffset;

            SetCursorPos(x, y);
            mouse_event(MouseEventLeftDown, 0, 0, 0, UIntPtr.Zero);
            mouse_event(MouseEventLeftUp, 0, 0, 0, UIntPtr.Zero);
            SetCursorPos(previousCursor.X, previousCursor.Y);
        }

        public static void ClickAt(int x, int y)
        {
            NativePoint previousCursor;
            GetCursorPos(out previousCursor);

            SetCursorPos(x, y);
            mouse_event(MouseEventLeftDown, 0, 0, 0, UIntPtr.Zero);
            mouse_event(MouseEventLeftUp, 0, 0, 0, UIntPtr.Zero);
            SetCursorPos(previousCursor.X, previousCursor.Y);
        }
    }
}
'@

function Set-ChatComposerFocus {
    param(
        [long]$WindowHandle,
        [int]$ExpectedProcessId
    )

    $root = [System.Windows.Automation.AutomationElement]::FromHandle(
        [System.IntPtr]::new($WindowHandle)
    )

    if ($null -ne $root) {
        $rootRect = $root.Current.BoundingRectangle
        $allElements = $root.FindAll(
            [System.Windows.Automation.TreeScope]::Descendants,
            [System.Windows.Automation.Condition]::TrueCondition
        )
        $candidates = @()

        foreach ($element in $allElements) {
            try {
                $current = $element.Current
                $controlType = $current.ControlType.ProgrammaticName
                $rect = $current.BoundingRectangle
                $hasComposerName =
                    $current.Name -match '(?i)message|ask anything|prompt|compose|type.{0,20}(message|question)|what can i help|how can i help|сообщ|вопрос'
                $isLowerMainPaneEdit =
                    $controlType -eq 'ControlType.Edit' -and
                    $rect.Left -gt ($rootRect.Left + ($rootRect.Width * 0.15)) -and
                    $rect.Top -gt ($rootRect.Top + ($rootRect.Height * 0.40))
                $isComposerCandidate =
                    ($controlType -eq 'ControlType.Edit' -and ($hasComposerName -or $isLowerMainPaneEdit)) -or
                    ($controlType -eq 'ControlType.Document' -and $hasComposerName)

                if (
                    $isComposerCandidate -and
                    $current.IsEnabled -and
                    $current.IsKeyboardFocusable -and
                    $rect.Width -ge 120 -and
                    $rect.Height -ge 20
                ) {
                    $score = [double]$rect.Bottom
                    if ($controlType -eq 'ControlType.Edit') {
                        $score += 10000
                    }
                    if ($hasComposerName) {
                        $score += 100000
                    }

                    $candidates += [pscustomobject]@{
                        Element = $element
                        Name = $current.Name
                        ControlType = $controlType
                        Score = $score
                    }
                }
            } catch [System.Windows.Automation.ElementNotAvailableException] {
                continue
            }
        }

        $composer = $candidates | Sort-Object Score -Descending | Select-Object -First 1
        if ($null -ne $composer) {
            $composer.Element.SetFocus()
            Start-Sleep -Milliseconds 250

            $focusedElement = [System.Windows.Automation.AutomationElement]::FocusedElement
            if ($null -ne $focusedElement -and $focusedElement.Current.ProcessId -eq $ExpectedProcessId) {
                return [pscustomobject]@{
                    Strategy = 'uia'
                    ControlName = $composer.Name
                    ControlType = $composer.ControlType
                    Element = $composer.Element
                }
            }
        }

        $tabShell = New-Object -ComObject WScript.Shell
        $tabSequences = @(
            [pscustomobject]@{ Keys = '+{TAB}'; Count = 12 },
            [pscustomobject]@{ Keys = '{TAB}'; Count = 40 }
        )

        foreach ($sequence in $tabSequences) {
            for ($index = 0; $index -lt $sequence.Count; $index++) {
                $tabShell.SendKeys($sequence.Keys)
                Start-Sleep -Milliseconds 100

                try {
                    $focusedElement = [System.Windows.Automation.AutomationElement]::FocusedElement
                    if ($null -eq $focusedElement) {
                        continue
                    }

                    $focusedCurrent = $focusedElement.Current
                    $focusedControlType = $focusedCurrent.ControlType.ProgrammaticName
                    $focusedName = $focusedCurrent.Name
                    $isComposerControl =
                        $focusedControlType -eq 'ControlType.Edit' -or
                        $focusedControlType -eq 'ControlType.Document'
                    $hasComposerName =
                        $focusedName -match '(?i)message|ask anything|prompt|compose|type.{0,20}(message|question)|what can i help|how can i help|сообщ|вопрос'

                    if (
                        $isComposerControl -and
                        $focusedCurrent.IsEnabled -and
                        $focusedCurrent.IsKeyboardFocusable -and
                        $hasComposerName
                    ) {
                        return [pscustomobject]@{
                            Strategy = 'uia-tab'
                            ControlName = $focusedName
                            ControlType = $focusedControlType
                            Element = $focusedElement
                        }
                    }
                } catch [System.Windows.Automation.ElementNotAvailableException] {
                    continue
                }
            }
        }
    }

    [DesktopChatUi.NativeWindow]::ClickComposerFallback($WindowHandle)
    Start-Sleep -Milliseconds 250

    return [pscustomobject]@{
        Strategy = 'coordinate-fallback'
        ControlName = $null
        ControlType = $null
        Element = $null
    }
}

function Get-ChatActionButton {
    param(
        [long]$WindowHandle,
        [ValidateSet('send', 'stop')]
        [string]$Kind
    )

    $root = [System.Windows.Automation.AutomationElement]::FromHandle(
        [System.IntPtr]::new($WindowHandle)
    )
    if ($null -eq $root) {
        return $null
    }

    $rootRect = $root.Current.BoundingRectangle
    $namePattern = if ($Kind -eq 'send') {
        '(?i)send|submit|\u043e\u0442\u043f\u0440\u0430\u0432|\u043f\u043e\u0441\u043b\u0430\u0442\u044c'
    } else {
        '(?i)stop|cancel.{0,20}(response|generation)|\u043e\u0441\u0442\u0430\u043d\u043e\u0432|\u043f\u0440\u0435\u043a\u0440\u0430\u0442'
    }

    $allElements = $root.FindAll(
        [System.Windows.Automation.TreeScope]::Descendants,
        [System.Windows.Automation.Condition]::TrueCondition
    )
    $candidates = @()

    foreach ($element in $allElements) {
        try {
            $current = $element.Current
            $controlTypeObject = $current.ControlType
            if ($null -eq $controlTypeObject) {
                continue
            }

            $controlType = $controlTypeObject.ProgrammaticName
            if ([string]::IsNullOrWhiteSpace($controlType)) {
                continue
            }

            $rect = $current.BoundingRectangle

            if (
                $controlType -eq 'ControlType.Button' -and
                $current.Name -match $namePattern -and
                -not $current.IsOffscreen -and
                $rect.Width -ge 16 -and
                $rect.Height -ge 16 -and
                ($rect.Left + ($rect.Width / 2)) -ge ($rootRect.Left + ($rootRect.Width * 0.5)) -and
                $rect.Top -ge ($rootRect.Top + ($rootRect.Height * 0.5))
            ) {
                $candidates += [pscustomobject]@{
                    Element = $element
                    Name = $current.Name
                    IsEnabled = $current.IsEnabled
                    Rectangle = $rect
                    Score = [double]$rect.Bottom + ([double]$rect.Right / 10000)
                }
            }
        } catch {
            # Chat UIs rebuild their accessibility tree while streaming. A node can
            # disappear or temporarily expose incomplete properties mid-enumeration.
            continue
        }
    }

    return $candidates | Sort-Object Score -Descending | Select-Object -First 1
}

function Open-NewChat {
    param(
        [long]$WindowHandle,
        [string]$ExpectedProcessName
    )

    $root = [System.Windows.Automation.AutomationElement]::FromHandle(
        [System.IntPtr]::new($WindowHandle)
    )
    if ($null -eq $root) {
        throw 'The target window has no UI Automation root for New chat.'
    }

    $rootRect = $root.Current.BoundingRectangle
    $allElements = $root.FindAll(
        [System.Windows.Automation.TreeScope]::Descendants,
        [System.Windows.Automation.Condition]::TrueCondition
    )
    $candidates = @()
    $newChatName = '(?i)^(new|new chat|new conversation|\u043d\u043e\u0432\u044b\u0439 \u0447\u0430\u0442)$'

    foreach ($element in $allElements) {
        try {
            $current = $element.Current
            $rect = $current.BoundingRectangle
            $controlType = $current.ControlType
            if (
                $null -ne $controlType -and
                $controlType.ProgrammaticName -in @('ControlType.Button', 'ControlType.Hyperlink', 'ControlType.Text') -and
                $current.Name.Trim() -match $newChatName -and
                $current.IsEnabled -and
                -not $current.IsOffscreen -and
                $rect.Width -ge 16 -and
                $rect.Height -ge 16 -and
                $rect.Left -lt ($rootRect.Left + ($rootRect.Width * 0.45)) -and
                $rect.Top -lt ($rootRect.Top + ($rootRect.Height * 0.35))
            ) {
                $candidates += [pscustomobject]@{
                    Element = $element
                    Name = $current.Name
                    Rectangle = $rect
                    Score = [double]$rect.Top + ([double]$rect.Left / 10000)
                }
            }
        } catch {
            continue
        }
    }

    $newChat = $candidates | Sort-Object Score | Select-Object -First 1
    if ($null -eq $newChat) {
        if ($rootRect.Width -lt 600 -or $rootRect.Height -lt 400) {
            throw 'The New chat control was not found, and the window is too small for the screenshot-based fallback.'
        }

        $x = [int]($rootRect.Left + 65)
        $y = if ($ExpectedProcessName -ieq 'ChatGPT') {
            [int]($rootRect.Top + 100)
        } elseif ($ExpectedProcessName -ieq 'claude') {
            [int]($rootRect.Top + 56)
        } else {
            throw "No New chat fallback is configured for '$ExpectedProcessName'."
        }
        [DesktopChatUi.NativeWindow]::ClickAt($x, $y)
        $strategy = 'screenshot-coordinate'
        $controlName = $null
    } else {
        $invokePatternObject = $null
        if ($newChat.Element.TryGetCurrentPattern(
            [System.Windows.Automation.InvokePattern]::Pattern,
            [ref]$invokePatternObject
        )) {
            ([System.Windows.Automation.InvokePattern]$invokePatternObject).Invoke()
            $strategy = 'uia-invoke'
        } else {
            $rect = $newChat.Rectangle
            [DesktopChatUi.NativeWindow]::ClickAt(
                [int]($rect.Left + ($rect.Width / 2)),
                [int]($rect.Top + ($rect.Height / 2))
            )
            $strategy = 'uia-coordinate'
        }
        $controlName = $newChat.Name
    }

    Start-Sleep -Milliseconds 500
    if ($null -ne (Get-ChatActionButton -WindowHandle $WindowHandle -Kind 'stop')) {
        throw 'A Stop control is still visible after opening New chat.'
    }

    return [pscustomobject]@{
        Opened = $true
        Strategy = $strategy
        ControlName = $controlName
    }
}

function Start-ChatSubmission {
    param(
        [long]$WindowHandle,
        [pscustomobject]$FocusResult
    )

    $sendButton = Get-ChatActionButton -WindowHandle $WindowHandle -Kind 'send'
    if ($null -ne $sendButton -and $sendButton.IsEnabled) {
        $invokePatternObject = $null
        if (
            $sendButton.Element.TryGetCurrentPattern(
                [System.Windows.Automation.InvokePattern]::Pattern,
                [ref]$invokePatternObject
            )
        ) {
            $startedAtUtc = [System.DateTimeOffset]::UtcNow
            $stopwatch = [System.Diagnostics.Stopwatch]::StartNew()
            ([System.Windows.Automation.InvokePattern]$invokePatternObject).Invoke()

            return [pscustomobject]@{
                StartedAtUtc = $startedAtUtc
                Stopwatch = $stopwatch
                Strategy = 'uia-invoke'
                ControlName = $sendButton.Name
            }
        }

        $rect = $sendButton.Rectangle
        $startedAtUtc = [System.DateTimeOffset]::UtcNow
        $stopwatch = [System.Diagnostics.Stopwatch]::StartNew()
        [DesktopChatUi.NativeWindow]::ClickAt(
            [int]($rect.Left + ($rect.Width / 2)),
            [int]($rect.Top + ($rect.Height / 2))
        )

        return [pscustomobject]@{
            StartedAtUtc = $startedAtUtc
            Stopwatch = $stopwatch
            Strategy = 'uia-coordinate'
            ControlName = $sendButton.Name
        }
    }

    if ($null -eq $FocusResult.Element) {
        throw 'An enabled Send button was not exposed through UI Automation, and the composer bounds are unavailable for the coordinate fallback.'
    }

    $composerRect = $FocusResult.Element.Current.BoundingRectangle
    if ($composerRect.Width -lt 120 -or $composerRect.Height -lt 20) {
        throw 'An enabled Send button was not exposed through UI Automation, and the composer bounds are invalid for the coordinate fallback.'
    }

    $startedAtUtc = [System.DateTimeOffset]::UtcNow
    $stopwatch = [System.Diagnostics.Stopwatch]::StartNew()
    [DesktopChatUi.NativeWindow]::ClickAt(
        [int]($composerRect.Right - 24),
        [int]($composerRect.Bottom - 24)
    )

    return [pscustomobject]@{
        StartedAtUtc = $startedAtUtc
        Stopwatch = $stopwatch
        Strategy = 'composer-coordinate'
        ControlName = $null
    }
}

function Wait-ForChatResponseCompletion {
    param(
        [long]$WindowHandle,
        [System.Diagnostics.Stopwatch]$Stopwatch,
        [int]$TimeoutSeconds
    )

    $generationStartDeadlineMs = [Math]::Min(30000, $TimeoutSeconds * 1000)
    $generationObserved = $false

    while ($Stopwatch.ElapsedMilliseconds -lt $generationStartDeadlineMs) {
        $stopButton = Get-ChatActionButton -WindowHandle $WindowHandle -Kind 'stop'
        if ($null -ne $stopButton) {
            $generationObserved = $true
            break
        }

        Start-Sleep -Milliseconds 250
    }

    if (-not $generationObserved) {
        throw "The question was submitted, but a Stop/generating control was not observed within $([Math]::Round($generationStartDeadlineMs / 1000)) seconds. Response completion cannot be timed reliably."
    }

    $firstCompletedAtUtc = $null
    $firstCompletedElapsedMs = $null
    $stableAbsenceMs = 3000
    $timeoutMs = $TimeoutSeconds * 1000
    while ($Stopwatch.ElapsedMilliseconds -lt $timeoutMs) {
        # A cached UIA element can retain its old properties after the UI removes it.
        $stopButton = Get-ChatActionButton -WindowHandle $WindowHandle -Kind 'stop'
        if ($null -ne $stopButton) {
            $firstCompletedAtUtc = $null
            $firstCompletedElapsedMs = $null
        } else {
            if ($null -eq $firstCompletedElapsedMs) {
                $firstCompletedAtUtc = [System.DateTimeOffset]::UtcNow
                $firstCompletedElapsedMs = [long]$Stopwatch.ElapsedMilliseconds
            }

            if (($Stopwatch.ElapsedMilliseconds - $firstCompletedElapsedMs) -ge $stableAbsenceMs) {
                $sendButton = Get-ChatActionButton -WindowHandle $WindowHandle -Kind 'send'
                return [pscustomobject]@{
                    GenerationObserved = $true
                    SendReadyObserved = $null -ne $sendButton -and $sendButton.IsEnabled
                    Strategy = 'uia-stop-disappearance-stability'
                    CompletedAtUtc = $firstCompletedAtUtc
                    ResponseMs = $firstCompletedElapsedMs
                }
            }
        }

        Start-Sleep -Milliseconds 250
    }

    $stopButton = Get-ChatActionButton -WindowHandle $WindowHandle -Kind 'stop'
    $sendButton = Get-ChatActionButton -WindowHandle $WindowHandle -Kind 'send'
    $stopState = if ($null -eq $stopButton) { '<absent>' } else { $stopButton.Name }
    $sendState = if ($null -eq $sendButton) { '<absent>' } else { $sendButton.Name }
    throw "Chat response did not complete within $TimeoutSeconds seconds (Stop: '$stopState'; Send: '$sendState')."
}

function Get-MatchingWindow {
    param([string]$ExpectedProcessName)

    $allWindows = @([DesktopChatUi.NativeWindow]::GetWindows())
    $processMatches = @(
        $allWindows |
            Where-Object {
                $_.Title.Length -gt 0 -and
                $_.ProcessName -ieq $ExpectedProcessName
            }
    )
    $visibleMatches = @($processMatches | Where-Object { $_.IsVisible })

    if ($visibleMatches.Count -eq 1) {
        return $visibleMatches[0]
    }

    $mainTitleMatches = @(
        $processMatches |
            Where-Object { $_.Title -ieq $ExpectedProcessName }
    )

    if ($mainTitleMatches.Count -eq 1) {
        return $mainTitleMatches[0]
    }

    if ($processMatches.Count -ne 1) {
        $candidateSummary = @(
            $allWindows |
                Where-Object {
                    $_.ProcessName -match 'Claude|ChatGPT|OpenAI' -or
                    $_.Title -match 'Claude|ChatGPT'
                } |
                Select-Object ProcessName, ProcessId, Title, IsVisible, IsMinimized
        ) | ConvertTo-Json -Compress

        throw "Expected one unambiguous top-level window for '$ExpectedProcessName', but found $($processMatches.Count) process matches and $($visibleMatches.Count) visible matches. Candidates: $candidateSummary"
    }

    return $processMatches[0]
}

$targetWindow = Get-MatchingWindow -ExpectedProcessName $ProcessName

if ($InspectOnly) {
    [pscustomobject]@{
        processName = $targetWindow.ProcessName
        processId = $targetWindow.ProcessId
        title = $targetWindow.Title
        wasVisible = $targetWindow.IsVisible
        wasMinimized = $targetWindow.IsMinimized
        inserted = $false
    } | ConvertTo-Json -Compress
    exit 0
}

$text = [System.Text.Encoding]::UTF8.GetString(
    [System.Convert]::FromBase64String($TextBase64)
)

[DesktopChatUi.NativeWindow]::Restore($targetWindow.Handle)
Start-Sleep -Milliseconds 350

$wshShell = New-Object -ComObject WScript.Shell
[void]$wshShell.AppActivate($targetWindow.ProcessId)
[void][DesktopChatUi.NativeWindow]::Activate($targetWindow.Handle)
Start-Sleep -Milliseconds 350

$foregroundProcessName = [DesktopChatUi.NativeWindow]::GetForegroundProcessName()
if ($foregroundProcessName -ine $ProcessName) {
    [void]$wshShell.AppActivate($targetWindow.Title)
    [void][DesktopChatUi.NativeWindow]::Activate($targetWindow.Handle)
    Start-Sleep -Milliseconds 350
    $foregroundProcessName = [DesktopChatUi.NativeWindow]::GetForegroundProcessName()
}

if ($foregroundProcessName -ine $ProcessName) {
    for ($attempt = 0; $attempt -lt 3 -and $foregroundProcessName -ine $ProcessName; $attempt++) {
        [void][DesktopChatUi.NativeWindow]::ActivateWithAttachedInput($targetWindow.Handle)
        Start-Sleep -Milliseconds 300
        $foregroundProcessName = [DesktopChatUi.NativeWindow]::GetForegroundProcessName()
    }
}

if ($foregroundProcessName -ine $ProcessName) {
    $action = if ($NewChatOnly) { 'New chat was not clicked' } else { 'No text was inserted' }
    $actualForeground = if ($foregroundProcessName) { $foregroundProcessName } else { '<none>' }
    throw "The '$ProcessName' window could not be brought to the foreground (active process: '$actualForeground'; target PID: $($targetWindow.ProcessId)). $action."
}

if ($NewChatOnly) {
    $newChatResult = Open-NewChat `
        -WindowHandle $targetWindow.Handle `
        -ExpectedProcessName $ProcessName
    [pscustomobject]@{
        processName = $targetWindow.ProcessName
        processId = $targetWindow.ProcessId
        title = $targetWindow.Title
        newChatOpened = $newChatResult.Opened
        newChatStrategy = $newChatResult.Strategy
        newChatControlName = $newChatResult.ControlName
    } | ConvertTo-Json -Compress
    exit 0
}

$focusResult = Set-ChatComposerFocus `
    -WindowHandle $targetWindow.Handle `
    -ExpectedProcessId $targetWindow.ProcessId

$inputStrategy = $null
$questionVerified = $false

if ($null -ne $focusResult.Element) {
    $valuePatternObject = $null
    if (
        $focusResult.Element.TryGetCurrentPattern(
            [System.Windows.Automation.ValuePattern]::Pattern,
            [ref]$valuePatternObject
        )
    ) {
        $valuePattern = [System.Windows.Automation.ValuePattern]$valuePatternObject
        if (-not $valuePattern.Current.IsReadOnly) {
            $valuePattern.SetValue($text)
            Start-Sleep -Milliseconds 400
            $questionVerified = $valuePattern.Current.Value -ceq $text
            $inputStrategy = 'uia-value'
        }
    }

}

if ($null -ne $inputStrategy -and -not $questionVerified) {
    throw "The '$inputStrategy' pattern was available for '$ProcessName', but its value did not match the exact question after setting it."
}

if ($null -eq $inputStrategy) {
    $inputStrategy = 'clipboard-wsh-sendkeys'
    $hadClipboardText = [System.Windows.Forms.Clipboard]::ContainsText()
    $previousClipboardText = if ($hadClipboardText) {
        [System.Windows.Forms.Clipboard]::GetText()
    } else {
        $null
    }

    try {
        [System.Windows.Forms.Clipboard]::SetText($text)
        $wshShell.SendKeys('^v')
        Start-Sleep -Milliseconds 500

        $verificationSentinel = "desktop-chat-verification-$([System.Guid]::NewGuid())"
        [System.Windows.Forms.Clipboard]::SetText($verificationSentinel)
        $wshShell.SendKeys('^a')
        $wshShell.SendKeys('^c')
        Start-Sleep -Milliseconds 400

        $insertedText = if ([System.Windows.Forms.Clipboard]::ContainsText()) {
            [System.Windows.Forms.Clipboard]::GetText()
        } else {
            ''
        }

        if ($insertedText -cne $text) {
            $copiedTextState = if ($insertedText -ceq $verificationSentinel) {
                'the focused control did not copy any text'
            } else {
                "the copied text length was $($insertedText.Length), expected $($text.Length)"
            }
            throw "The exact question was not found after paste in '$ProcessName' using focus strategy '$($focusResult.Strategy)' (control '$($focusResult.ControlName)'). $copiedTextState."
        }

        $wshShell.SendKeys('{END}')
        $questionVerified = $true
    } finally {
        if ($hadClipboardText) {
            [System.Windows.Forms.Clipboard]::SetText($previousClipboardText)
        } else {
            [System.Windows.Forms.Clipboard]::Clear()
        }
    }
}

$submissionResult = $null
$completionResult = $null
if ($SubmitAndWait) {
    $submissionResult = Start-ChatSubmission `
        -WindowHandle $targetWindow.Handle `
        -FocusResult $focusResult

    $completionResult = Wait-ForChatResponseCompletion `
        -WindowHandle $targetWindow.Handle `
        -Stopwatch $submissionResult.Stopwatch `
        -TimeoutSeconds $ResponseTimeoutSeconds

    $submissionResult.Stopwatch.Stop()
}

[pscustomobject]@{
    processName = $targetWindow.ProcessName
    processId = $targetWindow.ProcessId
    title = $targetWindow.Title
    wasVisible = $targetWindow.IsVisible
    wasMinimized = $targetWindow.IsMinimized
    focusStrategy = $focusResult.Strategy
    inputStrategy = $inputStrategy
    focusedControlName = $focusResult.ControlName
    focusedControlType = $focusResult.ControlType
    inserted = $true
    verified = $questionVerified
    submitted = [bool]$SubmitAndWait
    submitStrategy = if ($null -ne $submissionResult) { $submissionResult.Strategy } else { $null }
    submitControlName = if ($null -ne $submissionResult) { $submissionResult.ControlName } else { $null }
    generationObserved = if ($null -ne $completionResult) { $completionResult.GenerationObserved } else { $false }
    sendReadyObserved = if ($null -ne $completionResult) { $completionResult.SendReadyObserved } else { $false }
    completionStrategy = if ($null -ne $completionResult) { $completionResult.Strategy } else { $null }
    startedAtUtc = if ($null -ne $submissionResult) { $submissionResult.StartedAtUtc.ToString('o') } else { $null }
    completedAtUtc = if ($null -ne $completionResult) { $completionResult.CompletedAtUtc.ToString('o') } else { $null }
    responseMs = if ($null -ne $completionResult) { [long]$completionResult.ResponseMs } else { $null }
} | ConvertTo-Json -Compress
