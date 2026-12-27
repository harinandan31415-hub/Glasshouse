$ErrorActionPreference = "Stop"

$RepoRoot = (& git rev-parse --show-toplevel).Trim()
if ($LASTEXITCODE -ne 0 -or -not $RepoRoot) {
    throw "Run this script from inside a Git checkout of Glasshouse."
}
Set-Location $RepoRoot

$BaselineCommit = "e78391795b8ac599f37be99ad7c49a662927506c"
$BaselineWorktree = Join-Path $env:TEMP "glasshouse-browser-qa-baseline"
$BaselineAdded = $false

try {
    if (Test-Path $BaselineWorktree) {
        throw "The temporary baseline path already exists: $BaselineWorktree. Remove or rename it before retrying."
    }

    Write-Host "\`n[1/4] Preparing the exact pre-optimization baseline..." -ForegroundColor Cyan
    & git worktree add --detach $BaselineWorktree $BaselineCommit
    if ($LASTEXITCODE -ne 0) {
        throw "Could not create the baseline Git worktree."
    }
    $BaselineAdded = $true
    $env:BASELINE_HTML = Join-Path $BaselineWorktree "Glasshouse-Optimized.html"

    Write-Host "\`n[2/4] Installing the isolated Playwright QA dependency..." -ForegroundColor Cyan
    & npm install --prefix .github/qa --no-package-lock --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) {
        throw "Playwright installation failed. Check that Node.js 22+ and npm are installed and internet access is available."
    }

    $PlaywrightCli = Join-Path $RepoRoot ".github\qa\node_modules\playwright\cli.js"
    if (-not (Test-Path $PlaywrightCli)) {
        throw "Playwright CLI was not found after installation."
    }

    Write-Host "\`n[3/4] Installing the dedicated Chromium test browser..." -ForegroundColor Cyan
    & node $PlaywrightCli install chromium
    if ($LASTEXITCODE -ne 0) {
        throw "Chromium installation failed."
    }

    Write-Host "\`n[4/4] Running desktop/mobile and 6x6/8x8 browser tests..." -ForegroundColor Cyan
    & node .github/qa/browser-qa.mjs
    $TestExitCode = $LASTEXITCODE
    if ($TestExitCode -ne 0) {
        throw "Browser QA failed with exit code $TestExitCode. Inspect qa-artifacts/browser-qa-report.json and screenshots before changing the game."
    }

    Write-Host "\`nAll browser QA cases passed." -ForegroundColor Green
    Write-Host "Metrics: $RepoRoot\qa-artifacts\browser-qa-report.json"
    Write-Host "Screenshots: $RepoRoot\qa-artifacts\screenshots"
}
finally {
    Remove-Item Env:\BASELINE_HTML -ErrorAction SilentlyContinue
    if ($BaselineAdded) {
        & git worktree remove --force $BaselineWorktree
        if ($LASTEXITCODE -ne 0) {
            Write-Warning "The temporary baseline worktree could not be removed automatically: $BaselineWorktree"
        }
    }
}
