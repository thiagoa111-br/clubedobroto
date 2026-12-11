const db = require('../config/db');

exports.listarProdutos = async (req, res) => {
  try {
    const resultado = await db.query('SELECT * FROM produtos WHERE ativo = TRUE ORDER BY id ASC');
    res.json(resultado.rows);
  } catch (erro) {
    console.error('Erro ao buscar produtos:', erro);
    res.status(500).json({ erro: 'Erro interno ao listar produtos.' });
  }
};