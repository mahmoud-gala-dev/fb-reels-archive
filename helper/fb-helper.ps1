# مساعد أرشيف الريلز — سيرفر محلي صغير (Windows PowerShell 5.1، من غير أي تثبيت)
# بيستخدم yt-dlp.exe اللي جنبه، وبيقرا كوكيز كروم عشان ينزّل الريلز اللي المتصفح بيقفلها.
$ErrorActionPreference = 'Continue'
$Port   = 8787
$Root   = Split-Path -Parent $MyInvocation.MyCommand.Path
$Media  = Join-Path $Root 'media'
$YtDlp  = Join-Path $Root 'yt-dlp.exe'
$IndexF = Join-Path $Media 'index.json'
$Origin = 'https://mahmoud-gala-dev.github.io'

$CfgF = Join-Path $Root 'config.json'

function Pick-Folder {
  Add-Type -AssemblyName System.Windows.Forms | Out-Null
  $dlg = New-Object System.Windows.Forms.FolderBrowserDialog
  $dlg.Description = 'اختار فولدر حفظ الريلز المنزّلة'
  $dlg.ShowNewFolderButton = $true
  if ($dlg.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) { return $dlg.SelectedPath }
  return ''
}

# أول تشغيل: بنسأله الفولدر وبنحفظه في config.json جنب البرنامج. تقدر تغيّره بـ start.bat --folder
$cfg = @{ mediaDir = $Media }
if (Test-Path $CfgF) {
  try { $cfg = Get-Content $CfgF -Raw -Encoding UTF8 | ConvertFrom-Json } catch { }
}
if ($args -contains '-PickFolder' -or $args -contains '--folder' -or -not (Test-Path $CfgF) -or -not $cfg.mediaDir) {
  Write-Host "اختار فولدر حفظ الريلز (هيتفتحلك اختيار فولدر)…"
  $picked = Pick-Folder
  if ($picked) { $cfg = @{ mediaDir = $picked }; ($cfg | ConvertTo-Json) | Set-Content $CfgF -Encoding UTF8 }
  elseif (-not $cfg.mediaDir) { $cfg = @{ mediaDir = $Media } }
}
if ($cfg.mediaDir) { $Media = $cfg.mediaDir }
New-Item -ItemType Directory -Force -Path $Media | Out-Null
$IndexF = Join-Path $Media 'index.json'
Write-Host ("  فولدر الحفظ: " + $Media + "   (تغيّره من: start.bat --folder)")

function Load-Index {
  if (Test-Path $IndexF) {
    try { return (Get-Content $IndexF -Raw -Encoding UTF8 | ConvertFrom-Json) } catch { return @{} }
  }
  return @{}
}
function Save-Index($obj) {
  try { ($obj | ConvertTo-Json -Depth 5) | Set-Content $IndexF -Encoding UTF8 } catch { }
}
function Send-Json($res, $status, $obj) {
  $json = $obj | ConvertTo-Json -Depth 6 -Compress
  $bytes = [Text.Encoding]::UTF8.GetBytes($json)
  $res.StatusCode = $status
  $res.ContentType = 'application/json; charset=utf-8'
  $res.ContentLength64 = $bytes.Length
  $res.OutputStream.Write($bytes, 0, $bytes.Length)
  $res.OutputStream.Close()
}
function Explain-Error($text) {
  $t = ($text | Out-String)
  if ($t -match 'login|log in|Sign in|تسجيل') { return 'login-required' }
  if ($t -match 'private|Private') { return 'private' }
  if ($t -match 'country|region|geo') { return 'region' }
  if ($t -match 'not available|unavailable|removed|deleted') { return 'unavailable' }
  if ($t -match 'Unsupported URL') { return 'unsupported' }
  return 'failed'
}

