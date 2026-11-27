$ErrorActionPreference='Stop'
$dir=Join-Path $PSScriptRoot lib
New-Item -ItemType Directory -Force $dir | Out-Null
foreach ($item in @(
    @('gson.jar','com/google/code/gson/gson/2.13.2/gson-2.13.2.jar','DD0CE1B55A3ED2080CB70F9C655850CDA86C206862310009DCB5E5C95265A5E0'),
    @('h2.jar','com/h2database/h2/2.3.232/h2-2.3.232.jar','8DAE62D22DB8982C3DCB3826EDB9C727C5D302063A67EEF7D63D82DE401F07D3')
)){
    $file=Join-Path $dir $item[0]
    if ((Test-Path $file) -and (Get-FileHash $file).Hash -eq $item[2]) {continue}
    $temp=New-TemporaryFile
    try {
        Invoke-WebRequest ('https://repo.maven.apache.org/maven2/'+$item[1]) -OutFile $temp.FullName
        if ((Get-FileHash $temp.FullName).Hash -ne $item[2]) {throw 'Dependency SHA256 mismatch'}
        Copy-Item -LiteralPath $temp.FullName -Destination $file
    } finally {Remove-Item -LiteralPath $temp.FullName}
}
