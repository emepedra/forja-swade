# Preparação da troca 0.8 + POC 0.1 -> candidata 0.9. Não encerra apps nem toca na ponte.
param(
 [Parameter(Mandatory=$true)][string]$CandidatePath,
 [Parameter(Mandatory=$true)][ValidatePattern('^[0-9A-Fa-f]{64}$')][string]$ExpectedSha256,
 [string]$DataDir=(Join-Path $env:APPDATA 'SmiteWorks\Fantasy Grounds'),
 [switch]$Confirmar
)
$ErrorActionPreference='Stop'
if(-not $Confirmar){throw 'Feche o FG e revise o pacote. Use -Confirmar somente para fazer o backup e a troca local.'}
if(Get-Process | Where-Object { $_.ProcessName -match 'FantasyGround' }){throw 'Fantasy Grounds ainda está aberto. Feche pelo programa antes de tentar novamente.'}
$root=(Resolve-Path -LiteralPath $DataDir).Path
$ext=(Resolve-Path -LiteralPath (Join-Path $root 'extensions')).Path
if($ext -ne (Join-Path $root 'extensions')){throw 'Diretório de extensão inesperado.'}
$candidate=(Resolve-Path -LiteralPath $CandidatePath).Path
if((Get-FileHash -LiteralPath $candidate -Algorithm SHA256).Hash -ne $ExpectedSha256){throw 'SHA256 do pacote candidato não confere.'}
Add-Type -AssemblyName System.IO.Compression.FileSystem
function Read-ExtensionInfo([string]$p){
 $z=[IO.Compression.ZipFile]::OpenRead($p)
 try{
  $meta=$z.GetEntry('extension.xml');if(-not $meta){throw "Pacote sem extension.xml: $p"}
  $rd=[IO.StreamReader]::new($meta.Open());try{[xml]$x=$rd.ReadToEnd()}finally{$rd.Dispose()}
  return @{Name=$x.root.properties.name;Version=$x.root.properties.version;Files=@($z.Entries.FullName)}
 }finally{$z.Dispose()}
}
$next=Read-ExtensionInfo $candidate
if($next.Name -ne 'Mesa Pirata - Ponte com a Forja' -or $next.Version -ne '0.9' -or $next.Files -notcontains 'scripts/mesa_pirata_movimento.lua'){throw 'Não é o pacote candidato unificado 0.9.'}
$old=Join-Path $ext 'Mesa-Pirata-Ponte-0.4.ext'
$poc=Join-Path $ext 'MesaPirataMovimentoPOC.ext'
if(!(Test-Path -LiteralPath $old -PathType Leaf)){throw 'Arquivo oficial 0.8 esperado não encontrado. Pare e verifique; nada foi substituído.'}
if($candidate -eq $old -or $candidate -eq $poc){throw 'O candidato precisa estar fora dos arquivos a substituir.'}
$oldInfo=Read-ExtensionInfo $old
if($oldInfo.Name -ne 'Mesa Pirata - Ponte com a Forja' -or $oldInfo.Version -ne '0.8'){throw 'Arquivo oficial não corresponde à versão 0.8; nada foi substituído.'}
if(Test-Path -LiteralPath $poc -PathType Leaf){$pocInfo=Read-ExtensionInfo $poc;if($pocInfo.Name -ne 'Mesa Pirata - Movimento POC'){throw 'Arquivo POC inesperado; nada foi substituído.'}}
$backup=Join-Path $root ('backup-mesa-pirata-ext-'+(Get-Date -Format 'yyyyMMdd-HHmmss')+'-'+[Guid]::NewGuid().ToString('N').Substring(0,8))
New-Item -ItemType Directory -Path $backup | Out-Null
Copy-Item -LiteralPath $old -Destination (Join-Path $backup 'Mesa-Pirata-Ponte-0.4.ext')
if(Test-Path -LiteralPath $poc){Copy-Item -LiteralPath $poc -Destination (Join-Path $backup 'MesaPirataMovimentoPOC-backup.ext')}
Copy-Item -LiteralPath $candidate -Destination $old -Force
if((Get-FileHash -LiteralPath $old -Algorithm SHA256).Hash -ne $ExpectedSha256){throw "Falha de cópia. Backup preservado: $backup"}
if(Test-Path -LiteralPath $poc){Move-Item -LiteralPath $poc -Destination (Join-Path $backup 'MesaPirataMovimentoPOC.ext')}
Write-Output "OK: extensão unificada 0.9; backup e POC arquivados fora de extensions: $backup"
Write-Output 'Antes de abrir o FG, atualize o processo Node da ponte oficial 47841 com esta fonte; encerre somente a POC 47847, se estiver ativa. Depois apenas /ponte on.'
