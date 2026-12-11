const authParams = new URLSearchParams(window.location.search);
const authElements = {
  tabs: document.getElementById('account-tabs'),
  loginForm: document.getElementById('login-form'),
  signupForm: document.getElementById('signup-form'),
  identity: document.getElementById('signup-identity'),
  title: document.getElementById('account-title'),
  description: document.getElementById('account-description'),
  feedback: document.getElementById('auth-feedback'),
  loginButton: document.getElementById('login-submit'),
  signupButton: document.getElementById('signup-submit'),
  signupSwitch: document.getElementById('signup-switch'),
  address: document.getElementById('delivery-address'),
  number: document.getElementById('delivery-number'),
  complement: document.getElementById('delivery-complement'),
  reference: document.getElementById('delivery-reference'),
  phone: document.getElementById('delivery-phone'),
  latitude: document.getElementById('delivery-latitude'),
  longitude: document.getElementById('delivery-longitude'),
  locationButton: document.getElementById('use-location'),
  locationButtonLabel: document.getElementById('location-button-label'),
  locationStatus: document.getElementById('location-status'),
  map: document.getElementById('delivery-map'),
  mapFallback: document.getElementById('map-fallback'),
  mapFallbackMessage: document.getElementById('map-fallback-message'),
};

let authMode = 'login';
let deliveryMap = null;
let deliveryMarker = null;
let selectedAddress = '';

function getClientToken() {
  return localStorage.getItem('cdb_token');
}

function showFeedback(message, isError) {
  authElements.feedback.textContent = message;
  authElements.feedback.classList.toggle('erro', Boolean(isError));
  authElements.feedback.hidden = !message;
}

function setLocationStatus(message) {
  authElements.locationStatus.textContent = message;
}

function setMode(mode) {
  authMode = mode;
  const isLogin = mode === 'login';
  const isProfile = mode === 'perfil';

  authElements.loginForm.hidden = !isLogin;
  authElements.signupForm.hidden = isLogin;
  authElements.tabs.hidden = isProfile;
  authElements.identity.hidden = isProfile;
  authElements.signupSwitch.hidden = isProfile;

  document.querySelectorAll('.auth-tab').forEach((tab) => {
    const active = tab.dataset.mode === mode;
    tab.classList.toggle('ativo', active);
    tab.setAttribute('aria-selected', String(active));
  });

  const identityInputs = authElements.identity.querySelectorAll('input');
  identityInputs.forEach((input) => {
    input.required = !isProfile;
  });

  if (isLogin) {
    authElements.title.textContent = 'Que bom ter você por aqui.';
    authElements.description.textContent = 'Entre para continuar sua experiência com o Club do Broto.';
    authElements.loginButton.textContent = 'Entrar no clube';
  } else if (isProfile) {
    authElements.title.textContent = 'Seu endereço de entrega';
    authElements.description.textContent = 'Confira ou atualize os detalhes para receber seus brotos.';
    authElements.signupButton.textContent = 'Salvar endereço';
  } else {
    authElements.title.textContent = 'Venha fazer parte do clube.';
    authElements.description.textContent = 'Crie sua conta e conte para a gente onde entregar seus brotos.';
    authElements.signupButton.textContent = 'Criar minha conta';
  }

  showFeedback('', false);
  if (!isLogin) initializeDeliveryMap();
  if (isProfile) loadDeliveryProfile();
}

function setSubmitting(button, isSubmitting, idleLabel, loadingLabel) {
  button.disabled = isSubmitting;
  button.setAttribute('aria-busy', String(isSubmitting));
  button.textContent = isSubmitting ? loadingLabel : idleLabel;
}

function fillDeliveryFields(client) {
  authElements.address.value = client.delivery_address || '';
  authElements.number.value = client.delivery_number || '';
  authElements.complement.value = client.delivery_complement || '';
  authElements.reference.value = client.delivery_reference || '';
  authElements.phone.value = client.delivery_phone || client.whatsapp || '';
  authElements.latitude.value = client.delivery_latitude ?? '';
  authElements.longitude.value = client.delivery_longitude ?? '';
  selectedAddress = authElements.address.value;

  if (deliveryMap && authElements.latitude.value && authElements.longitude.value) {
    const point = {
      lat: Number(authElements.latitude.value),
      lng: Number(authElements.longitude.value),
    };
    updateMapPoint(point);
  }
}

