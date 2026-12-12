# Holt Instagram-Beitraege mit dem Hashtag #svzandt auf die Homepage.
# Ergebnis: instagram.json und Bilder in bilder/instagram.
# Wird der Beitrag oder der Hashtag auf Instagram entfernt, verschwindet er auch hier.
param(
  [string]$Ziel = '.',
  [string]$Hashtag = 'svzandt',
  [string]$Api = 'https://graph.instagram.com/v27.0'
)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$token = $env:INSTAGRAM_TOKEN
if (-not $token) { throw 'INSTAGRAM_TOKEN fehlt.' }

$Ziel = (Resolve-Path $Ziel).Path
$datei = Join-Path $Ziel 'instagram.json'
$ordner = Join-Path (Join-Path $Ziel 'bilder') 'instagram'
$utf8 = New-Object Text.UTF8Encoding $false

# 1. Alle Beitraege abrufen. Bei einem Fehler bricht das Programm hier ab und die Homepage bleibt, wie sie ist.
$alle = @()
$nach = ''
do {
  $url = "$Api/me/media?fields=id,caption,media_type,media_url,thumbnail_url,permalink,timestamp&limit=50&access_token=$([Uri]::EscapeDataString($token))"
  if ($nach) { $url += "&after=$([Uri]::EscapeDataString($nach))" }
  try { $antwort = Invoke-RestMethod -Uri $url -TimeoutSec 60 }
  catch {
    $grund = "$($_.ErrorDetails.Message)"
    if (-not $grund) { $grund = $_.Exception.Message }
    throw "Instagram hat die Abfrage abgelehnt: $($grund.Replace($token, '***'))"
  }
  $alle += @($antwort.data)
  $nach = ''
  if ($antwort.paging -and $antwort.paging.PSObject.Properties['next']) { $nach = $antwort.paging.cursors.after }
} while ($nach -and $alle.Count -lt 500)
if ($alle.Count -eq 0) { throw 'Instagram hat gar keine Beitraege geliefert. Die Homepage bleibt unveraendert.' }

# 2. Passende Beitraege umwandeln.
try { $zone = [TimeZoneInfo]::FindSystemTimeZoneById('Europe/Berlin') }
catch { $zone = [TimeZoneInfo]::FindSystemTimeZoneById('W. Europe Standard Time') }
$symbole = '[\uD800-\uDFFF←-⯿️‍]'
$kultur = [Globalization.CultureInfo]::InvariantCulture
$marke = "(?i)#$([regex]::Escape($Hashtag))(?!\w)"

$beitraege = @()
foreach ($m in $alle) {
  $text = "$($m.caption)"
  if ($text -notmatch $marke -or "$($m.id)" -notmatch '^\d+$') { continue }

  # Hashtags am Zeilenende entfallen, mitten im Satz bleibt nur das Wort stehen.
  $zeilen = @($text -split '\r?\n' | ForEach-Object {
    (($_ -replace $marke, '') -replace '(\s*#\w+)+\s*$', '' -replace '#(\w)', '$1' -replace '[ \t]{2,}', ' ').Trim()
  } | Where-Object { $_ -match '\w' })

  $titel = 'Neues aus dem Verein'
  if ($zeilen.Count) {
    $erste = (($zeilen[0] -replace $symbole, '') -replace '\s{2,}', ' ').Trim()
    if ($erste.Length -le 80) {
      $titel = $erste
      $zeilen = @($zeilen | Select-Object -Skip 1)
    } else {
      $kurz = $erste.Substring(0, 70)
      $titel = $kurz.Substring(0, [Math]::Max(30, $kurz.LastIndexOf(' '))).TrimEnd(' ', ',', '.', ':', '-') + ' ' + [char]0x2026
    }
  }

  $zeit = $m.timestamp
  if ($zeit -is [DateTime]) { $zeit = New-Object DateTimeOffset $zeit.ToUniversalTime() }
  else { $zeit = [DateTimeOffset]::Parse(("$zeit" -replace '([+-]\d\d)(\d\d)$', '$1:$2'), $kultur) }

  $beitrag = [ordered]@{
    datum = [TimeZoneInfo]::ConvertTime($zeit, $zone).ToString('yyyy-MM-dd', $kultur)
    titel = $titel
    text  = $zeilen -join "`n"
    link  = "$($m.permalink)"
  }

  $bildUrl = $m.media_url
  if ($m.media_type -eq 'VIDEO') { $bildUrl = $m.thumbnail_url }
  $bild = Join-Path $ordner "$($m.id).jpg"
  if ($bildUrl -and -not (Test-Path $bild)) {
    [void](New-Item -ItemType Directory -Force $ordner)
    $neu = "$bild.neu"
    try {
      Invoke-WebRequest -Uri $bildUrl -OutFile $neu -UseBasicParsing -TimeoutSec 60
      $kopf = [IO.File]::ReadAllBytes($neu)
      if ($kopf.Length -gt 3 -and $kopf[0] -eq 0xFF -and $kopf[1] -eq 0xD8) { Move-Item $neu $bild }
      else { Write-Warning "Bild zu $($m.id) ist kein JPEG und wird weggelassen." }
    } catch { Write-Warning "Bild zu $($m.id) konnte nicht geladen werden." }
    if (Test-Path $neu) { Remove-Item $neu }
  }
  if (Test-Path $bild) {
    $beitrag.bild = "bilder/instagram/$($m.id).jpg"
    $beitrag.alt = "Bild zum Beitrag: $titel"
  }
  $beitraege += , $beitrag
}

# 3. Bilder von Beitraegen loeschen, die nicht mehr dabei sind.
if (Test-Path $ordner) {
  $behalten = @($beitraege | ForEach-Object { $_.bild } | Where-Object { $_ } | ForEach-Object { Split-Path $_ -Leaf })
  Get-ChildItem $ordner -File | Where-Object { $behalten -notcontains $_.Name } | Remove-Item
}

# 4. Speichern, wenn sich etwas geaendert hat. Mindestens alle 30 Tage wird das Datum erneuert,
#    weil GitHub den Zeitplan nach 60 Tagen ohne Aenderung abschaltet.
$heute = [DateTime]::UtcNow
$neuerInhalt = ConvertTo-Json -InputObject @($beitraege) -Depth 5 -Compress
$alterInhalt = ''
$stand = [DateTime]::MinValue
if (Test-Path $datei) {
  $alt = [IO.File]::ReadAllText($datei, $utf8)
  if ($alt -match '(?s)^\{"stand":"(\d{4}-\d\d-\d\d)","beitraege":(.*)\}\s*$') {
    $stand = [DateTime]::ParseExact($Matches[1], 'yyyy-MM-dd', $kultur)
    $alterInhalt = $Matches[2]
  }
}
if ($neuerInhalt -cne $alterInhalt -or ($heute - $stand).TotalDays -ge 30) {
  [IO.File]::WriteAllText($datei, "{`"stand`":`"$($heute.ToString('yyyy-MM-dd', $kultur))`",`"beitraege`":$neuerInhalt}`n", $utf8)
}
"$($alle.Count) Beitraege gelesen, $($beitraege.Count) mit #$Hashtag auf der Homepage."
