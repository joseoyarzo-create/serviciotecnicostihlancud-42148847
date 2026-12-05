$ErrorActionPreference = 'Stop'
$base = Join-Path $env:LOCALAPPDATA 'WhatsAppTaller'
$sid = [System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value
$mutex = New-Object System.Threading.Mutex($false, ('Local\WhatsAppTaller-' + $sid))
if (!$mutex.WaitOne(0)) { $mutex.Dispose(); exit 0 }
$proceso = $null
try {
  $credencial = Import-Clixml (Join-Path $base 'credencial.xml')
  $env:BOT_USUARIO = $credencial.UserName
  $env:BOT_CLAVE = $credencial.GetNetworkCredential().Password
  $env:BOT_DATOS = $base
  $env:PUPPETEER_CACHE_DIR = Join-Path $base 'navegador'
  while (!(Test-Path (Join-Path $base 'detener.flag'))) {
    foreach ($nombre in @('salida.log', 'errores.log')) {
      $f = Join-Path $base $nombre
      if ((Test-Path $f) -and (Get-Item $f).Length -gt 2MB) { Move-Item $f ($f + '.anterior') -Force }
    }
    $proceso = Start-Process (Join-Path $base 'node\node.exe') -ArgumentList ('"' + (Join-Path $base 'bot.js') + '"') -WorkingDirectory $base -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $base 'salida.log') -RedirectStandardError (Join-Path $base 'errores.log')
    while (!$proceso.HasExited) {
      if (Test-Path (Join-Path $base 'detener.flag')) {
        & taskkill.exe /PID $proceso.Id /T /F | Out-Null
        break
      }
      Start-Sleep -Seconds 2
      $proceso.Refresh()
    }
    if ($proceso.ExitCode -eq 2) { break } # Hace falta vincular: no insistir ni abrir ventanas.
    for ($i = 0; $i -lt 30 -and !(Test-Path (Join-Path $base 'detener.flag')); $i++) { Start-Sleep -Seconds 2 }
  }
} catch {
  # Nunca escribir credenciales ni argumentos en los registros.
  Set-Content (Join-Path $base 'errores.log') 'No se pudo iniciar el programa. Ejecute nuevamente el instalador con este usuario de Windows.'
} finally {
  Remove-Item Env:BOT_CLAVE -ErrorAction SilentlyContinue
  $mutex.ReleaseMutex(); $mutex.Dispose()
}