if (-not (Test-Path $YtDlp)) {
  Write-Host "مفيش yt-dlp.exe جنب السكربت — نزّله من https://github.com/yt-dlp/yt-dlp/releases وحطه في نفس الفولدر." -ForegroundColor Red
  exit 1
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://127.0.0.1:$Port/")
try { $listener.Start() } catch {
  Write-Host "مش قادر أفتح المنفذ $Port — يمكن المساعد شغال بالفعل في نافذة تانية." -ForegroundColor Red
  exit 1
}
Write-Host ""
Write-Host "  مساعد أرشيف الريلز شغال ✔   http://127.0.0.1:$Port/health" -ForegroundColor Green
Write-Host "  الملفات بتتحفظ في: $Media" -ForegroundColor DarkGray
Write-Host "  سيب النافذة دي مفتوحة. اقفلها بـCtrl+C أو قفل النافذة." -ForegroundColor DarkGray
Write-Host ""

while ($listener.IsListening) {
  $ctx = $null
  try { $ctx = $listener.GetContext() } catch { break }
  if (-not $ctx) { continue }
  $req = $ctx.Request
  $res = $ctx.Response
  $res.Headers['Access-Control-Allow-Origin']  = $Origin
  $res.Headers['Access-Control-Allow-Headers'] = 'content-type, range'
  $res.Headers['Access-Control-Allow-Methods'] = 'GET,OPTIONS'
  $res.Headers['Access-Control-Expose-Headers'] = 'Content-Range, Content-Length, Accept-Ranges'
  if ($req.HttpMethod -eq 'OPTIONS') { $res.StatusCode = 204; $res.OutputStream.Close(); continue }

  $path = $req.Url.AbsolutePath
  try {
    if ($path -eq '/health') {
      Send-Json $res 200 @{ ok = $true; version = '1.0'; ytdlp = (Test-Path $YtDlp); media = $Media }
      continue
    }

    if ($path -eq '/resolve') {
      $url = $req.QueryString['url']
      if (-not $url) { Send-Json $res 400 @{ ok = $false; reason = 'no-url' }; continue }
      $index = Load-Index
      $key = $url
      if ($index.PSObject.Properties.Name -contains $key) {
        $row = $index.$key
        $filePath = Join-Path $Media $row.file
        if (Test-Path $filePath) {
          Send-Json $res 200 @{ ok = $true; cached = $true; file = $row.file; size = (Get-Item $filePath).Length; url = "http://127.0.0.1:$Port/media/$($row.file)"; path = $filePath }
          continue
        }
      }
      $rid = $req.QueryString['id']
      if ($rid) { $rid = ($rid -replace '[^\w\-]', '_') }
      $name = if ($rid) { $rid + '.mp4' } else { ([guid]::NewGuid().ToString('N')).Substring(0, 12) + '.mp4' }
      $out  = Join-Path $Media $name
      $errF = Join-Path $Media '_last_error.txt'
      if (Test-Path $errF) { Remove-Item $errF -Force -ErrorAction SilentlyContinue }
      $args = @('--no-playlist', '--no-warnings', '--no-progress', '--cookies-from-browser', 'chrome',
                '-f', 'bv*+ba/b[ext=mp4]/b', '--merge-output-format', 'mp4', '-o', $out, $url)
      Write-Host ("  ← تنزيل: " + $url)
      $p = Start-Process -FilePath $YtDlp -ArgumentList $args -NoNewWindow -Wait -PassThru -RedirectStandardError $errF -RedirectStandardOutput (Join-Path $Media '_last_out.txt')
      $errText = ''
      if (Test-Path $errF) { $errText = Get-Content $errF -Raw -Encoding UTF8 }
      $made = Get-ChildItem -Path $Media -Filter ($name.Replace('.mp4','*')) -ErrorAction SilentlyContinue | Select-Object -First 1
      if ($p.ExitCode -eq 0 -and $made) {
        $index = Load-Index
        $index | Add-Member -NotePropertyName $key -NotePropertyValue @{ file = $made.Name; at = (Get-Date).ToString('s') } -Force
        Save-Index $index
        Write-Host ("  ✔ خلص: " + $made.Name + "  (" + [math]::Round($made.Length/1MB,1) + " ميجا)") -ForegroundColor Green
        Send-Json $res 200 @{ ok = $true; file = $made.Name; size = $made.Length; url = "http://127.0.0.1:$Port/media/$($made.Name)"; path = $made.FullName }
      } else {
        $reason = Explain-Error $errText
        Write-Host ("  ✖ فشل (" + $reason + ") — " + (($errText -split "`n" | Select-Object -Last 3) -join ' ')) -ForegroundColor Yellow
        Send-Json $res 200 @{ ok = $false; reason = $reason; detail = (($errText -split "`n" | Select-Object -Last 4) -join ' ') }
      }
      continue
    }

    if ($path -like '/media/*') {
      $name = [Uri]::UnescapeDataString($path.Substring(7))
      $file = Join-Path $Media $name
      if (-not (Test-Path $file)) { Send-Json $res 404 @{ ok = $false; reason = 'not-found' }; continue }
      $fs = [IO.File]::Open($file, 'Open', 'Read', 'ReadWrite')
      $len = $fs.Length
      $res.ContentType = 'video/mp4'
      $res.Headers['Accept-Ranges'] = 'bytes'
      $start = 0; $end = $len - 1
      $range = $req.Headers['Range']
      if ($range -match 'bytes=(\d*)-(\d*)') {
        if ($matches[1] -ne '') { $start = [int64]$matches[1] }
        if ($matches[2] -ne '') { $end = [int64]$matches[2] }
        if ($end -ge $len) { $end = $len - 1 }
        $res.StatusCode = 206
        $res.Headers['Content-Range'] = "bytes $start-$end/$len"
      } else { $res.StatusCode = 200 }
      $count = $end - $start + 1
      $res.ContentLength64 = $count
      $fs.Position = $start
      $buf = New-Object byte[] 65536
      $left = $count
      while ($left -gt 0) {
        $take = [Math]::Min($buf.Length, $left)
        $read = $fs.Read($buf, 0, $take)
        if ($read -le 0) { break }
        $res.OutputStream.Write($buf, 0, $read)
        $left -= $read
      }
      $fs.Close()
      $res.OutputStream.Close()
      continue
    }

    if ($path -eq '/status') {
      $files = @()
      Get-ChildItem -Path $Media -File -Filter '*.mp4' -ErrorAction SilentlyContinue | ForEach-Object {
        $files += @{ id = $_.BaseName; file = $_.Name; size = $_.Length; at = $_.LastWriteTime.ToString('s') }
      }
      $total = 0
      foreach ($f in $files) { $total += [int64]$f.size }
      Send-Json $res 200 @{ ok = $true; dir = $Media; count = $files.Count; totalBytes = $total; files = $files }
      continue
    }

    if ($path -eq '/clear') {
      $files = Get-ChildItem -Path $Media -File | Where-Object { $_.Name -notlike 'index.json' -and $_.Name -notlike '_last_*' }
      $bytes = ($files | Measure-Object -Property Length -Sum).Sum
      $n = $files.Count
      $files | Remove-Item -Force -ErrorAction SilentlyContinue
      Save-Index @{}
      Write-Host ("  🧹 اتمسح " + $n + " ملف (" + [math]::Round(($bytes/1MB),1) + " ميجا)") -ForegroundColor Cyan
      Send-Json $res 200 @{ ok = $true; removed = $n; bytes = $bytes }
      continue
    }

    if ($path -eq '/') { Send-Json $res 200 @{ ok = $true; name = 'fb-helper'; endpoints = @('/health', '/resolve?url=', '/media/<file>', '/clear') }; continue }
    Send-Json $res 404 @{ ok = $false; reason = 'unknown-path' }
  } catch {
    try { Send-Json $res 500 @{ ok = $false; reason = 'server-error'; detail = $_.Exception.Message } } catch { }
  }
}
