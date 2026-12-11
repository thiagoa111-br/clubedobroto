const express = require('express');
const path = require('path');
const router = express.Router();

const produtoController = require('../controllers/produtoController');
const adminProdutoController = require('../controllers/AdminProdutoController');
const clienteController = require('../controllers/ClienteController');
const pedidoController = require('../controllers/pedidoController');
const authMiddleware = require('../middlewares/authMiddleware');
const adminMiddleware = require('../middlewares/adminMiddleware');

// Catálogo público
router.get('/api/produtos', produtoController.listarProdutos);

// Administração de produtos (acesso autorizado pelo e-mail configurado no servidor)
router.get('/admin', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
}, adminMiddleware.verificarPaginaAdmin, (req, res) => {
  return res.sendFile(path.join(__dirname, '..', 'views', 'admin.html'));
});
router.get('/api/admin/acesso', authMiddleware, adminMiddleware, (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  return res.json({ administrador: true, role: req.clienteRole });
});
router.post('/api/admin/sessao', authMiddleware, adminMiddleware, adminProdutoController.criarSessao);
router.delete('/api/admin/sessao', authMiddleware, adminMiddleware, adminProdutoController.encerrarSessao);
router.get('/api/admin/produtos', authMiddleware, adminMiddleware, adminProdutoController.listarProdutos);
router.get('/api/admin/imagens', authMiddleware, adminMiddleware, adminProdutoController.listarImagens);
router.post('/api/admin/produtos', authMiddleware, adminMiddleware, adminProdutoController.criarProduto);
router.put('/api/admin/produtos/:id', authMiddleware, adminMiddleware, adminProdutoController.editarProduto);
router.put('/api/admin/produtos/:id/exposicao', authMiddleware, adminMiddleware, adminProdutoController.atualizarExposicao);
router.delete('/api/admin/produtos/:id', authMiddleware, adminMiddleware, adminProdutoController.excluirProduto);

// Cadastro e Login de Clientes
router.post('/api/clientes/cadastro', clienteController.cadastrar);
router.post('/api/clientes/login', clienteController.login);
router.put('/api/clientes/senha', authMiddleware, clienteController.alterarSenha);

// Reservas (rotas protegidas - exigem cliente logado)
router.post('/api/pedidos', authMiddleware, pedidoController.reservarPedido);
router.get('/api/pedidos/meus', authMiddleware, pedidoController.meusPedidos);

module.exports = router;