@echo off
setlocal

echo Starting automated git commit and push...

REM Check if we're in a git repository
git rev-parse --git-dir >nul 2>&1
if %errorlevel% neq 0 (
    echo Error: Not in a git repository
    pause
    exit /b 1
)

REM Add all changes
echo Adding all changes...
git add .

REM Check for changes
git status --porcelain
if %errorlevel% equ 0 (
    echo No changes to commit
    pause
    exit /b 0
)

REM Get commit message from user or use default
set /p commit_msg="Enter commit message (or press Enter for 'Auto commit'): "
if "%commit_msg%"=="" set commit_msg="Auto commit"

REM Commit the changes
echo Committing changes: %commit_msg%
git commit -m "%commit_msg%"

REM Check if remote origin exists
git remote get-url origin >nul 2>&1
if %errorlevel% neq 0 (
    echo Error: No remote origin found
    echo Please add a remote repository first with: git remote add origin <repository-url>
    pause
    exit /b 1
)

REM Push to origin
echo Pushing to origin...
git push

if %errorlevel% equ 0 (
    echo Successfully committed and pushed to remote repository!
) else (
    echo Error occurred during push
)

echo.
echo Operation completed.
pause