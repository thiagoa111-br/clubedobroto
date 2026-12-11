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

O arquivo `.env` não deve ser enviado ao GitHub. Configure `DATABASE_URL` e `JWT_SECRET` diretamente no painel da plataforma. Para desenvolvimento local, copie `.env.example` para `.env` e preencha essas variáveis.

O mapa de entrega usa Leaflet e tiles do OpenStreetMap, sem chave de API. O endereço é digitado manualmente; o cliente pode marcar o ponto no mapa ou compartilhar a localização do dispositivo. O mapa inclui atribuição ao OpenStreetMap e depende da disponibilidade e da política de uso dos tiles comunitários; não deve ser usado para pré-carregamento ou alto volume automatizado.

O `schema.sql` adiciona as colunas de endereço de entrega de forma compatível com bancos existentes. Execute-o no PostgreSQL antes de publicar a nova versão.

## Assinaturas e informações públicas

A página inicial exibe produtos ativos da categoria `pacotes` cujo nome contém “Assinatura”. Os dados vêm do catálogo existente; o valor individual do plano é confirmado pelo WhatsApp. Ao renomear um plano pelo painel, mantenha a palavra “Assinatura” no título para que ele continue aparecendo na vitrine. O intervalo mensal, a taxa de entrega, o WhatsApp e o Instagram ficam em `public/js/store-config.js`, que também atualiza os links de contato nas páginas públicas. A área, o horário e os dados de contato estruturados para mecanismos de busca ficam no HTML da página inicial.

O painel `/admin` permite que contas com papel `editor` ou `admin` cadastrem e editem os produtos. Veja a seção abaixo para conceder o papel editorial à conta do responsável. A área, o horário, o Instagram e os links das páginas informativas também aparecem na página inicial e devem ser mantidos consistentes ao atualizar os dados da loja.

O pedido de assinatura é confirmado manualmente pelo WhatsApp; o site não cobra nem ativa renovação automática. Consulte as páginas **Como funciona** e **Privacidade** antes de alterar essas condições.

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