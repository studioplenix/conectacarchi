'use strict';

/* =====================================================================
   CONECTA CARCHI · script.js (v2.0)
   Bolsa de empleo, hojas de vida y promociones locales del Carchi.
   PMV sin servidor: toda la información se guarda en el localStorage
   del navegador. Los datos de ejemplo son ficticios.
   ---------------------------------------------------------------------
   1.  Configuración y catálogos
   2.  Utilidades
   3.  Almacenamiento (Store) y datos de ejemplo
   4.  Componentes de interfaz: avisos, diálogos y confirmación
   5.  Plantillas de tarjetas
   6.  Listados con búsqueda y filtros combinados (clase Listing)
   7.  Inicio: estadísticas, búsqueda global y cantones
   8.  Detalle de publicaciones
   9.  Formularios: validación, vista previa y publicación
   10. Cuentas de negocio: registro, inicio de sesión y panel
   11. Mis publicaciones, guardados y restablecer datos
   12. Navegación, pestañas y arranque
   ===================================================================== */


/* =====================================================================
   1. CONFIGURACIÓN Y CATÁLOGOS
   ===================================================================== */

const CONFIG = Object.freeze({
  STORAGE_PREFIX: 'conectaCarchi:',
  DATA_VERSION: 3,          // súbelo si cambias la estructura de los datos de ejemplo
  PAGE_SIZE: 6,             // tarjetas por página en los listados
  PDF_MAX_MB: 5,            // tamaño máximo aceptado del PDF
  PDF_STORE_MAX_KB: 900,    // PDFs más livianos se guardan en el navegador
  NEW_HOURS: 48             // horas durante las que una publicación es "Nueva"
});

const HOUR = 3600000;
const DAY = 24 * HOUR;

/** Cantones del Carchi y sus parroquias */
const CANTONES = {
  'Tulcán': ['Tulcán (urbana)', 'Julio Andrade', 'Urbina', 'El Carmelo', 'Maldonado', 'Tufiño', 'Santa Martha de Cuba', 'Pioter', 'El Chical', 'Tobar Donoso'],
  'Montúfar': ['San Gabriel (urbana)', 'La Paz', 'Cristóbal Colón', 'Chitán de Navarrete', 'Fernández Salvador', 'Piartal'],
  'Bolívar': ['Bolívar (urbana)', 'García Moreno', 'Los Andes', 'Monte Olivo', 'San Rafael', 'San Vicente de Pusir'],
  'Espejo': ['El Ángel (urbana)', '27 de Septiembre', 'La Libertad', 'San Isidro', 'El Goaltal'],
  'Mira': ['Mira (urbana)', 'Concepción', 'Jijón y Caamaño', 'Juan Montalvo'],
  'San Pedro de Huaca': ['Huaca (urbana)', 'Mariscal Sucre']
};

/** Áreas de empleo con su ícono */
const JOB_CATEGORIES = {
  'Agricultura y ganadería': '🌱',
  'Comercio y ventas': '🛒',
  'Gastronomía': '🍽️',
  'Turismo y hotelería': '🏔️',
  'Transporte y logística': '🚚',
  'Administración y finanzas': '🗂️',
  'Tecnología': '💻',
  'Marketing y diseño': '🎨',
  'Educación': '📚',
  'Salud y cuidado': '🩺',
  'Construcción y oficios': '🛠️',
  'Otro': '💼'
};

/** Categorías de promociones con ícono y color de portada */
const PROMO_CATEGORIES = {
  'Restaurantes y cafés':   { emoji: '☕', cover: 'linear-gradient(135deg,#ffe8cc,#ffa94d)' },
  'Tiendas y abarrotes':    { emoji: '🛍️', cover: 'linear-gradient(135deg,#d3f9d8,#69db7c)' },
  'Agro e insumos':         { emoji: '🌾', cover: 'linear-gradient(135deg,#fff3bf,#fcc419)' },
  'Belleza y bienestar':    { emoji: '💇', cover: 'linear-gradient(135deg,#ffdeeb,#f783ac)' },
  'Tecnología y celulares': { emoji: '📱', cover: 'linear-gradient(135deg,#d0ebff,#4dabf7)' },
  'Moda y calzado':         { emoji: '👟', cover: 'linear-gradient(135deg,#e5dbff,#9775fa)' },
  'Turismo y hospedaje':    { emoji: '♨️', cover: 'linear-gradient(135deg,#c5f6fa,#3bc9db)' },
  'Servicios':              { emoji: '🔧', cover: 'linear-gradient(135deg,#e9ecef,#adb5bd)' }
};

const MODALIDADES = ['Presencial', 'Híbrido', 'Remoto'];
const CONTRATOS = ['Tiempo completo', 'Medio tiempo', 'Por horas', 'Temporal', 'Pasantía'];
const NIVELES = ['Educación básica', 'Bachillerato', 'Técnico o tecnológico', 'Tercer nivel (universitario)', 'Cuarto nivel (posgrado)'];
const DISPONIBILIDAD = ['Inmediata', 'Medio tiempo', 'Fines de semana', 'Temporal o por horas'];
const PERIODOS = { mensual: 'al mes', diario: 'por día', hora: 'por hora' };
const EXPERIENCIA = {
  0: 'Sin experiencia (primer empleo)',
  1: 'Hasta 1 año de experiencia',
  2: 'De 1 a 3 años de experiencia',
  4: 'De 3 a 5 años de experiencia',
  6: 'Más de 5 años de experiencia'
};

/** Metadatos de cada tipo de publicación */
const TYPES = {
  job:   { label: 'Empleo',       collection: 'jobs',   view: 'empleos',     icon: 'briefcase' },
  cv:    { label: 'Hoja de vida', collection: 'cvs',    view: 'talento',     icon: 'user' },
  promo: { label: 'Promoción',    collection: 'promos', view: 'promociones', icon: 'tag' }
};

/** Fuentes para llenar <select data-fill> y grupos de casillas <div data-checks> */
const OPTION_SOURCES = {
  cantones: Object.keys(CANTONES),
  jobCategories: Object.keys(JOB_CATEGORIES),
  promoCategories: Object.keys(PROMO_CATEGORIES),
  modalidades: MODALIDADES,
  contratos: CONTRATOS,
  niveles: NIVELES,
  disponibilidad: DISPONIBILIDAD
};

const VIEW_TITLES = {
  inicio: 'Empleo, talento y promociones del Carchi',
  empleos: 'Vacantes de empleo',
  talento: 'Hojas de vida',
  promociones: 'Promociones locales',
  panel: 'Panel de mi negocio',
  'hoja-de-vida': 'Publicar mi hoja de vida'
};

/** Cuentas de demostración (contraseña: demo1234) */
const DEMO_PASSWORD = 'demo1234';
const DEMO_ACCOUNTS = [
  { doc: '0401234562', docType: 'cedula', owner: 'María Torres', business: 'Almacén Comercial La Frontera',
    canton: 'Tulcán', phone: '0991234501', email: 'talento.lafrontera@ejemplo.com' },
  { doc: '0491234563001', docType: 'ruc', owner: 'Jorge Cuasapaz', business: 'Panadería La Espiga Dorada',
    canton: 'Tulcán', phone: '0961234521', email: 'laespiga@ejemplo.com' }
];


/* =====================================================================
   2. UTILIDADES
   ===================================================================== */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/** Escapa texto para insertarlo de forma segura en HTML */
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
));

/** Normaliza texto: minúsculas y sin tildes (para buscar "tulcan" = "Tulcán") */
const norm = value => String(value ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/** Todas las palabras de la búsqueda deben aparecer en alguno de los campos */
function matchText(query, ...fields) {
  const words = norm(query).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const haystack = norm(fields.flat().join(' '));
  return words.every(word => haystack.includes(word));
}

const is = (filter, value) => !filter || filter === value;
const within = (list, value) => !list || !list.length || list.includes(value);

function uid(prefix) {
  const random = (window.crypto && typeof crypto.randomUUID === 'function')
    ? crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${random}`;
}

const initials = name => String(name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const firstName = name => String(name || '').trim().split(/\s+/)[0];
const icon = (name, extra = '') => `<svg class="icon ${extra}" aria-hidden="true" focusable="false"><use href="#i-${name}"></use></svg>`;

/* --- Fechas --- */
const pad = n => String(n).padStart(2, '0');
const toISODate = ts => { const d = new Date(ts); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };
const dateFromISO = iso => { const [y, m, d] = String(iso).split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
const daysUntil = iso => (iso ? Math.round((dateFromISO(iso) - startOfToday()) / DAY) : Infinity);
const isExpired = iso => daysUntil(iso) < 0;
const isNew = ts => Date.now() - ts < CONFIG.NEW_HOURS * HOUR;
const formatDate = iso => new Date(dateFromISO(iso)).toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric' });

function timeAgo(ts) {
  const min = Math.floor((Date.now() - ts) / 60000);
  if (min < 1) return 'Hace un momento';
  if (min < 60) return `Hace ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `Hace ${h} ${h === 1 ? 'hora' : 'horas'}`;
  const d = Math.floor(h / 24);
  if (d === 1) return 'Ayer';
  if (d < 30) return `Hace ${d} días`;
  return new Date(ts).toLocaleDateString('es-EC');
}

function deadlineText(iso, verb = 'Cierra') {
  const d = daysUntil(iso);
  if (d === Infinity) return '';
  if (d < 0) return 'Vencida';
  if (d === 0) return `${verb} hoy`;
  if (d === 1) return `${verb} mañana`;
  return `${verb} en ${d} días`;
}

/* --- Dinero y números --- */
const num = v => (v === '' || v == null || isNaN(Number(v)) ? null : Number(v));
const money = n => '$' + Number(n).toLocaleString('es-EC', {
  minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2,
  maximumFractionDigits: 2
});

function salaryText(job) {
  const min = job.salaryMin, max = job.salaryMax;
  const period = PERIODOS[job.salaryPeriod] || '';
  if (min == null && max == null) return 'A convenir';
  if (min != null && max != null && max !== min) return `${money(min)} – ${money(max)} ${period}`;
  return `${money(min ?? max)} ${period}`;
}

/** Salario aproximado mensual, solo para ordenar */
function monthlyValue(job) {
  const base = job.salaryMax ?? job.salaryMin ?? 0;
  return base * ({ mensual: 1, diario: 22, hora: 160 }[job.salaryPeriod] || 1);
}

/** Porcentaje de descuento de una promoción (para ordenar y etiqueta automática) */
function promoDiscount(p) {
  if (p.price != null && p.oldPrice && p.oldPrice > p.price) return Math.round((1 - p.price / p.oldPrice) * 100);
  const match = String(p.badge || '').match(/(\d{1,2})\s*%/);
  return match ? Number(match[1]) : 0;
}

/* --- Textos y enlaces --- */
const experienceText = n => EXPERIENCIA[n] ?? `${n} años de experiencia`;
const placeText = item => (item.parroquia && !/urbana/i.test(item.parroquia) ? `${item.canton} · ${item.parroquia}` : item.canton);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const splitLines = text => String(text || '').split('\n').map(s => s.trim()).filter(Boolean);
const splitList = text => String(text || '').split(/[,;\n]+/).map(s => s.trim()).filter(Boolean);
const waLink = (phone, text = '') => `https://wa.me/593${String(phone).replace(/\D/g, '').replace(/^0/, '')}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
const mailLink = (email, subject, body) => `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
const mapsLink = query => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
const isHttpUrl = v => { try { const u = new URL(v); return u.protocol === 'https:' || u.protocol === 'http:'; } catch { return false; } };
const isPdfDataUrl = v => typeof v === 'string' && v.startsWith('data:application/pdf;base64,');

/* --- Identificación ecuatoriana --- */
const provinciaValida = d => { const p = Number(d.slice(0, 2)); return (p >= 1 && p <= 24) || p === 30; };

/** Cédula: 10 dígitos, verificador módulo 10 */
function validarCedula(c) {
  if (!/^\d{10}$/.test(c) || !provinciaValida(c) || Number(c[2]) > 5) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    let v = Number(c[i]) * (i % 2 === 0 ? 2 : 1);
    if (v > 9) v -= 9;
    sum += v;
  }
  return (10 - (sum % 10)) % 10 === Number(c[9]);
}

