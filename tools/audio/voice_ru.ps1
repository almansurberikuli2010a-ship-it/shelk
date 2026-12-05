# Placeholder Russian narration for Drosselmeier (prologue pages 1-4) with Windows OneCore voice "Pavel".
# Output: WAV files in the folder given as the first argument. Replace with a human recording before release.
param([string]$OutDir = ".")

Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime]

$asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
} | Select-Object -First 1
function Await($op, [Type]$type) {
    $t = $asTask.MakeGenericMethod($type).Invoke($null, @($op)); $t.Wait(-1) | Out-Null; $t.Result
}

$synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$voice = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.DisplayName -like '*Pavel*' } | Select-Object -First 1
if (-not $voice) { throw "Russian voice Pavel not found" }
$synth.Voice = $voice

$lines = [ordered]@{
    'voice_prologue_1' = 'В одном немецком городе, в канун Рождества…'
    'voice_prologue_2' = '…под полом живёт народ, который не прощает обид.'
    'voice_prologue_3' = 'А эту историю я расскажу вам позже.'
    'voice_prologue_4' = 'Всё началось в этом доме.'
}

foreach ($name in $lines.Keys) {
    $text = $lines[$name]
    $ssml = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='ru-RU'><prosody rate='-12%' pitch='-8%'>$text</prosody></speak>"
    $stream = Await ($synth.SynthesizeSsmlToStreamAsync($ssml)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
    $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
    $size = [uint32]$stream.Size
    $null = Await ($reader.LoadAsync($size)) ([uint32])
    $bytes = New-Object byte[] $size
    $reader.ReadBytes($bytes)
    [System.IO.File]::WriteAllBytes((Join-Path $OutDir "$name.wav"), $bytes)
    Write-Output "$name $size bytes"
}
