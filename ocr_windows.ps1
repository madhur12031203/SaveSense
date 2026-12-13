$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType=WindowsRuntime]
$null = [Windows.Media.Ocr.OcrResult, Windows.Foundation, ContentType=WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Foundation, ContentType=WindowsRuntime]
$null = [Windows.Graphics.Imaging.SoftwareBitmap, Windows.Foundation, ContentType=WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapTransform, Windows.Foundation, ContentType=WindowsRuntime]
$null = [Windows.Data.Pdf.PdfDocument, Windows.Data.Pdf, ContentType=WindowsRuntime]
$null = [Windows.Data.Pdf.PdfPageRenderOptions, Windows.Data.Pdf, ContentType=WindowsRuntime]
$null = [Windows.Storage.Streams.InMemoryRandomAccessStream, Windows.Storage.Streams, ContentType=WindowsRuntime]

$asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1
}
$operationTask = $asTask | Where-Object { $_.GetParameters()[0].ParameterType.Name -like 'IAsyncOperation?1' }
$actionTask = $asTask | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncAction' }

function Wait-Operation($operation, [Type]$resultType) {
    $task = $operationTask.MakeGenericMethod($resultType).Invoke($null, @($operation))
    return $task.GetAwaiter().GetResult()
}

function Read-ImageText($inputStream) {
    $decoder = Wait-Operation ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($inputStream)) ([Windows.Graphics.Imaging.BitmapDecoder])
    $transform = New-Object Windows.Graphics.Imaging.BitmapTransform
    $maxSide = [Math]::Min(4500, [Windows.Media.Ocr.OcrEngine]::MaxImageDimension)
    $scale = [Math]::Min(1.0, $maxSide / [Math]::Max($decoder.PixelWidth, $decoder.PixelHeight))
    if ($scale -lt 1.0) {
        $transform.ScaledWidth = [uint32][Math]::Max(1, [Math]::Floor($decoder.PixelWidth * $scale))
        $transform.ScaledHeight = [uint32][Math]::Max(1, [Math]::Floor($decoder.PixelHeight * $scale))
    }
    $bitmap = Wait-Operation ($decoder.GetSoftwareBitmapAsync('Bgra8', 'Ignore', $transform, 'RespectExifOrientation', 'DoNotColorManage')) ([Windows.Graphics.Imaging.SoftwareBitmap])
    try {
        $recognized = Wait-Operation ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
        return ($recognized.Lines.Text -join [Environment]::NewLine)
    }
    finally { $bitmap.Dispose() }
}

$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
if ($null -eq $engine) {
    [Console]::WriteLine('{"error":"No OCR language is available in your Windows language settings."}')
    exit
}

$inputData = [Convert]::FromBase64String([Console]::In.ReadToEnd())
$memory = New-Object System.IO.MemoryStream(,$inputData)
$stream = [System.IO.WindowsRuntimeStreamExtensions]::AsRandomAccessStream($memory)
$pages = [System.Collections.Generic.List[object]]::new()
$total = 1
try {
    if ($env:SAVESENSE_OCR_MIME -eq 'application/pdf') {
        $pdf = Wait-Operation ([Windows.Data.Pdf.PdfDocument]::LoadFromStreamAsync($stream)) ([Windows.Data.Pdf.PdfDocument])
        $total = $pdf.PageCount
        for ($index = 0; $index -lt [Math]::Min($total, 25); $index++) {
            $page = $pdf.GetPage($index)
            $rendered = New-Object Windows.Storage.Streams.InMemoryRandomAccessStream
            try {
                $options = New-Object Windows.Data.Pdf.PdfPageRenderOptions
                $scale = 2200.0 / [Math]::Max($page.Size.Width, $page.Size.Height)
                $options.DestinationWidth = [uint32][Math]::Max(1, [Math]::Round($page.Size.Width * $scale))
                $options.DestinationHeight = [uint32][Math]::Max(1, [Math]::Round($page.Size.Height * $scale))
                $renderTask = $actionTask.Invoke($null, @($page.RenderToStreamAsync($rendered, $options)))
                $null = $renderTask.GetAwaiter().GetResult()
                $rendered.Seek(0)
                $pages.Add(@{number = $index + 1; text = (Read-ImageText $rendered)})
            }
            finally {
                $rendered.Dispose()
                $page.Dispose()
            }
        }
    }
    else {
        $pages.Add(@{number = 1; text = (Read-ImageText $stream)})
    }
    @{pages = $pages.ToArray(); total = $total} | ConvertTo-Json -Compress -Depth 4
}
finally {
    $stream.Dispose()
    $memory.Dispose()
}
