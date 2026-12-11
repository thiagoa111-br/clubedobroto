const jwt = require('jsonwebtoken');
const db = require('../config/db');

const JWT_SECRET = process.env.JWT_SECRET;
const ADMIN_SESSION_COOKIE = 'cdb_admin_session';
const rolesComAcessoEditorial = new Set(['editor', 'admin']);

async function verificarEditor(req, res, next) {
  try {
    const resultado = await db.query('SELECT role FROM clientes WHERE id = $1', [req.clienteId]);
    const role = resultado.rows[0]?.role;

    if (!rolesComAcessoEditorial.has(role)) {
      return res.status(403).json({ erro: 'Acesso restrito a editores e administradores.' });
    }

    req.clienteRole = role;
    return next();
  } catch (erro) {
    console.error('Erro ao verificar papel editorial:', erro);
    return res.status(500).json({ erro: 'Não foi possível verificar a autorização editorial.' });
  }
}

function verificarPaginaAdmin(req, res, next) {
  const cookie = String(req.headers.cookie || '')
    .split(';')
    .map((parte) => parte.trim())
    .find((parte) => parte.startsWith(`${ADMIN_SESSION_COOKIE}=`));

  if (!cookie) {
    return res.status(401).type('text').send('Acesso administrativo necessário. Entre na sua conta pelo site e tente novamente.');
  }

  try {
    const token = decodeURIComponent(cookie.slice(ADMIN_SESSION_COOKIE.length + 1));
    const decodificado = jwt.verify(token, JWT_SECRET);

    if (!decodificado.id) {
      return res.status(401).type('text').send('Sessão administrativa inválida. Acesse novamente pelo site.');
    }

    req.clienteId = decodificado.id;
    return verificarEditor(req, res, next);
  } catch (erro) {
    return res.status(401).type('text').send('Sua sessão administrativa expirou. Acesse novamente pelo site.');
  }
}

verificarEditor.verificarPaginaAdmin = verificarPaginaAdmin;
verificarEditor.ADMIN_SESSION_COOKIE = ADMIN_SESSION_COOKIE;

module.exports = verificarEditor;
