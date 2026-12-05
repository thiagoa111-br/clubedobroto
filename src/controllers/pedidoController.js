const db = require('../config/db');

exports.reservarPedido = async (req, res) => {
  const { itens } = req.body;

  // 1. Validação inicial do carrinho
  if (!Array.isArray(itens) || itens.length === 0) {
    return res.status(400).json({ erro: 'O carrinho está vazio.' });
  }

  // Valida se todos os itens têm ID e quantidade inteira positiva
  for (const item of itens) {
    if (!item.produto_id || !Number.isInteger(item.quantidade) || item.quantidade <= 0) {
      return res.status(400).json({ erro: 'Dados dos itens inválidos no carrinho.' });
    }
  }

  try {
    // 2. Agrupa quantidades caso o mesmo produto venha duplicado no array
    const quantidadesPorId = {};
    for (const item of itens) {
      quantidadesPorId[item.produto_id] = (quantidadesPorId[item.produto_id] || 0) + item.quantidade;
    }

    const idsProdutos = Object.keys(quantidadesPorId).map(Number);

    // 3. Busca os produtos reais no banco em uma única query
    const resultadoProdutos = await db.query(
      'SELECT id, nome, preco FROM produtos WHERE id = ANY($1::int[])',
      [idsProdutos]
    );

    // Verifica se algum ID enviado não existe no banco
    if (resultadoProdutos.rows.length !== idsProdutos.length) {
      return res.status(404).json({ erro: 'Um ou mais produtos do carrinho não foram encontrados.' });
    }

    // 4. Monta os itens verificados e calcula o total em centavos (evita bugs de ponto flutuante)
    let totalCentavos = 0;
    const itensVerificados = resultadoProdutos.rows.map((produto) => {
      const quantidade = quantidadesPorId[produto.id];
      const precoUnitario = Number(produto.preco);
      const subtotalCentavos = Math.round(precoUnitario * 100) * quantidade;

      totalCentavos += subtotalCentavos;

      return {
        produto_id: produto.id,
        nome: produto.nome,
        preco_unitario: precoUnitario,
        quantidade,
        subtotal: Number((subtotalCentavos / 100).toFixed(2)),
      };
    });

    const valorTotal = Number((totalCentavos / 100).toFixed(2));

    // 5. Salva o pedido com os dados auditados pelo servidor
    const resultadoPedido = await db.query(
      'INSERT INTO pedidos (cliente_id, itens, valor_total, status) VALUES ($1, $2, $3, $4) RETURNING *',
      [req.clienteId, JSON.stringify(itensVerificados), valorTotal, 'Reservado']
    );

    return res.status(201).json(resultadoPedido.rows[0]);
  } catch (erro) {
    console.error('Erro ao reservar pedido:', erro);
    return res.status(500).json({ erro: 'Erro interno ao registrar sua reserva.' });
  }
};

exports.meusPedidos = async (req, res) => {
  try {
    const resultado = await db.query(
      'SELECT id, itens, valor_total, status, criado_em FROM pedidos WHERE cliente_id = $1 ORDER BY id DESC',
      [req.clienteId]
    );

    return res.json(resultado.rows);
  } catch (erro) {
    console.error('Erro ao buscar pedidos do cliente:', erro);
    return res.status(500).json({ erro: 'Erro interno ao listar suas reservas.' });
  }
};