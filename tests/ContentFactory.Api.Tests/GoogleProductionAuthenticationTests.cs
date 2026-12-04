using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using ContentFactory.Api.Modules.Identity;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;

namespace ContentFactory.Api.Tests;

public sealed class GoogleAuthTestFactory : WebApplicationFactory<Program>
{
    public string DatabaseName { get; } = $"GoogleAuthTests-{Guid.NewGuid():N}";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");
        builder.ConfigureAppConfiguration((_, configuration) => configuration.AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["AUTH_MODE"] = "google",
            ["GOOGLE_OAUTH_CLIENT_ID"] = "test-web-client",
            ["USE_IN_MEMORY_DB"] = "true",
            ["IN_MEMORY_DB_NAME"] = DatabaseName,
            ["ConnectionStrings:DefaultConnection"] = null,
            ["DATABASE_URL"] = null,
            ["POSTGRES_HOST"] = null,
            ["POSTGRES_DATABASE"] = null,
            ["POSTGRES_USER"] = null,
            ["AI_DEFAULT_PROVIDER"] = "Mock"
        }));
        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<IGoogleIdTokenValidator>();
            services.AddSingleton<IGoogleIdTokenValidator, TestGoogleIdTokenValidator>();
        });
    }
}

[CollectionDefinition("Google auth environment", DisableParallelization = true)]
public sealed class GoogleAuthEnvironmentCollection { }

public sealed class TestGoogleIdTokenValidator : IGoogleIdTokenValidator
{
    public Task<VerifiedGoogleIdentity?> ValidateAsync(string token, CancellationToken cancellationToken = default)
    {
        VerifiedGoogleIdentity? identity = token switch
        {
            "valid-owner-token" => new("silverio.bernal@gmail.com", true),
            "valid-uninvited-token" => new("uninvited@example.com", true),
            _ => null
        };
        return Task.FromResult(identity);
    }
}

[Collection("Google auth environment")]
public sealed class GoogleProductionAuthenticationTests : IClassFixture<GoogleAuthTestFactory>
{
    private readonly HttpClient client;

    public GoogleProductionAuthenticationTests(GoogleAuthTestFactory factory)
    {
        var names = new[] { "AUTH_MODE", "GOOGLE_OAUTH_CLIENT_ID", "USE_IN_MEMORY_DB", "IN_MEMORY_DB_NAME" };
        var previous = names.ToDictionary(name => name, Environment.GetEnvironmentVariable);
        try
        {
            Environment.SetEnvironmentVariable("AUTH_MODE", "google");
            Environment.SetEnvironmentVariable("GOOGLE_OAUTH_CLIENT_ID", "test-web-client");
            Environment.SetEnvironmentVariable("USE_IN_MEMORY_DB", "true");
            Environment.SetEnvironmentVariable("IN_MEMORY_DB_NAME", factory.DatabaseName);
            client = factory.CreateClient();
        }
        finally
        {
            foreach (var (name, value) in previous) Environment.SetEnvironmentVariable(name, value);
        }
    }

    [Fact]
    public async Task AuthConfiguration_IsPublicAndReturnsOnlyWebClientId()
    {
        var response = await client.GetAsync("/api/identity/auth-config");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var config = await response.Content.ReadFromJsonAsync<GoogleAuthConfigurationDto>();
        Assert.NotNull(config);
        Assert.True(config.RequiresGoogleSignIn);
        Assert.Equal("test-web-client", config.GoogleClientId);
    }

    [Fact]
    public async Task ChannelManagement_RejectsRequestsWithoutBearerToken()
    {
        var response = await client.GetAsync("/api/channels");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task ChannelCreation_AllowsVerifiedOwnerAndRejectsUninvitedIdentity()
    {
        var payload = new { name = "Authenticated test channel", slug = $"auth-test-{Guid.NewGuid():N}", language = "es", niche = "testing", status = "pilot" };

        using var deniedRequest = new HttpRequestMessage(HttpMethod.Post, "/api/channels")
        {
            Content = JsonContent.Create(payload)
        };
        deniedRequest.Headers.Authorization = new AuthenticationHeaderValue("Bearer", "valid-uninvited-token");
        var deniedResponse = await client.SendAsync(deniedRequest);
        Assert.Equal(HttpStatusCode.Unauthorized, deniedResponse.StatusCode);

        using var allowedRequest = new HttpRequestMessage(HttpMethod.Post, "/api/channels")
        {
            Content = JsonContent.Create(payload)
        };
        allowedRequest.Headers.Authorization = new AuthenticationHeaderValue("Bearer", "valid-owner-token");
        var allowedResponse = await client.SendAsync(allowedRequest);
        Assert.Equal(HttpStatusCode.Created, allowedResponse.StatusCode);
    }

    [Fact]
    public async Task ChannelCreation_RejectsInvalidGoogleToken()
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, "/api/channels")
        {
            Content = JsonContent.Create(new { name = "Invalid token", slug = "invalid-token", language = "es", niche = "testing", status = "pilot" })
        };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", "not-a-google-token");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }
}

public sealed class GoogleIdTokenValidatorTests
{
    [Fact]
    public async Task MissingClientId_FailsClosed()
    {
        var validator = new GoogleIdTokenValidator(new StaticOptionsMonitor<GoogleAuthOptions>(new GoogleAuthOptions { ClientId = null }));

        Assert.Null(await validator.ValidateAsync("not-a-token"));
    }

    [Fact]
    public async Task MalformedToken_FailsClosed()
    {
        var validator = new GoogleIdTokenValidator(new StaticOptionsMonitor<GoogleAuthOptions>(new GoogleAuthOptions { ClientId = "configured-web-client" }));

        Assert.Null(await validator.ValidateAsync("not-a-token"));
    }

    private sealed class StaticOptionsMonitor<T>(T value) : IOptionsMonitor<T> where T : class
    {
        public T CurrentValue => value;
        public T Get(string? name) => value;
        public IDisposable? OnChange(Action<T, string?> listener) => null;
    }
}
