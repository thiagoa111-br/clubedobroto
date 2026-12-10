# 🌱 Clube do Broto — Sistema Web

Aplicação web desenvolvida para gestão e apresentação de microverdes do **Clube do Broto**, estruturada com back-end em Node.js seguindo o padrão arquitetural MVC e persistência de dados em PostgreSQL.

## 🚀 Tecnologias Utilizadas
- **Back-end:** Node.js, Express
- **Banco de Dados:** PostgreSQL (PG)
- **Front-end:** HTML5, CSS3, JavaScript
- **Arquitetura & Segurança:** Padrão MVC (`controllers`, `routes`, `middlewares`), variáveis de ambiente (`.env`) e autenticação

## 📁 Estrutura do Projeto
- `public/` — Arquivos estáticos e scripts do lado do cliente
- `src/config/` — Configurações de conexão com o banco de dados
- `src/controllers/` — Regras de negócio (ex: `ProdutoController`, `ClienteController`)
- `src/middlewares/` — Validações e controle de autenticação (`authMiddleware`)
- `src/routes/` — Definição das rotas da API e páginas
- `src/views/` — Telas e templates da aplicação

## ⚙️ Como executar localmente
1. Clone este repositório:
   ```bash
   git clone [https://github.com/thiagoa111-br/clubedobroto.git](https://github.com/thiagoa111-br/clubedobroto.git)

## ☁️ Deploy gratuito no Render

1. Crie uma conta no [Render](https://render.com/) e conecte este repositório do GitHub.
2. Crie um banco PostgreSQL gratuito em [Neon](https://neon.com/) ou mantenha o banco existente no Aiven.
3. Execute o arquivo `schema.sql` no banco para criar as tabelas.
4. Em Render, selecione **New > Blueprint** e escolha `render.yaml`.
5. Informe a URL completa do PostgreSQL em `DATABASE_URL`.
6. Aguarde o deploy e abra a URL fornecida pelo Render.

O arquivo `.env` não deve ser enviado ao GitHub. Configure `DATABASE_URL` e `JWT_SECRET` diretamente no painel da plataforma.

## Administração de produtos

Para autorizar administradores, configure `ADMIN_EMAILS` no `.env` local ou nas variáveis de ambiente da hospedagem com o e-mail de uma conta de cliente já cadastrada. Para mais de um administrador, separe os e-mails por vírgula. Não coloque essa configuração no código nem a envie ao GitHub.

Depois de entrar no site com uma dessas contas, use o botão **Produtos** no cabeçalho. A página administrativa e as rotas de cadastro, edição e exclusão verificam a autorização no servidor.