/** RUC: 13 dígitos. Persona natural (cédula + 001), sociedad privada (3.er dígito 9) o pública (6) */
function validarRuc(r) {
  if (!/^\d{13}$/.test(r) || !provinciaValida(r) || Number(r.slice(-3)) < 1) return false;
  const third = Number(r[2]);
  if (third < 6) return validarCedula(r.slice(0, 10));
  const mod11 = (coefs, checkIndex) => {
    const sum = coefs.reduce((acc, k, i) => acc + Number(r[i]) * k, 0);
    let check = 11 - (sum % 11);
    if (check === 11) check = 0;
    return check !== 10 && check === Number(r[checkIndex]);
  };
  if (third === 9) return mod11([4, 3, 2, 7, 6, 5, 4, 3, 2], 9);
  if (third === 6) return mod11([3, 2, 7, 6, 5, 4, 3, 2], 8);
  return false;
}

const validarDocumento = (doc, type) => (type === 'ruc' ? validarRuc(doc) : validarCedula(doc));

/** Hash SHA-256 con sal (solo demostración: el control real debe estar en un servidor) */
async function hashPassword(password) {
  const text = `conecta-carchi::${password}`;
  try {
    const buffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(buffer)].map(b => b.toString(16).padStart(2, '0')).join('');
  } catch {
    let h = 5381;
    for (const ch of text) h = ((h << 5) + h + ch.charCodeAt(0)) >>> 0;
    return 'd' + h.toString(16);
  }
}

function debounce(fn, ms = 150) {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), ms); };
}

const AVATAR_TONES = ['#4f46e5', '#0f766e', '#c2410c', '#be185d', '#1d4ed8', '#7c3aed', '#15803d'];
const toneFor = text => AVATAR_TONES[[...String(text)].reduce((h, c) => h + c.charCodeAt(0), 0) % AVATAR_TONES.length];
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const readAsDataURL = file => new Promise(resolve => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => resolve(null);
  reader.readAsDataURL(file);
});

/** Texto en el que se busca para cada tipo de publicación */
const SEARCH_FIELDS = {
  job: j => [j.title, j.company, j.category, j.description, j.requirements, j.benefits, j.canton, j.parroquia, j.contract, j.modality],
  cv: c => [c.name, c.headline, c.category, c.education, c.educationDetail, c.experience, c.skills, c.summary, c.canton, c.parroquia],
  promo: p => [p.business, p.title, p.description, p.category, p.address, p.canton, p.parroquia, p.badge]
};

/** Título y subtítulo genéricos de cualquier publicación */
const titleOf = (type, item) => (type === 'cv' ? item.name : item.title);
const subtitleOf = (type, item) => ({ job: item.company, cv: item.headline, promo: item.business }[type]);


/* =====================================================================
   3. ALMACENAMIENTO (Store) Y DATOS DE EJEMPLO
   ===================================================================== */

