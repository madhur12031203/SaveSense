$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
$request = [Console]::In.ReadToEnd() | ConvertFrom-Json
$appId = 'SaveSense.Desktop'

$null = [Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType=WindowsRuntime]
$null = [Windows.UI.Notifications.ToastNotification, Windows.UI.Notifications, ContentType=WindowsRuntime]
$null = [Windows.UI.Notifications.NotificationSetting, Windows.UI.Notifications, ContentType=WindowsRuntime]
$null = [Windows.UI.Notifications.ToastNotificationHistory, Windows.UI.Notifications, ContentType=WindowsRuntime]
$null = [Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom, ContentType=WindowsRuntime]
$notifier = [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($appId)
if ($null -ne $notifier.Setting -and $notifier.Setting -ne [Windows.UI.Notifications.NotificationSetting]::Enabled) {
    throw "Windows notifications are unavailable ($($notifier.Setting))."
}

$title = 'SaveSense reminder due'
$body = if ($request.count -gt 1) {
    "$($request.count) approved reminders are due. Open SaveSense to review them."
} else {
    'An approved reminder is due. Open SaveSense to review it.'
}
$document = New-Object Windows.Data.Xml.Dom.XmlDocument
$document.LoadXml('<toast activationType="protocol"><visual><binding template="ToastGeneric"><text/><text/></binding></visual></toast>')
$document.DocumentElement.SetAttribute('launch', "http://127.0.0.1:$($request.port)/?view=reminders")
$nodes = $document.GetElementsByTagName('text')
$nodes.Item(0).InnerText = $title
$nodes.Item(1).InnerText = $body
$toast = New-Object Windows.UI.Notifications.ToastNotification($document)
$toast.Tag = $request.tag
$toast.Group = 'reminders'
$toast.ExpirationTime = [DateTimeOffset]::Now.AddDays(1)
if ($request.check) { $toast.SuppressPopup = $true }
$notifier.Show($toast)

if ($request.check) {
    $history = [Windows.UI.Notifications.ToastNotificationManager]::History
    $found = $false
    for ($i = 0; $i -lt 10 -and -not $found; $i++) {
        $found = [bool]($history.GetHistory($appId) | Where-Object { $_.Tag -eq $request.tag -and $_.Group -eq 'reminders' })
        if (-not $found) { Start-Sleep -Milliseconds 200 }
    }
    if (-not $found) { throw 'Windows did not return the test alert in notification history.' }
    $history.Remove($request.tag, 'reminders', $appId)
    'Notification reached Windows notification history.'
}
