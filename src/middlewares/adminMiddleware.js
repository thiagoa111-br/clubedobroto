const jwt = require('jsonwebtoken');
const db = require('../config/db');

const JWT_SECRET = process.env.JWT_SECRET;
const ADMIN_SESSION_COOKIE = 'cdb_admin_session';

async function verificarAdministrador(req, res, next) {
  const emailsAutorizados = new Set(
    String(process.env.ADMIN_EMAILS || '')
      .split(',')
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean)
  );

  if (emailsAutorizados.size === 0) {
    return res.status(503).json({ erro: 'A administração ainda não está configurada no servidor.' });
  }

  try {
    const resultado = await db.query('SELECT email FROM clientes WHERE id = $1', [req.clienteId]);
    const email = resultado.rows[0]?.email?.trim().toLowerCase();

    if (!email || !emailsAutorizados.has(email)) {
      return res.status(403).json({ erro: 'Acesso restrito a administradores.' });
    }

    req.clienteEmail = email;
    return next();
  } catch (erro) {
    console.error('Erro ao verificar acesso administrativo:', erro);
    return res.status(500).json({ erro: 'Não foi possível verificar a autorização administrativa.' });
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
    return verificarAdministrador(req, res, next);
  } catch (erro) {
    return res.status(401).type('text').send('Sua sessão administrativa expirou. Acesse novamente pelo site.');
  }
}

verificarAdministrador.verificarPaginaAdmin = verificarPaginaAdmin;
verificarAdministrador.ADMIN_SESSION_COOKIE = ADMIN_SESSION_COOKIE;

module.exports = verificarAdministrador;
