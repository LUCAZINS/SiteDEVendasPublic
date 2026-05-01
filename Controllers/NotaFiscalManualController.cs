using BackEndSite1.Context;
using BackEndSite1.Dtos;
using BackEndSite1.models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Net;
using System.Text;
using System.Text.Json;

namespace BackEndSite1.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class NotaFiscalManualController : ControllerBase
    {
        private readonly OrganizadorContext _context;
        private readonly IWebHostEnvironment _environment;

        public NotaFiscalManualController(OrganizadorContext context, IWebHostEnvironment environment)
        {
            _context = context;
            _environment = environment;
        }

        [HttpGet("pedidos")]
        public async Task<ActionResult<IEnumerable<PedidoFiscalResumoResponse>>> GetPedidosFiscais([FromQuery] int estabelecimentoId)
        {
            if (estabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            var notas = await _context.NotasFiscaisManuais
                .Where(n => n.EstabelecimentoId == estabelecimentoId)
                .OrderByDescending(n => n.AtualizadoEm)
                .ToListAsync();

            var pedidos = await _context.Pedidos
                .AsNoTracking()
                .Include(p => p.Itens)
                .Where(p => p.EstabelecimentoId == estabelecimentoId)
                .OrderByDescending(p => p.CriadoEm)
                .ToListAsync();

            return Ok(pedidos.Select(p => MapPedido(p, notas.FirstOrDefault(n => n.PedidoId == p.Id))));
        }

        [HttpGet("pendentes")]
        public async Task<ActionResult<IEnumerable<NotaFiscalManualResponse>>> GetPendentes([FromQuery] int estabelecimentoId)
        {
            if (estabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            var notas = await _context.NotasFiscaisManuais
                .Include(n => n.Pedido)
                .ThenInclude(p => p!.Itens)
                .Where(n => n.EstabelecimentoId == estabelecimentoId
                    && n.PrecisaEmitirNota
                    && n.Status == EnumStatusNotaFiscalManual.Pendente)
                .OrderByDescending(n => n.AtualizadoEm)
                .ToListAsync();

            return Ok(notas.Select(MapNota));
        }

        [HttpGet("historico")]
        public async Task<ActionResult<IEnumerable<NotaFiscalManualResponse>>> GetHistorico([FromQuery] int estabelecimentoId)
        {
            if (estabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            var notas = await _context.NotasFiscaisManuais
                .Include(n => n.Pedido)
                .ThenInclude(p => p!.Itens)
                .Where(n => n.EstabelecimentoId == estabelecimentoId)
                .OrderByDescending(n => n.AtualizadoEm)
                .ToListAsync();

            return Ok(notas.Select(MapNota));
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<NotaFiscalManualResponse>> GetNota(int id, [FromQuery] int estabelecimentoId)
        {
            if (estabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            var nota = await _context.NotasFiscaisManuais
                .Include(n => n.Pedido)
                .ThenInclude(p => p!.Itens)
                .FirstOrDefaultAsync(n => n.Id == id && n.EstabelecimentoId == estabelecimentoId);

            return nota == null ? NotFound("Nota fiscal manual nao encontrada.") : Ok(MapNota(nota));
        }

        [HttpGet("pedido/{pedidoId}/historico")]
        public async Task<ActionResult<IEnumerable<NotaFiscalManualResponse>>> GetHistoricoPorPedido(int pedidoId, [FromQuery] int estabelecimentoId)
        {
            if (estabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            var notas = await _context.NotasFiscaisManuais
                .Include(n => n.Pedido)
                .ThenInclude(p => p!.Itens)
                .Where(n => n.PedidoId == pedidoId && n.EstabelecimentoId == estabelecimentoId)
                .OrderByDescending(n => n.AtualizadoEm)
                .ToListAsync();

            return Ok(notas.Select(MapNota));
        }

        [HttpPost("pedido/{pedidoId}/marcar-necessaria")]
        public async Task<ActionResult<NotaFiscalManualResponse>> MarcarPedidoComNota(int pedidoId, [FromBody] MarcarNotaFiscalRequest request)
        {
            if (request == null || request.EstabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            var pedido = await _context.Pedidos
                .Include(p => p.Itens)
                .FirstOrDefaultAsync(h => h.Id == pedidoId && h.EstabelecimentoId == request.EstabelecimentoId);

            if (pedido == null)
            {
                return NotFound("Pedido nao encontrado.");
            }

            var nota = await _context.NotasFiscaisManuais
                .FirstOrDefaultAsync(n => n.PedidoId == pedidoId && n.EstabelecimentoId == request.EstabelecimentoId);

            nota ??= new NotaFiscalManual
            {
                EstabelecimentoId = request.EstabelecimentoId,
                PedidoId = pedidoId
            };

            nota.PrecisaEmitirNota = request.PrecisaEmitirNota;
            nota.Status = request.PrecisaEmitirNota
                ? EnumStatusNotaFiscalManual.Pendente
                : EnumStatusNotaFiscalManual.NaoSolicitada;
            nota.ClienteNome ??= pedido.ClienteNome;
            nota.Descricao ??= GerarDescricaoPedido(pedido);
            nota.AtualizadoEm = DateTime.UtcNow;

            if (nota.Id == 0)
            {
                _context.NotasFiscaisManuais.Add(nota);
            }

            await _context.SaveChangesAsync();

            nota.Pedido = pedido;
            return Ok(MapNota(nota));
        }

        [HttpPost("pedido/{pedidoId}")]
        public async Task<ActionResult<NotaFiscalManualResponse>> CriarNota(int pedidoId, [FromForm] AtualizarNotaFiscalManualRequest request)
        {
            if (request == null || request.EstabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            var pedido = await _context.Pedidos
                .Include(p => p.Itens)
                .FirstOrDefaultAsync(h => h.Id == pedidoId && h.EstabelecimentoId == request.EstabelecimentoId);

            if (pedido == null)
            {
                return NotFound("Pedido nao encontrado.");
            }

            var nota = await _context.NotasFiscaisManuais
                .FirstOrDefaultAsync(n => n.PedidoId == pedidoId && n.EstabelecimentoId == request.EstabelecimentoId);

            nota ??= new NotaFiscalManual
            {
                EstabelecimentoId = request.EstabelecimentoId,
                PedidoId = pedidoId
            };

            try
            {
                await AplicarAtualizacao(nota, request, pedido);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }
            if (nota.Id == 0)
            {
                _context.NotasFiscaisManuais.Add(nota);
            }

            await _context.SaveChangesAsync();

            nota.Pedido = pedido;
            return Ok(MapNota(nota));
        }

        [HttpPut("{id}")]
        public async Task<ActionResult<NotaFiscalManualResponse>> AtualizarNota(int id, [FromForm] AtualizarNotaFiscalManualRequest request)
        {
            if (request == null || request.EstabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            var nota = await _context.NotasFiscaisManuais
                .Include(n => n.Pedido)
                .ThenInclude(p => p!.Itens)
                .FirstOrDefaultAsync(n => n.Id == id && n.EstabelecimentoId == request.EstabelecimentoId);

            if (nota == null)
            {
                return NotFound("Nota fiscal manual nao encontrada.");
            }

            try
            {
                await AplicarAtualizacao(nota, request, nota.Pedido);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }
            await _context.SaveChangesAsync();

            return Ok(MapNota(nota));
        }

        [HttpGet("{id}/pdf")]
        public async Task<IActionResult> DownloadPdf(int id, [FromQuery] int estabelecimentoId)
        {
            return await DownloadArquivo(id, estabelecimentoId, "pdf");
        }

        [HttpGet("{id}/xml")]
        public async Task<IActionResult> DownloadXml(int id, [FromQuery] int estabelecimentoId)
        {
            return await DownloadArquivo(id, estabelecimentoId, "xml");
        }

        [HttpGet("{id}/arquivo")]
        public async Task<IActionResult> DownloadArquivoNota(int id, [FromQuery] int estabelecimentoId)
        {
            return await DownloadArquivo(id, estabelecimentoId, "nota");
        }

        private async Task AplicarAtualizacao(NotaFiscalManual nota, AtualizarNotaFiscalManualRequest request, Pedido? pedido)
        {
            nota.Status = request.Status;
            nota.PrecisaEmitirNota = request.Status != EnumStatusNotaFiscalManual.NaoSolicitada;
            nota.Numero = request.Numero;
            nota.Serie = request.Serie;
            nota.ChaveAcesso = request.ChaveAcesso;
            nota.Descricao = string.IsNullOrWhiteSpace(request.Descricao) ? GerarDescricaoPedido(pedido) : request.Descricao;
            nota.ClienteNome = string.IsNullOrWhiteSpace(request.ClienteNome) ? pedido?.ClienteNome : request.ClienteNome;
            nota.ClienteDocumento = request.ClienteDocumento;
            nota.ClienteCpf = request.ClienteCpf;
            nota.ClienteCnpj = request.ClienteCnpj;
            nota.ObservacoesFiscais = request.ObservacoesFiscais;
            nota.AtualizadoEm = DateTime.UtcNow;

            if (request.Status == EnumStatusNotaFiscalManual.EmitidaManualmente && nota.EmitidaEm == null)
            {
                nota.EmitidaEm = DateTime.UtcNow;
            }

            if (request.Status == EnumStatusNotaFiscalManual.Cancelada && nota.CanceladaEm == null)
            {
                nota.CanceladaEm = DateTime.UtcNow;
            }

            if (request.PdfDanfe != null)
            {
                nota.PdfDanfePath = await SalvarArquivo(nota, request.PdfDanfe, ".pdf");
            }

            if (request.Xml != null)
            {
                nota.XmlPath = await SalvarArquivo(nota, request.Xml, ".xml");
            }

            nota.ArquivoNotaPath = await GerarArquivoNota(nota, pedido);
        }

        private async Task<string> SalvarArquivo(NotaFiscalManual nota, IFormFile arquivo, string extensaoEsperada)
        {
            var extensao = Path.GetExtension(arquivo.FileName).ToLowerInvariant();
            if (extensao != extensaoEsperada)
            {
                throw new ArgumentException($"Envie um arquivo {extensaoEsperada} valido.");
            }

            var pasta = Path.Combine(_environment.ContentRootPath, "uploads", "notas-fiscais", nota.EstabelecimentoId.ToString());
            Directory.CreateDirectory(pasta);

            var nomeArquivo = $"pedido-{nota.PedidoId}-{Guid.NewGuid():N}{extensao}";
            var caminho = Path.Combine(pasta, nomeArquivo);

            await using var stream = System.IO.File.Create(caminho);
            await arquivo.CopyToAsync(stream);

            return Path.Combine("uploads", "notas-fiscais", nota.EstabelecimentoId.ToString(), nomeArquivo);
        }

        private async Task<IActionResult> DownloadArquivo(int id, int estabelecimentoId, string tipo)
        {
            if (estabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            var nota = await _context.NotasFiscaisManuais
                .FirstOrDefaultAsync(n => n.Id == id && n.EstabelecimentoId == estabelecimentoId);

            if (nota == null)
            {
                return NotFound("Nota fiscal manual nao encontrada.");
            }

            var caminhoRelativo = tipo switch
            {
                "pdf" => nota.PdfDanfePath,
                "xml" => nota.XmlPath,
                _ => nota.ArquivoNotaPath
            };
            if (string.IsNullOrWhiteSpace(caminhoRelativo))
            {
                return NotFound("Arquivo nao cadastrado para esta nota.");
            }

            var caminho = Path.Combine(_environment.ContentRootPath, caminhoRelativo);
            if (!System.IO.File.Exists(caminho))
            {
                return NotFound("Arquivo nao encontrado no armazenamento local.");
            }

            var contentType = tipo switch
            {
                "pdf" => "application/pdf",
                "xml" => "application/xml",
                _ => "text/html; charset=utf-8"
            };
            return PhysicalFile(caminho, contentType, Path.GetFileName(caminho));
        }

        private async Task<string> GerarArquivoNota(NotaFiscalManual nota, Pedido? pedido)
        {
            var loja = await _context.estabelecimentos.AsNoTracking().FirstOrDefaultAsync(e => e.Id == nota.EstabelecimentoId);
            var dadosLoja = MontarDadosEmpresa(loja);
            var logoSrc = await ObterLogoParaHtml(dadosLoja.LogoUrl);
            var pasta = Path.Combine(_environment.ContentRootPath, "uploads", "notas-fiscais", nota.EstabelecimentoId.ToString());
            Directory.CreateDirectory(pasta);

            var nomeArquivo = $"nota-pedido-{nota.PedidoId}-{Guid.NewGuid():N}.html";
            var caminho = Path.Combine(pasta, nomeArquivo);
            var html = MontarHtmlNota(nota, pedido, dadosLoja, logoSrc);
            await System.IO.File.WriteAllTextAsync(caminho, html, Encoding.UTF8);

            return Path.Combine("uploads", "notas-fiscais", nota.EstabelecimentoId.ToString(), nomeArquivo);
        }

        private async Task<string?> ObterLogoParaHtml(string? logoUrl)
        {
            if (string.IsNullOrWhiteSpace(logoUrl)) return null;

            try
            {
                if (Uri.TryCreate(logoUrl, UriKind.Absolute, out var uri)
                    && (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps))
                {
                    using var http = new HttpClient { Timeout = TimeSpan.FromSeconds(8) };
                    var bytes = await http.GetByteArrayAsync(uri);
                    return $"data:{ObterContentType(Path.GetExtension(uri.AbsolutePath))};base64,{Convert.ToBase64String(bytes)}";
                }

                var caminhoLocal = Path.IsPathRooted(logoUrl)
                    ? logoUrl
                    : Path.Combine(_environment.ContentRootPath, logoUrl.TrimStart('/', '\\'));

                if (System.IO.File.Exists(caminhoLocal))
                {
                    var bytes = await System.IO.File.ReadAllBytesAsync(caminhoLocal);
                    return $"data:{ObterContentType(Path.GetExtension(caminhoLocal))};base64,{Convert.ToBase64String(bytes)}";
                }
            }
            catch
            {
                return logoUrl;
            }

            return logoUrl;
        }

        private static DadosEmpresaFiscal MontarDadosEmpresa(Estabelecimento? loja)
        {
            var configuracao = LerConfiguracaoLoja(loja?.ConfiguracaoJson);

            return new DadosEmpresaFiscal
            {
                Id = loja?.Id ?? 0,
                Nome = PrimeiroTexto(configuracao.GetValueOrDefault("nome"), configuracao.GetValueOrDefault("Nome"), loja?.Nome, "Estabelecimento"),
                Slug = PrimeiroTexto(configuracao.GetValueOrDefault("slug"), configuracao.GetValueOrDefault("Slug"), loja?.Slug, "Nao informado"),
                Email = PrimeiroTexto(loja?.Email, "Nao informado"),
                Documento = PrimeiroTexto(
                    configuracao.GetValueOrDefault("documento"),
                    configuracao.GetValueOrDefault("Documento"),
                    configuracao.GetValueOrDefault("cnpj"),
                    configuracao.GetValueOrDefault("Cnpj"),
                    configuracao.GetValueOrDefault("cpf"),
                    configuracao.GetValueOrDefault("Cpf"),
                    loja?.Documento,
                    "Nao informado"),
                Telefone = PrimeiroTexto(configuracao.GetValueOrDefault("whatsapp"), configuracao.GetValueOrDefault("Whatsapp"), loja?.Telefone, "Nao informado"),
                Instagram = PrimeiroTexto(configuracao.GetValueOrDefault("instagram"), configuracao.GetValueOrDefault("Instagram"), "Nao informado"),
                Endereco = PrimeiroTexto(configuracao.GetValueOrDefault("endereco"), configuracao.GetValueOrDefault("Endereco"), loja?.Endereco, "Endereco nao informado"),
                LogoUrl = PrimeiroTexto(configuracao.GetValueOrDefault("logo"), configuracao.GetValueOrDefault("Logo"), loja?.LogoUrl, loja?.ImagemUrl, configuracao.GetValueOrDefault("banner"), configuracao.GetValueOrDefault("Banner"), loja?.BannerUrl)
            };
        }

        private static Dictionary<string, string?> LerConfiguracaoLoja(string? configuracaoJson)
        {
            var dados = new Dictionary<string, string?>();
            if (string.IsNullOrWhiteSpace(configuracaoJson)) return dados;

            try
            {
                using var document = JsonDocument.Parse(configuracaoJson);
                foreach (var propriedade in document.RootElement.EnumerateObject())
                {
                    if (propriedade.Value.ValueKind == JsonValueKind.String)
                    {
                        dados[propriedade.Name] = propriedade.Value.GetString();
                    }
                }
            }
            catch
            {
                return dados;
            }

            return dados;
        }

        private static string PrimeiroTexto(params string?[] valores)
        {
            return valores.FirstOrDefault(valor => !string.IsNullOrWhiteSpace(valor))?.Trim() ?? string.Empty;
        }

        private static string ObterContentType(string? extensao)
        {
            return extensao?.ToLowerInvariant() switch
            {
                ".jpg" or ".jpeg" => "image/jpeg",
                ".gif" => "image/gif",
                ".webp" => "image/webp",
                ".svg" => "image/svg+xml",
                _ => "image/png"
            };
        }

        private static string MontarHtmlNota(NotaFiscalManual nota, Pedido? pedido, DadosEmpresaFiscal loja, string? logoSrc)
        {
            var itens = pedido?.Itens ?? new List<PedidoItem>();
            var linhasItens = itens.Count == 0
                ? "<tr><td colspan=\"4\">Itens nao informados.</td></tr>"
                : string.Join("", itens.Select(item => $@"
                    <tr>
                        <td>{Html(item.ProdutoNome)}{(string.IsNullOrWhiteSpace(item.TamanhoNome) ? "" : $"<small>{Html(item.TamanhoNome)}</small>")}</td>
                        <td>{item.Quantidade}</td>
                        <td>{Moeda(item.PrecoUnitario)}</td>
                        <td>{Moeda(item.Subtotal)}</td>
                    </tr>"));

            var logo = string.IsNullOrWhiteSpace(logoSrc)
                ? "<div class=\"logo-placeholder\">Sem logo</div>"
                : $"<img class=\"brand-logo\" src=\"{Html(logoSrc)}\" alt=\"Logo da empresa\" />";

            return $@"<!doctype html>
<html lang=""pt-BR"">
<head>
  <meta charset=""utf-8"">
  <title>Nota pedido {Html(pedido?.Numero ?? nota.PedidoId.ToString())}</title>
  <style>
    body {{ font-family: Arial, sans-serif; margin: 32px; color: #1f2937; }}
    header {{ display: grid; grid-template-columns: 120px 1fr; gap: 24px; align-items: start; border-bottom: 2px solid #111827; padding-bottom: 18px; }}
    .brand-logo, .logo-placeholder {{ width: 112px; height: 112px; object-fit: contain; border: 1px solid #d1d5db; border-radius: 8px; background: #fff; }}
    .logo-placeholder {{ display: grid; place-items: center; color: #6b7280; font-size: 12px; text-align: center; }}
    .company-grid {{ display: grid; grid-template-columns: 1fr 1fr; gap: 4px 24px; margin-top: 8px; }}
    h1 {{ margin: 0 0 6px; font-size: 24px; }}
    h2 {{ margin-top: 26px; font-size: 16px; }}
    p {{ margin: 4px 0; }}
    .grid {{ display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }}
    .box {{ border: 1px solid #d1d5db; border-radius: 8px; padding: 14px; }}
    table {{ width: 100%; border-collapse: collapse; margin-top: 10px; }}
    th, td {{ border-bottom: 1px solid #e5e7eb; padding: 10px; text-align: left; }}
    th {{ background: #f3f4f6; }}
    small {{ display: block; color: #6b7280; margin-top: 3px; }}
    .total {{ margin-top: 16px; text-align: right; font-size: 18px; font-weight: bold; }}
  </style>
</head>
<body>
  <header>
    <div>
      {logo}
    </div>
    <div>
      <h1>{Html(loja.Nome)}</h1>
      <div class=""company-grid"">
        <p><strong>ID:</strong> {loja.Id}</p>
        <p><strong>Slug:</strong> {Html(loja.Slug)}</p>
        <p><strong>CNPJ/CPF:</strong> {Html(loja.Documento)}</p>
        <p><strong>Email:</strong> {Html(loja.Email)}</p>
        <p><strong>Telefone/WhatsApp:</strong> {Html(loja.Telefone)}</p>
        <p><strong>Instagram:</strong> {Html(loja.Instagram)}</p>
        <p><strong>Endereco:</strong> {Html(loja.Endereco)}</p>
      </div>
    </div>
  </header>

  <h2>Dados da nota</h2>
  <div class=""grid"">
    <div class=""box"">
      <p><strong>Pedido:</strong> {Html(pedido?.Numero ?? $"#{nota.PedidoId}")}</p>
      <p><strong>Numero:</strong> {Html(nota.Numero ?? "Nao informado")}</p>
      <p><strong>Serie:</strong> {Html(nota.Serie ?? "Nao informada")}</p>
      <p><strong>Chave:</strong> {Html(nota.ChaveAcesso ?? "Nao informada")}</p>
    </div>
    <div class=""box"">
      <p><strong>Cliente:</strong> {Html(nota.ClienteNome ?? pedido?.ClienteNome ?? "Nao informado")}</p>
      <p><strong>Documento:</strong> {Html(nota.ClienteDocumento ?? "Nao informado")}</p>
      <p><strong>CPF:</strong> {Html(nota.ClienteCpf ?? "Nao informado")}</p>
      <p><strong>CNPJ:</strong> {Html(nota.ClienteCnpj ?? "Nao informado")}</p>
    </div>
  </div>

  <h2>Descricao</h2>
  <div class=""box"">{Html(nota.Descricao ?? GerarDescricaoPedido(pedido))}</div>

  <h2>Itens</h2>
  <table>
    <thead><tr><th>Produto</th><th>Qtd.</th><th>Unitario</th><th>Total</th></tr></thead>
    <tbody>{linhasItens}</tbody>
  </table>
  <p class=""total"">Total: {Moeda(pedido?.Total ?? 0)}</p>

  <h2>Observacoes fiscais</h2>
  <div class=""box"">{Html(nota.ObservacoesFiscais ?? "Sem observacoes.")}</div>
</body>
</html>";
        }

        private static NotaFiscalManualResponse MapNota(NotaFiscalManual nota)
        {
            return new NotaFiscalManualResponse
            {
                Id = nota.Id,
                EstabelecimentoId = nota.EstabelecimentoId,
                PedidoId = nota.PedidoId,
                PrecisaEmitirNota = nota.PrecisaEmitirNota,
                Status = nota.Status,
                Numero = nota.Numero,
                Serie = nota.Serie,
                ChaveAcesso = nota.ChaveAcesso,
                TemPdfDanfe = !string.IsNullOrWhiteSpace(nota.PdfDanfePath),
                TemXml = !string.IsNullOrWhiteSpace(nota.XmlPath),
                TemArquivoNota = !string.IsNullOrWhiteSpace(nota.ArquivoNotaPath),
                Descricao = nota.Descricao,
                ClienteNome = nota.ClienteNome,
                ClienteDocumento = nota.ClienteDocumento,
                ClienteCpf = nota.ClienteCpf,
                ClienteCnpj = nota.ClienteCnpj,
                ObservacoesFiscais = nota.ObservacoesFiscais,
                CriadoEm = nota.CriadoEm,
                AtualizadoEm = nota.AtualizadoEm,
                EmitidaEm = nota.EmitidaEm,
                CanceladaEm = nota.CanceladaEm,
                Pedido = nota.Pedido == null ? null : MapPedido(nota.Pedido, null)
            };
        }

        private static PedidoFiscalResumoResponse MapPedido(Pedido pedido, NotaFiscalManual? ultimaNota)
        {
            return new PedidoFiscalResumoResponse
            {
                Id = pedido.Id,
                ClienteId = 0,
                DataVenda = pedido.CriadoEm,
                NomeProduto = GerarDescricaoPedido(pedido),
                NumeroPedido = pedido.Numero,
                ClienteNome = pedido.ClienteNome,
                ClienteTelefone = pedido.ClienteTelefone,
                TipoEntrega = pedido.TipoEntrega,
                Quantidade = pedido.Itens.Sum(i => i.Quantidade),
                ValorUnitario = pedido.Subtotal,
                TaxaEntrega = pedido.TaxaEntrega,
                Total = pedido.Total > 0 ? pedido.Total : pedido.Subtotal + pedido.TaxaEntrega,
                StatusPedido = pedido.Status.ToString(),
                UltimaNota = ultimaNota == null ? null : MapNotaSemPedido(ultimaNota)
            };
        }

        private static NotaFiscalManualResponse MapNotaSemPedido(NotaFiscalManual nota)
        {
            return new NotaFiscalManualResponse
            {
                Id = nota.Id,
                EstabelecimentoId = nota.EstabelecimentoId,
                PedidoId = nota.PedidoId,
                PrecisaEmitirNota = nota.PrecisaEmitirNota,
                Status = nota.Status,
                Numero = nota.Numero,
                Serie = nota.Serie,
                ChaveAcesso = nota.ChaveAcesso,
                TemPdfDanfe = !string.IsNullOrWhiteSpace(nota.PdfDanfePath),
                TemXml = !string.IsNullOrWhiteSpace(nota.XmlPath),
                TemArquivoNota = !string.IsNullOrWhiteSpace(nota.ArquivoNotaPath),
                Descricao = nota.Descricao,
                ClienteNome = nota.ClienteNome,
                ClienteDocumento = nota.ClienteDocumento,
                ClienteCpf = nota.ClienteCpf,
                ClienteCnpj = nota.ClienteCnpj,
                ObservacoesFiscais = nota.ObservacoesFiscais,
                CriadoEm = nota.CriadoEm,
                AtualizadoEm = nota.AtualizadoEm,
                EmitidaEm = nota.EmitidaEm,
                CanceladaEm = nota.CanceladaEm
            };
        }

        private static string GerarDescricaoPedido(Pedido? pedido)
        {
            if (pedido == null || pedido.Itens.Count == 0) return string.Empty;

            return string.Join("; ", pedido.Itens.Select(item =>
                $"{item.Quantidade}x {item.ProdutoNome}{(string.IsNullOrWhiteSpace(item.TamanhoNome) ? string.Empty : $" ({item.TamanhoNome})")}"));
        }

        private static string Html(string? valor)
        {
            return WebUtility.HtmlEncode(valor ?? string.Empty);
        }

        private static string Moeda(decimal valor)
        {
            return valor.ToString("C", new System.Globalization.CultureInfo("pt-BR"));
        }

        private class DadosEmpresaFiscal
        {
            public int Id { get; set; }
            public string Nome { get; set; } = string.Empty;
            public string Slug { get; set; } = string.Empty;
            public string Documento { get; set; } = string.Empty;
            public string Email { get; set; } = string.Empty;
            public string Telefone { get; set; } = string.Empty;
            public string Instagram { get; set; } = string.Empty;
            public string Endereco { get; set; } = string.Empty;
            public string LogoUrl { get; set; } = string.Empty;
        }
    }
}
