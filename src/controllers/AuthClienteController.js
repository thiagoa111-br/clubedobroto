const db = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is required');
}

function construirEnderecoEntrega(body) {
  const endereco = typeof body.deliveryAddress === 'string' ? body.deliveryAddress.trim() : '';
  const numero = typeof body.deliveryNumber === 'string' ? body.deliveryNumber.trim() : '';
  const complemento = typeof body.deliveryComplement === 'string' ? body.deliveryComplement.trim() : '';
  const referencia = typeof body.deliveryReference === 'string' ? body.deliveryReference.trim() : '';
  const telefone = typeof body.deliveryPhone === 'string' ? body.deliveryPhone.trim() : '';
  const telefoneDigitos = telefone.replace(/\D/g, '');
  const latitudeBruta = typeof body.latitude === 'string' ? body.latitude.trim() : body.latitude;
  const longitudeBruta = typeof body.longitude === 'string' ? body.longitude.trim() : body.longitude;
  const latitudeInformada = latitudeBruta !== '' && latitudeBruta !== null && latitudeBruta !== undefined;
  const longitudeInformada = longitudeBruta !== '' && longitudeBruta !== null && longitudeBruta !== undefined;

  if (!endereco || !numero || telefoneDigitos.length < 8 || telefoneDigitos.length > 15) {
    return { erro: 'Informe o endereço, número e telefone/WhatsApp para entrega.' };
  }

  if (
    numero.length > 30 ||
    complemento.length > 120 ||
    referencia.length > 200 ||
    telefone.length > 30
  ) {
    return { erro: 'Um ou mais campos de entrega excedem o limite permitido.' };
  }

  if (latitudeInformada !== longitudeInformada) {
    return { erro: 'A localização precisa conter latitude e longitude.' };
  }

  if (
    (latitudeInformada && !['number', 'string'].includes(typeof latitudeBruta)) ||
    (longitudeInformada && !['number', 'string'].includes(typeof longitudeBruta))
  ) {
    return { erro: 'A localização informada é inválida.' };
  }

  const latitude = latitudeInformada ? Number(latitudeBruta) : null;
  const longitude = longitudeInformada ? Number(longitudeBruta) : null;
  if (
    (latitudeInformada && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) ||
    (longitudeInformada && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180))
  ) {
    return { erro: 'A localização informada é inválida.' };
  }

  return {
    dados: {
      delivery_address: endereco,
      delivery_number: numero,
      delivery_complement: complemento || null,
      delivery_reference: referencia || null,
      delivery_phone: telefone,
      delivery_latitude: latitude,
      delivery_longitude: longitude,
      delivery_maps_url: latitudeInformada
        ? `https://www.google.com/maps?q=${latitude},${longitude}`
        : null,
    },
  };
}

function serializarCliente(cliente) {
  return {
    id: cliente.id,
    nome: cliente.nome,
    email: cliente.email,
    whatsapp: cliente.whatsapp,
    delivery_address: cliente.delivery_address || '',
    delivery_number: cliente.delivery_number || '',
    delivery_complement: cliente.delivery_complement || '',
    delivery_reference: cliente.delivery_reference || '',
    delivery_phone: cliente.delivery_phone || '',
    delivery_latitude: cliente.delivery_latitude,
    delivery_longitude: cliente.delivery_longitude,
    delivery_maps_url: cliente.delivery_maps_url || '',
  };
}

exports.cadastrar = async (req, res) => {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const { nome, email, whatsapp, senha } = body;

  if (
    typeof nome !== 'string' ||
    typeof email !== 'string' ||
    typeof whatsapp !== 'string' ||
    typeof senha !== 'string' ||
    !nome.trim() ||
    !email.trim() ||
    !whatsapp.trim() ||
    !senha
  ) {
    return res.status(400).json({ erro: 'Preencha todos os campos obrigatórios.' });
  }

  if (nome.trim().length > 150 || email.trim().length > 180 || whatsapp.trim().length > 30) {
    return res.status(400).json({ erro: 'Nome, e-mail ou WhatsApp excede o limite permitido.' });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res.status(400).json({ erro: 'Informe um e-mail válido.' });
  }

  const whatsappDigitos = whatsapp.replace(/\D/g, '');
  if (whatsappDigitos.length < 8 || whatsappDigitos.length > 15) {
    return res.status(400).json({ erro: 'Informe um WhatsApp válido, com DDD.' });
  }

  if (senha.length < 12) {
    return res.status(400).json({ erro: 'A senha deve ter pelo menos 12 caracteres.' });
  }

  const enderecoEntrega = construirEnderecoEntrega(body);
  if (enderecoEntrega.erro) {
    return res.status(400).json({ erro: enderecoEntrega.erro });
  }

  try {
    const emailNormalizado = email.trim().toLowerCase();
    const existente = await db.query('SELECT id FROM clientes WHERE email = $1', [emailNormalizado]);
    if (existente.rows.length > 0) {
      return res.status(409).json({ erro: 'Este e-mail já está cadastrado. Tente fazer login.' });
    }

    const senhaHash = await bcrypt.hash(senha, 10);
    const dadosEndereco = enderecoEntrega.dados;
    const resultado = await db.query(
      `INSERT INTO clientes (
        nome, email, whatsapp, senha_hash, delivery_address, delivery_number,
        delivery_complement, delivery_reference, delivery_phone, delivery_latitude,
        delivery_longitude, delivery_maps_url
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING id, nome, email, whatsapp, delivery_address, delivery_number,
        delivery_complement, delivery_reference, delivery_phone, delivery_latitude,
        delivery_longitude, delivery_maps_url`,
      [
        nome.trim(),
        emailNormalizado,
        whatsapp.trim(),
        senhaHash,
        dadosEndereco.delivery_address,
        dadosEndereco.delivery_number,
        dadosEndereco.delivery_complement,
        dadosEndereco.delivery_reference,
        dadosEndereco.delivery_phone,
        dadosEndereco.delivery_latitude,
        dadosEndereco.delivery_longitude,
        dadosEndereco.delivery_maps_url,
      ]
    );

    const cliente = resultado.rows[0];
    const token = jwt.sign({ id: cliente.id, nome: cliente.nome }, JWT_SECRET, { expiresIn: '7d' });
    return res.status(201).json({ cliente: serializarCliente(cliente), token });
  } catch (erro) {
    console.error('Erro ao cadastrar cliente:', erro);
    return res.status(500).json({ erro: 'Erro interno ao realizar o cadastro.' });
  }
};

