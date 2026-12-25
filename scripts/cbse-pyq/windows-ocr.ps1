param([Parameter(Mandatory=$true)][string]$QueuePath)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime] | Out-Null
[Windows.Storage.FileAccessMode, Windows.Storage, ContentType = WindowsRuntime] | Out-Null
[Windows.Storage.Streams.IRandomAccessStream, Windows.Storage.Streams, ContentType = WindowsRuntime] | Out-Null
[Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics.Imaging, ContentType = WindowsRuntime] | Out-Null
[Windows.Graphics.Imaging.SoftwareBitmap, Windows.Graphics.Imaging, ContentType = WindowsRuntime] | Out-Null
[Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime] | Out-Null
[Windows.Media.Ocr.OcrResult, Windows.Foundation, ContentType = WindowsRuntime] | Out-Null
[Windows.Globalization.Language, Windows.Globalization, ContentType = WindowsRuntime] | Out-Null
$script:asTaskMethod = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 } | Select-Object -First 1
function Await-Operation($Operation, $ResultType) {
    $method = $script:asTaskMethod.MakeGenericMethod($ResultType)
    $task = $method.Invoke($null, @($Operation))
    $task.Wait(-1) | Out-Null
    return $task.Result
}
$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage([Windows.Globalization.Language]::new('en-US'))
if ($null -eq $engine) { throw 'Windows English OCR is unavailable.' }
$queue = Get-Content -LiteralPath $QueuePath -Raw -Encoding UTF8 | ConvertFrom-Json
$done = 0
$succeeded = 0
$failed = 0
$timer = [System.Diagnostics.Stopwatch]::StartNew()
foreach ($item in $queue) {
    if (Test-Path -LiteralPath $item.output) { continue }
    try {
        $file = Await-Operation ([Windows.Storage.StorageFile]::GetFileFromPathAsync($item.image)) ([Windows.Storage.StorageFile])
        $stream = Await-Operation ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
        $decoder = Await-Operation ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
        $bitmap = Await-Operation ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
        $result = Await-Operation ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
        $lines = foreach ($line in $result.Lines) {
            $words = @($line.Words)
            $minX = ($words | ForEach-Object {$_.BoundingRect.X} | Measure-Object -Minimum).Minimum
            $minY = ($words | ForEach-Object {$_.BoundingRect.Y} | Measure-Object -Minimum).Minimum
            $maxX = ($words | ForEach-Object {$_.BoundingRect.X + $_.BoundingRect.Width} | Measure-Object -Maximum).Maximum
            $maxY = ($words | ForEach-Object {$_.BoundingRect.Y + $_.BoundingRect.Height} | Measure-Object -Maximum).Maximum
            @{text=$line.Text; box=@(($minX/$item.scale + [double]$item.originX),($minY/$item.scale + [double]$item.originY),($maxX/$item.scale + [double]$item.originX),($maxY/$item.scale + [double]$item.originY));score=$null}
        }
        $payload = @{lines=@($lines);ocrEngine='Windows built-in English OCR; equations require math OCR';page=$item.page}
        [System.IO.File]::WriteAllText($item.output, ($payload | ConvertTo-Json -Depth 5 -Compress), [System.Text.UTF8Encoding]::new($false))
        if (Test-Path -LiteralPath ($item.output + '.error.txt')) { Remove-Item -LiteralPath ($item.output + '.error.txt') }
        $succeeded++
        $bitmap.Dispose()
        $stream.Dispose()
    } catch {
        [System.IO.File]::WriteAllText($item.output + '.error.txt', $_.Exception.ToString())
        $failed++
    }
    $done++
    if ($done % 50 -eq 0) { Write-Output ("OCR {0}/{1}, success {2}, failed {3}, elapsed {4:n0}s" -f $done,$queue.Count,$succeeded,$failed,$timer.Elapsed.TotalSeconds) }
}
Write-Output ("Finished {0} pages: success {1}, failed {2}, elapsed {3:n0}s" -f $done,$succeeded,$failed,$timer.Elapsed.TotalSeconds)
if ($failed -gt 0) { exit 1 }
