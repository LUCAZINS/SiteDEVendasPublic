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
    public class CategoriaController : ControllerBase
    {
        private readonly OrganizadorContext _context;
        private readonly CloudinaryService _cloudinaryService;
        private readonly ILogger<CategoriaController> _logger;

        public CategoriaController(OrganizadorContext context, CloudinaryService cloudinaryService, ILogger<CategoriaController> logger)
        {
            _context = context;
            _cloudinaryService = cloudinaryService;
            _logger = logger;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<CATEGORIAS>>> GetCategorias([FromQuery] int estabelecimentoId)
        {
            if (estabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            var categorias = await _context.CATEGORIAS
                .Where(c => c.EstabelecimentoId == estabelecimentoId)
                .ToListAsync();

            return Ok(categorias);
        }

        [HttpPost]
        public async Task<ActionResult<CATEGORIAS>> PostCategoria([FromForm] CategoriaCreateDto dto)
        {
            if (dto.EstabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            if (string.IsNullOrWhiteSpace(dto.Nome))
            {
                return BadRequest("Informe o nome da categoria.");
            }

            string? imagemUrl = null;
            if (dto.Imagem != null && dto.Imagem.Length > 0)
            {
                imagemUrl = await _cloudinaryService.UploadImagem(dto.Imagem);
            }

            var categoria = new CATEGORIAS
            {
                EstabelecimentoId = dto.EstabelecimentoId,
                Nome = dto.Nome.Trim(),
                ImagemUrl = imagemUrl
            };

            _context.CATEGORIAS.Add(categoria);
            await _context.SaveChangesAsync();
            return CreatedAtAction(nameof(GetCategorias), new { estabelecimentoId = dto.EstabelecimentoId }, categoria);
        }

        [HttpPut("{id}")]
        public async Task<ActionResult<CATEGORIAS>> PutCategoria(int id, [FromForm] CategoriaUpdateDto dto)
        {
            var categoria = await _context.CATEGORIAS.FindAsync(id);
            if (categoria == null)
            {
                return NotFound("Categoria nao encontrada.");
            }

            if (dto.EstabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            if (string.IsNullOrWhiteSpace(dto.Nome))
            {
                return BadRequest("Informe o nome da categoria.");
            }

            categoria.EstabelecimentoId = dto.EstabelecimentoId;
            categoria.Nome = dto.Nome.Trim();

            if (dto.Imagem != null && dto.Imagem.Length > 0)
            {
                categoria.ImagemUrl = await _cloudinaryService.UploadImagem(dto.Imagem);
            }

            await _context.SaveChangesAsync();
            return Ok(categoria);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteCategoria(int id)
        {
            _logger.LogInformation("DeleteCategoria called for id={Id}", id);
            var categoria = await _context.CATEGORIAS.FindAsync(id);
            if (categoria == null)
            {
                _logger.LogWarning("Categoria not found for id={Id}", id);
                return NotFound("Categoria nao encontrada.");
            }

            _context.CATEGORIAS.Remove(categoria);
            await _context.SaveChangesAsync();
            _logger.LogInformation("Categoria id={Id} excluida com sucesso.", id);
            return Ok(new { mensagem = "Categoria excluida com sucesso." });
        }
    }
}