const Store = {
  data: { jobs: [], cvs: [], promos: [] },
  users: [],      // cuentas de negocio
  session: null,  // documento (cédula o RUC) del negocio con sesión iniciada
  saved: new Set(),

  _key(name) { return CONFIG.STORAGE_PREFIX + name; },

  _read(name, fallback) {
    try {
      const raw = localStorage.getItem(this._key(name));
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  },

  /** Devuelve false si el navegador no tiene espacio o bloquea localStorage */
  _write(name, value) {
    try {
      localStorage.setItem(this._key(name), JSON.stringify(value));
      return true;
    } catch (err) {
      console.warn('No se pudo guardar en localStorage:', err);
      return false;
    }
  },

  async init() {
    if (this._read('version', 0) !== CONFIG.DATA_VERSION) await this.reset();
    else this.load();
  },

  load() {
    Object.keys(this.data).forEach(key => { this.data[key] = this._read(key, []); });
    this.users = this._read('users', []);
    this.session = this._read('session', null);
    if (this.session && !this.currentUser()) this.session = null;
    this.saved = new Set(this._read('saved', []));
  },

  /** Restaura los datos de ejemplo: borra publicaciones, cuentas creadas y la sesión */
  async reset() {
    this.data = buildSeedData();
    const passHash = await hashPassword(DEMO_PASSWORD);
    this.users = DEMO_ACCOUNTS.map(acc => ({ ...acc, passHash, createdAt: Date.now() - 30 * DAY }));
    this.session = null;
    this.saved = new Set();
    Object.keys(this.data).forEach(key => this._write(key, this.data[key]));
    this._write('users', this.users);
    this._write('session', null);
    this._write('saved', []);
    this._write('version', CONFIG.DATA_VERSION);
  },

  /* --- Cuentas de negocio --- */
  currentUser() { return this.users.find(u => u.doc === this.session) || null; },
  findUser(doc) { return this.users.find(u => u.doc === doc) || null; },
  addUser(user) {
    this.users.push(user);
    if (this._write('users', this.users)) return true;
    this.users.pop();
    return false;
  },
  setSession(doc) { this.session = doc; this._write('session', doc); },

  persist(collection) { return this._write(collection, this.data[collection]); },

  add(collection, item) {
    this.data[collection].unshift(item);
    if (this.persist(collection)) return true;
    this.data[collection].shift(); // revierte si no se pudo guardar
    return false;
  },

  remove(collection, id) {
    this.data[collection] = this.data[collection].filter(item => item.id !== id);
    this.saved.delete(id);
    this._write('saved', [...this.saved]);
    return this.persist(collection);
  },

  find(type, id) {
    const meta = TYPES[type];
    return meta ? this.data[meta.collection].find(item => item.id === id) || null : null;
  },

  toggleSaved(id) {
    if (this.saved.has(id)) this.saved.delete(id); else this.saved.add(id);
    this._write('saved', [...this.saved]);
    return this.saved.has(id);
  },

  isSaved(id) { return this.saved.has(id); },

  /* Datos derivados: solo lo vigente aparece en los listados públicos */
  activeJobs() { return this.data.jobs.filter(j => !isExpired(j.deadline)); },
  activePromos() { return this.data.promos.filter(p => !isExpired(p.validUntil)); },
  allCvs() { return this.data.cvs; },
  myLatestCv() { return this.data.cvs.filter(c => c.mine).sort((a, b) => b.createdAt - a.createdAt)[0] || null; },
  /** Vacantes y promociones del negocio con sesión iniciada */
  myBusinessItems() {
    if (!this.session) return [];
    return [['job', 'jobs'], ['promo', 'promos']].flatMap(([type, col]) =>
      this.data[col].filter(i => i.ownerId === this.session).map(item => ({ type, item })));
  }
};

/** Datos de ejemplo realistas (ficticios) de los seis cantones del Carchi */
function buildSeedData() {
  const now = Date.now();
  const hoursAgo = h => now - h * HOUR;
  const inDays = d => toISODate(now + d * DAY);

  const jobs = [
    {
      id: 'job-s1', title: 'Vendedor/a de mostrador', company: 'Almacén Comercial La Frontera',
      canton: 'Tulcán', parroquia: 'Tulcán (urbana)', category: 'Comercio y ventas', modality: 'Presencial', contract: 'Tiempo completo',
      salaryMin: 470, salaryMax: 550, salaryPeriod: 'mensual',
      benefits: 'Afiliación al IESS desde el primer día, comisiones por ventas y uniforme.',
      description: 'Buscamos una persona amable y proactiva para atención en mostrador, cobro en caja y organización de mercadería en nuestro almacén del centro de Tulcán.',
      requirements: ['Bachillerato completo', 'Buena atención al cliente', 'Manejo básico de caja (te capacitamos)', 'Disponibilidad de lunes a sábado'],
      firstJob: true, deadline: inDays(14), phone: '0991234501', email: 'talento.lafrontera@ejemplo.com', createdAt: hoursAgo(3), ownerId: '0401234562'
    },
    {
      id: 'job-s2', title: 'Ayudante de ordeño y manejo de ganado', company: 'Hacienda Los Frailejones',
      canton: 'Montúfar', parroquia: 'Cristóbal Colón', category: 'Agricultura y ganadería', modality: 'Presencial', contract: 'Tiempo completo',
      salaryMin: 470, salaryMax: 500, salaryPeriod: 'mensual',
      benefits: 'Alimentación incluida, afiliación al IESS y transporte desde San Gabriel.',
      description: 'Hacienda lechera requiere ayudante para ordeño mecánico, alimentación del ganado y limpieza de establos.',
      requirements: ['Responsabilidad y puntualidad', 'Disponibilidad desde las 05:00', 'Experiencia en campo deseable, no indispensable'],
      firstJob: true, deadline: inDays(10), phone: '0991234502', email: '', createdAt: hoursAgo(9), ownerId: null
    },
    {
      id: 'job-s3', title: 'Mesero/a para fines de semana', company: 'Restaurante El Frailejón',
      canton: 'Espejo', parroquia: 'El Ángel (urbana)', category: 'Gastronomía', modality: 'Presencial', contract: 'Por horas',
      salaryMin: 25, salaryMax: 30, salaryPeriod: 'diario',
      benefits: 'Almuerzo incluido y propinas.',
      description: 'Restaurante de comida típica busca mesero/a para sábados, domingos y feriados. Ideal para estudiantes.',
      requirements: ['Actitud de servicio', 'Trabajo en equipo', 'Disponibilidad los fines de semana'],
      firstJob: true, deadline: inDays(7), phone: '0991234503', email: 'elfrailejon@ejemplo.com', createdAt: hoursAgo(20), ownerId: null
    },
    {
      id: 'job-s4', title: 'Auxiliar contable', company: 'Cooperativa Andina del Norte',
      canton: 'Tulcán', parroquia: 'Tulcán (urbana)', category: 'Administración y finanzas', modality: 'Híbrido', contract: 'Tiempo completo',
      salaryMin: 550, salaryMax: 650, salaryPeriod: 'mensual',
      benefits: 'Beneficios de ley, capacitación continua y horario flexible para estudiantes.',
      description: 'Apoyo en registros contables, conciliaciones bancarias y declaraciones tributarias.',
      requirements: ['Estudios en Contabilidad y Auditoría (en curso o terminados)', 'Excel intermedio', 'Conocimientos de facturación electrónica'],
      firstJob: false, deadline: inDays(20), phone: '', email: 'rrhh.andinadelnorte@ejemplo.com', createdAt: hoursAgo(30), ownerId: null
    },
    {
      id: 'job-s5', title: 'Técnico/a de soporte y redes', company: 'NorteNet Telecomunicaciones',
      canton: 'San Pedro de Huaca', parroquia: 'Huaca (urbana)', category: 'Tecnología', modality: 'Presencial', contract: 'Tiempo completo',
      salaryMin: 520, salaryMax: 700, salaryPeriod: 'mensual',
      benefits: 'IESS, herramientas de trabajo y bono por instalaciones.',
      description: 'Instalación de fibra óptica, configuración de routers y soporte técnico a clientes de Huaca y Julio Andrade.',
      requirements: ['Título técnico en electrónica, redes o afines', 'Licencia de moto tipo A (deseable)', 'Facilidad para trabajar en altura'],
      firstJob: false, deadline: inDays(18), phone: '0991234505', email: 'empleo.nortenet@ejemplo.com', createdAt: hoursAgo(44), ownerId: null
    },
    {
      id: 'job-s6', title: 'Guía de turismo comunitario', company: 'Ruta del Páramo Turismo',
      canton: 'Tulcán', parroquia: 'Tufiño', category: 'Turismo y hotelería', modality: 'Presencial', contract: 'Temporal',
      salaryMin: 30, salaryMax: null, salaryPeriod: 'diario',
      benefits: 'Capacitación en primeros auxilios y guianza; equipo de montaña.',
      description: 'Acompañamiento de grupos a las aguas termales y al páramo. Temporada alta de vacaciones.',
      requirements: ['Gusto por la naturaleza y buena condición física', 'Inglés básico (deseable)', 'Ser mayor de edad'],
      firstJob: true, deadline: inDays(25), phone: '0991234506', email: '', createdAt: hoursAgo(60), ownerId: null
    },
    {
      id: 'job-s7', title: 'Chofer repartidor (licencia tipo C)', company: 'Distribuidora Norte Andino',
      canton: 'Bolívar', parroquia: 'Bolívar (urbana)', category: 'Transporte y logística', modality: 'Presencial', contract: 'Tiempo completo',
      salaryMin: 550, salaryMax: 600, salaryPeriod: 'mensual',
      benefits: 'IESS, viáticos y bono por cumplimiento de rutas.',
      description: 'Distribución de productos de consumo masivo en Bolívar, Mira y el Valle del Chota.',
      requirements: ['Licencia tipo C vigente', 'Mínimo 2 años de experiencia', 'Conocimiento de rutas de la zona'],
      firstJob: false, deadline: inDays(12), phone: '0991234507', email: 'rrhh.norteandino@ejemplo.com', createdAt: hoursAgo(80), ownerId: null
    },
    {
      id: 'job-s8', title: 'Pasante de diseño y redes sociales', company: 'Estudio Creativo Gabrielense',
      canton: 'Montúfar', parroquia: 'San Gabriel (urbana)', category: 'Marketing y diseño', modality: 'Híbrido', contract: 'Pasantía',
      salaryMin: 250, salaryMax: null, salaryPeriod: 'mensual',
      benefits: 'Certificado de prácticas y posibilidad de contratación.',
      description: 'Creación de piezas gráficas, reels y calendarios de contenido para negocios locales.',
      requirements: ['Estudiante de diseño, marketing o comunicación', 'Manejo de Canva o Illustrator', 'Portafolio (aunque sea de proyectos académicos)'],
      firstJob: true, deadline: inDays(9), phone: '0991234508', email: 'hola.gabrielense@ejemplo.com', createdAt: hoursAgo(100), ownerId: null
    },
    {
      id: 'job-s9', title: 'Auxiliar de cocina', company: 'Hostería Brisas de Mira',
      canton: 'Mira', parroquia: 'Mira (urbana)', category: 'Gastronomía', modality: 'Presencial', contract: 'Medio tiempo',
      salaryMin: 260, salaryMax: 300, salaryPeriod: 'mensual',
      benefits: 'Alimentación y afiliación proporcional al IESS.',
      description: 'Apoyo en preparación de alimentos, limpieza de cocina y montaje de eventos.',
      requirements: ['Certificado de manipulación de alimentos (deseable)', 'Puntualidad', 'Disponibilidad en la tarde'],
      firstJob: true, deadline: inDays(16), phone: '0991234509', email: '', createdAt: hoursAgo(130), ownerId: null
    },
    {
      id: 'job-s10', title: 'Asistente de centro de acopio', company: 'Agroacopio Huaca',
      canton: 'San Pedro de Huaca', parroquia: 'Mariscal Sucre', category: 'Agricultura y ganadería', modality: 'Presencial', contract: 'Temporal',
      salaryMin: 480, salaryMax: null, salaryPeriod: 'mensual',
      benefits: 'Contrato por temporada de cosecha con beneficios de ley.',
      description: 'Recepción, pesaje y clasificación de papa y otros productos agrícolas.',
      requirements: ['Bachillerato', 'Manejo básico de computadora', 'Disponibilidad inmediata'],
      firstJob: false, deadline: inDays(6), phone: '0991234510', email: 'agroacopio@ejemplo.com', createdAt: hoursAgo(160), ownerId: null
    }
  ];

  const cvs = [
    {
      id: 'cv-s1', name: 'Daniela Pozo', headline: 'Asistente administrativa y atención al cliente',
      canton: 'Tulcán', parroquia: 'Tulcán (urbana)', category: 'Administración y finanzas', education: 'Técnico o tecnológico',
      educationDetail: 'Tecnología en Administración (cursando 4.º semestre)', experienceYears: 1,
      experience: 'Prácticas preprofesionales de 6 meses en una cooperativa local: atención al socio, archivo y caja.',
      skills: ['Excel', 'Atención al cliente', 'Facturación electrónica', 'Archivo y documentación', 'Trabajo en equipo'],
      availability: 'Inmediata', modality: 'Presencial',
      summary: 'Soy organizada, puntual y me gusta resolver los problemas de los clientes con amabilidad.',
      phone: '0981234511', email: 'daniela.pozo@ejemplo.com', cvUrl: '', cvName: '', cvData: null, createdAt: hoursAgo(5), mine: false
    },
    {
      id: 'cv-s2', name: 'Kevin Chamorro', headline: 'Técnico en mantenimiento de computadoras y redes',
      canton: 'Montúfar', parroquia: 'San Gabriel (urbana)', category: 'Tecnología', education: 'Técnico o tecnológico',
      educationDetail: 'Técnico en Informática', experienceYears: 2,
      experience: 'Dos años reparando equipos y configurando redes en un local de San Gabriel.',
      skills: ['Reparación de PC', 'Redes y cableado', 'Windows y Linux', 'Cámaras de seguridad'],
      availability: 'Medio tiempo', modality: 'Presencial',
      summary: 'Me apasiona la tecnología y explicar las cosas de forma sencilla a los clientes.',
      phone: '0981234512', email: 'kevin.chamorro@ejemplo.com', cvUrl: '', cvName: '', cvData: null, createdAt: hoursAgo(26), mine: false
    },
    {
      id: 'cv-s3', name: 'Mishell Paspuel', headline: 'Mesera y ayudante de cocina',
      canton: 'Espejo', parroquia: 'El Ángel (urbana)', category: 'Gastronomía', education: 'Bachillerato',
      educationDetail: 'Bachillerato General Unificado', experienceYears: 0,
      experience: 'Apoyo en el negocio familiar de comidas durante fiestas y ferias.',
      skills: ['Atención en mesa', 'Preparación de alimentos', 'Higiene y orden', 'Caja básica'],
      availability: 'Fines de semana', modality: 'Presencial',
      summary: 'Busco mi primer empleo formal. Aprendo rápido y tengo muchas ganas de trabajar.',
      phone: '0981234513', email: '', cvUrl: '', cvName: '', cvData: null, createdAt: hoursAgo(50), mine: false
    },
    {
      id: 'cv-s4', name: 'Luis Chalacán', headline: 'Chofer profesional licencia tipo C',
      canton: 'Bolívar', parroquia: 'Los Andes', category: 'Transporte y logística', education: 'Bachillerato',
      educationDetail: 'Bachillerato técnico', experienceYears: 6,
      experience: 'Más de cinco años como chofer de distribución en la provincia y en Imbabura.',
      skills: ['Licencia tipo C', 'Rutas del Carchi e Imbabura', 'Mecánica básica', 'Manejo de inventario'],
      availability: 'Inmediata', modality: 'Presencial',
      summary: 'Conductor responsable, sin multas, con referencias comprobables.',
      phone: '0981234514', email: 'luis.chalacan@ejemplo.com', cvUrl: '', cvName: '', cvData: null, createdAt: hoursAgo(75), mine: false
    },
    {
      id: 'cv-s5', name: 'Andrea Benavides', headline: 'Diseñadora gráfica y community manager',
      canton: 'Tulcán', parroquia: 'Julio Andrade', category: 'Marketing y diseño', education: 'Tercer nivel (universitario)',
      educationDetail: 'Diseño Gráfico (último año)', experienceYears: 1,
      experience: 'Un año como freelance creando contenido para emprendimientos de Tulcán.',
      skills: ['Canva', 'Illustrator', 'Reels y TikTok', 'Meta Ads', 'Fotografía de producto'],
      availability: 'Medio tiempo', modality: 'Remoto',
      summary: 'Ayudo a los negocios locales a verse profesionales en redes sociales.',
      phone: '0981234515', email: 'andrea.benavides@ejemplo.com', cvUrl: '', cvName: '', cvData: null, createdAt: hoursAgo(98), mine: false
    },
    {
      id: 'cv-s6', name: 'Jhon Narváez', headline: 'Ayudante agrícola y de ordeño',
      canton: 'San Pedro de Huaca', parroquia: 'Mariscal Sucre', category: 'Agricultura y ganadería', education: 'Educación básica',
      educationDetail: 'Educación General Básica', experienceYears: 4,
      experience: 'Cuatro años en siembra y cosecha de papa y en ordeño de ganado lechero.',
      skills: ['Ordeño', 'Siembra y cosecha', 'Manejo de ganado', 'Fumigación segura'],
      availability: 'Inmediata', modality: 'Presencial',
      summary: 'Trabajador del campo, responsable y madrugador.',
      phone: '0981234516', email: '', cvUrl: '', cvName: '', cvData: null, createdAt: hoursAgo(120), mine: false
    },
    {
      id: 'cv-s7', name: 'Valeria Ruano', headline: 'Guía turística con inglés básico',
      canton: 'Mira', parroquia: 'Mira (urbana)', category: 'Turismo y hotelería', education: 'Técnico o tecnológico',
      educationDetail: 'Tecnología en Guianza Turística', experienceYears: 1,
      experience: 'Guía en temporada de vacaciones para grupos estudiantiles.',
      skills: ['Guianza', 'Inglés básico', 'Primeros auxilios', 'Historia local'],
      availability: 'Temporal o por horas', modality: 'Presencial',
      summary: 'Me encanta mostrar los paisajes y la cultura del Carchi a los visitantes.',
      phone: '0981234517', email: 'valeria.ruano@ejemplo.com', cvUrl: '', cvName: '', cvData: null, createdAt: hoursAgo(150), mine: false
    }
  ];

  const promos = [
    {
      id: 'promo-s1', business: 'Panadería La Espiga Dorada', title: '2x1 en pan de leche los martes',
      description: 'Todos los martes lleva el doble de pan de leche recién horneado al mismo precio.',
      category: 'Restaurantes y cafés', badge: '2x1', price: null, oldPrice: null,
      canton: 'Tulcán', parroquia: 'Tulcán (urbana)', address: 'Calle Sucre y Junín, Tulcán', hours: 'Lun–Dom 06:30–20:00',
      phone: '0961234521', validUntil: inDays(21), createdAt: hoursAgo(4), ownerId: '0491234563001'
    },
    {
      id: 'promo-s2', business: 'Agro El Sembrador', title: '15% en fertilizantes y herramientas',
      description: 'Descuento en fertilizantes, palas, azadones y equipos de fumigación. Asesoría técnica gratuita.',
      category: 'Agro e insumos', badge: '-15%', price: null, oldPrice: null,
      canton: 'Montúfar', parroquia: 'San Gabriel (urbana)', address: 'Av. principal, San Gabriel', hours: 'Lun–Sáb 07:00–18:00',
      phone: '0961234522', validUntil: inDays(12), createdAt: hoursAgo(18), ownerId: null
    },
    {
      id: 'promo-s3', business: 'TecnoNorte Celulares', title: 'Mica y funda gratis con tu celular',
      description: 'Por la compra de cualquier smartphone te llevas mica de vidrio y funda sin costo.',
      category: 'Tecnología y celulares', badge: 'Gratis', price: null, oldPrice: null,
      canton: 'Tulcán', parroquia: 'Tulcán (urbana)', address: 'Centro comercial del centro, local 12', hours: 'Lun–Sáb 09:00–19:30',
      phone: '0961234523', validUntil: inDays(4), createdAt: hoursAgo(40), ownerId: null
    },
    {
      id: 'promo-s4', business: 'Salón Divina Belleza', title: 'Corte + cepillado a $8',
      description: 'Renueva tu look con corte y cepillado profesional. Atención con cita o por orden de llegada.',
      category: 'Belleza y bienestar', badge: '', price: 8, oldPrice: 12,
      canton: 'Bolívar', parroquia: 'Bolívar (urbana)', address: 'Frente al parque central de Bolívar', hours: 'Mar–Dom 09:00–19:00',
      phone: '0961234524', validUntil: inDays(15), createdAt: hoursAgo(66), ownerId: null
    },
    {
      id: 'promo-s5', business: 'Hostal Termas del Norte', title: '25% en noches entre semana',
      description: 'Habitación con desayuno y acceso a piscinas termales de lunes a jueves.',
      category: 'Turismo y hospedaje', badge: '-25%', price: null, oldPrice: null,
      canton: 'Tulcán', parroquia: 'Tufiño', address: 'Vía a las termas, Tufiño', hours: 'Todos los días',
      phone: '0961234525', validUntil: inDays(30), createdAt: hoursAgo(90), ownerId: null
    },
    {
      id: 'promo-s6', business: 'Café de la Plaza', title: 'Desayuno serrano a $3,50',
      description: 'Café de altura, tamal, humita o empanada de viento y jugo natural.',
      category: 'Restaurantes y cafés', badge: '', price: 3.5, oldPrice: 4.5,
      canton: 'Espejo', parroquia: 'El Ángel (urbana)', address: 'Junto a la plaza central de El Ángel', hours: 'Lun–Sáb 07:00–11:00',
      phone: '0961234526', validUntil: inDays(9), createdAt: hoursAgo(110), ownerId: null
    },
    {
      id: 'promo-s7', business: 'Calzado y Moda Huaca', title: '30% en calzado escolar',
      description: 'Zapatos escolares y deportivos para toda la familia con descuento por temporada.',
      category: 'Moda y calzado', badge: '-30%', price: null, oldPrice: null,
      canton: 'San Pedro de Huaca', parroquia: 'Huaca (urbana)', address: 'Calle principal de Huaca', hours: 'Lun–Dom 08:00–19:00',
      phone: '0961234527', validUntil: inDays(2), createdAt: hoursAgo(140), ownerId: null
    },
    {
      id: 'promo-s8', business: 'Frutas del Valle', title: 'Caja de frutas del valle a $10',
      description: 'Caja surtida de frutas frescas del valle cultivadas por productores de Mira.',
      category: 'Tiendas y abarrotes', badge: '', price: 10, oldPrice: 13,
      canton: 'Mira', parroquia: 'Juan Montalvo', address: 'Mercado de Mira', hours: 'Sáb–Dom 07:00–14:00',
      phone: '0961234528', validUntil: inDays(11), createdAt: hoursAgo(170), ownerId: null
    }
  ];

  return { jobs, cvs, promos };
}


/* =====================================================================
   4. COMPONENTES DE INTERFAZ
   ===================================================================== */

/** Avisos (toasts) apilables con acción opcional */
const Toast = {
  show(title, message = '', { type = 'ok', action = null, timeout = 5500 } = {}) {
    const region = $('#toastRegion');
    const el = document.createElement('div');
    el.className = `toast toast--${type}`;
    el.setAttribute('role', type === 'error' ? 'alert' : 'status');
    el.innerHTML = `
      <span class="toast__icon">${icon(type === 'error' ? 'alert' : 'check')}</span>
      <div class="toast__body"><strong>${esc(title)}</strong>${message ? `<p>${esc(message)}</p>` : ''}</div>
      ${action ? `<button type="button" class="toast__action">${esc(action.label)}</button>` : ''}
      <button type="button" class="toast__close" aria-label="Cerrar aviso">${icon('x')}</button>`;

    const remove = () => {
      el.classList.add('is-leaving');
      setTimeout(() => el.remove(), 200);
    };
    el.querySelector('.toast__close').addEventListener('click', remove);
    if (action) el.querySelector('.toast__action').addEventListener('click', () => { action.fn(); remove(); });

    region.append(el);
    const all = $$('.toast', region);
    if (all.length > 3) all[0].remove();
    setTimeout(remove, timeout);
  }
};

/** Diálogos nativos <dialog>: foco, Escape y fondo bloqueado incluidos */
const Dialog = {
  init() {
    $$('dialog').forEach(dialog => {
      // Cerrar al hacer clic en el fondo (fuera de la caja)
      dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
    });
  },
  open(id) {
    const dialog = document.getElementById(id);
    if (!dialog.open) dialog.showModal();
    dialog.querySelector('.modal__scroll')?.scrollTo(0, 0);
  },
  close(id) { document.getElementById(id)?.close(); }
};

/** Confirmación accesible que reemplaza al confirm() del navegador */
function confirmAction({ title, message, okLabel = 'Confirmar', danger = false }) {
  return new Promise(resolve => {
    const dialog = $('#confirmDialog');
    $('#confirmTitle').textContent = title;
    $('#confirmMessage').textContent = message;
    const ok = $('#confirmOk');
    ok.textContent = okLabel;
    ok.className = `btn ${danger ? 'btn--danger-solid' : 'btn--primary'}`;
    dialog.returnValue = '';
    dialog.showModal();
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'ok'), { once: true });
  });
}

