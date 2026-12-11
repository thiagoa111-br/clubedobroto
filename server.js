const express = require('express');
const path = require('path');
const db = require('./src/config/db');
const authRoutes = require('./src/routes/authRoutes');
const routes = require('./src/routes/index');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Rotas principais
app.use('/', authRoutes);
app.use('/', routes);

// Rota rápida de diagnóstico do banco
app.get('/testar-banco', async (req, res) => {
  try {
    const resultado = await db.query('SELECT NOW() AS hora_servidor');
    res.json({
      status: 'Conectado com sucesso à Aiven!',
      hora_servidor: resultado.rows[0].hora_servidor,
    });
  } catch (erro) {
    console.error('Erro de conexão:', erro);
    res.status(500).json({ erro: 'Falha na conexão com o PostgreSQL' });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Servidor Club do Broto rodando na porta ${PORT}`);
});