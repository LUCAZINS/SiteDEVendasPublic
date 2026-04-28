using BackEndSite1.Context;
using BackEndSite1.Dtos;
using BackEndSite1.models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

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

            var pedidos = await _context.HistoricoVendas
                .Where(h => h.EstabelecimentoId == estabelecimentoId)
                .OrderByDescending(h => h.DataVenda)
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

            var pedido = await _context.HistoricoVendas
                .FirstOrDefaultAsync(h => h.Id == pedidoId && h.EstabelecimentoId == request.EstabelecimentoId);

            if (pedido == null)
            {
                return NotFound("Pedido nao encontrado.");
            }

            var nota = new NotaFiscalManual
            {
                EstabelecimentoId = request.EstabelecimentoId,
                PedidoId = pedidoId,
                PrecisaEmitirNota = request.PrecisaEmitirNota,
                Status = request.PrecisaEmitirNota
                    ? EnumStatusNotaFiscalManual.Pendente
                    : EnumStatusNotaFiscalManual.NaoSolicitada
            };

            _context.NotasFiscaisManuais.Add(nota);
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

            var pedido = await _context.HistoricoVendas
                .FirstOrDefaultAsync(h => h.Id == pedidoId && h.EstabelecimentoId == request.EstabelecimentoId);

            if (pedido == null)
            {
                return NotFound("Pedido nao encontrado.");
            }

            var nota = new NotaFiscalManual
            {
                EstabelecimentoId = request.EstabelecimentoId,
                PedidoId = pedidoId,
                PrecisaEmitirNota = request.Status != EnumStatusNotaFiscalManual.NaoSolicitada
            };

            try
            {
                await AplicarAtualizacao(nota, request);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }
            _context.NotasFiscaisManuais.Add(nota);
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
                .FirstOrDefaultAsync(n => n.Id == id && n.EstabelecimentoId == request.EstabelecimentoId);

            if (nota == null)
            {
                return NotFound("Nota fiscal manual nao encontrada.");
            }

            try
            {
                await AplicarAtualizacao(nota, request);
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

        private async Task AplicarAtualizacao(NotaFiscalManual nota, AtualizarNotaFiscalManualRequest request)
        {
            nota.Status = request.Status;
            nota.PrecisaEmitirNota = request.Status != EnumStatusNotaFiscalManual.NaoSolicitada;
            nota.Numero = request.Numero;
            nota.Serie = request.Serie;
            nota.ChaveAcesso = request.ChaveAcesso;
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

            var caminhoRelativo = tipo == "pdf" ? nota.PdfDanfePath : nota.XmlPath;
            if (string.IsNullOrWhiteSpace(caminhoRelativo))
            {
                return NotFound("Arquivo nao cadastrado para esta nota.");
            }

            var caminho = Path.Combine(_environment.ContentRootPath, caminhoRelativo);
            if (!System.IO.File.Exists(caminho))
            {
                return NotFound("Arquivo nao encontrado no armazenamento local.");
            }

            var contentType = tipo == "pdf" ? "application/pdf" : "application/xml";
            return PhysicalFile(caminho, contentType, Path.GetFileName(caminho));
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
                ObservacoesFiscais = nota.ObservacoesFiscais,
                CriadoEm = nota.CriadoEm,
                AtualizadoEm = nota.AtualizadoEm,
                EmitidaEm = nota.EmitidaEm,
                CanceladaEm = nota.CanceladaEm,
                Pedido = nota.Pedido == null ? null : MapPedido(nota.Pedido, null)
            };
        }

        private static PedidoFiscalResumoResponse MapPedido(HistoricoVendas pedido, NotaFiscalManual? ultimaNota)
        {
            return new PedidoFiscalResumoResponse
            {
                Id = pedido.Id,
                ClienteId = pedido.ClienteId,
                DataVenda = pedido.DataVenda,
                NomeProduto = pedido.NomeProduto,
                Quantidade = pedido.Quantidade,
                ValorUnitario = pedido.ValorUnitario,
                Total = pedido.ValorUnitario * pedido.Quantidade,
                StatusPedido = pedido.StatusPedido.ToString(),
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
                ObservacoesFiscais = nota.ObservacoesFiscais,
                CriadoEm = nota.CriadoEm,
                AtualizadoEm = nota.AtualizadoEm,
                EmitidaEm = nota.EmitidaEm,
                CanceladaEm = nota.CanceladaEm
            };
        }
    }
}
