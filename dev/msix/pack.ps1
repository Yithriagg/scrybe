<#
  Builds the MSIX package of Scrybe from a release build (PLAN phase 13). Runs on the GitHub
  Actions Windows runner, never on the user's PC. Uses MakeAppx from the Windows SDK installed on
  the runner, and nothing downloaded.

  The package is left UNSIGNED: the Microsoft Store signs it after review. With -TestSign, a
  second, signed copy is made with a throwaway certificate, only to install it on the runner.

    pwsh dev/msix/pack.ps1 -Exe src-tauri/target/release/lol_helper.exe -OutDir dist-msix `
      -IdentityName Scrybe.Dev -Publisher "CN=Scrybe Dev" -PublisherDisplayName "Scrybe Dev"
#>
param(
  [Parameter(Mandatory)] [string] $Exe,
  [Parameter(Mandatory)] [string] $OutDir,
  [Parameter(Mandatory)] [string] $IdentityName,
  [Parameter(Mandatory)] [string] $Publisher,
  [Parameter(Mandatory)] [string] $PublisherDisplayName,
  [switch] $TestSign
)
$ErrorActionPreference = 'Stop'
$root = Resolve-Path (Join-Path $PSScriptRoot '../..')

# Version: package.json "0.1.0" becomes "0.1.0.0" (the Store wants the last number at 0).
$version = (Get-Content (Join-Path $root 'package.json') -Raw | ConvertFrom-Json).version
if ($version -notmatch '^\d+\.\d+\.\d+$') { throw "Unexpected version: $version" }
$version = "$version.0"

# Tools from the newest Windows SDK on the machine.
function Find-SdkTool([string] $name) {
  $tool = Get-ChildItem "${env:ProgramFiles(x86)}\Windows Kits\10\bin\*\x64\$name" -ErrorAction SilentlyContinue |
    Sort-Object { [version]$_.Directory.Parent.Name } | Select-Object -Last 1
  if (-not $tool) { throw "$name not found: is the Windows SDK installed?" }
  $tool.FullName
}
$makeappx = Find-SdkTool 'makeappx.exe'

# Layout: the executable (the interface and fonts are inside it), the logos and the manifest.
$layout = Join-Path $OutDir 'layout'
Remove-Item $layout -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force (Join-Path $layout 'Assets') | Out-Null
Copy-Item $Exe (Join-Path $layout 'Scrybe.exe')
foreach ($logo in 'StoreLogo', 'Square44x44Logo', 'Square150x150Logo') {
  Copy-Item (Join-Path $root "src-tauri/icons/$logo.png") (Join-Path $layout "Assets/$logo.png")
}
$escape = { param($s) [System.Security.SecurityElement]::Escape($s) }
$manifest = (Get-Content (Join-Path $PSScriptRoot 'AppxManifest.xml') -Raw).
  Replace('{{IDENTITY_NAME}}', (& $escape $IdentityName)).
  Replace('{{PUBLISHER}}', (& $escape $Publisher)).
  Replace('{{PUBLISHER_DISPLAY_NAME}}', (& $escape $PublisherDisplayName)).
  Replace('{{VERSION}}', $version)
if ($manifest -match '\{\{') { throw 'A manifest value was not filled in.' }
Set-Content (Join-Path $layout 'AppxManifest.xml') $manifest -Encoding utf8

$package = Join-Path $OutDir "Scrybe_${version}_x64.msix"
& $makeappx pack /o /d $layout /p $package
if ($LASTEXITCODE) { throw "MakeAppx failed ($LASTEXITCODE)" }
Write-Host "Unsigned package: $package"

if ($TestSign) {
  # A throwaway certificate whose subject is the manifest's Publisher, trusted on this machine
  # only so that the package can be installed for the smoke test. Never uploaded.
  $signtool = Find-SdkTool 'signtool.exe'
  $cert = New-SelfSignedCertificate -Type CodeSigningCert -Subject $Publisher `
    -CertStoreLocation Cert:\CurrentUser\My -NotAfter (Get-Date).AddDays(1) `
    -TextExtension @('2.5.29.19={text}')
  $pfx = Join-Path $OutDir 'test.pfx'
  $password = ConvertTo-SecureString -String ([guid]::NewGuid().ToString()) -Force -AsPlainText
  Export-PfxCertificate -Cert $cert -FilePath $pfx -Password $password | Out-Null
  Import-PfxCertificate -FilePath $pfx -CertStoreLocation Cert:\LocalMachine\TrustedPeople -Password $password | Out-Null
  $signed = Join-Path $OutDir "Scrybe_${version}_x64.test-signed.msix"
  Copy-Item $package $signed
  $plain = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($password))
  & $signtool sign /fd SHA256 /f $pfx /p $plain $signed
  if ($LASTEXITCODE) { throw "SignTool failed ($LASTEXITCODE)" }
  Remove-Item $pfx
  Write-Host "Test-signed copy: $signed"
}
