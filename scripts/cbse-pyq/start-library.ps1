$ErrorActionPreference = 'Stop'
$pyqRoot = $PSScriptRoot
$pyqRoute = '/CBSE_PYQs/chapter-pdfs/'
$pyqOffline = Join-Path $pyqRoot 'CBSE_PYQs\chapter-pdfs\index.html'
$pyqPort = 8766

function Test-ChapterLibrary([string]$baseUrl) {
    try {
        $reply = Invoke-WebRequest -UseBasicParsing -Uri ($baseUrl + 'index.html') -TimeoutSec 3
        return $reply.StatusCode -eq 200 -and ($reply.Headers['Server'] -match 'PalladiumLibrary') -and ($reply.Content.Contains('id="lookup-form"') -or $reply.Content.Contains('id="paper-library"'))
    } catch {
        return $false
    }
}

$pyqUrl = "http://127.0.0.1:$pyqPort$pyqRoute"
if (-not (Test-ChapterLibrary $pyqUrl)) {
    $runtime = Get-Command python.exe -ErrorAction SilentlyContinue
    $pyqPython = 'PYTHON_PATH'
    if (-not (Test-Path -LiteralPath $pyqPython)) {
        if (-not $runtime) { Start-Process -FilePath $pyqOffline; return }
        $pyqPython = $runtime.Source
    }
    $probe = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, $pyqPort)
    try { $probe.Start() } catch {
        $probe.Stop()
        $probe = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, 0)
        $probe.Start()
        $pyqPort = $probe.LocalEndpoint.Port
    } finally { $probe.Stop() }
    $pyqUrl = "http://127.0.0.1:$pyqPort$pyqRoute"
    $pyqServer = Join-Path $pyqRoot '_Records\serve-library.py'
    $pyqArgs = @(('"' + $pyqServer + '"'), '--port', [string]$pyqPort)
    $pyqProcess = Start-Process -FilePath $pyqPython -ArgumentList $pyqArgs -WindowStyle Hidden -PassThru
    $pyqProcess.Id | Set-Content -LiteralPath (Join-Path $pyqRoot '_Records\pyq-server-pid.txt')
    $pyqReady = $false
    for ($attempt = 0; $attempt -lt 12; $attempt++) {
        if (Test-ChapterLibrary $pyqUrl) { $pyqReady = $true; break }
        Start-Sleep -Milliseconds 250
    }
    if (-not $pyqReady) { Start-Process -FilePath $pyqOffline; return }
}
$pyqUrl | Set-Content -LiteralPath (Join-Path $pyqRoot '_Records\pyq-local-url.txt')
Start-Process -FilePath $pyqUrl
