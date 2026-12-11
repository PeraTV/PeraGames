'use strict';

const { spawn } = require('node:child_process');
const { createInterface } = require('node:readline');

const doublePressMs = 360;
const guideMonitor = String.raw`
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System;
using System.IO;
using System.Runtime.InteropServices;
public static class PeraGuide {
    [StructLayout(LayoutKind.Sequential)]
    struct State {
        public uint Packet;
        public ushort Buttons;
        public byte LeftTrigger, RightTrigger;
        public short LeftX, LeftY, RightX, RightY;
    }
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, EntryPoint = "LoadLibraryW", ExactSpelling = true)]
    static extern IntPtr LoadLibrary(string path);
    [DllImport("kernel32.dll", ExactSpelling = true)]
    static extern IntPtr GetProcAddress(IntPtr module, IntPtr ordinal);
    [UnmanagedFunctionPointer(CallingConvention.Winapi)]
    delegate uint ReadState(uint index, out State state);
    static ReadState read;
    public static bool Initialize() {
        foreach (string dll in new[] { "xinput1_4.dll", "xinput1_3.dll" }) {
            var library = LoadLibrary(Path.Combine(Environment.SystemDirectory, dll));
            if (library == IntPtr.Zero) continue;
            // XInput's extended state includes the Xbox Guide button.
            var address = GetProcAddress(library, (IntPtr)100);
            if (address == IntPtr.Zero) continue;
            read = (ReadState)Marshal.GetDelegateForFunctionPointer(address, typeof(ReadState));
            return true;
        }
        return false;
    }
    public static bool IsDown(uint index) {
        State state;
        return read(index, out state) == 0 && (state.Buttons & 0x0400) != 0;
    }
}
'@
if (![PeraGuide]::Initialize()) { exit 2 }
$launcher = Get-Process -Id ([int]$env:PERAGAMES_PARENT_PID) -ErrorAction SilentlyContinue
if (!$launcher) { exit 0 }
$previous = @(0..3 | ForEach-Object { [PeraGuide]::IsDown($_) })
[Console]::WriteLine('ready')
while (!$launcher.HasExited) {
    for ($index = 0; $index -lt 4; $index++) {
        $down = [PeraGuide]::IsDown($index)
        if ($down -and !$previous[$index]) { [Console]::WriteLine($index) }
        $previous[$index] = $down
    }
    Start-Sleep -Milliseconds 25
}
`;

function createHomePressHandler(onAction, delay = doublePressMs) {
  const pending = new Map();
  return {
    press(index) {
      if (pending.has(index)) {
        clearTimeout(pending.get(index));
        pending.delete(index);
        onAction('desktop');
        return;
      }
      pending.set(index, setTimeout(() => {
        pending.delete(index);
        onAction('tv');
      }, delay));
    },
    reset() {
      for (const timer of pending.values()) clearTimeout(timer);
      pending.clear();
    }
  };
}

function monitorHomeButton(onPress, onError) {
  const command = Buffer.from(guideMonitor, 'utf16le').toString('base64');
  const child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', command], {
    windowsHide: true, env: { ...process.env, PERAGAMES_PARENT_PID: String(process.pid) },
    stdio: ['ignore', 'pipe', 'ignore']
  });
  const output = createInterface({ input: child.stdout });
  output.on('line', line => {
    if (/^[0-3]$/.test(line)) onPress(Number(line));
  });
  let stopped = false;
  function failed() {
    if (stopped) return;
    stopped = true;
    onError();
  }
  child.once('error', failed);
  child.once('exit', failed);
  return () => {
    stopped = true;
    output.close();
    child.kill();
  };
}

const closeWindow = String.raw`
$game = Get-Process -Id ([int]$env:PERAGAMES_GAME_PID) -ErrorAction SilentlyContinue
if (!$game -or $game.HasExited) { exit 3 }
$expected = [int64]$env:PERAGAMES_GAME_STARTED
$started = ([DateTimeOffset]$game.StartTime).ToUnixTimeMilliseconds()
if ($game.Path -ine $env:PERAGAMES_GAME_FILE -or [Math]::Abs($started - $expected) -gt 2000) { exit 3 }
if (!$game.CloseMainWindow()) { exit 4 }
`;

async function requestCloseGame(session, run) {
  if (!session || session.child.exitCode !== null || session.child.signalCode !== null) return false;
  try {
    await run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', closeWindow], {
      windowsHide: true,
      timeout: 4500,
      env: { ...process.env, PERAGAMES_GAME_PID: String(session.child.pid), PERAGAMES_GAME_FILE: session.file,
        PERAGAMES_GAME_STARTED: String(session.started) }
    });
    return true;
  } catch {
    return false;
  }
}

module.exports = { createHomePressHandler, monitorHomeButton, requestCloseGame };
