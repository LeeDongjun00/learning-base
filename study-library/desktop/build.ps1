$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath $PSScriptRoot
try {
    function Get-BuildDependency([string]$Name, [string]$Version, [string]$Digest) {
        $cache = New-Item -ItemType Directory -Force -Path 'dist/tools'
        $archive = Join-Path $cache.FullName "$Name.zip"
        $directory = Join-Path $cache.FullName "$Name-$Version"
        if (!(Test-Path -LiteralPath $archive) -or (Get-FileHash $archive).Hash -ne $Digest) {
            $uri = "https://api.nuget.org/v3-flatcontainer/$Name/$Version/$Name.$Version.nupkg"
            Invoke-WebRequest -Uri $uri -OutFile $archive -UseBasicParsing
        }
        if ((Get-FileHash $archive).Hash -ne $Digest) { throw "Unexpected hash for $Name" }
        Expand-Archive -LiteralPath $archive -DestinationPath $directory -Force
        return $directory
    }

    if (!(Test-Path '../site/index.html')) { throw 'Run node study-library/build.mjs first.' }
    $wix = Get-BuildDependency 'wix' '3.14.1' '15D50463C73DCE31FBEA5440AC33AF47E92D54D4188166D207E9E39577B8FE0F'
    $nodeExe = (Get-Command node.exe).Source
    $version = & $nodeExe --version
    $signature = Get-AuthenticodeSignature -LiteralPath $nodeExe
    if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch 'OpenJS Foundation') {
        throw 'Install a signed Node.js release from OpenJS Foundation.'
    }
    if ((& $nodeExe -p "process.arch==='x64' && parseInt(process.versions.node)>=22") -ne 'true') {
        throw 'Node.js 22+ x64 required.'
    }
    $license = "dist/Node-$version-LICENSE.txt"
    if (!(Test-Path -LiteralPath $license)) {
        Invoke-WebRequest -Uri "https://raw.githubusercontent.com/nodejs/node/$version/LICENSE" -OutFile $license -UseBasicParsing
    }
    if (!(Select-String -LiteralPath $license -SimpleMatch 'Node.js is licensed' -Quiet)) { throw 'Invalid Node.js license' }
    Copy-Item -LiteralPath $nodeExe -Destination 'dist/node.exe'
    Copy-Item -LiteralPath $license -Destination 'dist/Node-LICENSE.txt'

    # Use the same bookshelf mark as the Android launcher.
    Add-Type -AssemblyName System.Drawing
    $image = New-Object System.Drawing.Bitmap(128,128)
    $graphics = [Drawing.Graphics]::FromImage($image)
    $graphics.SmoothingMode = 'AntiAlias'
    $graphics.ScaleTransform(128/48,128/48)
    $graphics.Clear([Drawing.Color]::FromArgb(40,78,69))
    $brush = New-Object Drawing.SolidBrush([Drawing.Color]::FromArgb(243,231,199))
    $graphics.FillRectangle($brush,8,11,7,26)
    $graphics.FillRectangle($brush,18,16,6,21)
    $graphics.FillPolygon($brush,[Drawing.Point[]]@('25,12','31,10','39,35','33,37'))
    $icon = [Drawing.Icon]::FromHandle($image.GetHicon())
    $file = [IO.File]::Create((Join-Path $PSScriptRoot 'dist/library.ico'))
    try { $icon.Save($file) } finally { $file.Dispose(); $icon.Dispose(); $brush.Dispose(); $graphics.Dispose(); $image.Dispose() }

    node installer.mjs
    if ($LASTEXITCODE) { throw 'Installer manifest failed' }
    & "$wix/tools/candle.exe" -nologo -arch x64 -out dist/Library.wixobj dist/Library.wxs
    if ($LASTEXITCODE) { throw 'WiX compilation failed' }
    & "$wix/tools/light.exe" -nologo -out dist/LearningBase-1.7.1-x64.msi dist/Library.wixobj
    if ($LASTEXITCODE) { throw 'MSI packaging failed' }
    Get-FileHash -LiteralPath 'dist/LearningBase-1.7.1-x64.msi' | Format-List
} finally {
    Pop-Location
}
