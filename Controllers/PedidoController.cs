using System.Text.Json;
using BackEndSite1.Context;
using BackEndSite1.models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BackEndSite1.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class PedidoController : ControllerBase
    {
        private readonly OrganizadorContext _context;

        public PedidoController(OrganizadorContext context)
        {
            _context = context;
        }

        [HttpGet("estabelecimento/{estabelecimentoId}")]
        public async Task<IActionResult> GetPorEstabelecimento(int estabelecimentoId)
        {
            if (estabelecimentoId <= 0) return BadRequest("Informe um estabelecimentoId valido.");

            var pedidos = await _context.Pedidos
                .AsNoTracking()
                .Include(p => p.Itens)
                .Where(p => p.EstabelecimentoId == estabelecimentoId)
                .OrderByDescending(p => p.CriadoEm)
                .ToListAsync();

            return Ok(pedidos.Select(MapPedido));
        }

        [HttpGet("cliente/{clienteToken}")]
        public async Task<IActionResult> GetPorCliente(string clienteToken, [FromQuery] int estabelecimentoId)
        {
            if (estabelecimentoId <= 0) return BadRequest("Informe um estabelecimentoId valido.");
            if (string.IsNullOrWhiteSpace(clienteToken)) return BadRequest("Informe um clienteToken valido.");

            var pedidos = await _context.Pedidos
                .AsNoTracking()
                .Include(p => p.Itens)
                .Where(p => p.EstabelecimentoId == estabelecimentoId && p.ClienteToken == clienteToken)
                .OrderByDescending(p => p.CriadoEm)
                .ToListAsync();

            return Ok(pedidos.Select(MapPedido));
        }

        [HttpPost]
        public async Task<IActionResult> CriarPedido([FromBody] CriarPedidoRequest request)
        {
            if (request == null || request.EstabelecimentoId <= 0 || request.Itens.Count == 0)
            {
                return BadRequest("Pedido invalido.");
            }

            var loja = await _context.estabelecimentos.FirstOrDefaultAsync(e => e.Id == request.EstabelecimentoId);
            if (loja == null) return NotFound("Loja nao encontrada.");
            if (loja.StatusLoja != EnumStatusLoja.Aberto)
            {
                return BadRequest("A loja esta offline no momento e nao pode receber pedidos.");
            }

            var tipoEntrega = NormalizarTipoEntrega(request.TipoEntrega);
            var pedidoDelivery = EhDelivery(tipoEntrega);

            if (pedidoDelivery && string.IsNullOrWhiteSpace(request.EnderecoEntrega))
            {
                return BadRequest("Informe o endereco de entrega.");
            }

            await using var transaction = await _context.Database.BeginTransactionAsync();

            var pedido = new Pedido
            {
                EstabelecimentoId = request.EstabelecimentoId,
                Numero = await GerarNumeroPedido(request.EstabelecimentoId),
                ClienteNome = string.IsNullOrWhiteSpace(request.ClienteNome) ? "Cliente" : request.ClienteNome,
                ClienteToken = request.ClienteToken ?? string.Empty,
                ClienteTelefone = request.ClienteTelefone ?? string.Empty,
                ClienteEmail = request.ClienteEmail ?? string.Empty,
                TipoEntrega = tipoEntrega,
                EnderecoEntrega = pedidoDelivery ? request.EnderecoEntrega : null,
                Observacoes = request.Observacoes,
                TaxaEntrega = pedidoDelivery ? ObterTaxaEntrega(loja) : 0,
                EstimadoEmMinutos = ObterTempoPreparo(loja),
                Status = EnumStatusPedido.PedidoFeito,
                CriadoEm = DateTime.UtcNow,
                AtualizadoEm = DateTime.UtcNow
            };

            foreach (var itemRequest in request.Itens)
            {
                if (itemRequest.Quantidade <= 0) return BadRequest("Quantidade invalida.");

                var produto = await _context.PRODUTOS
                    .Include(p => p.Tamanhos)
                    .FirstOrDefaultAsync(p => p.Id == itemRequest.ProdutoId && p.EstabelecimentoId == request.EstabelecimentoId);

                if (produto == null) return NotFound($"Produto {itemRequest.ProdutoId} nao encontrado.");
                if (produto.Status == EnumStatusProduto.Desativado) return BadRequest($"Produto {produto.Nome} desativado.");
                if (produto.Quantidade < itemRequest.Quantidade) return BadRequest($"Estoque insuficiente para {produto.Nome}.");

                var tamanho = itemRequest.TamanhoId.HasValue
                    ? produto.Tamanhos.FirstOrDefault(t => t.Id == itemRequest.TamanhoId.Value)
                    : null;

                var precoUnitario = tamanho?.PrecoDeVenda ?? produto.PrecoDeVenda;
                var subtotal = precoUnitario * itemRequest.Quantidade;

                produto.Quantidade -= itemRequest.Quantidade;
                pedido.Subtotal += subtotal;
                pedido.Itens.Add(new PedidoItem
                {
                    ProdutoId = produto.Id,
                    TamanhoId = tamanho?.Id,
                    ProdutoNome = produto.Nome ?? "Produto",
                    TamanhoNome = tamanho?.Nome,
                    Quantidade = itemRequest.Quantidade,
                    PrecoUnitario = precoUnitario,
                    Subtotal = subtotal,
                    Observacoes = itemRequest.Observacoes
                });
            }

            pedido.Total = pedido.Subtotal + pedido.TaxaEntrega;
            _context.Pedidos.Add(pedido);
            await _context.SaveChangesAsync();

            _context.NotasFiscaisManuais.Add(new NotaFiscalManual
            {
                EstabelecimentoId = request.EstabelecimentoId,
                PedidoId = pedido.Id,
                PrecisaEmitirNota = true,
                Status = EnumStatusNotaFiscalManual.Pendente,
                ClienteNome = pedido.ClienteNome,
                Descricao = GerarDescricaoFiscalPedido(pedido),
                ObservacoesFiscais = "Nota aguardando emissao manual."
            });
            await _context.SaveChangesAsync();

            if (request.ClienteAnonimo && !string.IsNullOrWhiteSpace(request.ClienteToken))
            {
                var clienteAnonimo = await _context.Cliente.FirstOrDefaultAsync(c =>
                    c.EstabelecimentoId == request.EstabelecimentoId
                    && c.ClienteToken == request.ClienteToken
                    && c.Anonimo);

                if (clienteAnonimo != null)
                {
                    _context.Cliente.Remove(clienteAnonimo);
                    await _context.SaveChangesAsync();
                }
            }

            await transaction.CommitAsync();

            return CreatedAtAction(nameof(GetPorEstabelecimento), new { estabelecimentoId = request.EstabelecimentoId }, MapPedido(pedido));
        }

        [HttpPost("{id}/aprovar")]
        public async Task<IActionResult> Aprovar(int id, [FromBody] AtualizarPedidoRequest request)
        {
            var pedido = await BuscarPedido(id, request.EstabelecimentoId);
            if (pedido == null) return NotFound("Pedido nao encontrado.");

            if (request.TaxaEntrega.HasValue)
            {
                pedido.TaxaEntrega = Math.Max(0, request.TaxaEntrega.Value);
                pedido.Total = pedido.Subtotal + pedido.TaxaEntrega;
            }

            if (request.EstimadoEmMinutos.HasValue)
            {
                pedido.EstimadoEmMinutos = Math.Max(0, request.EstimadoEmMinutos.Value);
            }

                // Antes de aprovar, verificar se ainda ha estoque para os itens do pedido.
                var faltantes = new List<string>();
                foreach (var item in pedido.Itens)
                {
                    var produto = await _context.PRODUTOS.FirstOrDefaultAsync(p => p.Id == item.ProdutoId && p.EstabelecimentoId == pedido.EstabelecimentoId);
                    if (produto == null || produto.Status == EnumStatusProduto.Desativado)
                    {
                        faltantes.Add(item.ProdutoNome ?? $"Produto {item.ProdutoId}");
                        continue;
                    }

                    // Se a quantidade atual do produto for menor que zero (problema no estoque), considerar faltante.
                    if (produto.Quantidade < 0)
                    {
                        faltantes.Add(produto.Nome ?? $"Produto {produto.Id}");
                    }
                }

                if (faltantes.Any())
                {
                    pedido.Status = EnumStatusPedido.Recusado;
                    pedido.MotivoRecusa = "Sem estoque: " + string.Join(", ", faltantes);
                    pedido.AtualizadoEm = DateTime.UtcNow;
                    await _context.SaveChangesAsync();

                    // adicionar notificacao em memoria para a loja
                    NotificationsStore.AddNotification(pedido.EstabelecimentoId, new NotificationDto(pedido.Id, pedido.Numero, pedido.MotivoRecusa ?? "Sem estoque", pedido.AtualizadoEm));

                    return BadRequest(MapPedido(pedido));
                }

                pedido.Status = EnumStatusPedido.Aprovado;
                pedido.AtualizadoEm = DateTime.UtcNow;
                await _context.SaveChangesAsync();
                return Ok(MapPedido(pedido));
        }

        [HttpPost("{id}/recusar")]
        public async Task<IActionResult> Recusar(int id, [FromBody] AtualizarPedidoRequest request)
        {
            var pedido = await BuscarPedido(id, request.EstabelecimentoId);
            if (pedido == null) return NotFound("Pedido nao encontrado.");

            pedido.Status = EnumStatusPedido.Recusado;
            pedido.MotivoRecusa = request.MotivoRecusa;
            pedido.AtualizadoEm = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            // Se a recusa for por falta de estoque, criar notificacao para o estabelecimento
            if (!string.IsNullOrWhiteSpace(request.MotivoRecusa) && request.MotivoRecusa.Contains("Sem estoque", StringComparison.OrdinalIgnoreCase))
            {
                NotificationsStore.AddNotification(pedido.EstabelecimentoId, new NotificationDto(pedido.Id, pedido.Numero, pedido.MotivoRecusa ?? "Sem estoque", pedido.AtualizadoEm));
            }
            return Ok(MapPedido(pedido));
        }

        [HttpPut("{id}/status")]
        public async Task<IActionResult> AtualizarStatus(int id, [FromBody] AtualizarPedidoRequest request)
        {
            var pedido = await BuscarPedido(id, request.EstabelecimentoId);
            if (pedido == null) return NotFound("Pedido nao encontrado.");

            pedido.Status = FromStatusFrontend(request.Status ?? "Pendente");
            pedido.AtualizadoEm = DateTime.UtcNow;
            await _context.SaveChangesAsync();
            return Ok(MapPedido(pedido));
        }

        private async Task<Pedido?> BuscarPedido(int id, int estabelecimentoId)
        {
            if (estabelecimentoId <= 0) return null;

            return await _context.Pedidos
                .Include(p => p.Itens)
                .FirstOrDefaultAsync(p => p.Id == id && p.EstabelecimentoId == estabelecimentoId);
        }

        private async Task<string> GerarNumeroPedido(int estabelecimentoId)
        {
            var total = await _context.Pedidos.CountAsync(p => p.EstabelecimentoId == estabelecimentoId);
            return $"#{DateTime.Now:HHmm}{total + 1:000}";
        }

        private static int ObterTempoPreparo(Estabelecimento loja)
        {
            if (string.IsNullOrWhiteSpace(loja.ConfiguracaoJson)) return 0;

            try
            {
                using var document = JsonDocument.Parse(loja.ConfiguracaoJson);
                if (document.RootElement.TryGetProperty("TempoMedioPreparo", out var pascal))
                {
                    return pascal.GetInt32();
                }
                if (document.RootElement.TryGetProperty("tempoMedioPreparo", out var camel))
                {
                    return camel.GetInt32();
                }
            }
            catch
            {
                return 0;
            }

            return 0;
        }

        private static object MapPedido(Pedido pedido)
        {
            var total = pedido.Total > 0
                ? pedido.Total
                : pedido.Subtotal + pedido.TaxaEntrega;

            return new
            {
                pedido.Id,
                pedido.EstabelecimentoId,
                pedido.Numero,
                pedido.ClienteNome,
                pedido.ClienteToken,
                pedido.ClienteTelefone,
                pedido.ClienteEmail,
                tipoEntrega = pedido.TipoEntrega,
                enderecoEntrega = pedido.EnderecoEntrega,
                observacoes = pedido.Observacoes ?? string.Empty,
                subtotal = pedido.Subtotal,
                taxaEntrega = pedido.TaxaEntrega,
                desconto = 0,
                total,
                status = ToStatusFrontend(pedido.Status),
                tipoPagamento = "Dinheiro",
                statusPagamento = "Pendente",
                estimadoEmMinutos = pedido.EstimadoEmMinutos,
                criadoEm = pedido.CriadoEm,
                atualizadoEm = pedido.AtualizadoEm,
                motivoRecusa = pedido.MotivoRecusa,
                itens = pedido.Itens.Select(i => new
                {
                    i.Id,
                    i.ProdutoId,
                    i.TamanhoId,
                    i.ProdutoNome,
                    i.TamanhoNome,
                    i.Quantidade,
                    preco = i.PrecoUnitario,
                    observacoes = i.Observacoes ?? string.Empty
                })
            };
        }

        [HttpGet("notificacoes/{estabelecimentoId}")]
        public IActionResult GetNotificacoes(int estabelecimentoId)
        {
            if (estabelecimentoId <= 0) return BadRequest("Informe um estabelecimentoId valido.");

            var items = NotificationsStore.GetNotifications(estabelecimentoId);
            return Ok(items);
        }

        [HttpDelete("notificacoes/{estabelecimentoId}")]
        public IActionResult LimparNotificacoes(int estabelecimentoId)
        {
            if (estabelecimentoId <= 0) return BadRequest("Informe um estabelecimentoId valido.");
            NotificationsStore.ClearNotifications(estabelecimentoId);
            return NoContent();
        }

        private static string ToStatusFrontend(EnumStatusPedido status) => status switch
        {
            EnumStatusPedido.PedidoFeito => "Aguardando",
            EnumStatusPedido.Aprovado => "Pendente",
            EnumStatusPedido.EmAndamento or EnumStatusPedido.Preparando => "Preparo",
            EnumStatusPedido.ProntoParaRetirada => "Pronto",
            EnumStatusPedido.EmRotaDeEntrega => "Saiu",
            EnumStatusPedido.Finalizado or EnumStatusPedido.Entregue => "Finalizado",
            EnumStatusPedido.Recusado => "Recusado",
            EnumStatusPedido.Cancelado => "Cancelado",
            _ => "Pendente"
        };

        private static EnumStatusPedido FromStatusFrontend(string status) => status switch
        {
            "Aguardando" => EnumStatusPedido.PedidoFeito,
            "Pendente" => EnumStatusPedido.Aprovado,
            "Preparo" => EnumStatusPedido.Preparando,
            "Pronto" => EnumStatusPedido.ProntoParaRetirada,
            "Saiu" => EnumStatusPedido.EmRotaDeEntrega,
            "Finalizado" => EnumStatusPedido.Finalizado,
            "Recusado" => EnumStatusPedido.Recusado,
            "Cancelado" => EnumStatusPedido.Cancelado,
            _ => EnumStatusPedido.Aprovado
        };

        private static string NormalizarTipoEntrega(string? tipoEntrega)
        {
            var valor = tipoEntrega?.Trim();

            if (string.Equals(valor, "Delivery", StringComparison.OrdinalIgnoreCase)
                || string.Equals(valor, "Entrega", StringComparison.OrdinalIgnoreCase))
            {
                return "Delivery";
            }

            return "Retirada";
        }

        private static bool EhDelivery(string tipoEntrega)
        {
            return string.Equals(tipoEntrega, "Delivery", StringComparison.OrdinalIgnoreCase);
        }

        private static decimal ObterTaxaEntrega(Estabelecimento loja)
        {
            var taxaEstabelecimento = Math.Max(0, loja.TaxaEntrega);
            var taxaConfiguracao = ObterDecimalConfiguracao(loja.ConfiguracaoJson, "TaxaEntrega", "taxaEntrega");

            if (taxaConfiguracao.HasValue)
            {
                return Math.Max(taxaEstabelecimento, Math.Max(0, taxaConfiguracao.Value));
            }

            return taxaEstabelecimento;
        }

        private static decimal? ObterDecimalConfiguracao(string? configuracaoJson, params string[] nomes)
        {
            if (string.IsNullOrWhiteSpace(configuracaoJson)) return null;

            try
            {
                using var document = JsonDocument.Parse(configuracaoJson);
                foreach (var nome in nomes)
                {
                    if (document.RootElement.TryGetProperty(nome, out var propriedade)
                        && propriedade.TryGetDecimal(out var valor))
                    {
                        return valor;
                    }
                }
            }
            catch
            {
                return null;
            }

            return null;
        }

        private static string GerarDescricaoFiscalPedido(Pedido pedido)
        {
            return string.Join("; ", pedido.Itens.Select(item =>
                $"{item.Quantidade}x {item.ProdutoNome}{(string.IsNullOrWhiteSpace(item.TamanhoNome) ? string.Empty : $" ({item.TamanhoNome})")}"));
        }
    }

    public class CriarPedidoRequest
    {
        public int EstabelecimentoId { get; set; }
        public string ClienteNome { get; set; } = string.Empty;
        public string? ClienteToken { get; set; }
        public bool ClienteAnonimo { get; set; }
        public string? ClienteTelefone { get; set; }
        public string? ClienteEmail { get; set; }
        public string TipoEntrega { get; set; } = "Retirada";
        public string? EnderecoEntrega { get; set; }
        public string? Observacoes { get; set; }
        public List<CriarPedidoItemRequest> Itens { get; set; } = new();
    }

    public class CriarPedidoItemRequest
    {
        public int ProdutoId { get; set; }
        public int? TamanhoId { get; set; }
        public int Quantidade { get; set; }
        public string? Observacoes { get; set; }
    }

    public class AtualizarPedidoRequest
    {
        public int EstabelecimentoId { get; set; }
        public string? Status { get; set; }
        public decimal? TaxaEntrega { get; set; }
        public int? EstimadoEmMinutos { get; set; }
        public string? MotivoRecusa { get; set; }
    }
}
