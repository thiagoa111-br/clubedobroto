window.CDB_STORE = Object.freeze({
  whatsapp: '5548991771617',
  instagram: 'jayaburger108',
  precoMinimo: 108,
  precoMaximo: 400,
  taxaEntrega: 15,
});

const telefone = window.CDB_STORE.whatsapp.replace(/\D/g, '');
const telefoneFormatado = telefone.replace(/^55(\d{2})(\d{5})(\d{4})$/, '+55 ($1) $2-$3');
document.querySelectorAll('[data-store-whatsapp]').forEach((link) => {
  const message = link.dataset.storeWhatsappMessage;
  const query = message ? `?text=${encodeURIComponent(message)}` : '';
  link.href = `https://wa.me/${telefone}${query}`;
});
document.querySelectorAll('[data-store-instagram]').forEach((link) => {
  link.href = `https://www.instagram.com/${window.CDB_STORE.instagram}/`;
});
document.querySelectorAll('[data-store-phone]').forEach((element) => {
  element.textContent = telefoneFormatado;
});
document.querySelectorAll('[data-store-instagram-name]').forEach((element) => {
  element.textContent = window.CDB_STORE.instagram;
});
