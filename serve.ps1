$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$proc = Start-Process -WindowStyle Hidden -FilePath python -ArgumentList '-m','http.server','8234','--bind','127.0.0.1' -WorkingDirectory $root -PassThru
Start-Sleep 3
try {
  $r = Invoke-WebRequest -UseBasicParsing http://127.0.0.1:8234/index.html -TimeoutSec 3
  Write-Output ("UP " + $r.StatusCode + " pid=" + $proc.Id)
} catch {
  Write-Output ("DOWN pid=" + $proc.Id)
}