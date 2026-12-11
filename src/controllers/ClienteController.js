const db = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is required');
}

exports.cadastrar = async (req, res) => {
  const { nome, email, whatsapp, senha } = req.body;

  if (!nome || !email || !whatsapp || !senha) {
    return res.status(400).json({ erro: 'Preencha todos os campos obrigatórios.' });
  }

  try {
    const emailNormalizado = email.trim().toLowerCase();

    // Verifica se o e-mail já existe no banco
    const existente = await db.query('SELECT id FROM clientes WHERE email = $1', [emailNormalizado]);
    if (existente.rows.length > 0) {
      return res.status(409).json({ erro: 'Este e-mail já está cadastrado. Tente fazer login.' });
    }

    // Criptografa a senha antes de salvar
    const senhaHash = await bcrypt.hash(senha, 10);

    const resultado = await db.query(
      'INSERT INTO clientes (nome, email, whatsapp, senha_hash) VALUES ($1, $2, $3, $4) RETURNING id, nome, email, whatsapp',
      [nome.trim(), emailNormalizado, whatsapp.trim(), senhaHash]
    );

    const cliente = resultado.rows[0];
    const token = jwt.sign({ id: cliente.id, nome: cliente.nome }, JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({ cliente, token });
  } catch (erro) {
    console.error('Erro ao cadastrar cliente:', erro);
    res.status(500).json({ erro: 'Erro interno ao realizar o cadastro.' });
  }
};

exports.login = async (req, res) => {
  const { email, senha } = req.body;

  if (!email || !senha) {
    return res.status(400).json({ erro: 'Informe seu e-mail e senha.' });
  }

  try {
    const resultado = await db.query('SELECT * FROM clientes WHERE email = $1', [email.trim().toLowerCase()]);

    if (resultado.rows.length === 0) {
      return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
    }

    const cliente = resultado.rows[0];
    const senhaValida = await bcrypt.compare(senha, cliente.senha_hash);

    if (!senhaValida) {
      return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
    }

    const token = jwt.sign({ id: cliente.id, nome: cliente.nome }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      cliente: {
        id: cliente.id,
        nome: cliente.nome,
        email: cliente.email,
        whatsapp: cliente.whatsapp,
      },
      token,
    });
  } catch (erro) {
    console.error('Erro no login:', erro);
    res.status(500).json({ erro: 'Erro interno ao fazer login.' });
  }
};

exports.alterarSenha = async (req, res) => {
  const { senhaAtual, novaSenha } = req.body;

  if (typeof senhaAtual !== 'string' || typeof novaSenha !== 'string' || !senhaAtual || !novaSenha) {
    return res.status(400).json({ erro: 'Informe a senha atual e a nova senha.' });
  }

  if (novaSenha.length < 12) {
    return res.status(400).json({ erro: 'A nova senha deve ter pelo menos 12 caracteres.' });
  }

  if (senhaAtual === novaSenha) {
    return res.status(400).json({ erro: 'A nova senha deve ser diferente da senha atual.' });
  }

  try {
    const resultado = await db.query(
      'SELECT senha_hash FROM clientes WHERE id = $1',
      [req.clienteId]
    );
    const cliente = resultado.rows[0];

    if (!cliente) {
      return res.status(404).json({ erro: 'Conta não encontrada.' });
    }

    const senhaValida = await bcrypt.compare(senhaAtual, cliente.senha_hash);
    if (!senhaValida) {
      return res.status(401).json({ erro: 'A senha atual está incorreta.' });
    }

    const senhaHash = await bcrypt.hash(novaSenha, 10);
    await db.query(
      'UPDATE clientes SET senha_hash = $1 WHERE id = $2',
      [senhaHash, req.clienteId]
    );

    return res.json({ mensagem: 'Senha alterada com sucesso.' });
  } catch (erro) {
    console.error('Erro ao alterar senha:', erro);
    return res.status(500).json({ erro: 'Não foi possível alterar a senha.' });
  }
};