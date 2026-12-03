param([string]$Sdk = $env:ANDROID_HOME, [string]$Platform = 'android-35', [string]$BuildTools = '35.0.0', [string]$OutputApk = (Join-Path $PSScriptRoot 'Busetas-Cucuta.apk'))
$ErrorActionPreference = 'Stop'
if (!$Sdk) { $Sdk = $env:ANDROID_SDK_ROOT }
if (!$Sdk) {
    $Sdk = @("$env:LOCALAPPDATA\Android\Sdk", "${env:ProgramFiles(x86)}\Android\android-sdk") |
        Where-Object { Test-Path "$_\platforms\$Platform\android.jar" } | Select-Object -First 1
}
if (!$Sdk -or !(Test-Path "$Sdk\platforms\$Platform\android.jar")) {
    throw "Indica la ubicación del SDK de Android con -Sdk. Se necesita la plataforma $Platform."
}
$tools = Join-Path $Sdk "build-tools\$BuildTools"
$android = Join-Path $Sdk "platforms\$Platform\android.jar"
if (!(Test-Path "$tools\aapt2.exe")) { throw "Se necesitan Android Build Tools $BuildTools." }
$source = Join-Path $PSScriptRoot 'app\src\main'
$work = Join-Path $PSScriptRoot 'build'
$classes = Join-Path $work 'classes'
$apk = $OutputApk
New-Item -ItemType Directory -Force -Path $work, $classes | Out-Null

function Invoke-BuildTool($Program, [string[]]$Arguments) {
    & $Program @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Program falló con código $LASTEXITCODE." }
}

Invoke-BuildTool "$tools\aapt2.exe" @('compile', '--dir', "$source\res", '-o', "$work\resources.zip")
Invoke-BuildTool "$tools\aapt2.exe" @('link', '-o', "$work\resources.apk", '-I', $android,
    '--manifest', "$source\AndroidManifest.xml", '-A', "$source\assets", "$work\resources.zip")
Invoke-BuildTool 'javac' @('-encoding', 'UTF-8', '--release', '8', '-classpath', $android,
    '-d', $classes, "$source\java\co\cucuta\busetas\MainActivity.java")
$classesJar = Join-Path $work 'classes.jar'
Invoke-BuildTool 'jar' @('cf', $classesJar, '-C', $classes, '.')
Invoke-BuildTool "$tools\d8.bat" @('--lib', $android, '--min-api', '23', '--output', $work, $classesJar)
Invoke-BuildTool 'jar' @('uf', "$work\resources.apk", '-C', $work, 'classes.dex')
Invoke-BuildTool "$tools\zipalign.exe" @('-f', '4', "$work\resources.apk", "$work\aligned.apk")
$key = Join-Path $work 'debug.p12'
if (!(Test-Path $key)) {
    Invoke-BuildTool 'keytool' @('-genkeypair', '-keystore', $key, '-storepass', 'android',
        '-alias', 'androiddebugkey', '-keyalg', 'RSA', '-keysize', '2048', '-validity', '10000',
        '-dname', 'CN=Android Debug,O=Android,C=US')
}
Invoke-BuildTool "$tools\apksigner.bat" @('sign', '--ks', $key, '--ks-pass', 'pass:android',
    '--v4-signing-enabled', 'false', '--out', $apk, "$work\aligned.apk")
Invoke-BuildTool "$tools\apksigner.bat" @('verify', '--verbose', $apk)
Get-Item $apk