/** Contador animado para las estadísticas */
function animateCount(el, target) {
  if (reducedMotion()) { el.textContent = target; return; }
  const start = Number(el.textContent) || 0;
  const t0 = performance.now();
  const step = now => {
    const p = Math.min(1, (now - t0) / 600);
    el.textContent = Math.round(start + (target - start) * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}


/* =====================================================================
   5. PLANTILLAS DE TARJETAS
   ===================================================================== */

const badge = (text, tone = 'neutral') => (text ? `<span class="badge badge--${tone}">${esc(text)}</span>` : '');

function saveButton(id, title, extra = '') {
  const on = Store.isSaved(id);
  return `<button type="button" class="icon-btn save-btn ${extra} ${on ? 'is-active' : ''}" data-action="save" data-id="${esc(id)}" data-title="${esc(title)}"
    aria-pressed="${on}" aria-label="${on ? 'Quitar de guardados' : 'Guardar'}: ${esc(title)}">${icon('heart')}</button>`;
}

/** Botón-título que abre el detalle y hace clicable toda la tarjeta */
const stretchTitle = (type, id, text) =>
  `<button type="button" class="stretch" data-action="detail" data-type="${type}" data-id="${esc(id)}">${esc(text)}</button>`;

function jobCard(job) {
  const left = daysUntil(job.deadline);
  return `
  <article class="card card--job">
    <div class="card__head">
      <span class="tile tile--job" aria-hidden="true">${JOB_CATEGORIES[job.category] || '💼'}</span>
      <div class="card__heading">
        <h3 class="card__title">${stretchTitle('job', job.id, job.title || 'Cargo de la vacante')}</h3>
        <p class="card__subtitle">${esc(job.company || 'Nombre del negocio')}</p>
      </div>
      ${saveButton(job.id, job.title)}
    </div>
    <div class="badges">
      ${job.firstJob ? badge('Apto sin experiencia', 'sun') : ''}
      ${isNew(job.createdAt) ? badge('Nueva', 'new') : ''}
      ${left <= 5 ? badge(deadlineText(job.deadline), 'warn') : ''}
    </div>
    <ul class="meta">
      <li>${icon('pin')}${esc(placeText(job) || 'Cantón')}</li>
      <li>${icon('clock')}${esc(job.contract)}</li>
      <li>${icon('monitor')}${esc(job.modality)}</li>
    </ul>
    <div class="card__foot">
      <strong class="salary">${esc(salaryText(job))}</strong>
      <span class="muted small">${timeAgo(job.createdAt)}</span>
    </div>
  </article>`;
}

function cvCard(cv) {
  const skills = (cv.skills || []).slice(0, 4);
  const extra = (cv.skills || []).length - skills.length;
  return `
  <article class="card card--cv">
    <div class="card__head">
      <span class="avatar" style="--tone:${toneFor(cv.name)}" aria-hidden="true">${esc(initials(cv.name))}</span>
      <div class="card__heading">
        <h3 class="card__title">${stretchTitle('cv', cv.id, cv.name || 'Tu nombre')}</h3>
        <p class="card__subtitle">${esc(cv.headline || 'Perfil o cargo que buscas')}</p>
      </div>
      ${saveButton(cv.id, cv.name)}
    </div>
    <div class="badges">
      ${badge(cv.availability === 'Inmediata' ? 'Disponibilidad inmediata' : cv.availability, 'talent')}
      ${cv.experienceYears === 0 ? badge('Busca primer empleo', 'sun') : ''}
      ${isNew(cv.createdAt) ? badge('Nuevo', 'new') : ''}
    </div>
    <ul class="meta">
      <li>${icon('pin')}${esc(placeText(cv) || 'Cantón')}</li>
      <li>${icon('cap')}${esc(cv.education)}</li>
      <li>${icon('clock')}${esc(experienceText(cv.experienceYears))}</li>
    </ul>
    ${skills.length ? `<ul class="skills" aria-label="Habilidades">${skills.map(s => `<li>${esc(s)}</li>`).join('')}${extra > 0 ? `<li class="skills__more">+${extra}</li>` : ''}</ul>` : ''}
    <div class="card__foot">
      <span class="link-like">Ver perfil ${icon('arrow-right')}</span>
      <span class="muted small">${timeAgo(cv.createdAt)}</span>
    </div>
  </article>`;
}

function priceHTML(p) {
  if (p.price == null) return '';
  return `<p class="price"><strong>${money(p.price)}</strong>${p.oldPrice ? `<s aria-label="Precio anterior">${money(p.oldPrice)}</s>` : ''}</p>`;
}

function promoCard(p) {
  const cat = PROMO_CATEGORIES[p.category] || PROMO_CATEGORIES['Servicios'];
  const left = daysUntil(p.validUntil);
  const label = p.badge || (promoDiscount(p) ? `-${promoDiscount(p)}%` : '');
  return `
  <article class="card card--promo">
    <div class="promo-cover" style="--cover:${cat.cover}">
      <span class="promo-cover__emoji" aria-hidden="true">${cat.emoji}</span>
      ${label ? `<span class="promo-sticker">${esc(label)}</span>` : ''}
      ${saveButton(p.id, p.title, 'on-cover')}
    </div>
    <div class="card__body">
      <p class="eyebrow">${esc(p.business || 'Tu negocio')}</p>
      <h3 class="card__title">${stretchTitle('promo', p.id, p.title || 'Título de tu promoción')}</h3>
      <p class="card__text clamp-2">${esc(p.description || 'Describe tu promoción en pocas palabras.')}</p>
      ${priceHTML(p)}
      <ul class="meta">
        <li>${icon('pin')}${esc(placeText(p) || 'Cantón')}</li>
        ${p.validUntil ? `<li class="${left <= 3 ? 'is-urgent' : ''}">${icon('calendar')}${esc(deadlineText(p.validUntil, 'Vence'))}</li>` : ''}
      </ul>
    </div>
  </article>`;
}

/** Tarjeta compacta para la búsqueda global del inicio */
function compactCard(type, item) {
  const lead = {
    job: `<span class="tile tile--job tile--sm" aria-hidden="true">${JOB_CATEGORIES[item.category] || '💼'}</span>`,
    cv: `<span class="avatar avatar--sm" style="--tone:${toneFor(item.name)}" aria-hidden="true">${esc(initials(item.name))}</span>`,
    promo: `<span class="tile tile--promo tile--sm" aria-hidden="true">${(PROMO_CATEGORIES[item.category] || PROMO_CATEGORIES['Servicios']).emoji}</span>`
  }[type];
  const extra = {
    job: salaryText(item),
    cv: item.availability,
    promo: item.badge || (promoDiscount(item) ? `-${promoDiscount(item)}%` : deadlineText(item.validUntil, 'Vence'))
  }[type];
  return `
  <article class="card card--compact card--${type}">
    ${lead}
    <div class="card__heading">
      <span class="type-pill type-pill--${type}">${TYPES[type].label}</span>
      <h3 class="card__title">${stretchTitle(type, item.id, titleOf(type, item))}</h3>
      <p class="card__subtitle">${esc(subtitleOf(type, item))}</p>
      <p class="muted small">${icon('pin')} ${esc(placeText(item))} · ${esc(extra)}</p>
    </div>
  </article>`;
}

const CARD_RENDERERS = { job: jobCard, cv: cvCard, promo: promoCard };


/* =====================================================================
   6. LISTADOS CON BÚSQUEDA Y FILTROS COMBINADOS
   Cada listado lee su <form> de filtros (por nombre de campo), filtra en
   tiempo real, ordena, pagina y muestra los filtros activos como chips.
   ===================================================================== */

class Listing {
  constructor(prefix, { labels, source, match, sorters, card }) {
    this.prefix = prefix;
    this.labels = labels;
    this.source = source;
    this.match = match;
    this.sorters = sorters;
    this.card = card;
    this.limit = CONFIG.PAGE_SIZE;

    this.form = $(`#${prefix}Filters`);
    this.list = $(`#${prefix}List`);
    this.count = $(`#${prefix}Count`);
    this.empty = $(`#${prefix}Empty`);
    this.more = $(`#${prefix}More`);
    this.chips = $(`#${prefix}Chips`);
    this.badge = $(`#${prefix}FilterBadge`);

    const update = debounce(() => { this.limit = CONFIG.PAGE_SIZE; this.render(); }, 120);
    this.form.addEventListener('input', update);
    this.form.addEventListener('submit', e => e.preventDefault());
    this.form.addEventListener('reset', () => setTimeout(update));
    // Controles asociados con form="..." fuera del formulario (p. ej. el orden)
    [...this.form.elements].filter(el => !this.form.contains(el)).forEach(el => el.addEventListener('input', update));

    this.more.addEventListener('click', () => { this.limit += CONFIG.PAGE_SIZE; this.render(); });
    this.chips.addEventListener('click', e => {
      if (e.target.closest('[data-clear-all]')) return this.form.reset();
      const chip = e.target.closest('[data-clear]');
      if (chip) this.clearField(chip.dataset.clear, chip.dataset.value);
    });
  }

  /** Lee los filtros: texto/select → string, casillas → array, data-flag → booleano */
  values() {
    const v = {};
    for (const el of this.form.elements) {
      if (!el.name) continue;
      if (el.type === 'checkbox') {
        if ('flag' in el.dataset) v[el.name] = el.checked;
        else { v[el.name] = v[el.name] || []; if (el.checked) v[el.name].push(el.value); }
      } else {
        v[el.name] = el.value.trim();
      }
    }
    return v;
  }

  activeFilters() {
    const chips = [];
    for (const el of this.form.elements) {
      if (!el.name || el.name === 'sort') continue;
      if (el.type === 'checkbox') {
        if (el.checked) chips.push({ name: el.name, value: el.value, label: el.dataset.chip || el.value });
      } else if (el.value.trim()) {
        const label = el.tagName === 'SELECT' ? el.selectedOptions[0].textContent : `“${el.value.trim()}”`;
        chips.push({ name: el.name, value: '', label });
      }
    }
    return chips;
  }

  clearField(name, value) {
    [...this.form.elements].filter(el => el.name === name).forEach(el => {
      if (el.type === 'checkbox') { if (!value || el.value === value) el.checked = false; }
      else el.value = '';
    });
    this.limit = CONFIG.PAGE_SIZE;
    this.render();
  }

  /** Aplica filtros desde fuera (p. ej. desde la búsqueda del inicio) */
  setValues(values) {
    this.form.reset();
    Object.entries(values).forEach(([name, value]) => {
      const el = this.form.elements.namedItem(name);
      if (el && 'value' in el) el.value = value;
    });
    this.limit = CONFIG.PAGE_SIZE;
    this.render();
  }

  render() {
    const f = this.values();
    const items = this.source().filter(item => (!f.saved || Store.isSaved(item.id)) && this.match(item, f));
    items.sort(this.sorters[f.sort] || Object.values(this.sorters)[0]);

    const shown = items.slice(0, this.limit);
    this.list.innerHTML = shown.map(this.card).join('');
    this.list.hidden = !items.length;
    this.empty.hidden = items.length > 0;
    this.more.hidden = items.length <= this.limit;
    this.count.textContent = items.length
      ? `Mostrando ${shown.length} de ${plural(items.length, this.labels[0], this.labels[1])}`
      : 'No hay resultados con estos filtros';

    const chips = this.activeFilters();
    this.chips.innerHTML = chips.map(c => `
      <button type="button" class="chip chip--active" data-clear="${esc(c.name)}" data-value="${esc(c.value)}" aria-label="Quitar filtro: ${esc(c.label)}">
        ${esc(c.label)} ${icon('x')}
      </button>`).join('') + (chips.length > 1 ? '<button type="button" class="chip chip--ghost" data-clear-all>Limpiar todo</button>' : '');
    this.chips.hidden = !chips.length;
    if (this.badge) { this.badge.textContent = chips.length; this.badge.hidden = !chips.length; }
  }
}

const Listings = {};

function setupListings() {
  Listings.jobs = new Listing('jobs', {
    labels: ['vacante', 'vacantes'],
    source: () => Store.activeJobs(),
    card: jobCard,
    match: (j, f) => matchText(f.q, SEARCH_FIELDS.job(j))
      && is(f.canton, j.canton) && is(f.category, j.category)
      && within(f.modality, j.modality) && within(f.contract, j.contract)
      && (!f.firstJob || j.firstJob),
    sorters: {
      recent: (a, b) => b.createdAt - a.createdAt,
      salary: (a, b) => monthlyValue(b) - monthlyValue(a),
      closing: (a, b) => daysUntil(a.deadline) - daysUntil(b.deadline)
    }
  });

  Listings.cvs = new Listing('cvs', {
    labels: ['hoja de vida', 'hojas de vida'],
    source: () => Store.allCvs(),
    card: cvCard,
    match: (c, f) => matchText(f.q, SEARCH_FIELDS.cv(c))
      && is(f.canton, c.canton) && is(f.category, c.category) && is(f.education, c.education)
      && within(f.availability, c.availability)
      && (!f.firstJob || c.experienceYears === 0),
    sorters: {
      recent: (a, b) => b.createdAt - a.createdAt,
      experience: (a, b) => b.experienceYears - a.experienceYears,
      name: (a, b) => a.name.localeCompare(b.name, 'es')
    }
  });

  Listings.promos = new Listing('promos', {
    labels: ['promoción', 'promociones'],
    source: () => Store.activePromos(),
    card: promoCard,
    match: (p, f) => matchText(f.q, SEARCH_FIELDS.promo(p))
      && is(f.canton, p.canton) && is(f.category, p.category)
      && (!f.discount || promoDiscount(p) > 0 || /2x1|gratis/i.test(p.badge || '')),
    sorters: {
      recent: (a, b) => b.createdAt - a.createdAt,
      ending: (a, b) => daysUntil(a.validUntil) - daysUntil(b.validUntil),
      discount: (a, b) => promoDiscount(b) - promoDiscount(a)
    }
  });
}

/** Paneles de filtros: abiertos en escritorio, plegables en móvil */
function setupFilterPanels() {
  const desktop = window.matchMedia('(min-width: 960px)');
  const sync = () => $$('details.filters').forEach(d => { d.open = desktop.matches; });
  sync();
  desktop.addEventListener('change', sync);
}


/* =====================================================================
   7. INICIO: ESTADÍSTICAS, BÚSQUEDA GLOBAL Y CANTONES
   ===================================================================== */

const Home = {
  form: null,

  init() {
    this.form = $('#exploreForm');
    const update = debounce(() => this.renderExplore(), 120);
    this.form.addEventListener('input', update);
    this.form.addEventListener('submit', e => {
      e.preventDefault();
      this.renderExplore();
      $('#explorar').scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
    });
  },

  values() {
    const F = this.form.elements;
    return { q: F.q.value.trim(), canton: F.canton.value, type: F.type.value || 'all' };
  },

  render() {
    this.renderStats();
    this.renderExplore();
    this.renderCantons();
  },

  renderStats() {
    const jobs = Store.activeJobs(), cvs = Store.allCvs(), promos = Store.activePromos();
    const cantons = new Set([...jobs, ...cvs, ...promos].map(i => i.canton));
    animateCount($('#statJobs'), jobs.length);
    animateCount($('#statCvs'), cvs.length);
    animateCount($('#statPromos'), promos.length);
    animateCount($('#statCantons'), cantons.size);
  },

  pools() {
    return { job: Store.activeJobs(), cv: Store.allCvs(), promo: Store.activePromos() };
  },

  renderExplore() {
    const { q, canton, type } = this.values();
    const pools = this.pools();
    const types = type === 'all' ? Object.keys(pools) : [type];

    const filterPool = t => pools[t].filter(item => is(canton, item.canton) && matchText(q, SEARCH_FIELDS[t](item)));
    const results = types.flatMap(t => filterPool(t).map(item => ({ t, item })))
      .sort((a, b) => b.item.createdAt - a.item.createdAt);

    const where = canton ? ` en ${canton}` : ' en todo el Carchi';
    $('#exploreCount').textContent = results.length
      ? `${plural(results.length, 'resultado', 'resultados')}${q ? ` para “${q}”` : ''}${where}`
      : `Sin resultados${q ? ` para “${q}”` : ''}${where}`;

    $('#exploreResults').innerHTML = results.length
      ? results.slice(0, 9).map(({ t, item }) => compactCard(t, item)).join('')
      : `<div class="empty empty--inline"><img src="assets/img/empty-state.svg" alt="" width="96" height="96">
           <p><strong>No encontramos coincidencias.</strong> Prueba con otra palabra o elige “Todo el Carchi”.</p></div>`;

    // Accesos a cada listado completo con los mismos filtros
    const counts = { job: filterPool('job').length, cv: filterPool('cv').length, promo: filterPool('promo').length };
    const names = { job: ['vacante', 'vacantes'], cv: ['hoja de vida', 'hojas de vida'], promo: ['promoción', 'promociones'] };
    $('#exploreLinks').innerHTML = Object.keys(counts).map(t => `
      <button type="button" class="btn btn--soft btn--${t}" data-action="go-listing" data-type="${t}">
        Ver ${plural(counts[t], ...names[t])} ${icon('arrow-right')}
      </button>`).join('');
  },

  renderCantons() {
    const jobs = Store.activeJobs(), cvs = Store.allCvs(), promos = Store.activePromos();
    const count = (list, c) => list.filter(i => i.canton === c).length;
    $('#cantonGrid').innerHTML = Object.keys(CANTONES).map(c => `
      <li>
        <button type="button" class="canton-card" data-action="pick-canton" data-canton="${esc(c)}">
          <span class="canton-card__name">${esc(c)}</span>
          <span class="canton-card__stats">
            <span>${icon('briefcase')} ${count(jobs, c)}</span>
            <span>${icon('user')} ${count(cvs, c)}</span>
            <span>${icon('tag')} ${count(promos, c)}</span>
          </span>
          <span class="sr-only">: ${count(jobs, c)} vacantes, ${count(cvs, c)} hojas de vida y ${count(promos, c)} promociones</span>
        </button>
      </li>`).join('');
  },

  pickCanton(canton) {
    this.form.elements.canton.value = canton;
    this.renderExplore();
    $('#explorar').scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
  },

  quickSearch(term) {
    this.form.elements.q.value = term;
    this.renderExplore();
    $('#explorar').scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
  },

  /** Lleva la búsqueda del inicio al listado completo del tipo elegido */
  goListing(type) {
    const { q, canton } = this.values();
    Listings[TYPES[type].collection].setValues({ q, canton });
    location.hash = TYPES[type].view;
  }
};


/* =====================================================================
   8. DETALLE DE PUBLICACIONES (diálogo)
   ===================================================================== */

const detailItem = (label, value) => (value ? `<div><dt>${label}</dt><dd>${value}</dd></div>` : '');

function contactButtons({ phone, email, waText, mailSubject, mailBody, extra = '' }) {
  const buttons = [];
  if (phone) buttons.push(`<a class="btn btn--whatsapp" href="${esc(waLink(phone, waText))}" target="_blank" rel="noopener">${icon('message')} Escribir por WhatsApp</a>`);
  if (email) buttons.push(`<a class="btn btn--secondary" href="${esc(mailLink(email, mailSubject, mailBody))}">${icon('mail')} Enviar correo</a>`);
  return `<div class="detail__actions">${buttons.join('')}${extra}</div>`;
}

/** ¿Puede este navegador/negocio eliminar la publicación? */
function canManage(type, item) {
  return type === 'cv' ? Boolean(item.mine) : Boolean(Store.session && item.ownerId === Store.session);
}

function mineActions(type, item) {
  return canManage(type, item)
    ? `<button type="button" class="btn btn--danger btn--sm" data-action="delete" data-type="${type}" data-id="${esc(item.id)}">${icon('trash')} Eliminar mi publicación</button>`
    : '';
}

function jobDetail(job) {
  const myCv = Store.myLatestCv();
  const msg = `Hola, vi la vacante "${job.title}" de ${job.company} en Conecta Carchi y me gustaría postular.`
    + (myCv ? ` Mi nombre es ${myCv.name} (${myCv.headline}) y mi hoja de vida está publicada en la plataforma.` : '');
  return `
    <header class="detail__head">
      <span class="tile tile--job tile--lg" aria-hidden="true">${JOB_CATEGORIES[job.category] || '💼'}</span>
      <div>
        <span class="type-pill type-pill--job">Vacante de empleo</span>
        <h2 id="detailTitle">${esc(job.title)}</h2>
        <p class="detail__sub">${esc(job.company)} · ${timeAgo(job.createdAt)}</p>
        <div class="badges">${job.firstJob ? badge('Apto sin experiencia', 'sun') : ''}${badge(deadlineText(job.deadline), daysUntil(job.deadline) <= 5 ? 'warn' : 'neutral')}</div>
      </div>
    </header>
    <dl class="detail__grid">
      ${detailItem('Ubicación', esc(`${job.canton}${job.parroquia ? ' · ' + job.parroquia : ''}`))}
      ${detailItem('Remuneración', `<strong class="salary">${esc(salaryText(job))}</strong>`)}
      ${detailItem('Contrato', esc(job.contract))}
      ${detailItem('Modalidad', esc(job.modality))}
      ${detailItem('Área', esc(job.category))}
      ${detailItem('Postula hasta', job.deadline ? esc(formatDate(job.deadline)) : '')}
    </dl>
    <section class="detail__section"><h3>Sobre el puesto</h3><p>${esc(job.description)}</p></section>
    ${job.requirements?.length ? `<section class="detail__section"><h3>Requisitos</h3><ul class="checklist">${job.requirements.map(r => `<li>${icon('check')}${esc(r)}</li>`).join('')}</ul></section>` : ''}
    ${job.benefits ? `<section class="detail__section"><h3>Beneficios</h3><p>${esc(job.benefits)}</p></section>` : ''}
    <section class="detail__section detail__contact">
      <h3>¿Te interesa? Postula directamente</h3>
      ${!myCv ? `<p class="hint">${icon('sparkle')} Consejo: <a href="#hoja-de-vida" data-action="close-dialog">publica tu hoja de vida</a> para que el negocio conozca tu perfil.</p>` : ''}
      ${contactButtons({ phone: job.phone, email: job.email, waText: msg, mailSubject: `Postulación: ${job.title}`, mailBody: msg, extra: saveButtonWide(job.id, job.title) })}
    </section>
    ${mineActions('job', job)}`;
}

function cvDetail(cv) {
  const msg = `Hola ${firstName(cv.name)}, vi tu hoja de vida en Conecta Carchi y nos gustaría conversar contigo sobre una oportunidad de trabajo.`;
  let cvLink = '';
  if (isPdfDataUrl(cv.cvData)) cvLink = `<a class="btn btn--secondary" href="${esc(cv.cvData)}" download="${esc(cv.cvName || 'hoja-de-vida.pdf')}">${icon('download')} Descargar CV (PDF)</a>`;
  else if (cv.cvUrl && isHttpUrl(cv.cvUrl)) cvLink = `<a class="btn btn--secondary" href="${esc(cv.cvUrl)}" target="_blank" rel="noopener">${icon('link')} Ver CV en línea</a>`;
  else if (cv.cvName) cvLink = `<p class="hint">${icon('file')} ${esc(cv.cvName)} (el archivo era muy pesado para guardarse en este navegador)</p>`;

  return `
    <header class="detail__head">
      <span class="avatar avatar--lg" style="--tone:${toneFor(cv.name)}" aria-hidden="true">${esc(initials(cv.name))}</span>
      <div>
        <span class="type-pill type-pill--cv">Hoja de vida</span>
        <h2 id="detailTitle">${esc(cv.name)}</h2>
        <p class="detail__sub">${esc(cv.headline)}</p>
        <div class="badges">${badge(cv.availability, 'talent')}${cv.modality ? badge(cv.modality, 'neutral') : ''}</div>
      </div>
    </header>
    <dl class="detail__grid">
      ${detailItem('Vive en', esc(`${cv.canton}${cv.parroquia ? ' · ' + cv.parroquia : ''}`))}
      ${detailItem('Área de interés', esc(cv.category))}
      ${detailItem('Formación', esc(cv.education))}
      ${detailItem('Experiencia', esc(experienceText(cv.experienceYears)))}
    </dl>
    <section class="detail__section"><h3>Sobre mí</h3><p>${esc(cv.summary)}</p></section>
    ${cv.educationDetail ? `<section class="detail__section"><h3>Estudios</h3><p>${esc(cv.educationDetail)}</p></section>` : ''}
    ${cv.experience ? `<section class="detail__section"><h3>Experiencia</h3><p>${esc(cv.experience)}</p></section>` : ''}
    ${cv.skills?.length ? `<section class="detail__section"><h3>Habilidades</h3><ul class="skills skills--lg">${cv.skills.map(s => `<li>${esc(s)}</li>`).join('')}</ul></section>` : ''}
    <section class="detail__section detail__contact">
      <h3>Contactar a ${esc(firstName(cv.name))}</h3>
      <p class="hint">${icon('alert')} Usa estos datos solo para ofrecer oportunidades laborales reales.</p>
      ${contactButtons({ phone: cv.phone, email: cv.email, waText: msg, mailSubject: 'Oportunidad laboral desde Conecta Carchi', mailBody: msg, extra: cvLink + saveButtonWide(cv.id, cv.name) })}
    </section>
    ${mineActions('cv', cv)}`;
}

function promoDetail(p) {
  const cat = PROMO_CATEGORIES[p.category] || PROMO_CATEGORIES['Servicios'];
  const label = p.badge || (promoDiscount(p) ? `-${promoDiscount(p)}%` : '');
  const msg = `Hola, vi su promoción "${p.title}" en Conecta Carchi. ¿Sigue disponible?`;
  const maps = `<a class="btn btn--secondary" href="${esc(mapsLink(`${p.business} ${p.address} ${p.canton} Carchi Ecuador`))}" target="_blank" rel="noopener">${icon('navigation')} Cómo llegar</a>`;
  return `
    <div class="detail__cover" style="--cover:${cat.cover}">
      <span aria-hidden="true">${cat.emoji}</span>
      ${label ? `<span class="promo-sticker promo-sticker--lg">${esc(label)}</span>` : ''}
    </div>
    <header class="detail__head detail__head--plain">
      <div>
        <span class="type-pill type-pill--promo">Promoción · ${esc(p.category)}</span>
        <h2 id="detailTitle">${esc(p.title)}</h2>
        <p class="detail__sub">${esc(p.business)}</p>
        ${priceHTML(p)}
      </div>
    </header>
    <section class="detail__section"><p>${esc(p.description)}</p></section>
    <dl class="detail__grid">
      ${detailItem('Dirección', esc(`${p.address} · ${p.canton}${p.parroquia ? ' (' + p.parroquia + ')' : ''}`))}
      ${detailItem('Horario', esc(p.hours))}
      ${detailItem('Válida hasta', `${esc(formatDate(p.validUntil))} · <span class="${daysUntil(p.validUntil) <= 3 ? 'text-urgent' : ''}">${esc(deadlineText(p.validUntil, 'vence'))}</span>`)}
    </dl>
    <section class="detail__section detail__contact">
      <h3>Aprovecha esta promoción</h3>
      ${contactButtons({ phone: p.phone, waText: msg, extra: maps + saveButtonWide(p.id, p.title) })}
    </section>
    ${mineActions('promo', p)}`;
}

function saveButtonWide(id, title) {
  const on = Store.isSaved(id);
  return `<button type="button" class="btn btn--ghost save-btn ${on ? 'is-active' : ''}" data-action="save" data-id="${esc(id)}" data-title="${esc(title)}" aria-pressed="${on}">
    ${icon('heart')} <span data-save-label>${on ? 'Guardado' : 'Guardar'}</span></button>`;
}

function openDetail(type, id) {
  const item = Store.find(type, id);
  if (!item) return;
  const render = { job: jobDetail, cv: cvDetail, promo: promoDetail }[type];
  const dialog = $('#detailDialog');
  dialog.dataset.type = type;
  $('#detailBody').innerHTML = render(item);
  Dialog.open('detailDialog');
}


/* =====================================================================
   9. FORMULARIOS: VALIDACIÓN, VISTA PREVIA Y PUBLICACIÓN
   ===================================================================== */

/** Reglas declarativas: <input data-rules="required phone"> */
const RULES = {
  required: (v, el) => {
    if (el.type === 'checkbox') return el.checked || 'Debes marcar esta casilla para continuar.';
    if (el.type === 'file') return el.files.length > 0 || 'Adjunta un archivo.';
    return v !== '' || 'Este campo es obligatorio.';
  },
  phone: v => !v || /^09\d{8}$/.test(v) || 'Escribe un celular de 10 dígitos que empiece con 09 (ej. 0991234567).',
  email: v => !v || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || 'Escribe un correo válido, por ejemplo nombre@correo.com.',
  url: v => !v || isHttpUrl(v) || 'Escribe un enlace completo que empiece con https://',
  future: v => !v || daysUntil(v) >= 0 || 'La fecha no puede estar en el pasado.',
  fullname: v => !v || v.split(/\s+/).length >= 2 || 'Escribe tu nombre y apellido.',
  cedulaRuc: (v, el) => {
    if (!v) return true;
    const type = el.form.elements.docType ? el.form.elements.docType.value : (v.length === 13 ? 'ruc' : 'cedula');
    if (type === 'ruc') return validarRuc(v) || 'RUC no válido: revisa los 13 dígitos (ej. 0491234563001).';
    return validarCedula(v) || 'Cédula no válida: revisa los 10 dígitos.';
  },
  password: v => !v || v.length >= 6 || 'Usa al menos 6 caracteres.',
  money: v => !v || (Number(v) >= 0 && Number(v) < 100000) || 'Ingresa un valor válido en dólares.',
  pdf: (v, el) => {
    const file = el.files && el.files[0];
    if (!file) return true;
    if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) return 'La hoja de vida debe estar en formato PDF.';
    if (file.size > CONFIG.PDF_MAX_MB * 1024 * 1024) return `El archivo supera los ${CONFIG.PDF_MAX_MB} MB.`;
    return true;
  }
};

function setFieldError(el, message) {
  const field = el.closest('.field') || el.parentElement;
  let error = field.querySelector('.field-error');
  if (!error) {
    error = document.createElement('p');
    error.className = 'field-error';
    error.id = `${el.id}-error`;
    field.append(error);
  }
  const describedBy = new Set((el.getAttribute('aria-describedby') || '').split(' ').filter(Boolean));
  if (message) {
    error.innerHTML = `${icon('alert')} ${esc(message)}`;
    el.setAttribute('aria-invalid', 'true');
    describedBy.add(error.id);
    field.classList.add('has-error');
  } else {
    error.textContent = '';
    el.removeAttribute('aria-invalid');
    describedBy.delete(error.id);
    field.classList.remove('has-error');
  }
  if (describedBy.size) el.setAttribute('aria-describedby', [...describedBy].join(' '));
  else el.removeAttribute('aria-describedby');
}

function validateField(el) {
  const rules = (el.dataset.rules || '').split(/\s+/).filter(Boolean);
  const value = el.type === 'checkbox' || el.type === 'file' ? '' : el.value.trim();
  for (const rule of rules) {
    const result = RULES[rule] ? RULES[rule](value, el) : true;
    if (result !== true) { setFieldError(el, result); return false; }
  }
  setFieldError(el, '');
  return true;
}

/**
 * Valida todos los campos con data-rules y, después, las reglas que
 * dependen de varios campos (crossChecks devuelve [[campo, mensaje]]).
 */
function validateForm(form, crossChecks = () => []) {
  let first = null;
  $$('[data-rules]', form).forEach(el => { if (!validateField(el) && !first) first = el; });
  crossChecks().forEach(([el, message]) => {
    if (message && el.getAttribute('aria-invalid') !== 'true') { setFieldError(el, message); first = first || el; }
  });
  if (first) {
    first.focus({ preventScroll: true });
    first.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'center' });
    Toast.show('Revisa el formulario', 'Algunos campos necesitan tu atención. Están marcados en rojo.', { type: 'error' });
    return false;
  }
  return true;
}

