using BackEndSite1.models;

namespace BackEndSite1.models
{
    public class Cliente
    {
        public int Id { get; set; }
        public int EstabelecimentoId { get; set; }
        public string? Nome { get; set; }
        public string? Email { get; set; }
        public string SenhaHash { get; set; } = string.Empty;
        public string ClienteToken { get; set; } = string.Empty;
        public bool Anonimo { get; set; }
        public string? Telefone { get; set; }
        public EnumModoCliente ModoCliente { get; set; }
        public string? Endereco { get; set; }
        public string? Observacao { get; set; }
        public int? NumeroMesa { get; set; }
        public string ObterLocalAtendimento()
        {
            return ModoCliente switch
            {
                EnumModoCliente.Delivery => Endereco ?? "Endereco nao informado",
                EnumModoCliente.Mesa => NumeroMesa is not null ? $"Mesa {NumeroMesa}" : "Mesa nao informada",
                _ => "Retirada no balcao"
            };
        }

        // Valida os dados obrigatorios para cada modo de atendimento.
        public bool ValidarModoAtendimento(out string mensagem)
        {
            if (ModoCliente == EnumModoCliente.Delivery && string.IsNullOrWhiteSpace(Endereco))
            {
                mensagem = "Para delivery, informe o endereco.";
                return false;
            }

            if (ModoCliente == EnumModoCliente.Mesa && (NumeroMesa is null || NumeroMesa <= 0))
            {
                mensagem = "Para mesa, informe um numero de mesa valido.";
                return false;
            }

            mensagem = "Modo de atendimento valido.";
            return true;
        }
        
        // Lista de itens que o cliente comprou.
        public List<ItensCompra> Carrinho { get; set; } = new();

        // Realiza a compra de um produto, validando quantidade e estoque.
        public bool ComprarProduto(PRODUTOS produto, int quantidade, out string mensagem)
        {
            // Valida se os dados de atendimento estao corretos antes de comprar.
            if (!ValidarModoAtendimento(out mensagem))
            {
                return false;
            }

            // Nao permite compra com quantidade zero ou negativa.
            if (quantidade <= 0)
            {
                mensagem = "A quantidade deve ser maior que zero.";
                return false;
            }

            // Bloqueia a compra se nao houver estoque suficiente.
            if (produto.Quantidade < quantidade)
            {
                mensagem = "Estoque insuficiente para este produto.";
                return false;
            }

            // Baixa o estoque apos validar a compra.
            produto.Quantidade -= quantidade;

            // Verifica se o produto ja existe no carrinho do cliente.
            var itemExistente = Carrinho.FirstOrDefault(i => i.ProdutoId == produto.Id);
            if (itemExistente is null)
            {
                // Se nao existir, cria um novo item de compra.
                Carrinho.Add(new ItensCompra
                {
                    EstabelecimentoId = produto.EstabelecimentoId,
                    ProdutoId = produto.Id,
                    NomeProduto = produto.Nome,
                    Quantidade = quantidade,
                    ValorUnitario = produto.PrecoDeVenda
                });
            }
            else
            {
                // Se ja existir, soma a nova quantidade ao item atual.
                itemExistente.Quantidade += quantidade;
            }

            mensagem = "Compra realizada com sucesso.";
            return true;
        }
    }
}
