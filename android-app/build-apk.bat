@echo off
setlocal
echo ============================================
echo   ITACHI WORLD - One-Click APK Builder
echo ============================================
echo.

if exist "gradlew.bat" (
  call gradlew.bat assembleDebug
) else (
  where gradle >nul 2>nul
  if %errorlevel%==0 (
    call gradle assembleDebug
  ) else (
    echo [ERROR] Gradle not found. Please open this folder in Android Studio
    echo         and click Build ^> Build Bundle(s) / APK(s) ^> Build APK(s).
    pause
    exit /b 1
  )
)

if exist "app\build\outputs\apk\debug\MyApplication.apk" (
  copy /Y "app\build\outputs\apk\debug\MyApplication.apk" "MyApplication.apk" >nul
  echo.
  echo [SUCCESS] APK ready: MyApplication.apk
) else (
  echo [ERROR] APK build failed. Check the messages above.
)
pause