function clearFormErrors(form) {
  $$('[aria-invalid="true"]', form).forEach(el => setFieldError(el, ''));
}

/* --- Constructores: transforman un formulario en un objeto de datos --- */

const fieldValue = (form, name) => (form.elements[name] ? form.elements[name].value.trim() : '');

function buildJob(form) {
  const v = name => fieldValue(form, name);
  return {
    id: uid('job'), title: v('title'), company: v('company'), category: v('category') || 'Otro',
    canton: v('canton'), parroquia: v('parroquia'), modality: v('modality') || 'Presencial', contract: v('contract') || 'Tiempo completo',
    salaryMin: num(v('salaryMin')), salaryMax: num(v('salaryMax')), salaryPeriod: v('salaryPeriod') || 'mensual',
    deadline: v('deadline'), description: v('description'), requirements: splitLines(v('requirements')), benefits: v('benefits'),
    firstJob: form.elements.firstJob.checked, phone: v('phone'), email: v('email').toLowerCase(),
    createdAt: Date.now(), ownerId: Store.session
  };
}

function buildCv(form) {
  const v = name => fieldValue(form, name);
  return {
    id: uid('cv'), name: v('name'), headline: v('headline'), category: v('category') || 'Otro',
    canton: v('canton'), parroquia: v('parroquia'), education: v('education') || 'Bachillerato', educationDetail: v('educationDetail'),
    experienceYears: Number(v('experienceYears') || 0), experience: v('experience'), skills: splitList(v('skills')),
    availability: v('availability') || 'Inmediata', modality: v('modality'), summary: v('summary'),
    phone: v('phone'), email: v('email').toLowerCase(), cvUrl: v('cvUrl'), cvName: '', cvData: null,
    createdAt: Date.now(), mine: true
  };
}

