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

O arquivo `.env` não deve ser enviado ao GitHub. Configure `DATABASE_URL`, `JWT_SECRET` e `GOOGLE_MAPS_API_KEY` diretamente no painel da plataforma. Para habilitar sugestões e mapa, ative o faturamento e as APIs **Maps JavaScript API** e **Places API** no Google Cloud, e restrinja a chave aos domínios do site e a essas APIs. A chave é entregue ao navegador para carregar o mapa; não a trate como segredo e não a deixe sem restrições.

Para desenvolvimento local, copie `.env.example` para `.env` e preencha as variáveis. Sem `GOOGLE_MAPS_API_KEY`, o cadastro continua disponível com endereço manual e localização do dispositivo, e a tela informa que o mapa/autocomplete não está habilitado.

O `schema.sql` adiciona as colunas de endereço de entrega de forma compatível com bancos existentes. Execute-o no PostgreSQL antes de publicar a nova versão.

## Papéis e administração de produtos

Novos clientes recebem o papel `customer`. Os papéis `editor` e `admin` podem acessar o painel de produtos; o papel é consultado no banco em cada requisição protegida, portanto não depende de uma lista de e-mails nem de um valor confiado pelo navegador.

Para ativar o primeiro editor:

1. Execute o arquivo `schema.sql` no PostgreSQL para adicionar a coluna `clientes.role`.
2. Crie a conta pelo formulário do site.
3. No SQL editor do banco, atribua o papel à conta cadastrada, substituindo o e-mail de exemplo:
   ```sql
   UPDATE clientes
   SET role = 'editor'
   WHERE lower(email) = lower('thiago@example.com')
   RETURNING id, nome, role;
   ```
4. Saia e entre novamente no site. O botão **Produtos** aparecerá para a conta autorizada.

Não disponibilize uma rota pública para alterar papéis. Atribua ou revogue papéis diretamente por um operador autorizado no banco. As rotas de criação, edição, exposição e exclusão de produtos verificam o papel no servidor. **Ocultar** retira o produto da vitrine sem apagá-lo.