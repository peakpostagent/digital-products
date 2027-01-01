# Build the Firefox (AMO) variant of Security Headers from src/.
#
# Differences from the Chrome zip:
#   - background.service_worker -> background.scripts (event page), with the
#     lib files preloaded in dependency order (service-worker.js guards its
#     importScripts call, so the same file runs in both browsers)
#   - browser_specific_settings.gecko added (required for AMO MV3 uploads)
#
# Usage:
#   powershell -ExecutionPolicy Bypass -File build-zip-firefox.ps1 -Version 1.4.0

param([string]$Version = "")

$ErrorActionPreference = "Stop"
$srcDir = Join-Path $PSScriptRoot "src"
if (-not (Test-Path $srcDir)) { throw "src/ not found at $srcDir" }

# Stage a copy of src so the Chrome manifest on disk is never touched.
$stage = Join-Path $env:TEMP ("ff-build-" + [guid]::NewGuid().ToString("N"))
Copy-Item $srcDir $stage -Recurse

$manifestPath = Join-Path $stage "manifest.json"
$manifest = Get-Content $manifestPath -Raw | ConvertFrom-Json

if (-not $Version) { $Version = $manifest.version }
$manifest.version = $Version

# Event page: classic scripts share one global scope, loaded in this order.
$manifest.background = [pscustomobject]@{
    scripts = @(
        "lib/extpay-sdk.js",
        "lib/extpay.js",
        "lib/headers.js",
        "lib/pro.js",
        "background/service-worker.js"
    )
}

$manifest | Add-Member -NotePropertyName "browser_specific_settings" -NotePropertyValue ([pscustomobject]@{
    gecko = [pscustomobject]@{
        id                 = "security-headers@peakpost.dev"
        strict_min_version = "121.0"
        # Required on all new AMO submissions; this extension collects nothing.
        data_collection_permissions = [pscustomobject]@{
            required = @("none")
        }
    }
}) -Force

$manifest | ConvertTo-Json -Depth 10 | Out-File $manifestPath -Encoding utf8

$outZip = Join-Path $PSScriptRoot "security-headers-firefox-v$Version.zip"
if (Test-Path $outZip) { Remove-Item $outZip -Force }

# Zip the staged files so manifest.json sits at the archive root.
# Compress-Archive writes backslash entry names, which AMO rejects
# ("Invalid file name in archive"), so zip with Python (forward slashes).
$pyCode = @'
import sys, zipfile
from pathlib import Path
stage, out = Path(sys.argv[1]), sys.argv[2]
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for f in sorted(stage.rglob("*")):
        if f.is_file():
            z.write(f, f.relative_to(stage).as_posix())
'@
$pyFile = Join-Path $env:TEMP ("ff-zip-" + [guid]::NewGuid().ToString("N") + ".py")
$pyCode | Out-File $pyFile -Encoding ascii
python $pyFile $stage $outZip
Remove-Item $pyFile -Force
if (-not (Test-Path $outZip)) { throw "zip build failed" }

Remove-Item $stage -Recurse -Force
Write-Host "Built $outZip (version $Version)"
