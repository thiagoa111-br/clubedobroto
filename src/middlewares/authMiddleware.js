const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is required');
}

module.exports = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ erro: 'Faça login para reservar seu pedido.' });
  }

  const partes = authHeader.split(' ');
  if (partes.length !== 2 || partes[0] !== 'Bearer') {
    return res.status(401).json({ erro: 'Token de acesso inválido.' });
  }

  try {
    const decodificado = jwt.verify(partes[1], JWT_SECRET);
    req.clienteId = decodificado.id;
    req.clienteNome = decodificado.nome;
    next();
  } catch (erro) {
    return res.status(401).json({ erro: 'Sua sessão expirou. Entre novamente.' });
  }
};