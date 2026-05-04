# Site de Vendas

Aplicacao full stack para gestao de estabelecimentos, produtos, categorias, pedidos, clientes e notas fiscais manuais. O projeto usa ASP.NET Core no backend, PostgreSQL com Entity Framework Core e Angular no frontend.

## Tecnologias

- .NET 10 / ASP.NET Core Web API
- Entity Framework Core 10
- PostgreSQL
- Angular 21
- Cloudinary para upload de imagens
- Autenticacao Google e login manual de desenvolvimento
- Docker multi-stage para build do frontend e publicacao do backend

## Estrutura

```text
Controllers/   Endpoints da API
Dtos/          Objetos de entrada e resposta
models/        Entidades do dominio
context/       DbContext do Entity Framework
service/       Servicos auxiliares
frontend/      Aplicacao Angular
Migrations/    Migrations do banco de dados
wwwroot/       Arquivos estaticos publicados
```

## Configuracao

Copie o arquivo de exemplo e preencha com os seus valores locais:

```bash
cp appsettings.Example.json appsettings.Development.json
```

Principais chaves:

- `ConnectionStrings:ConexaoPadrao`: conexao PostgreSQL.
- `CloudinarySettings`: credenciais do Cloudinary.
- `Authentication:Google`: credenciais OAuth do Google.
- `Authentication:DevEmails` e `Authentication:DevManualPassword`: acesso manual para ambiente de desenvolvimento.

Importante: nao suba credenciais reais para o GitHub. Se alguma senha, token ou secret ja foi exposto em commit anterior, gere novos valores nos provedores correspondentes antes de publicar o repositorio.

## Como Rodar Localmente

Backend:

```bash
dotnet restore
dotnet ef database update
dotnet run
```

Frontend:

```bash
cd frontend
npm install
npm start
```

Por padrao, o Angular sobe em `http://localhost:4200`. O backend usa as URLs configuradas pelo ASP.NET, normalmente `http://localhost:5000` ou `https://localhost:5001` em desenvolvimento.

## Build

Backend:

```bash
dotnet build
```

Frontend:

```bash
cd frontend
npm run build
```

Docker:

```bash
docker build -t site-de-vendas .
docker run -p 8080:8080 --env PORT=8080 site-de-vendas
```

## Banco de Dados

O projeto possui migrations do Entity Framework em `Migrations/`. O `Program.cs` tambem executa alguns comandos SQL de compatibilidade no startup, criando/ajustando colunas e tabelas caso necessario. Para producao, revise esse comportamento antes de apontar para um banco com dados importantes.

## Antes de Subir Para o GitHub

1. Confira se `appsettings.Development.json` tem apenas credenciais locais e nao sera versionado.
2. Rode `git status --short` e verifique se `bin/`, `obj/`, `.nuget/`, `.dotnet/`, `tmp-build-check/`, `uploads/` e `node_modules/` nao aparecem como arquivos a commitar.
3. Rode `dotnet build` e `npm run build` dentro de `frontend`.
4. Gere novas credenciais para qualquer secret que ja tenha ficado salvo em arquivos locais ou commits antigos.

## Observacoes de Seguranca

- A politica CORS atual permite qualquer origem (`AllowAnyOrigin`). Isso facilita o desenvolvimento, mas em producao o ideal e restringir para o dominio real do frontend.
- O Swagger fica ativo apenas em ambiente de desenvolvimento.
- Uploads gerados localmente ficam ignorados pelo Git para evitar publicar dados de clientes ou notas fiscais.
