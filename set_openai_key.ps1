$ErrorActionPreference = 'Stop'

$projectPath = Join-Path $PSScriptRoot 'backend\src\TypeCraft.API\TypeCraft.API.csproj'
$secureKey = Read-Host 'Nhap OpenAI API key' -AsSecureString
$keyPointer = [IntPtr]::Zero
$plainKey = $null

try {
    $keyPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureKey)
    $plainKey = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($keyPointer)

    if ([string]::IsNullOrWhiteSpace($plainKey)) {
        throw 'API key khong duoc de trong.'
    }

    @{ 'OpenAI:ApiKey' = $plainKey } |
        ConvertTo-Json -Compress |
        dotnet user-secrets set --project $projectPath |
        Out-Null

    if ($LASTEXITCODE -ne 0) {
        throw "Khong the luu API key. dotnet user-secrets tra ve ma loi $LASTEXITCODE."
    }

    Write-Host 'Da luu OpenAI API key vao .NET User Secrets cua tai khoan Windows hien tai.'
}
finally {
    $plainKey = $null
    if ($keyPointer -ne [IntPtr]::Zero) {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($keyPointer)
    }
}
