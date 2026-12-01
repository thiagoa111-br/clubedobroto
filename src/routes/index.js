const express = require('express');
const router = express.Router();
const produtoController = require('../controllers/ProdutoController');

router.get('/api/produtos', produtoController.listarProdutos);

module.exports = router;