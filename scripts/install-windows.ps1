param([string]$ProjectPath = (Split-Path -Parent $PSScriptRoot))
$ErrorActionPreference = "Stop"
$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) { throw "Node.js não encontrado. Instale Node.js 20.11+." }
$npm = Get-Command npm -ErrorAction SilentlyContinue
if (-not $npm) { throw "npm não encontrado." }
Push-Location $ProjectPath
try {
  if (-not (Test-Path ".env")) { Copy-Item ".env.example" ".env"; Write-Warning "Edite .env e defina VESSIE_API_TOKEN antes de iniciar." }
  npm install
  npm run build
  $action = New-ScheduledTaskAction -Execute "cmd.exe" -Argument "/c cd /d `"$ProjectPath`" && npm start"
  $trigger = New-ScheduledTaskTrigger -AtLogOn
  $settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Days 0)
  Register-ScheduledTask -TaskName "Vessie-Nucleo" -Action $action -Trigger $trigger -Settings $settings -Description "Servidor P2P local Vessie-Nucleo" -Force | Out-Null
  Write-Host "Tarefa criada. O serviço iniciará no próximo logon. Proteja o arquivo .env."
} finally { Pop-Location }
