const express = require('express');
const authClienteController = require('../controllers/AuthClienteController');
const authMiddleware = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/api/config/public', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  return res.json({ googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY || '' });
});

router.post('/api/clientes/cadastro', authClienteController.cadastrar);
router.post('/api/clientes/login', authClienteController.login);
router.get('/api/clientes/perfil', authMiddleware, authClienteController.obterPerfil);
router.put('/api/clientes/endereco', authMiddleware, authClienteController.atualizarEndereco);

module.exports = router;
