<#
  Smoke test of the MSIX package on the GitHub Actions Windows runner (PLAN phase 13): installs
  the test-signed copy, starts Scrybe from its package, checks that it keeps running, does not open
  twice and writes its journal inside the package container, takes a screenshot, then uninstalls it.
  There is no League client on the runner: the app shows "client closed", which is expected.
#>
param([Parameter(Mandatory)] [string] $Package, [Parameter(Mandatory)] [string] $OutDir)
$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Force $OutDir | Out-Null

Add-AppxPackage -Path $Package
$installed = Get-AppxPackage | Where-Object { $_.InstallLocation -and (Test-Path (Join-Path $_.InstallLocation 'Scrybe.exe')) }
if (-not $installed) { throw 'The package is not installed.' }
Write-Host "Installed: $($installed.PackageFullName)"

Start-Process "shell:AppsFolder\$($installed.PackageFamilyName)!Scrybe"
Start-Sleep -Seconds 40

$process = @(Get-Process -Name 'Scrybe' -ErrorAction SilentlyContinue)
$failures = @()

# Figures for docs/dev/AUDIT.md: the search for the League client runs every 2 s all along.
if ($process.Count -eq 1) {
  $before = $process[0].TotalProcessorTime.TotalSeconds
  Start-Sleep -Seconds 20
  $process[0].Refresh()
  $share = ($process[0].TotalProcessorTime.TotalSeconds - $before) / 20 * 100
  Write-Host ('Client closed: {0:N2} % of one core, {1:N0} MB (without the web view)' -f $share, ($process[0].WorkingSet64 / 1MB))
}

# A second start must show the first window, not open a second copy on the same data.
Start-Process "shell:AppsFolder\$($installed.PackageFamilyName)!Scrybe"
Start-Sleep -Seconds 8
$process = @(Get-Process -Name 'Scrybe' -ErrorAction SilentlyContinue)
if ($process.Count -gt 1) { $failures += 'A second start opened a second copy.' }
$journal = Get-ChildItem "$env:LOCALAPPDATA\Packages\$($installed.PackageFamilyName)" -Recurse -Filter 'journal.log' -ErrorAction SilentlyContinue | Select-Object -First 1

# Screenshot of the whole screen, for a look at the window.
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
$bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
$bitmap = New-Object System.Drawing.Bitmap $bounds.Width, $bounds.Height
[System.Drawing.Graphics]::FromImage($bitmap).CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size)
$bitmap.Save((Join-Path $OutDir 'screen.png'))

if ($journal) {
  Copy-Item $journal.FullName (Join-Path $OutDir 'journal.log')
  Write-Host "Journal: $($journal.FullName)"
  Get-Content $journal.FullName -Tail 20 | Write-Host
}
if (-not $process) { $failures += 'Scrybe is not running after its start.' }
if (-not $journal) { $failures += 'No journal was written in the package container.' }
elseif (-not (Select-String -Path $journal.FullName -Pattern 'Scrybe .* started' -Quiet)) { $failures += 'The journal has no start line.' }

$process | Stop-Process -Force -ErrorAction SilentlyContinue
Remove-AppxPackage -Package $installed.PackageFullName
if ($failures) { $failures | ForEach-Object { Write-Error $_ -ErrorAction Continue }; exit 1 }
Write-Host 'Smoke test passed.'
