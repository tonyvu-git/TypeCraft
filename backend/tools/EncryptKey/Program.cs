// Quick script to encrypt an OpenAI API key using the same ApiKeyProtector logic
using System.Security.Cryptography;
using System.Text;

string passphrase = "TypeCraft!Demo@2026#SecretKeyForAES256";
// Pass the API key as a command-line argument: dotnet run -- sk-your-key-here
// Or set OPENAI_API_KEY environment variable
string apiKey = args.Length > 0 ? args[0]
    : Environment.GetEnvironmentVariable("OPENAI_API_KEY")
      ?? throw new InvalidOperationException("No API key provided. Pass as arg or set OPENAI_API_KEY env var.");

// Derive key
var salt = Encoding.UTF8.GetBytes("TypeCraft.AES256.Salt.2026");
var key = Rfc2898DeriveBytes.Pbkdf2(
    Encoding.UTF8.GetBytes(passphrase), salt, 100_000, HashAlgorithmName.SHA256, 32);

// Encrypt
using var aes = Aes.Create();
aes.KeySize = 256;
aes.Key = key;
aes.GenerateIV();

using var encryptor = aes.CreateEncryptor();
var plainBytes = Encoding.UTF8.GetBytes(apiKey);
var cipherBytes = encryptor.TransformFinalBlock(plainBytes, 0, plainBytes.Length);

var result = new byte[aes.IV.Length + cipherBytes.Length];
Buffer.BlockCopy(aes.IV, 0, result, 0, aes.IV.Length);
Buffer.BlockCopy(cipherBytes, 0, result, aes.IV.Length, cipherBytes.Length);

var encrypted = Convert.ToBase64String(result);

Console.WriteLine("=== ENCRYPTED API KEY ===");
Console.WriteLine(encrypted);
Console.WriteLine();

// Verify decryption
var fullCipher = Convert.FromBase64String(encrypted);
using var aes2 = Aes.Create();
aes2.KeySize = 256;
aes2.Key = key;
var iv = new byte[16];
var cipher2 = new byte[fullCipher.Length - 16];
Buffer.BlockCopy(fullCipher, 0, iv, 0, 16);
Buffer.BlockCopy(fullCipher, 16, cipher2, 0, cipher2.Length);
aes2.IV = iv;
using var decryptor = aes2.CreateDecryptor();
var decrypted = Encoding.UTF8.GetString(decryptor.TransformFinalBlock(cipher2, 0, cipher2.Length));

Console.WriteLine("=== VERIFY DECRYPTION ===");
Console.WriteLine(decrypted == apiKey ? "✅ OK - Decryption matches!" : "❌ FAIL");
