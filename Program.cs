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
if (app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}

app.UseDefaultFiles();
app.UseStaticFiles();

app.UseCors("AllowAll");

app.UseAuthorization();

app.MapControllers();

app.MapFallbackToFile("index.html");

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
    context.Database.ExecuteSqlRaw("ALTER TABLE \"estabelecimentos\" ADD COLUMN IF NOT EXISTS \"Documento\" text NULL;");
    context.Database.ExecuteSqlRaw("ALTER TABLE \"estabelecimentos\" ADD COLUMN IF NOT EXISTS \"LogoUrl\" text NULL;");
    context.Database.ExecuteSqlRaw("ALTER TABLE \"estabelecimentos\" ADD COLUMN IF NOT EXISTS \"BannerUrl\" text NULL;");
    context.Database.ExecuteSqlRaw("ALTER TABLE \"Cliente\" ADD COLUMN IF NOT EXISTS \"Email\" text NULL;");
    context.Database.ExecuteSqlRaw("ALTER TABLE \"Cliente\" ADD COLUMN IF NOT EXISTS \"SenhaHash\" text NOT NULL DEFAULT '';");
    context.Database.ExecuteSqlRaw("ALTER TABLE \"Cliente\" ADD COLUMN IF NOT EXISTS \"ClienteToken\" text NOT NULL DEFAULT '';");
    context.Database.ExecuteSqlRaw("ALTER TABLE \"Cliente\" ADD COLUMN IF NOT EXISTS \"Anonimo\" boolean NOT NULL DEFAULT false;");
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
            ""ArquivoNotaPath"" text NULL,
            ""Descricao"" text NULL,
            ""ClienteNome"" text NULL,
            ""ClienteDocumento"" text NULL,
            ""ClienteCpf"" text NULL,
            ""ClienteCnpj"" text NULL,
            ""CriadoEm"" timestamp with time zone NOT NULL DEFAULT NOW(),
            ""AtualizadoEm"" timestamp with time zone NOT NULL DEFAULT NOW(),
            ""EmitidaEm"" timestamp with time zone NULL,
            ""CanceladaEm"" timestamp with time zone NULL
        );
    ");

    context.Database.ExecuteSqlRaw("ALTER TABLE \"NotasFiscaisManuais\" ADD COLUMN IF NOT EXISTS \"ArquivoNotaPath\" text NULL;");
    context.Database.ExecuteSqlRaw("ALTER TABLE \"NotasFiscaisManuais\" ADD COLUMN IF NOT EXISTS \"Descricao\" text NULL;");
    context.Database.ExecuteSqlRaw("ALTER TABLE \"NotasFiscaisManuais\" ADD COLUMN IF NOT EXISTS \"ClienteNome\" text NULL;");
    context.Database.ExecuteSqlRaw("ALTER TABLE \"NotasFiscaisManuais\" ADD COLUMN IF NOT EXISTS \"ClienteDocumento\" text NULL;");
    context.Database.ExecuteSqlRaw("ALTER TABLE \"NotasFiscaisManuais\" ADD COLUMN IF NOT EXISTS \"ClienteCpf\" text NULL;");
    context.Database.ExecuteSqlRaw("ALTER TABLE \"NotasFiscaisManuais\" ADD COLUMN IF NOT EXISTS \"ClienteCnpj\" text NULL;");
    context.Database.ExecuteSqlRaw("ALTER TABLE \"NotasFiscaisManuais\" DROP CONSTRAINT IF EXISTS \"FK_NotasFiscaisManuais_HistoricoVendas_PedidoId\";");

    context.Database.ExecuteSqlRaw(@"
        CREATE INDEX IF NOT EXISTS ""IX_NotasFiscaisManuais_EstabelecimentoId_PedidoId""
        ON ""NotasFiscaisManuais"" (""EstabelecimentoId"", ""PedidoId"");
    ");

    context.Database.ExecuteSqlRaw(@"
        CREATE TABLE IF NOT EXISTS ""Pedidos"" (
            ""Id"" serial PRIMARY KEY,
            ""EstabelecimentoId"" integer NOT NULL,
            ""Numero"" text NOT NULL,
            ""ClienteNome"" text NOT NULL DEFAULT '',
            ""ClienteToken"" text NOT NULL DEFAULT '',
            ""ClienteTelefone"" text NOT NULL DEFAULT '',
            ""ClienteEmail"" text NOT NULL DEFAULT '',
            ""TipoEntrega"" text NOT NULL DEFAULT 'Retirada',
            ""EnderecoEntrega"" text NULL,
            ""Observacoes"" text NULL,
            ""Subtotal"" numeric(10,2) NOT NULL DEFAULT 0,
            ""TaxaEntrega"" numeric(10,2) NOT NULL DEFAULT 0,
            ""Total"" numeric(10,2) NOT NULL DEFAULT 0,
            ""EstimadoEmMinutos"" integer NOT NULL DEFAULT 0,
            ""Status"" integer NOT NULL DEFAULT 0,
            ""MotivoRecusa"" text NULL,
            ""CriadoEm"" timestamp with time zone NOT NULL DEFAULT NOW(),
            ""AtualizadoEm"" timestamp with time zone NOT NULL DEFAULT NOW()
        );
    ");

    context.Database.ExecuteSqlRaw("ALTER TABLE \"Pedidos\" ADD COLUMN IF NOT EXISTS \"ClienteToken\" text NOT NULL DEFAULT '';");

    context.Database.ExecuteSqlRaw(@"
        CREATE TABLE IF NOT EXISTS ""PedidoItens"" (
            ""Id"" serial PRIMARY KEY,
            ""PedidoId"" integer NOT NULL,
            ""ProdutoId"" integer NOT NULL,
            ""TamanhoId"" integer NULL,
            ""ProdutoNome"" text NOT NULL DEFAULT '',
            ""TamanhoNome"" text NULL,
            ""Quantidade"" integer NOT NULL DEFAULT 1,
            ""PrecoUnitario"" numeric(10,2) NOT NULL DEFAULT 0,
            ""Subtotal"" numeric(10,2) NOT NULL DEFAULT 0,
            ""Observacoes"" text NULL,
            CONSTRAINT ""FK_PedidoItens_Pedidos_PedidoId"" FOREIGN KEY (""PedidoId"") REFERENCES ""Pedidos""(""Id"") ON DELETE CASCADE
        );
    ");

    context.Database.ExecuteSqlRaw(@"
        CREATE INDEX IF NOT EXISTS ""IX_Pedidos_EstabelecimentoId_CriadoEm""
        ON ""Pedidos"" (""EstabelecimentoId"", ""CriadoEm"");
    ");

    context.Database.ExecuteSqlRaw(@"
        DO $$
        BEGIN
            IF NOT EXISTS (
                SELECT 1 FROM pg_constraint WHERE conname = 'FK_NotasFiscaisManuais_Pedidos_PedidoId'
            ) THEN
                ALTER TABLE ""NotasFiscaisManuais""
                ADD CONSTRAINT ""FK_NotasFiscaisManuais_Pedidos_PedidoId""
                FOREIGN KEY (""PedidoId"") REFERENCES ""Pedidos""(""Id"") ON DELETE CASCADE NOT VALID;
            END IF;
        END $$;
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
