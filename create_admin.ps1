$serviceKey = $env:SUPABASE_SERVICE_ROLE_KEY
$baseUrl = $env:EXPO_PUBLIC_SUPABASE_URL
if (-not $baseUrl) { $baseUrl = $env:SUPABASE_URL }
$adminEmail = if ($env:ADMIN_EMAIL) { $env:ADMIN_EMAIL } else { "admin@kindleah.org.za" }
$adminPassword = if ($env:ADMIN_PASSWORD) { $env:ADMIN_PASSWORD } else { "ChangeMeAdmin001!" }
$adminUsername = if ($env:ADMIN_USERNAME) { $env:ADMIN_USERNAME } else { "admin" }

if (-not $serviceKey -or -not $baseUrl) {
    Write-Host "Missing SUPABASE_SERVICE_ROLE_KEY and/or EXPO_PUBLIC_SUPABASE_URL."
    exit 1
}

$headers = @{
    "Authorization" = "Bearer $serviceKey"
    "apikey"        = $serviceKey
    "Content-Type"  = "application/json"
}

$userId = $null
$createBody = @{
    email         = $adminEmail
    password      = $adminPassword
    email_confirm = $true
    user_metadata = @{ full_name = "Admin"; username = $adminUsername; role = "admin" }
} | ConvertTo-Json -Depth 3

try {
    $createResponse = Invoke-RestMethod -Uri "$baseUrl/auth/v1/admin/users" -Method POST -Headers $headers -Body $createBody
    $userId = $createResponse.id
} catch {
    $errBody = $_.ErrorDetails.Message | ConvertFrom-Json -ErrorAction SilentlyContinue
    if ($errBody.msg -like "*already*" -or $errBody.code -eq "email_exists") {
        $listResponse = Invoke-RestMethod -Uri "$baseUrl/auth/v1/admin/users?page=1&per_page=1000" -Method GET -Headers $headers
        $userId = ($listResponse.users | Where-Object { $_.email -eq $adminEmail } | Select-Object -First 1).id
        if (-not $userId) { Write-Host "Admin user not found."; exit 1 }
        $updateBody = @{ password = $adminPassword } | ConvertTo-Json
        Invoke-RestMethod -Uri "$baseUrl/auth/v1/admin/users/$userId" -Method PUT -Headers $headers -Body $updateBody | Out-Null
    } else {
        Write-Host "Error creating Admin: $($_.ErrorDetails.Message)"
        exit 1
    }
}

$profileBody = @{
    id        = $userId
    role      = "admin"
    username  = $adminUsername
    full_name = "Admin"
    email     = $adminEmail
} | ConvertTo-Json

$profileHeaders = $headers + @{ "Prefer" = "resolution=merge-duplicates,return=representation" }
Invoke-RestMethod -Uri "$baseUrl/rest/v1/profiles" -Method POST -Headers $profileHeaders -Body $profileBody | Out-Null

Write-Host "Admin account ready:"
Write-Host "  Email   : $adminEmail"
Write-Host "  Username: $adminUsername"
Write-Host "  Role    : admin"
Write-Host "  User ID : $userId"