exports.login = async (req, res) => {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const identificador = typeof body.identificador === 'string'
    ? body.identificador.trim()
    : typeof body.email === 'string'
      ? body.email.trim()
      : '';
  const { senha } = body;

  if (!identificador || typeof senha !== 'string' || !senha) {
    return res.status(400).json({ erro: 'Informe seu e-mail ou WhatsApp e senha.' });
  }

  const whatsappIdentificador = identificador.replace(/\D/g, '');
  if (!identificador.includes('@') && (whatsappIdentificador.length < 8 || whatsappIdentificador.length > 15)) {
    return res.status(400).json({ erro: 'Informe um e-mail ou WhatsApp válido.' });
  }

  try {
    const resultado = identificador.includes('@')
      ? await db.query('SELECT * FROM clientes WHERE email = $1', [identificador.toLowerCase()])
      : await db.query(
        "SELECT * FROM clientes WHERE regexp_replace(whatsapp, '[^0-9]', '', 'g') = $1",
        [whatsappIdentificador]
      );

    if (resultado.rows.length === 0) {
      return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
    }

    const cliente = resultado.rows[0];
    const senhaValida = await bcrypt.compare(senha, cliente.senha_hash);
    if (!senhaValida) {
      return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
    }

    const token = jwt.sign({ id: cliente.id, nome: cliente.nome }, JWT_SECRET, { expiresIn: '7d' });
    return res.json({ cliente: serializarCliente(cliente), token });
  } catch (erro) {
    console.error('Erro no login:', erro);
    return res.status(500).json({ erro: 'Erro interno ao fazer login.' });
  }
};

exports.obterPerfil = async (req, res) => {
  try {
    const resultado = await db.query(
      `SELECT id, nome, email, whatsapp, delivery_address, delivery_number,
        delivery_complement, delivery_reference, delivery_phone, delivery_latitude,
        delivery_longitude, delivery_maps_url
      FROM clientes WHERE id = $1`,
      [req.clienteId]
    );
    const cliente = resultado.rows[0];

    if (!cliente) {
      return res.status(404).json({ erro: 'Conta não encontrada.' });
    }

    return res.json({ cliente: serializarCliente(cliente) });
  } catch (erro) {
    console.error('Erro ao carregar o perfil do cliente:', erro);
    return res.status(500).json({ erro: 'Não foi possível carregar seu endereço.' });
  }
};

exports.atualizarEndereco = async (req, res) => {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const enderecoEntrega = construirEnderecoEntrega(body);
  if (enderecoEntrega.erro) {
    return res.status(400).json({ erro: enderecoEntrega.erro });
  }

  const dadosEndereco = enderecoEntrega.dados;
  try {
    const resultado = await db.query(
      `UPDATE clientes SET
        delivery_address = $1, delivery_number = $2, delivery_complement = $3,
        delivery_reference = $4, delivery_phone = $5, delivery_latitude = $6,
        delivery_longitude = $7, delivery_maps_url = $8
      WHERE id = $9
      RETURNING id, nome, email, whatsapp, delivery_address, delivery_number,
        delivery_complement, delivery_reference, delivery_phone, delivery_latitude,
        delivery_longitude, delivery_maps_url`,
      [
        dadosEndereco.delivery_address,
        dadosEndereco.delivery_number,
        dadosEndereco.delivery_complement,
        dadosEndereco.delivery_reference,
        dadosEndereco.delivery_phone,
        dadosEndereco.delivery_latitude,
        dadosEndereco.delivery_longitude,
        dadosEndereco.delivery_maps_url,
        req.clienteId,
      ]
    );
    const cliente = resultado.rows[0];

    if (!cliente) {
      return res.status(404).json({ erro: 'Conta não encontrada.' });
    }

    return res.json({ cliente: serializarCliente(cliente) });
  } catch (erro) {
    console.error('Erro ao atualizar o endereço de entrega:', erro);
    return res.status(500).json({ erro: 'Não foi possível salvar seu endereço.' });
  }
};
