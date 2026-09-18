param(
    [Parameter(Mandatory = $true)]
    [string]$ProcessName,

    [Parameter(Mandatory = $true)]
    [string]$TextBase64,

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

function Get-MatchingWindow {
    param([string]$ExpectedProcessName)

    $allWindows = @([DesktopChatUi.NativeWindow]::GetWindows())
    $escapedName = [System.Text.RegularExpressions.Regex]::Escape($ExpectedProcessName)
    $namedMatches = @(
        $allWindows |
            Where-Object {
                $_.Title.Length -gt 0 -and
                ($_.ProcessName -ieq $ExpectedProcessName -or $_.Title -match $escapedName)
            }
    )
    $visibleMatches = @($namedMatches | Where-Object { $_.IsVisible })

    if ($visibleMatches.Count -eq 1) {
        return $visibleMatches[0]
    }

    if ($namedMatches.Count -ne 1) {
        $candidateSummary = @(
            $allWindows |
                Where-Object {
                    $_.ProcessName -match 'Claude|ChatGPT|OpenAI' -or
                    $_.Title -match 'Claude|ChatGPT'
                } |
                Select-Object ProcessName, ProcessId, Title, IsVisible, IsMinimized
        ) | ConvertTo-Json -Compress

        throw "Expected one unambiguous top-level window for '$ExpectedProcessName', but found $($namedMatches.Count) named matches and $($visibleMatches.Count) visible matches. Candidates: $candidateSummary"
    }

    return $namedMatches[0]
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
    throw "The '$ProcessName' window could not be brought to the foreground. No text was inserted."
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
} | ConvertTo-Json -Compress
