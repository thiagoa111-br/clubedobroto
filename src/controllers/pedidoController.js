const db = require('../config/db');

exports.reservarPedido = async (req, res) => {
  const { itens, valor_total } = req.body;

  if (!itens || !itens.length) {
    return res.status(400).json({ erro: 'O carrinho está vazio.' });
  }

  try {
    const resultado = await db.query(
      'INSERT INTO pedidos (cliente_id, itens, valor_total, status) VALUES ($1, $2, $3, $4) RETURNING *',
      [req.clienteId, JSON.stringify(itens), valor_total, 'Reservado']
    );

    res.status(201).json(resultado.rows[0]);
  } catch (erro) {
    console.error('Erro ao reservar pedido:', erro);
    res.status(500).json({ erro: 'Erro interno ao registrar sua reserva.' });
  }
};

exports.meusPedidos = async (req, res) => {
  try {
    const resultado = await db.query(
      'SELECT id, itens, valor_total, status, criado_em FROM pedidos WHERE cliente_id = $1 ORDER BY id DESC',
      [req.clienteId]
    );

    res.json(resultado.rows);
  } catch (erro) {
    console.error('Erro ao buscar pedidos do cliente:', erro);
    res.status(500).json({ erro: 'Erro interno ao listar suas reservas.' });
  }
};