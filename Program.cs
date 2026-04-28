using System.Text.Json;
using System.Text.Json.Serialization; 
using Microsoft.EntityFrameworkCore; 
using BackEndSite1.Context; 
using Npgsql.EntityFrameworkCore.PostgreSQL; 
using BackEndSite1.models; 
using Swashbuckle.AspNetCore; 
using BackEndSite1.Services;
using System.Text.RegularExpressions;

var builder = WebApplication.CreateBuilder(args);

// Banco PostgreSQL
builder.Services.AddDbContext<OrganizadorContext>(options =>
    options.UseNpgsql(
        builder.Configuration.GetConnectionString("ConexaoPadrao")
    ));

// Controllers
builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
        options.JsonSerializerOptions.Converters
        .Add(new JsonStringEnumConverter());
    });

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
    context.Database.ExecuteSqlRaw("ALTER TABLE \"estabelecimentos\" ADD COLUMN IF NOT EXISTS \"Slug\" text NOT NULL DEFAULT '';");
    context.Database.ExecuteSqlRaw("ALTER TABLE \"estabelecimentos\" ADD COLUMN IF NOT EXISTS \"CorTema\" text NOT NULL DEFAULT '#7bdff2';");
    context.Database.ExecuteSqlRaw("ALTER TABLE \"estabelecimentos\" ADD COLUMN IF NOT EXISTS \"TaxaEntrega\" numeric NOT NULL DEFAULT 0;");
    context.Database.ExecuteSqlRaw("ALTER TABLE \"estabelecimentos\" ADD COLUMN IF NOT EXISTS \"HorarioInicio\" text NULL;");
    context.Database.ExecuteSqlRaw("ALTER TABLE \"estabelecimentos\" ADD COLUMN IF NOT EXISTS \"HorarioFim\" text NULL;");
    context.Database.ExecuteSqlRaw("ALTER TABLE \"estabelecimentos\" ADD COLUMN IF NOT EXISTS \"ConfiguracaoJson\" text NULL;");
    context.Database.ExecuteSqlRaw("ALTER TABLE \"estabelecimentos\" ADD COLUMN IF NOT EXISTS \"TipoAcessoPermitido\" integer NOT NULL DEFAULT 2;");
    context.Database.ExecuteSqlRaw("ALTER TABLE \"estabelecimentos\" ADD COLUMN IF NOT EXISTS \"TemDelivery\" boolean NOT NULL DEFAULT true;");
    context.Database.ExecuteSqlRaw("ALTER TABLE \"estabelecimentos\" ADD COLUMN IF NOT EXISTS \"TemDashboard\" boolean NOT NULL DEFAULT true;");
    context.Database.ExecuteSqlRaw("ALTER TABLE \"estabelecimentos\" ADD COLUMN IF NOT EXISTS \"TemCliente\" boolean NOT NULL DEFAULT true;");
    context.Database.ExecuteSqlRaw("ALTER TABLE \"estabelecimentos\" ADD COLUMN IF NOT EXISTS \"TemPagamentoAutomatico\" boolean NOT NULL DEFAULT false;");
    context.Database.ExecuteSqlRaw("ALTER TABLE \"estabelecimentos\" ADD COLUMN IF NOT EXISTS \"StatusLoja\" integer NOT NULL DEFAULT 0;");
    context.Database.ExecuteSqlRaw("ALTER TABLE \"estabelecimentos\" ADD COLUMN IF NOT EXISTS \"SenhaHash\" text NOT NULL DEFAULT '';");
    context.Database.ExecuteSqlRaw(@"
        DO $$
        DECLARE fk_record record;
        BEGIN
            IF EXISTS (
                SELECT 1
                FROM information_schema.columns
                WHERE table_schema = 'public'
                  AND table_name = 'PRODUTOS'
                  AND column_name = 'CategoriaId'
            ) THEN
                ALTER TABLE ""PRODUTOS"" ALTER COLUMN ""CategoriaId"" DROP NOT NULL;

                FOR fk_record IN
                    SELECT con.conname
                    FROM pg_constraint con
                    INNER JOIN pg_class rel ON rel.oid = con.conrelid
                    INNER JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
                    WHERE nsp.nspname = 'public'
                      AND rel.relname = 'PRODUTOS'
                      AND con.contype = 'f'
                      AND pg_get_constraintdef(con.oid) ILIKE '%(""CategoriaId"")%'
                LOOP
                    EXECUTE format('ALTER TABLE ""PRODUTOS"" DROP CONSTRAINT IF EXISTS %I', fk_record.conname);
                END LOOP;
            END IF;
        END $$;
    ");

    context.Database.ExecuteSqlRaw(@"
        CREATE TABLE IF NOT EXISTS ""CATEGORIAS"" (
            ""Id"" serial PRIMARY KEY,
            ""EstabelecimentoId"" integer NOT NULL,
            ""Nome"" text NOT NULL,
            ""ImagemUrl"" text NULL
        );
    ");

    context.Database.ExecuteSqlRaw(@"
        CREATE TABLE IF NOT EXISTS ""TAMANHOS_PRODUTO"" (
            ""Id"" serial PRIMARY KEY,
            ""ProdutoId"" integer NOT NULL,
            ""Nome"" text NOT NULL,
            ""ConsumoQuantidade"" numeric NOT NULL DEFAULT 0,
            ""UnidadeMedida"" integer NOT NULL DEFAULT 0,
            ""PrecoDeVenda"" numeric NULL,
            CONSTRAINT ""FK_TAMANHOS_PRODUTO_PRODUTOS_ProdutoId"" FOREIGN KEY (""ProdutoId"") REFERENCES ""PRODUTOS""(""Id"") ON DELETE CASCADE
        );
    ");

    context.Database.ExecuteSqlRaw(@"
        CREATE TABLE IF NOT EXISTS ""NotasFiscaisManuais"" (
            ""Id"" serial PRIMARY KEY,
            ""EstabelecimentoId"" integer NOT NULL,
            ""PedidoId"" integer NOT NULL,
            ""PrecisaEmitirNota"" boolean NOT NULL DEFAULT false,
            ""Status"" integer NOT NULL DEFAULT 0,
            ""Numero"" text NULL,
            ""Serie"" text NULL,
            ""ChaveAcesso"" text NULL,
            ""PdfDanfePath"" text NULL,
            ""XmlPath"" text NULL,
            ""ObservacoesFiscais"" text NULL,
            ""CriadoEm"" timestamp with time zone NOT NULL DEFAULT NOW(),
            ""AtualizadoEm"" timestamp with time zone NOT NULL DEFAULT NOW(),
            ""EmitidaEm"" timestamp with time zone NULL,
            ""CanceladaEm"" timestamp with time zone NULL,
            CONSTRAINT ""FK_NotasFiscaisManuais_HistoricoVendas_PedidoId"" FOREIGN KEY (""PedidoId"") REFERENCES ""HistoricoVendas""(""Id"") ON DELETE CASCADE
        );
    ");

    context.Database.ExecuteSqlRaw(@"
        CREATE INDEX IF NOT EXISTS ""IX_NotasFiscaisManuais_EstabelecimentoId_PedidoId""
        ON ""NotasFiscaisManuais"" (""EstabelecimentoId"", ""PedidoId"");
    ");

    var storesWithoutSlug = context.estabelecimentos
        .Where(x => string.IsNullOrWhiteSpace(x.Slug))
        .ToList();

    var storesWithLegacySchedule = context.estabelecimentos
        .Where(x => (string.IsNullOrWhiteSpace(x.HorarioInicio) || string.IsNullOrWhiteSpace(x.HorarioFim))
            && !string.IsNullOrWhiteSpace(x.HorarioFuncionamento))
        .ToList();

    foreach (var store in storesWithoutSlug)
    {
        store.Slug = SlugHelper.Generate($"{store.Nome}-{store.Id}");
    }

    foreach (var store in storesWithLegacySchedule)
    {
        var parsed = TryParseSchedule(store.HorarioFuncionamento);
        if (parsed != null)
        {
            store.HorarioInicio = parsed.Value.inicio;
            store.HorarioFim = parsed.Value.fim;
        }
    }

    if (storesWithoutSlug.Count > 0 || storesWithLegacySchedule.Count > 0)
    {
        context.SaveChanges();
    }
}

app.Run();

static (string inicio, string fim)? TryParseSchedule(string? value)
{
    if (string.IsNullOrWhiteSpace(value))
    {
        return null;
    }

    var match = Regex.Match(value, @"(?<inicio>\d{1,2}:\d{2}).*?(às|as|até|-)\s*(?<fim>\d{1,2}:\d{2})", RegexOptions.IgnoreCase);
    if (!match.Success)
    {
        return null;
    }

    var inicio = match.Groups["inicio"].Value;
    var fim = match.Groups["fim"].Value;
    return string.IsNullOrWhiteSpace(inicio) || string.IsNullOrWhiteSpace(fim)
        ? null
        : (inicio, fim);
}
