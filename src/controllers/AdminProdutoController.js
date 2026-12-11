const fs = require('fs');
const path = require('path');
const db = require('../config/db');
const adminMiddleware = require('../middlewares/adminMiddleware');

const diretorioImagens = path.join(__dirname, '..', '..', 'public', 'img');
const extensoesDeImagem = new Set(['.jpg', '.jpeg', '.jfif', '.png', '.webp', '.gif']);
const categoriasValidas = new Set(['microverdes', 'brotos', 'pacotes', 'esporte']);
const precoMaximo = 99999999.99;

function validarProduto(dados) {
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
    return { erro: 'Informe os dados do produto.' };
  }

  const nome = typeof dados.nome === 'string' ? dados.nome.trim() : '';
  const descricao = typeof dados.descricao === 'string' ? dados.descricao.trim() : '';
  const categoria = typeof dados.categoria === 'string' ? dados.categoria.trim().toLowerCase() : '';
  const precoTexto = String(dados.preco ?? '').trim();
  const preco = Number(precoTexto);

  if (!nome || nome.length > 150) {
    return { erro: 'Informe um nome com até 150 caracteres.' };
  }
  if (descricao.length > 5000) {
    return { erro: 'A descrição deve ter no máximo 5.000 caracteres.' };
  }
  if (!categoriasValidas.has(categoria)) {
    return { erro: 'Selecione uma categoria válida.' };
  }
  if (!/^\d+(\.\d{1,2})?$/.test(precoTexto) || !Number.isFinite(preco) || preco < 0 || preco > precoMaximo) {
    return { erro: 'Informe um preço válido, não negativo e com até duas casas decimais.' };
  }

  let imagemUrl = null;
  if (dados.imagem_url) {
    if (typeof dados.imagem_url !== 'string' || !dados.imagem_url.startsWith('/img/')) {
      return { erro: 'Selecione uma imagem existente na pasta de imagens do site.' };
    }

    let nomeArquivo;
    try {
      nomeArquivo = decodeURIComponent(dados.imagem_url.slice('/img/'.length));
    } catch (erro) {
      return { erro: 'A imagem selecionada não é válida.' };
    }

    if (
      !nomeArquivo ||
      nomeArquivo.includes('/') ||
      nomeArquivo.includes('\\') ||
      path.basename(nomeArquivo) !== nomeArquivo ||
      !extensoesDeImagem.has(path.extname(nomeArquivo).toLowerCase()) ||
      !fs.existsSync(path.join(diretorioImagens, nomeArquivo))
    ) {
      return { erro: 'A imagem selecionada não existe ou não é permitida.' };
    }

    imagemUrl = `/img/${encodeURIComponent(nomeArquivo)}`;
  }

  return {
    produto: {
      nome,
      descricao,
      categoria,
      preco,
      imagem_url: imagemUrl,
    },
  };
}

exports.listarProdutos = async (req, res) => {
  try {
    const resultado = await db.query(
      'SELECT id, nome, descricao, categoria, preco, imagem_url, ativo FROM produtos ORDER BY id DESC'
    );
    return res.json(resultado.rows);
  } catch (erro) {
    console.error('Erro ao listar produtos na administração:', erro);
    return res.status(500).json({ erro: 'Não foi possível carregar os produtos.' });
  }
};

exports.listarImagens = async (req, res) => {
  try {
    const arquivos = await fs.promises.readdir(diretorioImagens, { withFileTypes: true });
    const imagens = arquivos
      .filter((arquivo) => arquivo.isFile() && extensoesDeImagem.has(path.extname(arquivo.name).toLowerCase()))
      .map((arquivo) => ({
        nome: arquivo.name,
        url: `/img/${encodeURIComponent(arquivo.name)}`,
      }))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

    return res.json(imagens);
  } catch (erro) {
    console.error('Erro ao listar imagens para produtos:', erro);
    return res.status(500).json({ erro: 'Não foi possível carregar as imagens disponíveis.' });
  }
};

