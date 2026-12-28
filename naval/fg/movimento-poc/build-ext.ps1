param([string]$OutFile='')
$ErrorActionPreference='Stop'
if([string]::IsNullOrWhiteSpace($OutFile)){$OutFile=Join-Path $PSScriptRoot 'MesaPirataMovimentoPOC.ext'}
$OutFile=[IO.Path]::GetFullPath($OutFile)
if(Test-Path -LiteralPath $OutFile){throw "O destino já existe: $OutFile. Escolha outro nome; nada foi sobrescrito."}
Add-Type -AssemblyName System.IO.Compression.FileSystem
[IO.Compression.ZipFile]::CreateFromDirectory((Join-Path $PSScriptRoot 'extension'),$OutFile)
Get-FileHash -LiteralPath $OutFile -Algorithm SHA256 | Select-Object Path,Hash
