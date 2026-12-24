# Shows or closes the Edge window that holds the shared browser-fork profile.
#   (no arguments)   -> report "FREE", or who holds the profile
#   -ClosePid <pid>  -> politely close that window (never force-kills)
param([int]$ClosePid = 0)

$ProfileDir = 'claude-browser-mcp-fork'

# Main Edge process using the profile (child processes carry --type=)
$holder = Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" |
  Where-Object { $_.CommandLine -match "--user-data-dir=\S*$ProfileDir" -and $_.CommandLine -notmatch '--type=' } |
  Select-Object -First 1

if (-not $holder) { 'FREE'; exit 0 }

if ($ClosePid -eq 0) {
  # Walk up the parents to find the Claude session process that owns the window
  $claudePid = 'unknown'
  $parentId = $holder.ParentProcessId
  while ($parentId) {
    $parent = Get-CimInstance Win32_Process -Filter "ProcessId=$parentId"
    if (-not $parent) { break }
    if ($parent.Name -eq 'claude.exe') { $claudePid = $parent.ProcessId; break }
    $parentId = $parent.ParentProcessId
  }
  $title = (Get-Process -Id $holder.ProcessId).MainWindowTitle
  "LOCKED edgePid=$($holder.ProcessId) sessionPid=$claudePid started=$($holder.CreationDate.ToString('s')) title=$title"
  exit 0
}

# Only close the exact window the caller already checked
if ($holder.ProcessId -ne $ClosePid) { "REFUSED: profile is now held by $($holder.ProcessId)"; exit 1 }
$process = Get-Process -Id $ClosePid
[void]$process.CloseMainWindow()
if ($process.WaitForExit(15000)) { 'CLOSED'; exit 0 }
'STILL OPEN'; exit 1
