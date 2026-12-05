$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$base = Join-Path $env:LOCALAPPDATA 'WhatsAppTaller'
$startup = Join-Path ([Environment]::GetFolderPath('Startup')) 'WhatsAppTaller.vbs'
New-Item -ItemType Directory -Force -Path $base | Out-Null
function Avisar($texto) { [System.Windows.Forms.MessageBox]::Show($texto, 'WhatsApp del taller') | Out-Null }
try {
  $form = New-Object System.Windows.Forms.Form
  $form.Text = 'Configurar WhatsApp del taller'
  $form.ClientSize = New-Object System.Drawing.Size(460, 350)
  $form.StartPosition = 'CenterScreen'
  $form.FormBorderStyle = 'FixedDialog'
  $form.MaximizeBox = $false
  function Etiqueta($texto, $y) {
    $l = New-Object System.Windows.Forms.Label
    $l.Text = $texto; $l.Location = New-Object System.Drawing.Point(18, $y)
    $l.Size = New-Object System.Drawing.Size(425, 23); $form.Controls.Add($l)
  }
  function Campo($y) {
    $c = New-Object System.Windows.Forms.TextBox
    $c.Location = New-Object System.Drawing.Point(18, $y)
    $c.Size = New-Object System.Drawing.Size(420, 25); $form.Controls.Add($c); return $c
  }
  Etiqueta 'Usuario de la aplicación del taller' 16
  $usuario = Campo 40; $usuario.Text = 'sotavento'
  Etiqueta 'Contraseña de la aplicación' 74
  $clave = Campo 98; $clave.UseSystemPasswordChar = $true
  Etiqueta 'Vincular el WhatsApp de la empresa mediante' 132
  $metodo = New-Object System.Windows.Forms.ComboBox
  $metodo.DropDownStyle = 'DropDownList'; $metodo.Location = New-Object System.Drawing.Point(18, 156)
  $metodo.Size = New-Object System.Drawing.Size(420, 25)
  $metodo.Items.AddRange(@('Código QR', 'Número de teléfono (código de vinculación)'))
  $metodo.SelectedIndex = 0; $form.Controls.Add($metodo)
  Etiqueta 'Número de WhatsApp de la empresa (ejemplo: +56912345678)' 190
  $numero = Campo 214; $numero.Enabled = $false
  $metodo.Add_SelectedIndexChanged({ $numero.Enabled = $metodo.SelectedIndex -eq 1 })
  Etiqueta 'Se iniciará solo al entrar a Windows con este usuario.' 251
  $instalar = New-Object System.Windows.Forms.Button
  $instalar.Text = 'Instalar y vincular'; $instalar.Location = New-Object System.Drawing.Point(255, 290)
  $instalar.Size = New-Object System.Drawing.Size(183, 38); $form.Controls.Add($instalar)
  $instalar.Add_Click({
    if ($usuario.Text.Trim().ToLower() -notin @('sotavento', 'n4chu70') -or !$clave.Text) {
      Avisar 'Ingrese su usuario autorizado y contraseña de la aplicación.'; return
    }
    if ($metodo.SelectedIndex -eq 1) {
      $d = $numero.Text -replace '\D', ''
      if ($d -notmatch '^(569\d{8}|9\d{8}|\d{8})$') { Avisar 'Ingrese el número móvil chileno del WhatsApp de la empresa.'; return }
    }
    $form.DialogResult = [System.Windows.Forms.DialogResult]::OK; $form.Close()
  })
  if ($form.ShowDialog() -ne [System.Windows.Forms.DialogResult]::OK) { exit 0 }
  # Detener una instalación anterior antes de vincular la misma sesión.
  Set-Content (Join-Path $base 'detener.flag') 'detener'
  Start-Sleep -Seconds 7
  Remove-Item (Join-Path $base 'detener.flag') -ErrorAction SilentlyContinue
  foreach ($nombre in @('bot.js','worker.js','package.json','ejecutar.ps1','INICIAR_OCULTO.vbs','DESINSTALAR_INICIO_AUTOMATICO.bat','desinstalar.ps1','LEEME.md')) {
    $destino = Join-Path $base $nombre
    if ([IO.Path]::GetFullPath((Join-Path $PSScriptRoot $nombre)) -ne [IO.Path]::GetFullPath($destino)) {
      Copy-Item (Join-Path $PSScriptRoot $nombre) $destino -Force
    }
  }
  $node = Join-Path $base 'node\node.exe'
  if (!(Test-Path $node)) {
    Write-Host 'Descargando los componentes necesarios. No necesita instalar Node ni escribir comandos...'
    $arch = if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64') { 'arm64' } else { 'x64' }
    $checks = (Invoke-WebRequest 'https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt' -UseBasicParsing).Content
    $line = ($checks -split "`n" | Where-Object { $_ -match "node-v22\.[0-9]+\.[0-9]+-win-$arch\.zip$" } | Select-Object -First 1).Trim()
    if (!$line) { throw 'No se encontró el componente de Windows para este equipo.' }
    $partes = $line -split '\s+'
    $zip = Join-Path $base 'node.zip'
    Invoke-WebRequest ('https://nodejs.org/dist/latest-v22.x/' + $partes[1]) -OutFile $zip -UseBasicParsing
    if ((Get-FileHash $zip -Algorithm SHA256).Hash.ToLower() -ne $partes[0].ToLower()) { throw 'La descarga no superó la comprobación de integridad. Intente nuevamente.' }
    $extraer = Join-Path $base 'descarga-node'
    Expand-Archive $zip $extraer -Force
    $carpeta = Get-ChildItem $extraer -Directory | Select-Object -First 1
    Move-Item $carpeta.FullName (Join-Path $base 'node')
    Remove-Item $zip, $extraer -Recurse -Force
  }
  $env:PATH = (Join-Path $base 'node') + ';' + $env:PATH
  $env:PUPPETEER_CACHE_DIR = Join-Path $base 'navegador'
  Push-Location $base
  try {
    Write-Host 'Preparando WhatsApp. La primera vez puede tardar varios minutos...'
    & (Join-Path $base 'node\npm.cmd') install --omit=dev --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) { throw 'No se pudieron descargar los componentes de WhatsApp. Compruebe internet y vuelva a ejecutar el instalador.' }
    $segura = ConvertTo-SecureString $clave.Text -AsPlainText -Force
    $credencial = New-Object System.Management.Automation.PSCredential($usuario.Text.Trim().ToLower(), $segura)
    # DPAPI: solamente este usuario de Windows puede descifrar la contraseña.
    $credencial | Export-Clixml (Join-Path $base 'credencial.xml')
    $env:BOT_USUARIO = $credencial.UserName
    $env:BOT_CLAVE = $credencial.GetNetworkCredential().Password
    $env:BOT_DATOS = $base
    $env:BOT_VINCULACION = if ($metodo.SelectedIndex -eq 1) { 'telefono' } else { 'qr' }
    $env:BOT_TELEFONO = $numero.Text
    Remove-Item (Join-Path $base 'vinculado.ok') -ErrorAction SilentlyContinue
    Write-Host 'Use el celular con el WhatsApp de la empresa para vincular el dispositivo.'
    & $node (Join-Path $base 'bot.js') --vincular
    if ($LASTEXITCODE -ne 0 -or !(Test-Path (Join-Path $base 'vinculado.ok'))) { throw 'No se pudo completar la vinculación. Revise usuario, contraseña e internet y vuelva a ejecutar el instalador.' }
  } finally { Pop-Location; Remove-Item Env:BOT_CLAVE -ErrorAction SilentlyContinue }
  Copy-Item (Join-Path $base 'INICIAR_OCULTO.vbs') $startup -Force
  Start-Process 'wscript.exe' -ArgumentList ('"' + $startup + '"')
  Avisar 'WhatsApp quedó vinculado y el programa se inició en segundo plano. Desde ahora arrancará solo al entrar a Windows con este usuario. El PC debe estar encendido y conectado a internet.'
} catch {
  Avisar ('No se completó la instalación: ' + $_.Exception.Message)
  exit 1
}