async function loadDeliveryProfile() {
  const token = getClientToken();
  if (!token) {
    setMode('login');
    showFeedback('Entre na sua conta para acessar e atualizar o endereço de entrega.', true);
    return;
  }

  setLocationStatus('Carregando seu endereço salvo...');
  try {
    const response = await fetch('/api/clientes/perfil', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await response.json();

    if (!response.ok) {
      if (response.status === 401) {
        localStorage.removeItem('cdb_token');
        localStorage.removeItem('cdb_cliente');
        setMode('login');
      }
      showFeedback(data.erro || 'Não foi possível carregar o endereço.', true);
      setLocationStatus('Você pode preencher ou atualizar seu endereço abaixo.');
      return;
    }

    localStorage.setItem('cdb_cliente', JSON.stringify(data.cliente));
    fillDeliveryFields(data.cliente);
    setLocationStatus('Endereço carregado. Ajuste o marcador, se necessário.');
  } catch (error) {
    console.error('Erro ao carregar o perfil de entrega:', error);
    showFeedback('Falha de conexão ao carregar seu endereço. Tente novamente.', true);
    setLocationStatus('Não foi possível consultar o endereço salvo.');
  }
}

function showMapFallback(message) {
  authElements.map.hidden = true;
  authElements.mapFallback.hidden = false;
  authElements.mapFallbackMessage.textContent = message;
}

function updateMapPoint(point) {
  const latitude = typeof point.lat === 'function' ? point.lat() : point.lat;
  const longitude = typeof point.lng === 'function' ? point.lng() : point.lng;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    setLocationStatus('Não foi possível definir esse ponto. Tente novamente.');
    return;
  }

  authElements.latitude.value = latitude.toFixed(7);
  authElements.longitude.value = longitude.toFixed(7);

  if (deliveryMap) {
    const position = [latitude, longitude];
    deliveryMap.setView(position, Math.max(deliveryMap.getZoom(), 15));
    if (!deliveryMarker) {
      deliveryMarker = window.L.marker(position, { draggable: true }).addTo(deliveryMap);
      deliveryMarker.on('dragend', (event) => updateMapPoint(event.target.getLatLng()));
    } else {
      deliveryMarker.setLatLng(position);
    }
  }

  selectedAddress = authElements.address.value;
  setLocationStatus('Ponto marcado. Confira o endereço e o número antes de salvar.');
}

function initializeDeliveryMap() {
  if (deliveryMap || authElements.signupForm.hidden) return;
  if (!window.L) {
    showMapFallback('Não foi possível carregar o mapa. Você ainda pode preencher o endereço e usar a localização do dispositivo.');
    setLocationStatus('Mapa indisponível; endereço manual continua funcionando.');
    return;
  }

  authElements.map.hidden = false;
  authElements.mapFallback.hidden = true;
  deliveryMap = window.L.map(authElements.map, {
    scrollWheelZoom: false,
    keyboard: true,
  }).setView([-28.13, -48.64], 10);

  window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(deliveryMap);

  deliveryMap.on('click', (event) => {
    updateMapPoint(event.latlng);
  });

  authElements.address.addEventListener('input', () => {
    if (authElements.address.value !== selectedAddress) {
      const hadPoint = authElements.latitude.value || authElements.longitude.value;
      authElements.latitude.value = '';
      authElements.longitude.value = '';
      if (deliveryMarker) {
        deliveryMap.removeLayer(deliveryMarker);
        deliveryMarker = null;
      }
      if (hadPoint) {
        setLocationStatus('O endereço mudou. Marque novamente o ponto no mapa para atualizar as coordenadas.');
      }
    }
  });

  if (authElements.latitude.value && authElements.longitude.value) {
    const latitude = Number(authElements.latitude.value);
    const longitude = Number(authElements.longitude.value);
    if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
      updateMapPoint({ lat: latitude, lng: longitude });
    }
  }
  window.requestAnimationFrame(() => deliveryMap.invalidateSize());
  setLocationStatus('Digite o endereço, use sua localização ou clique/arraste o marcador.');
}

function useCurrentLocation() {
  if (!navigator.geolocation) {
    setLocationStatus('Este navegador não oferece suporte à localização. Digite o endereço manualmente.');
    return;
  }

  authElements.locationButton.disabled = true;
  authElements.locationButton.setAttribute('aria-busy', 'true');
  authElements.locationButtonLabel.textContent = 'Localizando...';
  setLocationStatus('Obtendo sua localização...');

  navigator.geolocation.getCurrentPosition(
    (result) => {
      updateMapPoint({
        lat: result.coords.latitude,
        lng: result.coords.longitude,
      });
      authElements.locationButton.disabled = false;
      authElements.locationButton.setAttribute('aria-busy', 'false');
      authElements.locationButtonLabel.textContent = 'Usar minha localização atual';
    },
    (error) => {
      const messages = {
        1: 'Permita o acesso à localização ou informe o endereço manualmente.',
        2: 'Não foi possível determinar sua posição. Tente novamente ou digite o endereço.',
        3: 'A localização demorou demais. Tente novamente ou digite o endereço.',
      };
      setLocationStatus(messages[error.code] || 'Não foi possível acessar sua localização.');
      authElements.locationButton.disabled = false;
      authElements.locationButton.setAttribute('aria-busy', 'false');
      authElements.locationButtonLabel.textContent = 'Usar minha localização atual';
    },
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
  );
}

