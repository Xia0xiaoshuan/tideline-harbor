param([int]$Port=8876)
Set-Location $PSScriptRoot
$ErrorActionPreference='Stop'
javac -encoding UTF-8 -cp "lib/*" Harbor.java
if ($LASTEXITCODE) {exit $LASTEXITCODE}
$game=Get-ChildItem .. -Filter '*V4*.html' | Select-Object -First 1
java -cp ".;lib/*" Harbor $game.FullName $Port
