$base = Join-Path $env:LOCALAPPDATA 'WhatsAppTaller'
if (Test-Path $base) { Set-Content (Join-Path $base 'detener.flag') 'detener' }
Remove-Item (Join-Path ([Environment]::GetFolderPath('Startup')) 'WhatsAppTaller.vbs') -ErrorAction SilentlyContinue
Add-Type -AssemblyName System.Windows.Forms
[System.Windows.Forms.MessageBox]::Show('Inicio automático desactivado. La sesión y configuración se conservan. Para cerrar la vinculación, elimine este dispositivo desde WhatsApp > Dispositivos vinculados.', 'WhatsApp del taller') | Out-Null
