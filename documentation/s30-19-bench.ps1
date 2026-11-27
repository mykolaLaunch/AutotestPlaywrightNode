<#
S30-19: call the retrieval benchmark twice with a phrase from an indexed
Navigator document that has a two-edge NEXT chain.

LocalApi prerequisites: Retrieval:Hops=3 and Retrieval:RerankerTelemetry=true,
then restart LocalApi. Local auth mode needs no token. In Corporate mode set
LAUNCHAI_API_TOKEN to a RetrievalAdmin bearer token, or LAUNCHAI_API_KEY to an
enabled API key with retrieval:admin permission. Keep credentials out of files.

Example:
  powershell -NoProfile -ExecutionPolicy Bypass -File .\s30-19-bench.ps1
  powershell -NoProfile -ExecutionPolicy Bypass -File .\s30-19-bench.ps1 -BaseUrl 'https://localhost:5199' -LogPath 'C:\path\to\launchai-api20261001.log'
#>
param(
    [string]$BaseUrl = 'http://127.0.0.1:5198',
    [string]$Query = 'National Taichung Theater exclusive evening Taiwan',
    [string]$Source = 'navigator',
    [ValidateRange(1, 500)]
    [int]$Limit = 10,
    [string]$LogPath
)

$ErrorActionPreference = 'Stop'
$endpoint = $BaseUrl.TrimEnd('/') + '/bench/rerank'
$body = @{ query = $Query; sources = @($Source); limit = $Limit } | ConvertTo-Json -Compress
$headers = @{}
$hasBearer = -not [string]::IsNullOrWhiteSpace($env:LAUNCHAI_API_TOKEN)
$hasApiKey = -not [string]::IsNullOrWhiteSpace($env:LAUNCHAI_API_KEY)
if ($hasBearer -and $hasApiKey) {
    throw 'Set only one of LAUNCHAI_API_TOKEN or LAUNCHAI_API_KEY for this request.'
}
if ($hasBearer) {
    $headers['Authorization'] = 'Bearer ' + $env:LAUNCHAI_API_TOKEN
}
elseif ($hasApiKey) {
    $headers['X-Api-Key'] = $env:LAUNCHAI_API_KEY
}

$warningPattern = 'Retrieval:Hops is 3 but neighbor expansion is capped at 2 hops'
$beforeCount = $null
if (-not [string]::IsNullOrWhiteSpace($LogPath)) {
    if (-not (Test-Path -LiteralPath $LogPath -PathType Leaf)) {
        throw "Log file does not exist: $LogPath"
    }
    $beforeCount = @(Select-String -LiteralPath $LogPath -Pattern $warningPattern -SimpleMatch).Count
}

Write-Output "POST $endpoint (source=$Source, limit=$Limit; token is never printed)"
for ($attempt = 1; $attempt -le 2; $attempt++) {
    $stopwatch = [System.Diagnostics.Stopwatch]::StartNew()
    try {
        $response = Invoke-WebRequest -Uri $endpoint -Method Post -ContentType 'application/json' `
            -Headers $headers -Body $body -TimeoutSec 120 -UseBasicParsing
    }
    catch {
        $status = $null
        if ($_.Exception.Response -and $_.Exception.Response.StatusCode) {
            $status = [int]$_.Exception.Response.StatusCode
        }
        if ($status -eq 404) { throw 'HTTP 404: enable Retrieval:RerankerTelemetry=true and restart LocalApi.' }
        if ($status -eq 401) {
            throw 'HTTP 401: this server did not accept the request credentials. Check BaseUrl and active Auth:Mode; in Corporate mode set LAUNCHAI_API_TOKEN or LAUNCHAI_API_KEY with retrieval:admin permission.'
        }
        if ($status -eq 403) { throw 'HTTP 403: authenticated credential lacks retrieval:admin permission.' }
        if ($null -ne $status) { throw "POST /bench/rerank failed with HTTP $status. $($_.Exception.Message)" }
        throw "Cannot call $endpoint. $($_.Exception.Message)"
    }
    finally {
        $stopwatch.Stop()
    }

    $data = $response.Content | ConvertFrom-Json
    [pscustomobject]@{
        Request = $attempt
        HttpStatus = [int]$response.StatusCode
        Chunks = $data.chunks
        DataItems = $data.dataItems
        ServerElapsedMs = $data.elapsedMs
        ClientElapsedMs = [math]::Round($stopwatch.Elapsed.TotalMilliseconds, 1)
    } | Format-List | Out-String | Write-Output

    if ([int]$data.chunks -le 0) {
        throw 'The search returned zero chunks; neighbor expansion did not run. Choose another indexed phrase or confirm source access.'
    }
}

if ($null -ne $beforeCount) {
    Start-Sleep -Milliseconds 500
    $afterCount = @(Select-String -LiteralPath $LogPath -Pattern $warningPattern -SimpleMatch).Count
    $newWarnings = $afterCount - $beforeCount
    Write-Output "New hop-cap warnings in log: $newWarnings (expected: 1 after a fresh LocalApi restart)."
    if ($newWarnings -ne 1) {
        Write-Warning 'Check that Hops=3 is active and that no earlier search used this Neo4jGraphStore instance.'
    }
}
else {
    Write-Output 'Pass -LogPath to count the hop-cap warning before and after the requests.'
}
