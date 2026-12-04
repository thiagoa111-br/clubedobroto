const express = require('express');
const router = express.Router();

const produtoController = require('../controllers/ProdutoController');
const clienteController = require('../controllers/ClienteController');
const pedidoController = require('../controllers/pedidoController');
const authMiddleware = require('../middlewares/authMiddleware');

// Catálogo público
router.get('/api/produtos', produtoController.listarProdutos);

// Cadastro e Login de Clientes
router.post('/api/clientes/cadastro', clienteController.cadastrar);
router.post('/api/clientes/login', clienteController.login);

// Reservas (rotas protegidas - exigem cliente logado)
router.post('/api/pedidos', authMiddleware, pedidoController.reservarPedido);
router.get('/api/pedidos/meus', authMiddleware, pedidoController.meusPedidos);

module.exports = router;