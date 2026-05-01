using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using BackEndSite1.Context;
using BackEndSite1.models;

namespace BackEndSite1.Controllers
{
    // Controller responsavel por gerenciar clientes (CRUD).
    [ApiController]
    [Route("api/[controller]")]
    public class ClienteController : ControllerBase
    {
        private readonly OrganizadorContext _context;

        public ClienteController(OrganizadorContext context)
        {
            _context = context;
        }

        // Retorna todos os clientes.
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Cliente>>> GetClientes([FromQuery] int estabelecimentoId)
        {
            
            if (estabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }
                
            // Inclui a lista de itens de compra de cada cliente.
            var clientes = await _context.Cliente
            
                .Include(c => c.Carrinho)
                .Where(c => c.EstabelecimentoId == estabelecimentoId)                                  
                .ToListAsync();
                
                return Ok(clientes);
            
        }

        // Retorna um cliente especifico pelo Id.
        [HttpGet("{id}")]
        public async Task<ActionResult<Cliente>> GetClienteById(int id, [FromQuery] int estabelecimentoId)
        {

            if (estabelecimentoId <= 0)
            {
            return BadRequest("Informe um estabelecimentoId valido.");
            }
            var cliente = await _context.Cliente
                .Include(c => c.Carrinho)
                .FirstOrDefaultAsync(c => c.Id == id && c.EstabelecimentoId == estabelecimentoId);

            if (cliente == null)
            {
                return NotFound("Cliente nao encontrado.");
            }

            return Ok(cliente);
        }

        // Cria um novo cliente.
        [HttpPost]
        public async Task<ActionResult<Cliente>> PostCliente(Cliente cliente)
        {
        
            if (cliente.EstabelecimentoId <= 0)
            {
            return BadRequest("Informe um estabelecimentoId valido.");
            }
            
            // Valida se o modo de atendimento tem dados obrigatorios.
            if (!cliente.ValidarModoAtendimento(out var mensagem))
            {
                return BadRequest(mensagem);
            }

            _context.Cliente.Add(cliente);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetClienteById), new { id = cliente.Id }, cliente);
        }

        // Atualiza um cliente existente.
        [HttpPut("{id}")]
        public async Task<IActionResult> PutCliente(int id, [FromBody] Cliente cliente)
        {
            if (cliente.EstabelecimentoId <= 0)
            {
            return BadRequest("Informe um estabelecimentoId valido.");
            }
            if (id != cliente.Id)
            {
                return BadRequest("Id do cliente nao corresponde.");
            }

            // Verifica se o cliente pertence ao estabelecimento
            var clienteExistente = await _context.Cliente
                .FirstOrDefaultAsync(c => c.Id == id && c.EstabelecimentoId == cliente.EstabelecimentoId);
            
            if (clienteExistente == null)
            {
                return NotFound("Cliente nao encontrado.");
            }

            // Valida se o modo de atendimento tem dados obrigatorios.
            if (!cliente.ValidarModoAtendimento(out var mensagem))
            {
                return BadRequest(mensagem);
            }

            _context.Entry(cliente).State = EntityState.Modified;

            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                if (!ClienteExists(id))
                {
                    return NotFound();
                }
                throw;
            }

            return NoContent();
        }

        // Deleta um cliente.
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteCliente(int id, [FromQuery] int estabelecimentoId)
        {
            if (estabelecimentoId <= 0)
            {
            return BadRequest("Informe um estabelecimentoId valido.");
            }
            var cliente = await _context.Cliente
                .FirstOrDefaultAsync(c => c.Id == id && c.EstabelecimentoId == estabelecimentoId);
            if (cliente == null)
            {
                return NotFound("Cliente nao encontrado.");
            }

            _context.Cliente.Remove(cliente);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        // Verifica se um cliente existe.
        private bool ClienteExists(int id)
        {
            return _context.Cliente.Any(c => c.Id == id);
        }
    }
}
