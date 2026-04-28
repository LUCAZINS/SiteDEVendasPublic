using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using BackEndSite1.Context;
using BackEndSite1.models;
using BackEndSite1.Services;
using BackEndSite1.Dtos;
namespace BackEndSite1.Controllers


{
    [ApiController]
    [Route("api/[controller]")]
    public class ProdutoController : ControllerBase
    {
        private readonly OrganizadorContext _context;
        private readonly CloudinaryService _cloudinaryService;

        public ProdutoController(
            OrganizadorContext context,
            CloudinaryService cloudinaryService)
        {
            _context = context;
            _cloudinaryService = cloudinaryService;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<PRODUTOS>>> GetProdutos([FromQuery] int estabelecimentoId)
        {
            if (estabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            var produtos = await _context.PRODUTOS
                .Include(p => p.Tamanhos)
                .Where(p => p.EstabelecimentoId == estabelecimentoId)
                .ToListAsync();
            return Ok(produtos);
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<PRODUTOS>> GetProdutoById(int id, [FromQuery] int estabelecimentoId)
        {
            if (estabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            var produto = await _context.PRODUTOS
                .Include(p => p.Tamanhos)
                .FirstOrDefaultAsync(p => p.Id == id && p.EstabelecimentoId == estabelecimentoId);

            if (produto == null)
            {
                return NotFound("Produto nao encontrado.");
            }

            return Ok(produto);
        }

        [HttpPost]
        public async Task<ActionResult<PRODUTOS>> PostProduto([FromForm] ProdutoCreateDto dto)
        {
            if (dto.EstabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            if (dto.PrecoDeCusto <= 0 || dto.PrecoDeVenda <= 0)
            {
                return BadRequest("Precos devem ser maiores que zero.");
            }

            if (dto.Quantidade < 0)
            {
                return BadRequest("Quantidade nao pode ser negativa.");
            }

            string? imagemUrl = null;

            if (dto.Imagem != null && dto.Imagem.Length > 0)
            {
                imagemUrl = await _cloudinaryService.UploadImagem(dto.Imagem);
            }

            var produto = new PRODUTOS
            {
                EstabelecimentoId = dto.EstabelecimentoId,
                Categoria = dto.Categoria,
                Nome = dto.Nome,
                Descricao = dto.Descricao,
                PrecoDeCusto = dto.PrecoDeCusto,
                PrecoDeVenda = dto.PrecoDeVenda,
                Quantidade = dto.Quantidade,
                EstoqueMinimo = dto.EstoqueMinimo,
                UnidadeMedida = dto.UnidadeMedida,
                Status = dto.Status,
                ImagemUrl = imagemUrl
            };

            _context.PRODUTOS.Add(produto);
            await _context.SaveChangesAsync();

            await SaveProdutoTamanhosAsync(produto.Id, dto.TamanhosJson);

            return CreatedAtAction(nameof(GetProdutoById), new { id = produto.Id }, produto);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> PutProduto(int id, [FromForm] ProdutoCreateDto dto)
        {
            if (dto.EstabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            var produto = await _context.PRODUTOS
                .Include(p => p.Tamanhos)
                .FirstOrDefaultAsync(p => p.Id == id && p.EstabelecimentoId == dto.EstabelecimentoId);

            if (produto == null)
            {
                return NotFound("Produto nao encontrado.");
            }

            if (dto.PrecoDeCusto <= 0 || dto.PrecoDeVenda <= 0)
            {
                return BadRequest("Precos devem ser maiores que zero.");
            }

            if (dto.Quantidade < 0)
            {
                return BadRequest("Quantidade nao pode ser negativa.");
            }

            produto.Nome = dto.Nome;
            produto.Categoria = dto.Categoria;
            produto.Descricao = dto.Descricao;
            produto.PrecoDeCusto = dto.PrecoDeCusto;
            produto.PrecoDeVenda = dto.PrecoDeVenda;
            produto.Quantidade = dto.Quantidade;
            produto.EstoqueMinimo = dto.EstoqueMinimo;
            produto.UnidadeMedida = dto.UnidadeMedida;
            produto.Status = dto.Status;
            produto.EstabelecimentoId = dto.EstabelecimentoId;

            if (dto.Imagem != null && dto.Imagem.Length > 0)
            {
                produto.ImagemUrl = await _cloudinaryService.UploadImagem(dto.Imagem);
            }

            await _context.SaveChangesAsync();
            await SaveProdutoTamanhosAsync(produto.Id, dto.TamanhosJson);

            return NoContent();
        }

        private async Task SaveProdutoTamanhosAsync(int produtoId, string? tamanhosJson)
        {
            var existing = await _context.TAMANHOS_PRODUTO.Where(t => t.ProdutoId == produtoId).ToListAsync();
            _context.TAMANHOS_PRODUTO.RemoveRange(existing);

            if (!string.IsNullOrWhiteSpace(tamanhosJson))
            {
                try
                {
                    var tamanhos = JsonSerializer.Deserialize<List<ProdutoTamanhoDto>>(tamanhosJson);
                    if (tamanhos != null)
                    {
                        foreach (var item in tamanhos)
                        {
                            _context.TAMANHOS_PRODUTO.Add(new TAMANHOS_PRODUTO
                            {
                                ProdutoId = produtoId,
                                Nome = item.Nome,
                                ConsumoQuantidade = item.ConsumoQuantidade,
                                UnidadeMedida = item.UnidadeMedida,
                                PrecoDeVenda = item.PrecoDeVenda
                            });
                        }
                    }
                }
                catch
                {
                    // Ignora dados de tamanhos invalidos.
                }
            }

            await _context.SaveChangesAsync();
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteProduto(int id, [FromQuery] int estabelecimentoId)
        {
            if (estabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            var produto = await _context.PRODUTOS
                .FirstOrDefaultAsync(p => p.Id == id && p.EstabelecimentoId == estabelecimentoId);
            if (produto == null)
            {
                return NotFound("Produto nao encontrado.");
            }

            _context.PRODUTOS.Remove(produto);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        private bool ProdutoExists(int id)
        {
            return _context.PRODUTOS.Any(p => p.Id == id);
        }
    }
}