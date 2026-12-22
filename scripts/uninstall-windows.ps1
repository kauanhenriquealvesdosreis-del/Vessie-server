$ErrorActionPreference = "Stop"
Unregister-ScheduledTask -TaskName "Vessie-Nucleo" -Confirm:$false -ErrorAction SilentlyContinue
Write-Host "Inicialização automática removida. Dados e cache foram preservados."
