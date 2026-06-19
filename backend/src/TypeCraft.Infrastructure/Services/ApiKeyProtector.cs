using System.Security.Cryptography;
using System.Text;

namespace TypeCraft.Infrastructure.Services;

/// <summary>
/// Encrypts/decrypts the OpenAI API key using AES-256-CBC.
/// The encryption key is derived from a machine-specific secret embedded at build time.
/// This prevents casual users from reading the API key from appsettings.json.
/// </summary>
public static class ApiKeyProtector
{
    // This passphrase is compiled into the binary — not visible in appsettings.json.
    // For a classroom demo this is sufficient; for production consider DPAPI or Azure Key Vault.
    private const string Passphrase = "TypeCraft!Demo@2026#SecretKeyForAES256";

    /// <summary>
    /// Encrypt a plaintext API key → Base64 ciphertext (IV prepended).
    /// </summary>
    public static string Encrypt(string plainText)
    {
        using var aes = Aes.Create();
        aes.KeySize = 256;
        var key = DeriveKey(Passphrase, aes.KeySize / 8);
        aes.Key = key;
        aes.GenerateIV();

        using var encryptor = aes.CreateEncryptor();
        var plainBytes = Encoding.UTF8.GetBytes(plainText);
        var cipherBytes = encryptor.TransformFinalBlock(plainBytes, 0, plainBytes.Length);

        // Prepend IV to cipher text
        var result = new byte[aes.IV.Length + cipherBytes.Length];
        Buffer.BlockCopy(aes.IV, 0, result, 0, aes.IV.Length);
        Buffer.BlockCopy(cipherBytes, 0, result, aes.IV.Length, cipherBytes.Length);

        return Convert.ToBase64String(result);
    }

    /// <summary>
    /// Decrypt a Base64 ciphertext → plaintext API key.
    /// </summary>
    public static string Decrypt(string cipherBase64)
    {
        var fullCipher = Convert.FromBase64String(cipherBase64);

        using var aes = Aes.Create();
        aes.KeySize = 256;
        var key = DeriveKey(Passphrase, aes.KeySize / 8);
        aes.Key = key;

        // Extract IV (first 16 bytes)
        var iv = new byte[aes.BlockSize / 8];
        var cipherBytes = new byte[fullCipher.Length - iv.Length];
        Buffer.BlockCopy(fullCipher, 0, iv, 0, iv.Length);
        Buffer.BlockCopy(fullCipher, iv.Length, cipherBytes, 0, cipherBytes.Length);
        aes.IV = iv;

        using var decryptor = aes.CreateDecryptor();
        var plainBytes = decryptor.TransformFinalBlock(cipherBytes, 0, cipherBytes.Length);
        return Encoding.UTF8.GetString(plainBytes);
    }

    /// <summary>
    /// Determines whether a value looks like an encrypted key (Base64, not starting with "sk-").
    /// </summary>
    public static bool IsEncrypted(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return false;
        if (value.StartsWith("sk-")) return false;
        if (value == "YOUR_API_KEY") return false;

        try
        {
            var bytes = Convert.FromBase64String(value);
            // AES block = 16 bytes IV + at least 16 bytes cipher
            return bytes.Length >= 32;
        }
        catch
        {
            return false;
        }
    }

    /// <summary>
    /// Reads the API key from config; if it's encrypted, decrypts it transparently.
    /// </summary>
    public static string? ResolveApiKey(string? rawValue)
    {
        if (string.IsNullOrWhiteSpace(rawValue) || rawValue == "YOUR_API_KEY")
            return rawValue;

        if (IsEncrypted(rawValue))
        {
            try
            {
                return Decrypt(rawValue);
            }
            catch
            {
                // If decryption fails, return as-is (possibly a plaintext key without "sk-" prefix)
                return rawValue;
            }
        }

        return rawValue; // plaintext key (dev mode)
    }

    private static byte[] DeriveKey(string passphrase, int keyBytes)
    {
        // Use a fixed salt derived from the app name to ensure deterministic key derivation
        var salt = Encoding.UTF8.GetBytes("TypeCraft.AES256.Salt.2026");
        return Rfc2898DeriveBytes.Pbkdf2(
            Encoding.UTF8.GetBytes(passphrase),
            salt,
            100_000,
            HashAlgorithmName.SHA256,
            keyBytes);
    }
}
