using System.Text.Json.Serialization; 
using Microsoft.EntityFrameworkCore; 
using BackEndSite1.Context; 
using Npgsql.EntityFrameworkCore.PostgreSQL; 
using BackEndSite1.models; 
using Swashbuckle.AspNetCore; 
using BackEndSite1.Services;

var builder = WebApplication.CreateBuilder(args);

// Banco PostgreSQL
builder.Services.AddDbContext<OrganizadorContext>(options =>
    options.UseNpgsql(
        builder.Configuration.GetConnectionString("ConexaoPadrao")
    ));

// Controllers
builder.Services.AddControllers()
    .AddJsonOptions(options =>
        options.JsonSerializerOptions.Converters
        .Add(new JsonStringEnumConverter()));

// CORS
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyMethod()
              .AllowAnyHeader();
    });
});

// Swagger
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// Cloudinary
builder.Services.AddScoped<CloudinaryService>();

var app = builder.Build();

// Swagger
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// Middleware
app.UseHttpsRedirection();

app.UseCors("AllowAll");

app.UseAuthorization();

app.MapControllers();

using (var scope = app.Services.CreateScope())
{
    var context = scope.ServiceProvider.GetRequiredService<OrganizadorContext>();
    context.Database.ExecuteSqlRaw("ALTER TABLE \"HistoricoVendas\" ADD COLUMN IF NOT EXISTS \"ClienteId\" integer NOT NULL DEFAULT 0;");
}

app.Run();