function buildPromo(form) {
  const v = name => fieldValue(form, name);
  const promo = {
    id: uid('promo'), business: v('business'), title: v('title'), description: v('description'),
    category: v('category') || 'Servicios', badge: v('badge'), price: num(v('price')), oldPrice: num(v('oldPrice')),
    canton: v('canton'), parroquia: v('parroquia'), address: v('address'), hours: v('hours'),
    phone: v('phone'), validUntil: v('validUntil'), createdAt: Date.now(), ownerId: Store.session
  };
  if (!promo.badge && promoDiscount(promo)) promo.badge = `-${promoDiscount(promo)}%`;
  return promo;
}

/* --- Publicación --- */

function afterPublish(form, type, item, title) {
  form.reset();
  refreshAll();
  Toast.show(title, 'Ya es visible para toda la comunidad del Carchi.', {
    action: { label: 'Ver publicación', fn: () => openDetail(type, item.id) }
  });
}

function storageFull() {
  Toast.show('No se pudo guardar', 'El almacenamiento del navegador está lleno. Elimina publicaciones antiguas o restablece los datos de ejemplo.', { type: 'error', timeout: 8000 });
}

function handleJobSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  if (!Auth.require('panel/vacante')) return;
  const F = form.elements;
  const min = num(F.salaryMin.value), max = num(F.salaryMax.value);

  const ok = validateForm(form, () => [
    [F.salaryMax, min != null && max != null && max < min ? 'El salario máximo no puede ser menor que el mínimo.' : ''],
    [F.phone, !F.phone.value.trim() && !F.email.value.trim() ? 'Indica al menos un WhatsApp o un correo de contacto.' : '']
  ]);
  if (!ok) return;

  const job = buildJob(form);
  if (!Store.add('jobs', job)) return storageFull();
  afterPublish(form, 'job', job, '¡Vacante publicada!');
}

