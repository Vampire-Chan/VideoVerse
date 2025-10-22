# PowerShell script to automatically commit and push changes to git

Write-Host "Starting automated git commit and push..." -ForegroundColor Green

# Check if we're in a git repository
try {
    $gitDir = git rev-parse --git-dir 2>$null
    if (-not $gitDir) {
        Write-Host "Error: Not in a git repository" -ForegroundColor Red
        Read-Host "Press Enter to exit"
        exit 1
    }
} catch {
    Write-Host "Error: Not in a git repository" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

# Add all changes
Write-Host "Adding all changes..." -ForegroundColor Yellow
git add .

# Check for changes
$changes = git status --porcelain
if (-not $changes) {
    Write-Host "No changes to commit" -ForegroundColor Cyan
    Read-Host "Press Enter to exit"
    exit 0
}

# Get commit message from user or use default
$commitMsg = Read-Host "Enter commit message (or press Enter for 'Auto commit')"
if ([string]::IsNullOrWhiteSpace($commitMsg)) {
    $commitMsg = "Auto commit"
}

# Commit the changes
Write-Host "Committing changes: $commitMsg" -ForegroundColor Yellow
git commit -m $commitMsg

# Check if remote origin exists
try {
    $remoteUrl = git remote get-url origin 2>$null
    if (-not $remoteUrl) {
        Write-Host "Error: No remote origin found" -ForegroundColor Red
        Write-Host "Please add a remote repository first with: git remote add origin <repository-url>" -ForegroundColor Red
        Read-Host "Press Enter to exit"
        exit 1
    }
} catch {
    Write-Host "Error: No remote origin found" -ForegroundColor Red
    Write-Host "Please add a remote repository first with: git remote add origin <repository-url>" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

# Push to origin
Write-Host "Pushing to origin..." -ForegroundColor Yellow
git push

if ($LASTEXITCODE -eq 0) {
    Write-Host "Successfully committed and pushed to remote repository!" -ForegroundColor Green
} else {
    Write-Host "Error occurred during push" -ForegroundColor Red
}

Write-Host ""
Write-Host "Operation completed." -ForegroundColor Green
Read-Host "Press Enter to exit"