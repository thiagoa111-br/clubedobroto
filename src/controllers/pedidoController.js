const db = require('../config/db');

exports.criarPedido = async (req, res) => {
  const { cliente_nome, cliente_whatsapp, itens, valor_total } = req.body;

  try {
    const resultado = await db.query(
      'INSERT INTO pedidos (cliente_nome, cliente_whatsapp, itens, valor_total) VALUES ($1, $2, $3, $4) RETURNING *',
      [cliente_nome, cliente_whatsapp, JSON.stringify(itens), valor_total]
    );
    res.status(201).json(resultado.rows[0]);
  } catch (erro) {
    console.error('Erro ao registrar pedido:', erro);
    res.status(500).json({ erro: 'Erro interno ao registrar pedido.' });
  }
};

exports.listarPedidos = async (req, res) => {
  try {
    const resultado = await db.query('SELECT * FROM pedidos ORDER BY id DESC');
    res.json(resultado.rows);
  } catch (erro) {
    console.error('Erro ao listar pedidos:', erro);
    res.status(500).json({ erro: 'Erro interno ao listar pedidos.' });
  }
};