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
let deliveryGeocoder = null;
let mapsReady = false;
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
  if (!isLogin && mapsReady) initializeDeliveryMap();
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
    updateMapPoint(point, false);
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

function updateMapPoint(point, reverseGeocode) {
  const latitude = typeof point.lat === 'function' ? point.lat() : point.lat;
  const longitude = typeof point.lng === 'function' ? point.lng() : point.lng;
  const position = { lat: latitude, lng: longitude };

  authElements.latitude.value = latitude.toFixed(7);
  authElements.longitude.value = longitude.toFixed(7);

  if (deliveryMap && deliveryMarker) {
    deliveryMap.setCenter(position);
    deliveryMap.setZoom(Math.max(deliveryMap.getZoom() || 15, 15));
    deliveryMarker.setPosition(position);
    deliveryMarker.setMap(deliveryMap);
  }

  if (reverseGeocode && deliveryGeocoder) {
    deliveryGeocoder.geocode({ location: position }, (results, status) => {
      if (status === 'OK' && results && results[0]) {
        authElements.address.value = results[0].formatted_address;
        selectedAddress = authElements.address.value;
        setLocationStatus('Localização identificada. Confira o número e o complemento.');
      } else {
        setLocationStatus('Ponto marcado. Confira ou digite o endereço para entrega.');
      }
    });
  } else {
    setLocationStatus('Ponto de entrega marcado no mapa.');
  }
}

function initializeDeliveryMap() {
  if (!mapsReady || deliveryMap || authElements.signupForm.hidden) return;

  authElements.map.hidden = false;
  authElements.mapFallback.hidden = true;
  deliveryMap = new google.maps.Map(authElements.map, {
    center: { lat: -14.235, lng: -51.9253 },
    zoom: 4,
    mapTypeControl: false,
    streetViewControl: false,
    fullscreenControl: true,
    gestureHandling: 'cooperative',
  });
  deliveryMarker = new google.maps.Marker({ map: null, draggable: true });
  deliveryGeocoder = new google.maps.Geocoder();

  deliveryMap.addListener('click', (event) => {
    if (event.latLng) updateMapPoint(event.latLng, true);
  });
  deliveryMarker.addListener('dragend', (event) => {
    if (event.latLng) updateMapPoint(event.latLng, true);
  });

  const autocomplete = new google.maps.places.Autocomplete(authElements.address, {
    fields: ['formatted_address', 'geometry'],
    types: ['address'],
  });
  autocomplete.addListener('place_changed', () => {
    const place = autocomplete.getPlace();
    if (!place.geometry || !place.geometry.location) {
      setLocationStatus('Selecione uma sugestão com endereço completo ou marque o ponto no mapa.');
      return;
    }

    authElements.address.value = place.formatted_address || authElements.address.value;
    selectedAddress = authElements.address.value;
    updateMapPoint(place.geometry.location, false);
  });

  authElements.address.addEventListener('input', () => {
    if (authElements.address.value !== selectedAddress) {
      authElements.latitude.value = '';
      authElements.longitude.value = '';
      if (deliveryMarker) deliveryMarker.setMap(null);
    }
  });

  if (authElements.latitude.value && authElements.longitude.value) {
    updateMapPoint({
      lat: Number(authElements.latitude.value),
      lng: Number(authElements.longitude.value),
    }, false);
  }
  setLocationStatus('Pesquise o endereço, use sua localização ou arraste o marcador.');
}

function loadGoogleMaps(apiKey) {
  return new Promise((resolve, reject) => {
    const callbackName = 'onClubDoBrotoMapsReady';
    const timeout = window.setTimeout(() => {
      delete window[callbackName];
      reject(new Error('O carregamento do Google Maps expirou.'));
    }, 15000);

    window[callbackName] = () => {
      window.clearTimeout(timeout);
      mapsReady = true;
      resolve();
    };

    const script = document.createElement('script');
    const params = new URLSearchParams({
      key: apiKey,
      libraries: 'places',
      callback: callbackName,
      loading: 'async',
    });
    script.src = `https://maps.googleapis.com/maps/api/js?${params.toString()}`;
    script.async = true;
    script.onerror = () => {
      window.clearTimeout(timeout);
      delete window[callbackName];
      reject(new Error('Não foi possível carregar o Google Maps.'));
    };
    document.head.appendChild(script);
  });
}

async function configureGoogleMaps() {
  try {
    const response = await fetch('/api/config/public');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const config = await response.json();

    if (!config.googleMapsApiKey) {
      showMapFallback('A chave do Google Maps ainda não foi configurada. Você pode informar o endereço manualmente ou compartilhar sua localização.');
      setLocationStatus('Mapa e sugestões indisponíveis; endereço manual continua funcionando.');
      return;
    }

    await loadGoogleMaps(config.googleMapsApiKey);
    initializeDeliveryMap();
  } catch (error) {
    console.error('Erro ao configurar o Google Maps:', error);
    showMapFallback('Não foi possível carregar o Google Maps. Informe o endereço manualmente ou use sua localização atual.');
    setLocationStatus('Mapa indisponível no momento; endereço manual continua funcionando.');
  }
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
      }, Boolean(deliveryGeocoder));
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
configureGoogleMaps();
