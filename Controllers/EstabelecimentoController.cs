using BackEndSite1.Context;
using BackEndSite1.Dtos;
using BackEndSite1.models;
using BackEndSite1.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BackEndSite1.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class EstabelecimentoController : ControllerBase
    {
        private readonly OrganizadorContext _context;
        private readonly CloudinaryService _cloudinaryService;

        public EstabelecimentoController(OrganizadorContext context, CloudinaryService cloudinaryService)
        {
            _context = context;
            _cloudinaryService = cloudinaryService;
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var estabelecimento = await _context.estabelecimentos.FindAsync(id);
            if (estabelecimento == null)
            {
                return NotFound("Estabelecimento nao encontrado.");
            }

            return Ok(estabelecimento);
        }

        [HttpPut("{id}/configuracao")]
        public async Task<IActionResult> ConfigurarInicialmente(int id, [FromForm] EstabelecimentoCreateDto request)
        {
            if (id <= 0)
            {
                return BadRequest("Informe um id valido.");
            }

            var estabelecimento = await _context.estabelecimentos.FindAsync(id);
            if (estabelecimento == null)
            {
                return NotFound("Estabelecimento nao encontrado.");
            }

            if (estabelecimento.Status != EnumStatusEstabelecimento.Aprovado)
            {
                return BadRequest("O estabelecimento precisa estar aprovado pelo DEV.");
            }

            estabelecimento.Nome = request.Nome;
            estabelecimento.Email = request.Email;
            estabelecimento.GoogleId = request.GoogleId;
            estabelecimento.Telefone = request.Telefone;
            estabelecimento.Endereco = request.Endereco;
            estabelecimento.HorarioFuncionamento = request.HorarioFuncionamento;
            estabelecimento.ConfiguracaoInicialConcluida = true;

            if (request.Imagem != null && request.Imagem.Length > 0)
            {
                estabelecimento.ImagemUrl = await _cloudinaryService.UploadImagem(request.Imagem);
            }

            if (estabelecimento.EstabelecimentoId == 0)
            {
                estabelecimento.EstabelecimentoId = estabelecimento.Id;
            }

            await _context.SaveChangesAsync();
            return Ok(estabelecimento);
        }
    }
}