function deliveryPayload() {
  return {
    deliveryAddress: authElements.address.value.trim(),
    deliveryNumber: authElements.number.value.trim(),
    deliveryComplement: authElements.complement.value.trim(),
    deliveryReference: authElements.reference.value.trim(),
    deliveryPhone: authElements.phone.value.trim(),
    latitude: authElements.latitude.value,
    longitude: authElements.longitude.value,
  };
}

async function submitLogin(event) {
  event.preventDefault();
  const button = authElements.loginButton;
  setSubmitting(button, true, 'Entrar no clube', 'Entrando...');
  showFeedback('', false);

  try {
    const response = await fetch('/api/clientes/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identificador: document.getElementById('login-identifier').value.trim(),
        senha: document.getElementById('login-password').value,
      }),
    });
    const data = await response.json();

    if (!response.ok) {
      showFeedback(data.erro || 'Não foi possível entrar. Confira seus dados.', true);
      return;
    }

    localStorage.setItem('cdb_token', data.token);
    localStorage.setItem('cdb_cliente', JSON.stringify(data.cliente));
    returnToStore();
  } catch (error) {
    console.error('Erro ao entrar na conta:', error);
    showFeedback('Não foi possível conectar ao servidor. Tente novamente.', true);
  } finally {
    setSubmitting(button, false, 'Entrar no clube', 'Entrando...');
  }
}

function validateSignup() {
  const password = document.getElementById('signup-password');
  const confirmation = document.getElementById('signup-password-confirm');
  confirmation.setCustomValidity(
    password.value === confirmation.value ? '' : 'As senhas precisam ser iguais.'
  );
  return authElements.signupForm.reportValidity();
}

async function submitSignup(event) {
  event.preventDefault();
  if (authMode !== 'perfil' && !validateSignup()) return;

  const button = authElements.signupButton;
  const idleLabel = authMode === 'perfil' ? 'Salvar endereço' : 'Criar minha conta';
  const loadingLabel = authMode === 'perfil' ? 'Salvando...' : 'Criando sua conta...';
  setSubmitting(button, true, idleLabel, loadingLabel);
  showFeedback('', false);

  const token = getClientToken();
  const payload = deliveryPayload();
  let url = '/api/clientes/cadastro';
  let method = 'POST';

  if (authMode === 'perfil') {
    url = '/api/clientes/endereco';
    method = 'PUT';
  } else {
    payload.nome = document.getElementById('signup-name').value.trim();
    payload.email = document.getElementById('signup-email').value.trim();
    payload.whatsapp = document.getElementById('signup-whatsapp').value.trim();
    payload.senha = document.getElementById('signup-password').value;
  }

  try {
    const headers = { 'Content-Type': 'application/json' };
    if (authMode === 'perfil') headers.Authorization = `Bearer ${token}`;

    const response = await fetch(url, {
      method,
      headers,
      body: JSON.stringify(payload),
    });
    const data = await response.json();

    if (!response.ok) {
      showFeedback(data.erro || 'Não foi possível salvar. Confira os dados e tente novamente.', true);
      return;
    }

    if (authMode === 'perfil') {
      localStorage.setItem('cdb_cliente', JSON.stringify(data.cliente));
      fillDeliveryFields(data.cliente);
      showFeedback('Endereço de entrega atualizado com sucesso.', false);
      if (authParams.get('next') === 'checkout') returnToStore();
      return;
    }

    localStorage.setItem('cdb_token', data.token);
    localStorage.setItem('cdb_cliente', JSON.stringify(data.cliente));
    returnToStore();
  } catch (error) {
    console.error('Erro ao salvar cadastro ou endereço:', error);
    showFeedback('Não foi possível conectar ao servidor. Tente novamente.', true);
  } finally {
    setSubmitting(button, false, idleLabel, loadingLabel);
  }
}

function returnToStore() {
  window.location.href = authParams.get('next') === 'checkout' ? '/?checkout=1' : '/';
}

document.querySelectorAll('[data-mode]').forEach((button) => {
  button.addEventListener('click', () => setMode(button.dataset.mode));
});
authElements.loginForm.addEventListener('submit', submitLogin);
authElements.signupForm.addEventListener('submit', submitSignup);
authElements.locationButton.addEventListener('click', useCurrentLocation);

const initialMode = authParams.get('modo') === 'endereco'
  ? (getClientToken() ? 'perfil' : 'login')
  : authParams.get('modo') === 'cadastro'
    ? 'cadastro'
    : 'login';
setMode(initialMode);
if (authParams.get('modo') === 'endereco' && !getClientToken()) {
  showFeedback('Entre na sua conta para acessar e atualizar o endereço de entrega.', true);
}
