using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using TypeCraft.Application.DTOs;
using TypeCraft.Application.Interfaces;
using TypeCraft.Domain.Entities;
using TypeCraft.Infrastructure.Data;

namespace TypeCraft.Infrastructure.Services;

public class AuthService : IAuthService
{
    private readonly AppDbContext _db;
    private readonly IConfiguration _config;

    public AuthService(AppDbContext db, IConfiguration config)
    {
        _db = db;
        _config = config;
    }

    public async Task<AuthResponse> RegisterAsync(RegisterRequest request)
    {
        if (await _db.Users.AnyAsync(u => u.Username == request.Username))
            throw new InvalidOperationException("Username already exists");

        var user = new User
        {
            Username = request.Username,
            PasswordHash = HashPassword(request.Password),
            DisplayName = request.DisplayName,
        };
        _db.Users.Add(user);
        
        // Give starter items
        _db.UserInventories.AddRange(
            new UserInventory { UserId = user.UserId, ItemId = "I_WOOD", Quantity = 20 },
            new UserInventory { UserId = user.UserId, ItemId = "I_STONE", Quantity = 10 },
            new UserInventory { UserId = user.UserId, ItemId = "I_WOODEN_PICKAXE", Quantity = 1, Durability = 50 },
            new UserInventory { UserId = user.UserId, ItemId = "I_POTION_XP_30", Quantity = 1 },
            new UserInventory { UserId = user.UserId, ItemId = "I_POTION_XP_50", Quantity = 1 },
            new UserInventory { UserId = user.UserId, ItemId = "I_POTION_XP_80", Quantity = 1 }  ,
            new UserInventory { UserId = user.UserId, ItemId = "I_SKIN_STEVE", Quantity = 1 }
        );

        await _db.SaveChangesAsync();

        var token = GenerateJwt(user);
        return new AuthResponse(token, ToDto(user));
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Username == request.Username);
        if (user == null || user.IsDeleted || !VerifyPassword(request.Password, user.PasswordHash))
            throw new UnauthorizedAccessException("Invalid credentials");

        var token = GenerateJwt(user);
        return new AuthResponse(token, ToDto(user));
    }

    private string GenerateJwt(User user)
    {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(
            _config["Jwt:Key"] ?? "TypeCraftSuperSecretKeyAtLeast32Chars!"));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.UserId.ToString()),
            new Claim(ClaimTypes.Name, user.Username),
            new Claim(ClaimTypes.Role, user.Role.ToString()),
            new Claim("tenantId", user.TenantId?.ToString() ?? ""),
        };

        var token = new JwtSecurityToken(
            issuer: _config["Jwt:Issuer"] ?? "TypeCraft",
            audience: _config["Jwt:Audience"] ?? "TypeCraft",
            claims: claims,
            expires: DateTime.UtcNow.AddHours(8),
            signingCredentials: creds
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    private static string HashPassword(string password)
    {
        var salt = RandomNumberGenerator.GetBytes(16);
        var hash = Rfc2898DeriveBytes.Pbkdf2(password, salt, 100_000, HashAlgorithmName.SHA256, 32);
        return Convert.ToBase64String(salt) + ":" + Convert.ToBase64String(hash);
    }

    private static bool VerifyPassword(string password, string storedHash)
    {
        var parts = storedHash.Split(':');
        if (parts.Length != 2) return false;
        var salt = Convert.FromBase64String(parts[0]);
        var hash = Convert.FromBase64String(parts[1]);
        var computed = Rfc2898DeriveBytes.Pbkdf2(password, salt, 100_000, HashAlgorithmName.SHA256, 32);
        return CryptographicOperations.FixedTimeEquals(hash, computed);
    }

    private static UserDto ToDto(User u) => new(u.UserId, u.Username, u.DisplayName, u.Role, u.TotalXP, u.CurrentLevel, u.StreakDays, u.GoldBalance, u.ActiveSkinId, u.ActivePickaxeId, u.ActiveSwordId, u.ActiveXpBoostMultiplier, u.XpBoostEndTime);
}
