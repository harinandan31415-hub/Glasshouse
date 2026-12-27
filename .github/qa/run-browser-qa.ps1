$ErrorActionPreference = "Stop"

$RepoRoot = (& git rev-parse --show-toplevel).Trim()
if ($LASTEXITCODE -ne 0 -or -not $RepoRoot) {
    throw "Run this script from inside a Git checkout of Glasshouse."
}
Set-Location $RepoRoot

$CurrentCommit = "4f586a20d5edc887727a442cc4aca4e96c9c8ca0"
$BaselineCommit = "e78391795b8ac599f37be99ad7c49a662927506c"

Write-Host "[1/3] Checking that the exact GitHub game versions are available locally..." -ForegroundColor Cyan
foreach ($Object in @(
    ($CurrentCommit + ":Glasshouse-Optimized.html"),
    ($BaselineCommit + ":Glasshouse-Optimized.html")
)) {
    & git cat-file -e $Object
    if ($LASTEXITCODE -ne 0) {
        throw "Required Git object is missing: $Object. Run 'git fetch origin' and retry."
    }
}

Write-Host "[2/3] Installing the isolated Playwright QA dependency..." -ForegroundColor Cyan
& npm install --prefix .github/qa --no-package-lock --no-audit --no-fund
if ($LASTEXITCODE -ne 0) {
    throw "Playwright installation failed. Check that Node.js and npm are installed and internet access is available."
}

$PlaywrightCli = Join-Path $RepoRoot ".github\qa\node_modules\playwright\cli.js"
if (-not (Test-Path $PlaywrightCli)) {
    throw "Playwright CLI was not found after installation."
}

Write-Host "[3/3] Installing Chromium and running the browser test matrix..." -ForegroundColor Cyan
& node $PlaywrightCli install chromium
if ($LASTEXITCODE -ne 0) {
    throw "Chromium installation failed."
}

& node .github/qa/browser-qa.mjs
$TestExitCode = $LASTEXITCODE
if ($TestExitCode -ne 0) {
    throw "Browser QA failed with exit code $TestExitCode. Inspect qa-artifacts/browser-qa-report.json and screenshots before changing the game."
}

Write-Host "All browser QA cases passed." -ForegroundColor Green
Write-Host "Metrics: $RepoRoot\qa-artifacts\browser-qa-report.json"
Write-Host "Screenshots: $RepoRoot\qa-artifacts\screenshots"