exports.criarProduto = async (req, res) => {
  const validacao = validarProduto(req.body);
  if (validacao.erro) return res.status(400).json({ erro: validacao.erro });

  const { nome, descricao, categoria, preco, imagem_url: imagemUrl } = validacao.produto;
  try {
    const resultado = await db.query(
      `INSERT INTO produtos (nome, descricao, categoria, preco, imagem_url)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, nome, descricao, categoria, preco, imagem_url, ativo`,
      [nome, descricao, categoria, preco, imagemUrl]
    );
    return res.status(201).json(resultado.rows[0]);
  } catch (erro) {
    console.error('Erro ao cadastrar produto:', erro);
    return res.status(500).json({ erro: 'Não foi possível cadastrar o produto.' });
  }
};

exports.editarProduto = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(400).json({ erro: 'Identificador de produto inválido.' });
  }

  const validacao = validarProduto(req.body);
  if (validacao.erro) return res.status(400).json({ erro: validacao.erro });

  const { nome, descricao, categoria, preco, imagem_url: imagemUrl } = validacao.produto;
  try {
    const resultado = await db.query(
      `UPDATE produtos
       SET nome = $1, descricao = $2, categoria = $3, preco = $4, imagem_url = $5
       WHERE id = $6
       RETURNING id, nome, descricao, categoria, preco, imagem_url, ativo`,
      [nome, descricao, categoria, preco, imagemUrl, id]
    );

    if (resultado.rows.length === 0) {
      return res.status(404).json({ erro: 'Produto não encontrado.' });
    }
    return res.json(resultado.rows[0]);
  } catch (erro) {
    console.error('Erro ao editar produto:', erro);
    return res.status(500).json({ erro: 'Não foi possível salvar as alterações do produto.' });
  }
};

exports.atualizarExposicao = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(400).json({ erro: 'Identificador de produto inválido.' });
  }
  if (typeof req.body?.ativo !== 'boolean') {
    return res.status(400).json({ erro: 'Informe se o produto deve ficar visível na exposição.' });
  }

  try {
    const resultado = await db.query(
      'UPDATE produtos SET ativo = $1 WHERE id = $2 RETURNING id, ativo',
      [req.body.ativo, id]
    );
    if (resultado.rows.length === 0) {
      return res.status(404).json({ erro: 'Produto não encontrado.' });
    }
    return res.json(resultado.rows[0]);
  } catch (erro) {
    console.error('Erro ao atualizar exposição do produto:', erro);
    return res.status(500).json({ erro: 'Não foi possível atualizar a exposição do produto.' });
  }
};

exports.excluirProduto = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(400).json({ erro: 'Identificador de produto inválido.' });
  }

  try {
    const resultado = await db.query('DELETE FROM produtos WHERE id = $1 RETURNING id', [id]);
    if (resultado.rows.length === 0) {
      return res.status(404).json({ erro: 'Produto não encontrado.' });
    }
    return res.status(204).end();
  } catch (erro) {
    console.error('Erro ao excluir produto:', erro);
    return res.status(500).json({ erro: 'Não foi possível excluir o produto.' });
  }
};

exports.criarSessao = (req, res) => {
  const token = req.headers.authorization.slice('Bearer '.length);
  const seguro = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  const cookie = `${adminMiddleware.ADMIN_SESSION_COOKIE}=${encodeURIComponent(token)}; Max-Age=900; Path=/admin; HttpOnly; SameSite=Strict${seguro}`;

  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Set-Cookie', cookie);
  return res.status(204).end();
};

exports.encerrarSessao = (req, res) => {
  const seguro = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  const cookie = `${adminMiddleware.ADMIN_SESSION_COOKIE}=; Max-Age=0; Path=/admin; HttpOnly; SameSite=Strict${seguro}`;

  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Set-Cookie', cookie);
  return res.status(204).end();
};