async function handleCvSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  if (!validateForm(form)) return;

  const cv = buildCv(form);
  const file = form.elements.cvFile.files[0];
  if (file) {
    cv.cvName = file.name;
    if (file.size <= CONFIG.PDF_STORE_MAX_KB * 1024) cv.cvData = await readAsDataURL(file);
    else Toast.show('PDF guardado solo por nombre', 'Tu archivo es pesado para este navegador. Agrega también un enlace (Drive, OneDrive) para que puedan verlo.', { timeout: 8000 });
  }

  let saved = Store.add('cvs', cv);
  if (!saved && cv.cvData) { cv.cvData = null; saved = Store.add('cvs', cv); } // reintenta sin el PDF
  if (!saved) return storageFull();
  afterPublish(form, 'cv', cv, '¡Hoja de vida publicada!');
}

function handlePromoSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  if (!Auth.require('panel/promocion')) return;
  const F = form.elements;
  const price = num(F.price.value), oldPrice = num(F.oldPrice.value);

  const ok = validateForm(form, () => [
    [F.oldPrice, oldPrice != null && price == null ? 'Si indicas el precio anterior, escribe también el precio de promoción.' : ''],
    [F.oldPrice, oldPrice != null && price != null && oldPrice <= price ? 'El precio anterior debe ser mayor que el precio de promoción.' : '']
  ]);
  if (!ok) return;

  const promo = buildPromo(form);
  if (!Store.add('promos', promo)) return storageFull();
  afterPublish(form, 'promo', promo, '¡Promoción publicada!');
}

/* --- Ayudas de los formularios --- */

/** Llena <select data-fill="..."> con su catálogo */
function fillSelects() {
  $$('select[data-fill]').forEach(select => {
    const items = OPTION_SOURCES[select.dataset.fill] || [];
    const placeholder = select.dataset.placeholder;
    select.innerHTML = (placeholder !== undefined ? `<option value="">${esc(placeholder)}</option>` : '')
      + items.map(i => `<option value="${esc(i)}">${esc(i)}</option>`).join('');
  });
}

/** Genera casillas tipo "pastilla" para <div data-checks="..." data-name="..."> */
function fillChecks() {
  $$('[data-checks]').forEach(group => {
    const items = OPTION_SOURCES[group.dataset.checks] || [];
    group.innerHTML = items.map(i => `
      <label class="pill-check"><input type="checkbox" name="${esc(group.dataset.name)}" value="${esc(i)}"><span>${esc(i)}</span></label>`).join('');
  });
}

/** Parroquias dependientes del cantón: <select data-parroquia-of="idDelCanton"> */
function setupParroquias() {
  $$('select[data-parroquia-of]').forEach(parroquia => {
    const canton = document.getElementById(parroquia.dataset.parroquiaOf);
    const fill = () => {
      const list = CANTONES[canton.value] || [];
      parroquia.innerHTML = `<option value="">${list.length ? 'Selecciona (opcional)' : 'Primero elige el cantón'}</option>`
        + list.map(p => `<option value="${esc(p)}">${esc(p)}</option>`).join('');
      parroquia.disabled = !list.length;
    };
    canton.addEventListener('change', fill);
    canton.form.addEventListener('reset', () => setTimeout(fill));
    fill();
  });
}

/** Contadores de caracteres: <textarea maxlength="300" data-counter> */
function setupCounters() {
  $$('[data-counter]').forEach(el => {
    const counter = document.createElement('span');
    counter.className = 'counter';
    counter.setAttribute('aria-hidden', 'true');
    el.closest('.field').querySelector('label').append(counter);
    const update = () => {
      counter.textContent = `${el.value.length}/${el.maxLength}`;
      counter.classList.toggle('is-near', el.value.length > el.maxLength * 0.9);
    };
    el.addEventListener('input', update);
    el.form.addEventListener('reset', () => setTimeout(update));
    update();
  });
}

/** Zona de archivo: muestra el nombre del PDF elegido */
function setupFileInputs() {
  $$('.file-drop input[type="file"]').forEach(input => {
    const label = input.closest('.file-drop').querySelector('[data-file-label]');
    const initial = label.textContent;
    const update = () => {
      const file = input.files[0];
      label.textContent = file ? `${file.name} · ${(file.size / 1024 / 1024).toFixed(2)} MB` : initial;
      if (file) validateField(input);
    };
    input.addEventListener('change', update);
    input.form.addEventListener('reset', () => setTimeout(update));
  });
}

/** Vista previa en vivo de cada formulario usando las mismas tarjetas */
function setupPreviews() {
  const config = [
    ['#jobForm', '#jobPreview', buildJob, jobCard],
    ['#cvForm', '#cvPreview', buildCv, cvCard],
    ['#promoForm', '#promoPreview', buildPromo, promoCard]
  ];
  config.forEach(([formSel, previewSel, build, card]) => {
    const form = $(formSel), preview = $(previewSel);
    const render = () => { preview.innerHTML = card({ ...build(form), id: 'preview' }); };
    form.addEventListener('input', debounce(render, 100));
    form.addEventListener('reset', () => setTimeout(render));
    render();
  });
}

function setupForms() {
  // Fecha mínima = hoy en los campos de fecha
  $$('input[type="date"][data-rules~="future"]').forEach(el => { el.min = toISODate(Date.now()); });

  // Validación en vivo: al salir del campo y al corregirlo
  $$('form.js-validate').forEach(form => {
    form.addEventListener('focusout', e => { if (e.target.matches('[data-rules]')) validateField(e.target); });
    form.addEventListener('input', e => { if (e.target.matches('[aria-invalid="true"]')) validateField(e.target); });
    form.addEventListener('change', e => { if (e.target.matches('[aria-invalid="true"]')) validateField(e.target); });
    form.addEventListener('reset', () => setTimeout(() => clearFormErrors(form)));
  });

  $('#jobForm').addEventListener('submit', handleJobSubmit);
  $('#cvForm').addEventListener('submit', handleCvSubmit);
  $('#promoForm').addEventListener('submit', handlePromoSubmit);

  setupParroquias();
  setupCounters();
  setupFileInputs();
  setupPreviews();
}


/* =====================================================================
   10. CUENTAS DE NEGOCIO: REGISTRO, INICIO DE SESIÓN Y PANEL
   Solo los negocios crean cuenta (con cédula o RUC) para publicar
   vacantes y promociones. Quienes buscan empleo no necesitan cuenta.
   ===================================================================== */

const Auth = {
  pendingHash: null, // a dónde ir después de iniciar sesión

  user() { return Store.currentUser(); },

  /** Exige sesión. Si no hay, abre el diálogo y recuerda el destino */
  require(targetHash = 'panel') {
    if (this.user()) return true;
    this.pendingHash = targetHash;
    this.open('login');
    return false;
  },

  open(mode = 'login') {
    this.switchMode(mode);
    Dialog.open('authDialog');
    setTimeout(() => $(mode === 'login' ? '#loginDoc' : '#regOwner')?.focus(), 60);
  },

  switchMode(mode) {
    const login = mode === 'login';
    $('#loginForm').hidden = !login;
    $('#registerForm').hidden = login;
    $('#authTabLogin').setAttribute('aria-selected', String(login));
    $('#authTabRegister').setAttribute('aria-selected', String(!login));
    $('#authTitle').textContent = login ? 'Ingresa a tu cuenta de negocio' : 'Registra tu negocio gratis';
  },

  /** Ajusta el campo de documento según se elija cédula o RUC */
  syncDocType() {
    const type = $('#registerForm').elements.docType.value;
    const input = $('#regDoc');
    input.maxLength = type === 'ruc' ? 13 : 10;
    input.placeholder = type === 'ruc' ? '13 dígitos, ej. 0491234563001' : '10 dígitos, ej. 0401234562';
    $('#regDocLabel').firstChild.textContent = type === 'ruc' ? 'Número de RUC ' : 'Número de cédula ';
    if (input.value.length > input.maxLength) input.value = input.value.slice(0, input.maxLength);
    if (input.getAttribute('aria-invalid') === 'true') validateField(input);
  },

  async login(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!validateForm(form)) return;
    const doc = form.elements.doc.value.trim();
    const user = Store.findUser(doc);
    const hash = await hashPassword(form.elements.password.value);
    if (!user || user.passHash !== hash) {
      setFieldError(form.elements.password, 'La cédula/RUC o la contraseña no coinciden.');
      form.elements.password.focus();
      return;
    }
    form.reset();
    this.finish(user, `¡Hola, ${firstName(user.owner)}!`, `Sesión iniciada como ${user.business}.`);
  },

  async register(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const F = form.elements;
    const doc = F.doc.value.trim();
    const ok = validateForm(form, () => [
      [F.doc, Store.findUser(doc) ? 'Este documento ya tiene una cuenta. Inicia sesión.' : ''],
      [F.email, Store.users.some(u => u.email === F.email.value.trim().toLowerCase()) ? 'Este correo ya está registrado.' : ''],
      [F.password2, F.password2.value && F.password2.value !== F.password.value ? 'Las contraseñas no coinciden.' : '']
    ]);
    if (!ok) return;

    const user = {
      doc, docType: F.docType.value, owner: F.owner.value.trim(), business: F.business.value.trim(),
      canton: F.canton.value, phone: F.phone.value.trim(), email: F.email.value.trim().toLowerCase(),
      passHash: await hashPassword(F.password.value), createdAt: Date.now()
    };
    if (!Store.addUser(user)) return storageFull();
    form.reset();
    this.finish(user, '¡Cuenta creada!', `Bienvenido/a, ${user.business}. Ya puedes publicar vacantes y promociones.`);
  },

  finish(user, title, message) {
    Store.setSession(user.doc);
    Dialog.close('authDialog');
    Toast.show(title, message);
    const target = this.pendingHash || 'panel';
    this.pendingHash = null;
    refreshAll();
    if (location.hash === `#${target}`) route(true); else location.hash = target;
  },

  async logout() {
    Store.setSession(null);
    setUserMenu(false);
    refreshAll();
    Toast.show('Sesión cerrada', '¡Hasta pronto!');
    if (location.hash.startsWith('#panel')) location.hash = 'inicio';
  },

  fillDemo(doc) {
    const form = $('#loginForm');
    form.elements.doc.value = doc;
    form.elements.password.value = DEMO_PASSWORD;
    clearFormErrors(form);
  },

  /** Muestra u oculta los elementos según haya sesión */
  updateUI() {
    const user = this.user();
    $$('[data-guest]').forEach(el => { el.hidden = Boolean(user); });
    $$('[data-auth]').forEach(el => { el.hidden = !user; });
    if (!user) return;
    $('#userAvatar').textContent = initials(user.business);
    $('#userAvatar').style.setProperty('--tone', toneFor(user.business));
    $('#userBusiness').textContent = user.business;
    $('#userDocType').textContent = user.docType === 'ruc' ? `RUC ${user.doc}` : `Cédula ${user.doc}`;
  }
};

