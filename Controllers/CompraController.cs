using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using BackEndSite1.Context;
using BackEndSite1.models;

namespace BackEndSite1.Controllers
{
    // Controller responsavel por gerenciar compras (vendas).
    [ApiController]
    [Route("api/[controller]")]
    public class CompraController : ControllerBase
    {
        private readonly OrganizadorContext _context;

        public CompraController(OrganizadorContext context)
        {
            _context = context;
        }

        // Retorna todos os itens de compra.
        [HttpGet]
        public async Task<ActionResult<IEnumerable<ItensCompra>>> GetCompras([FromQuery] int estabelecimentoId)
        {
            if (estabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            var compras = await _context.ItensCompra
                .Where(i => i.EstabelecimentoId == estabelecimentoId)
                .ToListAsync();
            return Ok(compras);
        }

        // Retorna todos os itens de compra de um cliente especifico.
        [HttpGet("cliente/{clienteId}")]
        public async Task<ActionResult<IEnumerable<ItensCompra>>> GetComprasPorCliente(int clienteId, [FromQuery] int estabelecimentoId)
        {
            if (estabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            // Verifica se o cliente existe e pertence ao estabelecimento.
            var clienteExiste = await _context.Cliente.AnyAsync(c => c.Id == clienteId && c.EstabelecimentoId == estabelecimentoId);
            if (!clienteExiste)
            {
                return NotFound("Cliente nao encontrado.");
            }

            var compras = await _context.ItensCompra
                .Where(i => i.ClienteId == clienteId && i.EstabelecimentoId == estabelecimentoId)
                .ToListAsync();

            return Ok(compras);
        }

        // Retorna um item de compra especifico pelo Id.
        [HttpGet("{id}")]
        public async Task<ActionResult<ItensCompra>> GetCompraById(int id, [FromQuery] int estabelecimentoId)
        {
            if (estabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            var compra = await _context.ItensCompra
                .FirstOrDefaultAsync(i => i.Id == id && i.EstabelecimentoId == estabelecimentoId);

            if (compra == null)
            {
                return NotFound("Item de compra nao encontrado.");
            }

            return Ok(compra);
        }

        // Realiza uma compra: cliente escolhe um produto e quantidade.
        [HttpPost("realizar")]
        public async Task<IActionResult> RealizarCompra([FromBody] RealizarCompraRequest request)
        
        {
            
            // Valida se os dados foram fornecidos.
            if (request == null || request.ClienteId <= 0 || request.ProdutoId <= 0 || request.Quantidade <= 0)
            {
                return BadRequest("Dados invalidos para realizacao da compra.");
            }

            if (request.EstabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            // Busca o cliente validando que pertence ao estabelecimento.
            var cliente = await _context.Cliente
                .FirstOrDefaultAsync(c => c.Id == request.ClienteId && c.EstabelecimentoId == request.EstabelecimentoId);
            if (cliente == null)
            {
                return NotFound("Cliente nao encontrado.");
            }

            // Busca o produto validando que pertence ao estabelecimento.
            var produto = await _context.PRODUTOS
                .FirstOrDefaultAsync(p => p.Id == request.ProdutoId && p.EstabelecimentoId == request.EstabelecimentoId);
            if (produto == null)
            {
                return NotFound("Produto nao encontrado.");
            }

            // Valida o modo de atendimento do cliente.
            if (!cliente.ValidarModoAtendimento(out var mensagem))
            {
                return BadRequest(mensagem);
            }

            // Bloqueia se nao houver estoque suficiente.
            if (produto.Quantidade < request.Quantidade)
            {
                return BadRequest("Estoque insuficiente para este produto.");
            }
            //Validar se o pedido esta desativado
            if (EnumStatusProduto.Desativado == produto.Status)
            {
                return BadRequest("Produto desativado, nao pode ser comprado.");
            }

            // Lowballs o estoque.
            produto.Quantidade -= request.Quantidade;

            // Cria o item de compra.
            var itemCompra = new ItensCompra
            {
                EstabelecimentoId = request.EstabelecimentoId,
                ClienteId = cliente.Id,
                NomeCliente = cliente.Nome,
                ProdutoId = produto.Id,
                NomeProduto = produto.Nome,
                Quantidade = request.Quantidade,
                ValorUnitario = produto.PrecoDeVenda,
                Status = produto.Status,
                StatusPedido = EnumStatusPedido.PedidoFeito
            };

            _context.ItensCompra.Add(itemCompra);

            await _context.SaveChangesAsync();

            // Retorna o resumo do item adicionado ao carrinho.
            return Ok(new
            {
                mensagem = "Item adicionado ao carrinho com sucesso. Finalize a compra para gravar o historico.",
                clienteId = cliente.Id,
                clienteNome = cliente.Nome,
                modoCliente = cliente.ModoCliente.ToString(),
                localAtendimento = cliente.ObterLocalAtendimento(),
                produtoId = produto.Id,
                produtoNome = produto.Nome,
                quantidade = request.Quantidade,
                valorUnitario = produto.PrecoDeVenda,
                estoqueRestante = produto.Quantidade
            });
        }

        [HttpPut("{id}/status-pedido")]
        public async Task<IActionResult> AtualizarStatusPedido(int id, [FromBody] AtualizarStatusPedidoRequest request)
        {
            if (request == null || request.EstabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            var compra = await _context.ItensCompra
                .FirstOrDefaultAsync(i => i.Id == id && i.EstabelecimentoId == request.EstabelecimentoId);

            if (compra == null)
            {
                return NotFound("Item de compra nao encontrado.");
            }

            compra.StatusPedido = request.StatusPedido;
            await _context.SaveChangesAsync();

            return Ok(new
            {
                mensagem = "Status do pedido atualizado com sucesso.",
                pedidoId = compra.Id,
                statusPedido = compra.StatusPedido.ToString()
            });
        }

        // Finaliza a compra e grava o historico.
        [HttpPost("finalizar")]
        public async Task<IActionResult> FinalizarCompra([FromBody] FinalizarCompraRequest request)
        {
            if (request == null || request.ClienteId <= 0 || request.EstabelecimentoId <= 0)
            {
                return BadRequest("Dados invalidos para finalizacao da compra.");
            }

            var cliente = await _context.Cliente.FirstOrDefaultAsync(c => c.Id == request.ClienteId && c.EstabelecimentoId == request.EstabelecimentoId);
            if (cliente == null)
            {
                return NotFound("Cliente nao encontrado.");
            }

            var itensCarrinho = await _context.ItensCompra
                .Where(i => i.ClienteId == request.ClienteId && i.EstabelecimentoId == request.EstabelecimentoId)
                .ToListAsync();

            if (itensCarrinho.Count == 0)
            {
                return BadRequest("Nao ha itens no carrinho para finalizar.");
            }

            await using var transaction = await _context.Database.BeginTransactionAsync();

            foreach (var item in itensCarrinho)
            {
                var produto = await _context.PRODUTOS.FirstOrDefaultAsync(p => p.Id == item.ProdutoId && p.EstabelecimentoId == request.EstabelecimentoId);

                _context.HistoricoVendas.Add(new HistoricoVendas
                {
                    EstabelecimentoId = item.EstabelecimentoId,
                    ClienteId = item.ClienteId,
                    DataVenda = DateTime.UtcNow,
                    StatusPedido = item.StatusPedido,
                    ModoAtendimento = cliente.ModoCliente.ToString(),
                    NumeroMesa = cliente.NumeroMesa,
                    ProdutoId = item.ProdutoId,
                    NomeProduto = item.NomeProduto,
                    DescricaoProduto = produto?.Descricao,
                    Quantidade = item.Quantidade,
                    ValorUnitario = item.ValorUnitario,
                    ValorCusto = produto?.PrecoDeCusto ?? 0,
                    Status = item.Status
                });
            }

            _context.ItensCompra.RemoveRange(itensCarrinho);
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            return Ok(new
            {
                mensagem = "Compra finalizada com sucesso e historico gravado.",
                clienteId = cliente.Id,
                clienteNome = cliente.Nome,
                totalItens = itensCarrinho.Count
            });
        }

        [HttpPut("historico/{id}/status")]
        public async Task<IActionResult> AtualizarStatusPedidoHistorico(int id, [FromBody] AtualizarStatusPedidoRequest request)
        {
            if (request == null || request.EstabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            var historico = await _context.HistoricoVendas
                .FirstOrDefaultAsync(h => h.Id == id && h.EstabelecimentoId == request.EstabelecimentoId);

            if (historico == null)
            {
                return NotFound("Pedido nao encontrado.");
            }

            historico.StatusPedido = request.StatusPedido;
            await _context.SaveChangesAsync();

            return Ok(new
            {
                mensagem = "Status do pedido atualizado com sucesso.",
                pedidoId = historico.Id,
                statusPedido = historico.StatusPedido.ToString()
            });
        }

        // Atualiza a quantidade de um item de compra.
        [HttpPut("{id}")]
        public async Task<IActionResult> PutCompra(int id, [FromBody] AtualizarQuantidadeRequest request)
        
        {
            
            if (request.EstabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            if (request == null || request.NovaQuantidade <= 0)
            {
                return BadRequest("Nova quantidade deve ser maior que zero.");
            }

            var compra = await _context.ItensCompra
                .FirstOrDefaultAsync(i => i.Id == id && i.EstabelecimentoId == request.EstabelecimentoId);
            if (compra == null)
            {
                return NotFound("Item de compra nao encontrado.");
            }

            var diferenca = request.NovaQuantidade - compra.Quantidade;

            // Busca o produto para validar estoque.
            var produto = await _context.PRODUTOS
                .FirstOrDefaultAsync(p => p.Id == compra.ProdutoId && p.EstabelecimentoId == request.EstabelecimentoId);
            if (produto == null)
            {
                return NotFound("Produto nao encontrado.");
            }

            // Se aumentou a quantidade, valida se tem estoque.
            if (diferenca > 0 && produto.Quantidade < diferenca)
            {
                return BadRequest("Estoque insuficiente para completar esta atualizacao.");
            }

            // Atualiza o estoque do produto.
            produto.Quantidade -= diferenca;

            // Atualiza a quantidade do item.
            compra.Quantidade = request.NovaQuantidade;

            _context.Entry(compra).State = EntityState.Modified;
            await _context.SaveChangesAsync();

            return Ok(new
            {
                mensagem = "Quantidade atualizada com sucesso.",
                itemId = compra.Id,
                novaQuantidade = compra.Quantidade,
                subtotal = compra.Subtotal
            });
        }

        // Deleta um item de compra (remove da compra).
        [HttpDelete("{id}")]
       
        public async Task<IActionResult> DeleteCompra(int id, [FromQuery] int estabelecimentoId)
        {
            if (estabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            var compra = await _context.ItensCompra
                .FirstOrDefaultAsync(i => i.Id == id && i.EstabelecimentoId == estabelecimentoId);
            if (compra == null)
            {
                return NotFound("Item de compra nao encontrado.");
            }

            // Recupera o estoque do produto.
            var produto = await _context.PRODUTOS
                .FirstOrDefaultAsync(p => p.Id == compra.ProdutoId && p.EstabelecimentoId == estabelecimentoId);
            if (produto != null)
            {
                produto.Quantidade += compra.Quantidade;
            }

            _context.ItensCompra.Remove(compra);
            await _context.SaveChangesAsync();

            return Ok(new { mensagem = "Item de compra removido e estoque recuperado." });
        }

        // ===== NOVOS ENDPOINTS PARA HISTÓRICO DE VENDAS =====

        // Retorna todo o histórico de vendas (para dashboard).
        [HttpGet("historico")]
        
        public async Task<ActionResult<IEnumerable<HistoricoVendas>>> GetHistoricoVendas([FromQuery] int estabelecimentoId)
        {
            if (estabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            var historico = await _context.HistoricoVendas
                .Where(h => h.EstabelecimentoId == estabelecimentoId)
                .OrderByDescending(h => h.DataVenda)
                .ToListAsync();
            return Ok(historico);
        }

        // Retorna histórico de vendas filtrado por data.
        [HttpGet("historico/data")]
        public async Task<ActionResult<IEnumerable<HistoricoVendas>>> GetHistoricoPorData([FromQuery] int estabelecimentoId, [FromQuery] DateTime dataInicio, [FromQuery] DateTime dataFim)
        
        {
            if (estabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            var historico = await _context.HistoricoVendas
                .Where(h => h.EstabelecimentoId == estabelecimentoId && h.DataVenda >= dataInicio && h.DataVenda <= dataFim)
                .OrderByDescending(h => h.DataVenda)
                .ToListAsync();
            
            return Ok(historico);
        }

        // Retorna histórico de vendas de um modo de atendimento específico.
        [HttpGet("historico/modo/{modo}")]
        public async Task<ActionResult<IEnumerable<HistoricoVendas>>> GetHistoricoPorModo(string modo, [FromQuery] int estabelecimentoId)
        {
            if (estabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            var historico = await _context.HistoricoVendas
                .Where(h => h.EstabelecimentoId == estabelecimentoId && h.ModoAtendimento == modo)
                .OrderByDescending(h => h.DataVenda)
                .ToListAsync();
            
            return Ok(historico);
        }

        // Retorna histórico de vendas de um produto específico.
        [HttpGet("historico/produto/{produtoId}")]
        
        public async Task<ActionResult<IEnumerable<HistoricoVendas>>> GetHistoricoPorProduto(int produtoId, [FromQuery] int estabelecimentoId)
        {
            if (estabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            var historico = await _context.HistoricoVendas
                .Where(h => h.EstabelecimentoId == estabelecimentoId && h.ProdutoId == produtoId)
                .OrderByDescending(h => h.DataVenda)
                .ToListAsync();
            
            return Ok(historico);
        }

        // ===================================================
    }

    // DTO para realizar uma compra.
    public class RealizarCompraRequest
    {
        public int EstabelecimentoId { get; set; }
        public int ClienteId { get; set; }
        public int ProdutoId { get; set; }
        public int Quantidade { get; set; }
    }

    // DTO para finalizar a compra.
    public class FinalizarCompraRequest
    {
        public int EstabelecimentoId { get; set; }
        public int ClienteId { get; set; }
    }

    // DTO para atualizar quantidade de um item de compra.
    public class AtualizarQuantidadeRequest
    {
        public int EstabelecimentoId { get; set; }
        public int NovaQuantidade { get; set; }
    }

    // DTO para atualizar o status do pedido em andamento.
    public class AtualizarStatusPedidoRequest
    {
        public int EstabelecimentoId { get; set; }
        public EnumStatusPedido StatusPedido { get; set; }
    }

    // DTO para atualizar o status do pedido no historico.

}