function setUserMenu(open) {
  $('#userMenu').hidden = !open;
  $('#userMenuBtn').setAttribute('aria-expanded', String(open));
}

/** Rellena los formularios del panel con los datos de la cuenta */
function prefillBusinessForms() {
  const user = Auth.user();
  if (!user) return;
  const set = (form, name, value) => {
    const el = form.elements[name];
    if (el && !el.value) { el.value = value; if (el.tagName === 'SELECT') el.dispatchEvent(new Event('change')); }
  };
  const job = $('#jobForm'), promo = $('#promoForm');
  set(job, 'company', user.business); set(job, 'canton', user.canton); set(job, 'phone', user.phone); set(job, 'email', user.email);
  set(promo, 'business', user.business); set(promo, 'canton', user.canton); set(promo, 'phone', user.phone);
  [job, promo].forEach(f => f.dispatchEvent(new Event('input')));
}

/** Panel del negocio: saludo, cifras y lista de sus publicaciones */
function renderPanel() {
  const user = Auth.user();
  $('#panelGuard').hidden = Boolean(user);
  $('#panelContent').hidden = !user;
  if (!user) return;

  $('#panelTitle').textContent = user.business;
  $('#panelSubtitle').textContent = `${user.owner} · ${user.docType === 'ruc' ? 'RUC' : 'Cédula'} ${user.doc} · ${user.canton}`;

  const items = Store.myBusinessItems().sort((a, b) => b.item.createdAt - a.item.createdAt);
  const isLive = ({ type, item }) => !isExpired(type === 'job' ? item.deadline : item.validUntil);
  $('#panelStatJobs').textContent = items.filter(i => i.type === 'job' && isLive(i)).length;
  $('#panelStatPromos').textContent = items.filter(i => i.type === 'promo' && isLive(i)).length;
  $('#panelStatTotal').textContent = items.length;
  $('#mineCount').textContent = items.length;
  $('#mineList').innerHTML = items.length
    ? items.map(mineRow).join('')
    : `<li class="empty empty--inline"><img src="assets/img/empty-state.svg" alt="" width="80" height="80">
         <p>Tu negocio aún no tiene publicaciones. Usa las pestañas de arriba para publicar tu primera vacante o promoción.</p></li>`;
  prefillBusinessForms();
}

function mineRow({ type, item }) {
  const expiry = type === 'job' ? item.deadline : type === 'promo' ? item.validUntil : null;
  const expired = expiry && isExpired(expiry);
  return `
    <li class="mine-row">
      <span class="type-pill type-pill--${type}">${TYPES[type].label}</span>
      <div class="mine-row__main">
        <strong>${esc(titleOf(type, item))}</strong>
        <small>${timeAgo(item.createdAt)} · ${expired ? '<span class="text-urgent">Vencida (ya no se muestra)</span>' : (expiry ? esc(deadlineText(expiry, type === 'job' ? 'Cierra' : 'Vence')) : 'Visible')}</small>
      </div>
      <div class="mine-row__actions">
        ${expired ? '' : `<button type="button" class="btn btn--ghost btn--sm" data-action="detail" data-type="${type}" data-id="${esc(item.id)}">Ver</button>`}
        <button type="button" class="btn btn--danger btn--sm" data-action="delete" data-type="${type}" data-id="${esc(item.id)}">${icon('trash')}<span class="sr-only">Eliminar ${esc(titleOf(type, item))}</span></button>
      </div>
    </li>`;
}

/** Hojas de vida publicadas desde este navegador (sin cuenta) */
function renderMyCvs() {
  const items = Store.allCvs().filter(c => c.mine).sort((a, b) => b.createdAt - a.createdAt).map(item => ({ type: 'cv', item }));
  $('#myCvsSection').hidden = !items.length;
  $('#myCvsList').innerHTML = items.map(mineRow).join('');
}


/* =====================================================================
   11. MIS PUBLICACIONES, GUARDADOS Y RESTABLECER DATOS
   ===================================================================== */

function toggleSave(id, title) {
  const on = Store.toggleSaved(id);
  $$(`[data-action="save"][data-id="${CSS.escape(id)}"]`).forEach(btn => {
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-pressed', on);
    if (btn.classList.contains('icon-btn')) btn.setAttribute('aria-label', `${on ? 'Quitar de guardados' : 'Guardar'}: ${title}`);
    const label = btn.querySelector('[data-save-label]');
    if (label) label.textContent = on ? 'Guardado' : 'Guardar';
  });
  Toast.show(on ? 'Guardado' : 'Quitado de guardados', on ? `“${title}” está en tus guardados. Usa el filtro “Solo guardados”.` : `“${title}”`, { timeout: 3000 });
  Object.values(Listings).forEach(l => { if (l.values().saved) l.render(); });
}

async function deleteItem(type, id) {
  const item = Store.find(type, id);
  if (!item || !canManage(type, item)) return;
  const ok = await confirmAction({
    title: '¿Eliminar esta publicación?',
    message: `“${titleOf(type, item)}” dejará de ser visible. Esta acción no se puede deshacer.`,
    okLabel: 'Sí, eliminar',
    danger: true
  });
  if (!ok) return;
  Store.remove(TYPES[type].collection, id);
  Dialog.close('detailDialog');
  refreshAll();
  Toast.show('Publicación eliminada', titleOf(type, item));
}

async function resetData() {
  const ok = await confirmAction({
    title: '¿Restablecer los datos de ejemplo?',
    message: 'Se borrarán las publicaciones, las cuentas de negocio creadas y los guardados de este navegador, y se cargarán de nuevo los ejemplos del Carchi. También se cerrará tu sesión.',
    okLabel: 'Restablecer',
    danger: true
  });
  if (!ok) return;
  await Store.reset();
  Object.values(Listings).forEach(l => l.form.reset());
  refreshAll();
  if (location.hash.startsWith('#panel')) route(false);
  Toast.show('Datos restablecidos', 'Se cargaron nuevamente los ejemplos de los seis cantones.');
}

/** Vuelve a dibujar todo lo que depende de los datos */
function refreshAll() {
  Auth.updateUI();
  Home.render();
  Object.values(Listings).forEach(l => l.render());
  renderPanel();
  renderMyCvs();
}


/* =====================================================================
   12. NAVEGACIÓN, PESTAÑAS Y ARRANQUE
   ===================================================================== */

const VIEWS = ['inicio', 'empleos', 'talento', 'promociones', 'panel', 'hoja-de-vida'];

/** Pestañas accesibles del panel del negocio (flechas, Inicio, Fin) */
const PublishTabs = {
  tabs: [],
  init() {
    this.tabs = $$('#publishTabs [role="tab"]');
    this.tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => this.select(tab.dataset.tab, true));
      tab.addEventListener('keydown', e => {
        const keys = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: this.tabs.length - 1 };
        if (!(e.key in keys)) return;
        e.preventDefault();
        const next = this.tabs[(keys[e.key] + this.tabs.length) % this.tabs.length];
        this.select(next.dataset.tab, true);
        next.focus();
      });
    });
  },
  select(name, updateHash = false) {
    const target = this.tabs.find(t => t.dataset.tab === name) || this.tabs[0];
    this.tabs.forEach(tab => {
      const on = tab === target;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !on;
    });
    if (updateHash) history.replaceState(null, '', `#panel/${target.dataset.tab}`);
  }
};

function showView(name, focusHeading = true) {
  $$('[data-view]').forEach(view => { view.hidden = view.dataset.view !== name; });
  $$('.nav__link').forEach(link => {
    if (link.dataset.nav === name) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  document.title = `${VIEW_TITLES[name]} · Conecta Carchi`;
  setMobileNav(false);
  setUserMenu(false);
  window.scrollTo({ top: 0, behavior: 'auto' });
  if (focusHeading) {
    const heading = $(`[data-view="${name}"] h1`);
    if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
  }
}

/** Rutas: #empleos, #talento, #promociones, #hoja-de-vida, #panel/vacante, #reflexion… */
function route(focusHeading = true) {
  const [view, sub] = location.hash.replace('#', '').split('/');
  if (['reflexion', 'explorar', 'cantones'].includes(view)) {
    showView('inicio', false);
    requestAnimationFrame(() => document.getElementById(view)?.scrollIntoView({ block: 'start' }));
    return;
  }
  const name = VIEWS.includes(view) ? view : 'inicio';
  showView(name, focusHeading);
  if (name === 'panel') {
    PublishTabs.select(sub === 'mis-publicaciones' ? 'vacante' : (sub || 'vacante'));
    // Sin sesión: el panel muestra un aviso y se abre el inicio de sesión
    if (!Auth.user()) Auth.require(location.hash.slice(1) || 'panel');
    else if (sub === 'mis-publicaciones') requestAnimationFrame(() => $('#misPublicaciones').scrollIntoView({ block: 'start' }));
  }
}

function setMobileNav(open) {
  $('#mainNav').dataset.open = String(open);
  $('#navToggle').setAttribute('aria-expanded', String(open));
  $('#navToggle').setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
}

function setupNav() {
  $('#navToggle').addEventListener('click', () => setMobileNav($('#mainNav').dataset.open !== 'true'));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { setMobileNav(false); setUserMenu(false); } });
  $('#userMenuBtn').addEventListener('click', e => { e.stopPropagation(); setUserMenu($('#userMenu').hidden); });
  document.addEventListener('click', e => { if (!e.target.closest('.user-menu')) setUserMenu(false); });
  window.addEventListener('hashchange', () => route(true));
}

/** Delegación de eventos: un solo listener para todos los botones data-action */
function setupActions() {
  document.addEventListener('click', e => {
    // Un enlace al mismo hash no dispara "hashchange": forzamos la ruta
    const link = e.target.closest('a[href^="#"]');
    if (link && link.getAttribute('href') === location.hash && link.getAttribute('href').length > 1) {
      e.preventDefault();
      route(true);
    }

    const el = e.target.closest('[data-action]');
    if (!el) return;
    const { action, type, id } = el.dataset;

    switch (action) {
      case 'detail': openDetail(type, id); break;
      case 'save': toggleSave(id, el.dataset.title || ''); break;
      case 'delete': deleteItem(type, id); break;
      case 'close-dialog': el.closest('dialog')?.close(); break;
      case 'reset-data': resetData(); break;
      case 'go-listing': Home.goListing(type); break;
      case 'pick-canton': Home.pickCanton(el.dataset.canton); break;
      case 'quick': Home.quickSearch(el.dataset.q); break;
      case 'clear-filters': Listings[el.dataset.listing]?.form.reset(); break;
      case 'open-auth': setMobileNav(false); Auth.open(el.dataset.mode || 'login'); break;
      case 'auth-mode': Auth.switchMode(el.dataset.mode); break;
      case 'demo-login': Auth.fillDemo(el.dataset.doc); break;
      case 'logout': Auth.logout(); break;
      default: break;
    }
  });

  // Si otra pestaña del navegador cambia los datos, sincronizamos
  window.addEventListener('storage', e => {
    if (e.key && e.key.startsWith(CONFIG.STORAGE_PREFIX)) { Store.load(); refreshAll(); }
  });
}

/** Formularios de registro e inicio de sesión */
function setupAuth() {
  $('#loginForm').addEventListener('submit', e => Auth.login(e));
  $('#registerForm').addEventListener('submit', e => Auth.register(e));
  $('#registerForm').addEventListener('change', e => { if (e.target.name === 'docType') Auth.syncDocType(); });
  $('#registerForm').addEventListener('reset', () => setTimeout(() => Auth.syncDocType()));
  // Si cierran el diálogo sin iniciar sesión, se olvida el destino pendiente
  $('#authDialog').addEventListener('close', () => { if (!Auth.user()) Auth.pendingHash = null; });
  // Al limpiar un formulario del panel, se vuelven a cargar los datos del negocio
  ['#jobForm', '#promoForm'].forEach(sel => $(sel).addEventListener('reset', () => setTimeout(prefillBusinessForms)));
  Auth.syncDocType();
}

/* --- Arranque --- */
document.addEventListener('DOMContentLoaded', async () => {
  await Store.init();
  fillSelects();
  fillChecks();
  Dialog.init();
  setupForms();
  setupListings();
  setupFilterPanels();
  PublishTabs.init();
  Home.init();
  setupNav();
  setupActions();
  setupAuth();
  $('#year').textContent = new Date().getFullYear();
  refreshAll();
  route(false);
});
