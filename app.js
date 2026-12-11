/**
 * Borjomi Heritage Atlas — Main Application Logic
 * Bilingual (English / Georgian) public read-only heritage atlas backed by sites.json,
 * with owner-only GitHub Curator Mode that verifies repository write permission
 * and publishes changes live to GitHub Pages.
 */

(() => {
  'use strict';

  const GITHUB_OWNER = 'borjomi-heritage';
  const GITHUB_REPO = 'borjomi-heritage.github.io';
  const GITHUB_BRANCH = 'main';
  const SITES_PATH = 'sites.json';

  const TOKEN_SESSION_KEY = 'borjomi_curator_token_session';
  const TOKEN_LOCAL_KEY = 'borjomi_curator_token_local';
  const DRAFT_STORAGE_KEY = 'borjomi_curator_draft_v1';
  const THEME_KEY = 'borjomi_atlas_theme';
  const LANG_KEY = 'borjomi_atlas_lang';

  const BORJOMI_CENTER = [41.816, 43.368];
  const BORJOMI_ZOOM = 11;

  const CATEGORIES = window.BORJOMI_CATEGORIES;
  const I18N = window.BORJOMI_I18N;
  const DEFAULT_SITES = window.BORJOMI_DEFAULT_SITES;

  const IS_LOCAL_ENV =
    location.protocol === 'file:' ||
    location.hostname === 'localhost' ||
    location.hostname === '127.0.0.1';

  // Application State
  const state = {
    lang: 'en',
    sites: [],
    publishedSites: [],
    selectedId: null,
    searchQuery: '',
    activeCategories: new Set(),
    eraFilter: 'all',
    basemap: 'topo',
    dropPinMode: false,
    returningToDialog: false,
    uploadedImageDataUrl: '',
    lastCursorLatLng: { lat: 41.8389, lng: 43.3792 },

    // Curator Auth State (strictly false for public visitors)
    isCurator: false,
    curatorModeType: null, // 'github' | 'local-preview'
    curatorUser: '',
    curatorToken: '',
    hasPendingChanges: false,
    isPublishing: false
  };

  // Leaflet References
  let map = null;
  let activeTileLayer = null;
  const markersById = new Map();
  let tempPinMarker = null;

  // Basemap Tile Definitions (Free, No API Key Required)
  const BASEMAPS = {
    topo: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
      attribution: 'Tiles &copy; Esri &mdash; Topographic Relief',
      maxZoom: 18,
      darkenInDarkMode: true
    },
    voyager: {
      url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      maxZoom: 19,
      darkenInDarkMode: true
    },
    satellite: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics',
      maxZoom: 18,
      darkenInDarkMode: false
    },
    light: {
      url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      maxZoom: 19,
      darkenInDarkMode: true
    }
  };

  // DOM Cache
  const dom = {
    sidebar: document.getElementById('atlas-sidebar'),
    sidebarToggle: document.getElementById('sidebar-toggle'),
    searchInput: document.getElementById('search-input'),
    clearSearchBtn: document.getElementById('clear-search-btn'),
    categoryChips: document.getElementById('category-chips'),
    resetFiltersBtn: document.getElementById('reset-filters-btn'),
    eraFilter: document.getElementById('era-filter'),
    siteCountLabel: document.getElementById('site-count-label'),
    unsavedCountBadge: document.getElementById('unsaved-count-badge'),
    siteList: document.getElementById('site-list'),

    langBtns: document.querySelectorAll('.lang-btn'),
    brandSubPrimary: document.getElementById('brand-sub-primary'),

    mapEl: document.getElementById('map'),
    dropPinBtn: document.getElementById('drop-pin-btn'),
    dropPinBanner: document.getElementById('drop-pin-banner'),
    cancelDropPinBtn: document.getElementById('cancel-drop-pin'),
    addSiteBtn: document.getElementById('add-site-btn'),
    fitAllBtn: document.getElementById('fit-all-btn'),
    centerBorjomiBtn: document.getElementById('center-borjomi-btn'),
    coordsReadout: document.getElementById('coords-readout'),
    basemapBtns: document.querySelectorAll('.basemap-btn'),

    // Curator UI
    curatorAuthBtn: document.getElementById('curator-auth-btn'),
    curatorBtnLabel: document.getElementById('curator-btn-label'),
    curatorBar: document.getElementById('curator-bar'),
    curatorIdentity: document.getElementById('curator-identity'),
    curatorDirtyStatus: document.getElementById('curator-dirty-status'),
    discardDraftBtn: document.getElementById('discard-draft-btn'),
    publishLiveBtn: document.getElementById('publish-live-btn'),
    publishBtnLabel: document.getElementById('publish-btn-label'),
    curatorSignoutBtn: document.getElementById('curator-signout-btn'),

    curatorDialog: document.getElementById('curator-dialog'),
    curatorForm: document.getElementById('curator-form'),
    curatorErrorBanner: document.getElementById('curator-error-banner'),
    curatorTokenInput: document.getElementById('curator-token-input'),
    curatorRemember: document.getElementById('curator-remember'),
    verifyCuratorBtn: document.getElementById('verify-curator-btn'),
    closeCuratorDialogBtn: document.getElementById('close-curator-dialog'),
    cancelCuratorDialogBtn: document.getElementById('cancel-curator-dialog'),
    localPreviewBox: document.getElementById('local-preview-box'),
    localCuratorBtn: document.getElementById('local-curator-btn'),

    detailPanel: document.getElementById('detail-panel'),
    detailContent: document.getElementById('detail-content'),
    closeDetailBtn: document.getElementById('close-detail-btn'),

    siteDialog: document.getElementById('site-dialog'),
    dialogTitle: document.getElementById('dialog-title'),
    siteForm: document.getElementById('site-form'),
    formErrorBanner: document.getElementById('form-error-banner'),
    closeSiteDialogBtn: document.getElementById('close-site-dialog'),
    cancelSiteDialogBtn: document.getElementById('cancel-site-dialog'),
    pickOnMapBtn: document.getElementById('pick-on-map-btn'),
    saveSiteBtn: document.getElementById('save-site-btn'),

    fieldId: document.getElementById('site-id'),
    fieldName: document.getElementById('field-name'),
    fieldGeorgian: document.getElementById('field-georgian'),
    fieldCategory: document.getElementById('field-category'),
    fieldEra: document.getElementById('field-era'),
    fieldPeriod: document.getElementById('field-period'),
    fieldCondition: document.getElementById('field-condition'),
    fieldArea: document.getElementById('field-area'),
    fieldLat: document.getElementById('field-lat'),
    fieldLng: document.getElementById('field-lng'),
    fieldSummary: document.getElementById('field-summary'),
    fieldDescription: document.getElementById('field-description'),
    fieldHighlights: document.getElementById('field-highlights'),
    fieldAccess: document.getElementById('field-access'),

    fieldEraKa: document.getElementById('field-era-ka'),
    fieldAreaKa: document.getElementById('field-area-ka'),
    fieldSummaryKa: document.getElementById('field-summary-ka'),
    fieldDescriptionKa: document.getElementById('field-description-ka'),
    fieldHighlightsKa: document.getElementById('field-highlights-ka'),
    fieldAccessKa: document.getElementById('field-access-ka'),

    fieldImageUrl: document.getElementById('field-image-url'),
    fieldImageFile: document.getElementById('field-image-file'),
    photoPreviewWrap: document.getElementById('photo-preview-wrap'),
    photoPreviewImg: document.getElementById('photo-preview-img'),
    removePhotoBtn: document.getElementById('remove-photo-btn'),

    dataToolsBtn: document.getElementById('data-tools-btn'),
    dataDialog: document.getElementById('data-dialog'),
    closeDataDialogBtn: document.getElementById('close-data-dialog'),
    exportJsonBtn: document.getElementById('export-json-btn'),
    exportGeojsonBtn: document.getElementById('export-geojson-btn'),
    importJsonFile: document.getElementById('import-json-file'),

    themeToggle: document.getElementById('theme-toggle'),
    toastRegion: document.getElementById('toast-region')
  };

  /* --------------------------------------------------------------------------
     Internationalization (EN / KA) Helpers
     -------------------------------------------------------------------------- */

  function t(key, ...args) {
    const dict = I18N[state.lang] || I18N.en;
    const val = dict[key] !== undefined ? dict[key] : I18N.en[key];
    if (typeof val === 'function') return val(...args);
    return val ?? key;
  }

  function getCategory(catId) {
    return CATEGORIES[catId] || CATEGORIES.archaeological;
  }

  function getCategoryLabel(catId) {
    const cat = getCategory(catId);
    return state.lang === 'ka' ? cat.georgian : cat.label;
  }

  function getCategoryAltLabel(catId) {
    const cat = getCategory(catId);
    return state.lang === 'ka' ? cat.label : cat.georgian;
  }

  function getConditionLabel(condition) {
    const dict = (I18N[state.lang] && I18N[state.lang].conditions) || {};
    return dict[condition] || condition || '';
  }

  function getLocalizedSite(site) {
    const isKa = state.lang === 'ka';
    const primaryName = isKa ? (site.georgianName || site.name) : site.name;
    const secondaryName = isKa
      ? (site.georgianName ? site.name : '')
      : (site.georgianName || '');

    return {
      primaryName,
      secondaryName,
      secondaryLang: isKa ? 'en' : 'ka',
      era: isKa ? (site.eraKa || site.era || '') : (site.era || ''),
      area: isKa
        ? (site.areaKa || site.area || t('borjomiMunicipality'))
        : (site.area || t('borjomiMunicipality')),
      condition: getConditionLabel(site.condition),
      summary: isKa ? (site.summaryKa || site.summary || '') : (site.summary || ''),
      description: isKa
        ? (site.descriptionKa || site.description || site.summaryKa || site.summary || t('noDescription'))
        : (site.description || site.summary || t('noDescription')),
      highlights: isKa
        ? (Array.isArray(site.highlightsKa) && site.highlightsKa.length ? site.highlightsKa : (site.highlights || []))
        : (site.highlights || []),
      accessNotes: isKa ? (site.accessNotesKa || site.accessNotes || '') : (site.accessNotes || '')
    };
  }

  function initLanguage() {
    const saved = localStorage.getItem(LANG_KEY);
    state.lang = saved === 'ka' ? 'ka' : 'en';
    applyStaticTranslations();
  }

  function setLanguage(lang) {
    const normalized = lang === 'ka' ? 'ka' : 'en';
    if (state.lang === normalized) return;
    state.lang = normalized;
    localStorage.setItem(LANG_KEY, normalized);

    applyStaticTranslations();
    updateCuratorUI();
    renderAll();

    if (state.selectedId) {
      const current = state.sites.find(s => s.id === state.selectedId);
      if (current) renderDetailPanel(current);
    }
  }

  function applyStaticTranslations() {
    document.documentElement.lang = state.lang;
    document.title = t('pageTitle');

    dom.langBtns.forEach(btn => {
      const active = btn.dataset.lang === state.lang;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });

    dom.searchInput.placeholder = t('searchPlaceholder');

    if (dom.brandSubPrimary) {
      dom.brandSubPrimary.classList.toggle('georgian-script', state.lang === 'en');
      dom.brandSubPrimary.lang = state.lang === 'en' ? 'ka' : 'en';
    }

    updateCoordsReadout();
  }

  function updateCoordsReadout() {
    const { lat, lng } = state.lastCursorLatLng;
    dom.coordsReadout.textContent = `${formatCoords(lat, lng)} · ${t('borjomiGorge')}`;
  }

  /* --------------------------------------------------------------------------
     Utilities: Escaping, Validation, Encoding, Toasts
     -------------------------------------------------------------------------- */

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeImageUrl(url) {
    const trimmed = String(url ?? '').trim();
    if (!trimmed) return '';
    if (/^https?:\/\//i.test(trimmed) || /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) {
      return trimmed;
    }
    return '';
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
  }

  function generateId(name) {
    const slug = String(name || 'site')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 32);
    return `${slug || 'heritage'}-${Date.now().toString(36)}`;
  }

  function formatCoords(lat, lng) {
    return `${Number(lat).toFixed(4)}° N, ${Number(lng).toFixed(4)}° E`;
  }

  function showToast(message, isError = false) {
    const toast = document.createElement('div');
    toast.className = `toast${isError ? ' toast-error' : ''}`;
    toast.textContent = message;
    dom.toastRegion.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.25s ease';
      setTimeout(() => toast.remove(), 260);
    }, 3600);
  }

  function isValidSiteObject(obj) {
    return (
      obj &&
      typeof obj === 'object' &&
      typeof obj.name === 'string' &&
      obj.name.trim().length > 0 &&
      Number.isFinite(Number(obj.lat)) &&
      Number.isFinite(Number(obj.lng))
    );
  }

  function normalizeSite(item) {
    const out = {
      id: String(item.id || generateId(item.name)).trim(),
      name: String(item.name).trim(),
      georgianName: String(item.georgianName || '').trim(),
      category: CATEGORIES[item.category] ? item.category : 'archaeological',
      era: String(item.era || 'Historical').trim(),
      eraKa: String(item.eraKa || '').trim(),
      periodBucket: item.periodBucket || 'other',
      condition: String(item.condition || 'Preserved Structure').trim(),
      area: String(item.area || 'Borjomi Municipality').trim(),
      areaKa: String(item.areaKa || '').trim(),
      lat: Number(Number(item.lat).toFixed(5)),
      lng: Number(Number(item.lng).toFixed(5)),
      summary: String(item.summary || '').trim(),
      summaryKa: String(item.summaryKa || '').trim(),
      description: String(item.description || item.summary || '').trim(),
      descriptionKa: String(item.descriptionKa || '').trim(),
      highlights: Array.isArray(item.highlights)
        ? item.highlights.map(h => String(h).trim()).filter(Boolean)
        : [],
      highlightsKa: Array.isArray(item.highlightsKa)
        ? item.highlightsKa.map(h => String(h).trim()).filter(Boolean)
        : [],
      accessNotes: String(item.accessNotes || '').trim(),
      accessNotesKa: String(item.accessNotesKa || '').trim(),
      imageUrl: sanitizeImageUrl(item.imageUrl)
    };
    return out;
  }

  function cloneSites(list) {
    return list.map(s => ({
      ...s,
      highlights: Array.isArray(s.highlights) ? [...s.highlights] : [],
      highlightsKa: Array.isArray(s.highlightsKa) ? [...s.highlightsKa] : []
    }));
  }

  function computeHasPendingChanges() {
    return JSON.stringify(state.sites) !== JSON.stringify(state.publishedSites);
  }

  /* --------------------------------------------------------------------------
     Loading Public Registry (sites.json with offline fallback)
     -------------------------------------------------------------------------- */

  async function loadPublishedSites() {
    if (location.protocol !== 'file:') {
      try {
        const res = await fetch(`./${SITES_PATH}?v=${Date.now()}`, { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          const list = Array.isArray(data) ? data : data.sites;
          if (Array.isArray(list) && list.length > 0) {
            return list.filter(isValidSiteObject).map(normalizeSite);
          }
        }
      } catch (err) {
        console.warn('Could not fetch sites.json, using embedded defaults:', err);
      }
    }
    return DEFAULT_SITES.map(normalizeSite);
  }

  /* --------------------------------------------------------------------------
     Curator Authentication & Direct GitHub Publishing
     -------------------------------------------------------------------------- */

  function getSavedToken() {
    return sessionStorage.getItem(TOKEN_SESSION_KEY) || localStorage.getItem(TOKEN_LOCAL_KEY) || '';
  }

  function clearSavedTokens() {
    sessionStorage.removeItem(TOKEN_SESSION_KEY);
    localStorage.removeItem(TOKEN_LOCAL_KEY);
  }

  function saveCuratorDraft() {
    if (!state.isCurator) return;
    state.hasPendingChanges = computeHasPendingChanges();
    try {
      if (state.hasPendingChanges) {
        localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(state.sites));
      } else {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      }
    } catch {
      showToast('Browser draft storage full — publish your changes to GitHub now.', true);
    }
    updateCuratorUI();
  }

  function restoreCuratorDraftIfPresent() {
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        state.sites = parsed.filter(isValidSiteObject).map(normalizeSite);
        state.hasPendingChanges = computeHasPendingChanges();
      }
    } catch {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    }
  }

  async function verifyGitHubToken(token) {
    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    };

    const repoRes = await fetch(`https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}`, { headers });
    if (repoRes.status === 401) {
      throw new Error('Invalid or expired GitHub token.');
    }
    if (!repoRes.ok) {
      throw new Error(`Could not verify access to ${GITHUB_OWNER}/${GITHUB_REPO} (HTTP ${repoRes.status}).`);
    }

    const repoData = await repoRes.json();
    if (!repoData.permissions || !repoData.permissions.push) {
      throw new Error(`This token does not have write (Contents: Read & write) permission to ${GITHUB_OWNER}/${GITHUB_REPO}.`);
    }

    let username = GITHUB_OWNER;
    try {
      const userRes = await fetch('https://api.github.com/user', { headers });
      if (userRes.ok) {
        const userData = await userRes.json();
        if (userData && userData.login) username = userData.login;
      }
    } catch {
      // Fine-grained tokens without user read scope still work for repo contents
    }

    return { username };
  }

  function unlockCurator({ mode, username, token = '' }) {
    state.isCurator = true;
    state.curatorModeType = mode;
    state.curatorUser = username;
    state.curatorToken = token;

    document.body.classList.add('is-curator');
    restoreCuratorDraftIfPresent();
    updateCuratorUI();
    renderAll();

    if (state.selectedId) {
      const current = state.sites.find(s => s.id === state.selectedId);
      if (current) renderDetailPanel(current);
    }
    if (map) {
      setTimeout(() => map.invalidateSize(), 60);
    }
  }

  function signOutCurator() {
    if (state.hasPendingChanges) {
      const proceed = window.confirm('You have unpublished changes in your curator draft. Sign out anyway? (Your draft stays saved locally until published or discarded.)');
      if (!proceed) return;
    }

    clearSavedTokens();
    setDropPinMode(false, false);

    state.isCurator = false;
    state.curatorModeType = null;
    state.curatorUser = '';
    state.curatorToken = '';
    state.sites = cloneSites(state.publishedSites);
    state.hasPendingChanges = false;

    document.body.classList.remove('is-curator');
    updateCuratorUI();
    renderAll();

    if (state.selectedId) {
      const current = state.sites.find(s => s.id === state.selectedId);
      if (current) renderDetailPanel(current);
      else closeDetailPanel();
    }
    if (map) {
      setTimeout(() => map.invalidateSize(), 60);
    }
    showToast(state.lang === 'ka' ? 'კურატორის რეჟიმი დახურულია.' : 'Signed out of Curator Mode.');
  }

  function updateCuratorUI() {
    if (!state.isCurator) {
      dom.curatorBtnLabel.textContent = t('curatorBtn');
      dom.curatorAuthBtn.title = t('curatorDialogTitle');
      dom.unsavedCountBadge.classList.add('hidden');
      return;
    }

    const isLocalPreview = state.curatorModeType === 'local-preview';
    dom.curatorBtnLabel.textContent = isLocalPreview ? t('curatorLocal') : `@${state.curatorUser}`;
    dom.curatorAuthBtn.title = t('curatorModeTitle');
    dom.curatorIdentity.textContent = isLocalPreview
      ? t('curatorLocalTitle')
      : `${t('curatorBtn')} (@${state.curatorUser})`;

    dom.curatorBar.classList.toggle('has-changes', state.hasPendingChanges);
    dom.discardDraftBtn.classList.toggle('hidden', !state.hasPendingChanges || state.isPublishing);
    dom.unsavedCountBadge.classList.toggle('hidden', !state.hasPendingChanges);

    if (state.isPublishing) {
      dom.curatorDirtyStatus.textContent = t('curatorStatusPublishing');
      dom.publishLiveBtn.disabled = true;
      dom.publishBtnLabel.textContent = t('publishing');
    } else if (state.hasPendingChanges) {
      dom.curatorDirtyStatus.textContent = isLocalPreview
        ? t('curatorStatusLocalDirty')
        : t('curatorStatusDirty');
      dom.publishLiveBtn.disabled = false;
      dom.publishBtnLabel.textContent = isLocalPreview ? t('downloadSitesJson') : t('publishLive');
    } else {
      dom.curatorDirtyStatus.textContent = isLocalPreview
        ? t('curatorStatusLocalClean')
        : t('curatorStatusLive');
      dom.publishLiveBtn.disabled = true;
      dom.publishBtnLabel.textContent = t('published');
    }
  }

  async function publishToGitHub() {
    if (!state.isCurator || state.isPublishing) return;

    if (state.curatorModeType === 'local-preview') {
      exportJson();
      return;
    }
    if (!state.curatorToken) {
      showToast('Please sign in with your GitHub Curator Token first.', true);
      return;
    }

    state.isPublishing = true;
    updateCuratorUI();

    const apiUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${SITES_PATH}`;
    const headers = {
      Authorization: `Bearer ${state.curatorToken}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json'
    };

    try {
      let currentSha = undefined;
      const getRes = await fetch(`${apiUrl}?ref=${GITHUB_BRANCH}&t=${Date.now()}`, { headers, cache: 'no-store' });
      if (getRes.ok) {
        const fileMeta = await getRes.json();
        currentSha = fileMeta.sha;
      } else if (getRes.status !== 404) {
        throw new Error(`Could not read ${SITES_PATH} on GitHub (HTTP ${getRes.status}).`);
      }

      const cleanSites = state.sites.map(normalizeSite);
      const jsonContent = JSON.stringify(cleanSites, null, 2) + '\n';
      const payload = {
        message: `Update Borjomi heritage sites (${cleanSites.length} monuments)`,
        content: utf8ToBase64(jsonContent),
        branch: GITHUB_BRANCH
      };
      if (currentSha) payload.sha = currentSha;

      const putRes = await fetch(apiUrl, {
        method: 'PUT',
        headers,
        body: JSON.stringify(payload)
      });

      if (!putRes.ok) {
        const errData = await putRes.json().catch(() => ({}));
        throw new Error(errData.message || `GitHub rejected the publish (HTTP ${putRes.status}).`);
      }

      state.publishedSites = cloneSites(cleanSites);
      state.sites = cloneSites(cleanSites);
      state.hasPendingChanges = false;
      localStorage.removeItem(DRAFT_STORAGE_KEY);
      showToast(state.lang === 'ka'
        ? 'გამოქვეყნებულია! საიტი ყველასთვის განახლდება ~30–60 წამში.'
        : 'Published live! GitHub Pages updates for everyone in ~30–60 seconds.');
    } catch (err) {
      console.error('Publish failed:', err);
      showToast(err.message || 'Publish failed. Check your Curator token.', true);
    } finally {
      state.isPublishing = false;
      updateCuratorUI();
      renderAll();
    }
  }

  function discardCuratorDraft() {
    if (!state.isCurator || !state.hasPendingChanges) return;
    const ok = window.confirm('Discard all unpublished changes and revert to the live published map?');
    if (!ok) return;

    state.sites = cloneSites(state.publishedSites);
    state.hasPendingChanges = false;
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    updateCuratorUI();
    renderAll();

    if (state.selectedId) {
      const stillThere = state.sites.find(s => s.id === state.selectedId);
      if (stillThere) renderDetailPanel(stillThere);
      else closeDetailPanel();
    }
    showToast(state.lang === 'ka' ? 'ცვლილებები გაუქმდა.' : 'Reverted to live published heritage sites.');
  }

  async function tryAutoRestoreCuratorSession() {
    const saved = getSavedToken();
    if (!saved) return;
    try {
      const { username } = await verifyGitHubToken(saved);
      unlockCurator({ mode: 'github', username, token: saved });
    } catch {
      clearSavedTokens();
    }
  }

  /* --------------------------------------------------------------------------
     Theme Management
     -------------------------------------------------------------------------- */

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    const theme = saved === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', theme);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem(THEME_KEY, next);
    updateTileDarkenClass();
  }

  function updateTileDarkenClass() {
    const def = BASEMAPS[state.basemap];
    dom.mapEl.classList.toggle('darken-tiles', Boolean(def && def.darkenInDarkMode));
  }

  /* --------------------------------------------------------------------------
     Map Initialization & Custom Pins
     -------------------------------------------------------------------------- */

  function initMap() {
    if (typeof L === 'undefined') {
      dom.mapEl.innerHTML = `<div class="empty-state"><h3>Map Library Unavailable</h3><p>Leaflet could not load. Please check your internet connection and reload.</p></div>`;
      return;
    }

    map = L.map('map', {
      center: BORJOMI_CENTER,
      zoom: BORJOMI_ZOOM,
      zoomControl: false,
      minZoom: 8,
      maxZoom: 18
    });

    L.control.zoom({ position: 'topleft' }).addTo(map);
    setBasemap('topo');

    map.on('mousemove', (e) => {
      state.lastCursorLatLng = { lat: e.latlng.lat, lng: e.latlng.lng };
      updateCoordsReadout();
    });

    map.on('click', (e) => {
      if (!state.isCurator || !state.dropPinMode) return;
      handleMapPinPick(e.latlng.lat, e.latlng.lng);
    });
  }

  function setBasemap(key) {
    if (!map || !BASEMAPS[key]) return;
    state.basemap = key;
    if (activeTileLayer) {
      map.removeLayer(activeTileLayer);
    }
    const def = BASEMAPS[key];
    activeTileLayer = L.tileLayer(def.url, {
      attribution: def.attribution,
      maxZoom: def.maxZoom
    }).addTo(map);

    dom.basemapBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.basemap === key);
    });
    updateTileDarkenClass();
  }

  function createPinIcon(site, isSelected) {
    const cat = getCategory(site.category);
    const innerIconPaths = cat.iconSvg
      .replace(/^<svg[^>]*>/i, '')
      .replace(/<\/svg>\s*$/i, '');

    const html = `
      <div class="heritage-pin${isSelected ? ' is-selected' : ''}" style="--pin-color: ${cat.color}">
        <svg class="heritage-pin-shape" width="36" height="44" viewBox="0 0 36 44" fill="none" aria-hidden="true">
          <path d="M18 42.5C18 42.5 33 27.6 33 16.8C33 8.5 26.3 2 18 2C9.7 2 3 8.5 3 16.8C3 27.6 18 42.5 18 42.5Z"
                fill="${cat.color}" stroke="#ffffff" stroke-width="2.4"/>
          <circle cx="18" cy="16.5" r="11.4" stroke="rgba(255,255,255,0.28)" stroke-width="1"/>
          <svg x="9.5" y="8" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
            ${innerIconPaths}
          </svg>
        </svg>
      </div>
    `;

    return L.divIcon({
      className: 'heritage-marker-wrapper',
      html,
      iconSize: [38, 46],
      iconAnchor: [19, 44],
      tooltipAnchor: [0, -40]
    });
  }

  function renderMarkers(filteredSites) {
    if (!map) return;

    markersById.forEach(marker => map.removeLayer(marker));
    markersById.clear();

    filteredSites.forEach(site => {
      const isSelected = site.id === state.selectedId;
      const loc = getLocalizedSite(site);
      const marker = L.marker([site.lat, site.lng], {
        icon: createPinIcon(site, isSelected),
        zIndexOffset: isSelected ? 800 : 0,
        title: loc.primaryName
      });

      const tooltipHtml = `
        <div>${escapeHtml(loc.primaryName)}</div>
        <div style="font-size:0.7rem;opacity:0.72;font-weight:500;">${escapeHtml(loc.era || getCategoryLabel(site.category))}</div>
      `;

      marker.bindTooltip(tooltipHtml, {
        direction: 'top',
        className: 'atlas-tooltip',
        opacity: 0.96
      });

      marker.on('click', () => {
        if (state.dropPinMode) return;
        selectSite(site.id, true);
      });

      marker.addTo(map);
      markersById.set(site.id, marker);
    });
  }

  function fitMapToSites(sites) {
    if (!map) return;
    if (!sites || sites.length === 0) {
      map.flyTo(BORJOMI_CENTER, BORJOMI_ZOOM, { duration: 0.7 });
      return;
    }
    if (sites.length === 1) {
      map.flyTo([sites[0].lat, sites[0].lng], 14, { duration: 0.7 });
      return;
    }
    const bounds = L.latLngBounds(sites.map(s => [s.lat, s.lng]));
    map.fitBounds(bounds, { padding: [56, 56], maxZoom: 14 });
  }

  /* --------------------------------------------------------------------------
     Filtering & Rendering Catalog
     -------------------------------------------------------------------------- */

  function getFilteredSites() {
    const q = state.searchQuery.trim().toLowerCase();
    return state.sites.filter(site => {
      if (state.activeCategories.size > 0 && !state.activeCategories.has(site.category)) {
        return false;
      }
      if (state.eraFilter !== 'all' && (site.periodBucket || 'other') !== state.eraFilter) {
        return false;
      }
      if (q) {
        const cat = getCategory(site.category);
        const haystack = [
          site.name,
          site.georgianName,
          site.area,
          site.areaKa,
          site.era,
          site.eraKa,
          site.condition,
          getConditionLabel(site.condition),
          site.summary,
          site.summaryKa,
          site.description,
          site.descriptionKa,
          cat.label,
          cat.georgian,
          ...(site.highlights || []),
          ...(site.highlightsKa || [])
        ].join(' ').toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }

  function renderCategoryChips() {
    const counts = {};
    Object.keys(CATEGORIES).forEach(k => { counts[k] = 0; });
    state.sites.forEach(s => {
      const k = CATEGORIES[s.category] ? s.category : 'archaeological';
      counts[k] = (counts[k] || 0) + 1;
    });

    dom.categoryChips.innerHTML = '';
    Object.values(CATEGORIES).forEach(cat => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `category-chip${state.activeCategories.has(cat.id) ? ' active' : ''}`;
      btn.style.setProperty('--chip-color', cat.color);
      btn.setAttribute('aria-pressed', String(state.activeCategories.has(cat.id)));
      btn.innerHTML = `
        <span class="chip-dot" aria-hidden="true"></span>
        <span>${escapeHtml(getCategoryLabel(cat.id))}</span>
        <span class="chip-count">${counts[cat.id] || 0}</span>
      `;
      btn.addEventListener('click', () => {
        if (state.activeCategories.has(cat.id)) {
          state.activeCategories.delete(cat.id);
        } else {
          state.activeCategories.add(cat.id);
        }
        renderAll();
      });
      dom.categoryChips.appendChild(btn);
    });
  }

  function renderSiteList(filteredSites) {
    const hasFilters = Boolean(
      state.searchQuery.trim() ||
      state.activeCategories.size > 0 ||
      state.eraFilter !== 'all'
    );
    dom.resetFiltersBtn.classList.toggle('hidden', !hasFilters);
    dom.clearSearchBtn.classList.toggle('hidden', !state.searchQuery);

    const total = state.sites.length;
    const shown = filteredSites.length;
    dom.siteCountLabel.textContent = shown === total
      ? t('showingAll', total)
      : t('showingFiltered', shown, total);

    dom.siteList.innerHTML = '';

    if (filteredSites.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.innerHTML = `
        <h3>${escapeHtml(t('noResultsTitle'))}</h3>
        <p>${escapeHtml(state.isCurator ? t('noResultsCurator') : t('noResultsPublic'))}</p>
      `;
      const actionBtn = document.createElement('button');
      actionBtn.type = 'button';
      actionBtn.className = state.isCurator ? 'btn btn-primary' : 'btn btn-secondary';
      actionBtn.textContent = state.isCurator ? t('addSiteShort') : t('resetFiltersBtn');
      actionBtn.addEventListener('click', () => {
        if (state.isCurator) openSiteDialog();
        else resetFilters();
      });
      empty.appendChild(actionBtn);
      dom.siteList.appendChild(empty);
      return;
    }

    filteredSites.forEach(site => {
      const cat = getCategory(site.category);
      const loc = getLocalizedSite(site);
      const card = document.createElement('button');
      card.type = 'button';
      card.role = 'listitem';
      card.className = `site-card${site.id === state.selectedId ? ' selected' : ''}`;
      card.style.setProperty('--cat-color', cat.color);
      card.dataset.siteId = site.id;

      card.innerHTML = `
        <div class="site-card-top">
          <span class="site-card-cat">${cat.iconSvg}<span>${escapeHtml(getCategoryLabel(site.category))}</span></span>
          ${loc.era ? `<span class="site-card-era">${escapeHtml(loc.era)}</span>` : ''}
        </div>
        <h3 class="site-card-title">${escapeHtml(loc.primaryName)}</h3>
        ${loc.secondaryName ? `<div class="site-card-ka" lang="${loc.secondaryLang}">${escapeHtml(loc.secondaryName)}</div>` : ''}
        <p class="site-card-summary">${escapeHtml(loc.summary || loc.description)}</p>
        <div class="site-card-footer">
          <span>${escapeHtml(loc.area)}</span>
          <span>${escapeHtml(loc.condition)}</span>
        </div>
      `;

      card.addEventListener('click', () => {
        selectSite(site.id, true);
        closeMobileSidebar();
      });

      dom.siteList.appendChild(card);
    });
  }

  function resetFilters() {
    state.searchQuery = '';
    state.activeCategories.clear();
    state.eraFilter = 'all';
    dom.searchInput.value = '';
    dom.eraFilter.value = 'all';
    renderAll();
  }

  function renderAll() {
    const filtered = getFilteredSites();
    renderCategoryChips();
    renderSiteList(filtered);
    renderMarkers(filtered);
  }

  /* --------------------------------------------------------------------------
     Site Selection & Detail Drawer
     -------------------------------------------------------------------------- */

  function selectSite(siteId, panToSite = false) {
    const site = state.sites.find(s => s.id === siteId);
    if (!site) {
      closeDetailPanel();
      return;
    }

    state.selectedId = siteId;
    renderAll();
    renderDetailPanel(site);

    if (panToSite && map) {
      const targetZoom = Math.max(map.getZoom(), 13);
      if (window.innerWidth > 960 && !dom.detailPanel.classList.contains('hidden')) {
        const panelWidth = dom.detailPanel.getBoundingClientRect().width || 360;
        const point = map.project([site.lat, site.lng], targetZoom);
        const offsetPoint = L.point(point.x + panelWidth / 2, point.y);
        const offsetLatLng = map.unproject(offsetPoint, targetZoom);
        map.flyTo(offsetLatLng, targetZoom, { duration: 0.65 });
      } else {
        map.flyTo([site.lat, site.lng], targetZoom, { duration: 0.65 });
      }
    }

    const activeCard = dom.siteList.querySelector(`[data-site-id="${CSS.escape(siteId)}"]`);
    if (activeCard) {
      activeCard.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  function renderDetailPanel(site) {
    const cat = getCategory(site.category);
    const loc = getLocalizedSite(site);
    const safeImg = sanitizeImageUrl(site.imageUrl);
    const gmapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${site.lat},${site.lng}`)}`;
    const highlights = Array.isArray(loc.highlights) ? loc.highlights.filter(Boolean) : [];
    const altCatLang = state.lang === 'ka' ? 'en' : 'ka';

    const heroMarkup = safeImg
      ? `
        <div class="detail-hero has-photo" style="--hero-color: ${cat.color}">
          <img class="detail-hero-photo" src="${escapeHtml(safeImg)}" alt="${escapeHtml(loc.primaryName)}">
          <div class="detail-hero-overlay">
            <div class="detail-badge-row">
              <span class="detail-cat-badge">${cat.iconSvg}<span>${escapeHtml(getCategoryLabel(site.category))}</span></span>
            </div>
            <h2>${escapeHtml(loc.primaryName)}</h2>
            ${loc.secondaryName ? `<p class="detail-hero-ka" lang="${loc.secondaryLang}">${escapeHtml(loc.secondaryName)}</p>` : ''}
          </div>
        </div>
      `
      : `
        <div class="detail-hero" style="--hero-color: ${cat.color}">
          <svg class="detail-hero-pattern" viewBox="0 0 120 120" fill="none" aria-hidden="true">
            <circle cx="60" cy="60" r="52" stroke="currentColor" stroke-width="2"/>
            <circle cx="60" cy="60" r="38" stroke="currentColor" stroke-width="1.5" stroke-dasharray="4 4"/>
            <path d="M60 14L72 48L106 60L72 72L60 106L48 72L14 60L48 48Z" fill="currentColor"/>
          </svg>
          <div class="detail-badge-row">
            <span class="detail-cat-badge">${cat.iconSvg}<span>${escapeHtml(getCategoryLabel(site.category))}</span></span>
          </div>
          <h2>${escapeHtml(loc.primaryName)}</h2>
          ${loc.secondaryName ? `<p class="detail-hero-ka" lang="${loc.secondaryLang}">${escapeHtml(loc.secondaryName)}</p>` : ''}
        </div>
      `;

    const curatorActionsMarkup = state.isCurator
      ? `
        <div class="detail-actions curator-only">
          <button type="button" id="detail-edit-btn" class="btn btn-secondary">${escapeHtml(t('editDetails'))}</button>
          <button type="button" id="detail-delete-btn" class="btn btn-danger-outline">${escapeHtml(t('deleteSite'))}</button>
        </div>
      `
      : '';

    dom.detailContent.innerHTML = `
      ${heroMarkup}
      <div class="detail-body">
        <div class="detail-meta-grid">
          <div class="meta-tile">
            <span class="meta-tile-label">${escapeHtml(t('metaEra'))}</span>
            <span class="meta-tile-value">${escapeHtml(loc.era || '—')}</span>
          </div>
          <div class="meta-tile">
            <span class="meta-tile-label">${escapeHtml(t('metaCondition'))}</span>
            <span class="meta-tile-value">${escapeHtml(loc.condition || '—')}</span>
          </div>
          <div class="meta-tile">
            <span class="meta-tile-label">${escapeHtml(t('metaLocation'))}</span>
            <span class="meta-tile-value">${escapeHtml(loc.area)}</span>
          </div>
          <div class="meta-tile">
            <span class="meta-tile-label">${escapeHtml(t('metaCategoryAlt'))}</span>
            <span class="meta-tile-value${altCatLang === 'ka' ? ' georgian-script' : ''}" lang="${altCatLang}">${escapeHtml(getCategoryAltLabel(site.category))}</span>
          </div>
        </div>

        <div class="detail-section">
          <h3>${escapeHtml(t('detailOverview'))}</h3>
          <p class="detail-narrative">${escapeHtml(loc.description)}</p>
        </div>

        ${highlights.length > 0 ? `
          <div class="detail-section">
            <h3>${escapeHtml(t('detailHighlights'))}</h3>
            <ul class="highlights-list">
              ${highlights.map(h => `<li>${escapeHtml(h)}</li>`).join('')}
            </ul>
          </div>
        ` : ''}

        ${loc.accessNotes ? `
          <div class="detail-section">
            <h3>${escapeHtml(t('detailAccess'))}</h3>
            <div class="access-box">${escapeHtml(loc.accessNotes)}</div>
          </div>
        ` : ''}

        <div class="coords-action-bar">
          <span>${escapeHtml(formatCoords(site.lat, site.lng))}</span>
          <div class="coords-action-links">
            <button type="button" class="text-btn" id="copy-coords-btn">${escapeHtml(t('copy'))}</button>
            <a href="${escapeHtml(gmapsUrl)}" target="_blank" rel="noopener noreferrer" class="text-btn">${escapeHtml(t('googleMaps'))}</a>
          </div>
        </div>

        ${curatorActionsMarkup}
      </div>
    `;

    dom.detailPanel.classList.remove('hidden');

    const copyBtn = document.getElementById('copy-coords-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        const text = `${site.lat.toFixed(5)}, ${site.lng.toFixed(5)}`;
        try {
          await navigator.clipboard.writeText(text);
          showToast(state.lang === 'ka' ? `კოორდინატები დაკოპირდა: ${text}` : `Copied coordinates: ${text}`);
        } catch {
          showToast(text);
        }
      });
    }

    if (state.isCurator) {
      const editBtn = document.getElementById('detail-edit-btn');
      const deleteBtn = document.getElementById('detail-delete-btn');
      if (editBtn) editBtn.addEventListener('click', () => openSiteDialog({ editSite: site }));
      if (deleteBtn) deleteBtn.addEventListener('click', () => handleDeleteSite(site));
    }
  }

  function closeDetailPanel() {
    state.selectedId = null;
    dom.detailPanel.classList.add('hidden');
    renderAll();
  }

  /* --------------------------------------------------------------------------
     Drop-Pin Placement Mode (Curator Only)
     -------------------------------------------------------------------------- */

  function setDropPinMode(active, returningToDialog = false) {
    if (active && !state.isCurator) return;

    state.dropPinMode = active;
    state.returningToDialog = returningToDialog;

    dom.dropPinBtn.setAttribute('aria-pressed', String(active));
    dom.dropPinBanner.classList.toggle('hidden', !active);
    dom.mapEl.classList.toggle('drop-pin-cursor', active);

    if (active) {
      closeMobileSidebar();
      if (!returningToDialog) {
        dom.detailPanel.classList.add('hidden');
      }
    } else if (tempPinMarker && map) {
      map.removeLayer(tempPinMarker);
      tempPinMarker = null;
    }
  }

  function handleMapPinPick(lat, lng) {
    if (!state.isCurator) return;

    const roundedLat = Number(lat.toFixed(5));
    const roundedLng = Number(lng.toFixed(5));

    if (map) {
      if (tempPinMarker) map.removeLayer(tempPinMarker);
      tempPinMarker = L.circleMarker([roundedLat, roundedLng], {
        radius: 9,
        color: '#ffffff',
        weight: 3,
        fillColor: '#8e2c24',
        fillOpacity: 1
      }).addTo(map);
    }

    const wasReturning = state.returningToDialog;
    setDropPinMode(false, false);

    if (wasReturning) {
      dom.fieldLat.value = roundedLat;
      dom.fieldLng.value = roundedLng;
      dom.siteDialog.showModal();
      showToast(`Location updated to ${formatCoords(roundedLat, roundedLng)}`);
    } else {
      openSiteDialog({ presetCoords: { lat: roundedLat, lng: roundedLng } });
    }
  }

  /* --------------------------------------------------------------------------
     Add / Edit Heritage Site Dialog (Curator Only)
     -------------------------------------------------------------------------- */

  function openSiteDialog({ editSite = null, presetCoords = null } = {}) {
    if (!state.isCurator) return;

    dom.formErrorBanner.classList.add('hidden');
    dom.formErrorBanner.textContent = '';
    state.uploadedImageDataUrl = '';

    if (editSite) {
      dom.dialogTitle.textContent = t('editorEditTitle');
      dom.saveSiteBtn.textContent = t('updateDraft');
      dom.fieldId.value = editSite.id;
      dom.fieldName.value = editSite.name || '';
      dom.fieldGeorgian.value = editSite.georgianName || '';
      dom.fieldCategory.value = CATEGORIES[editSite.category] ? editSite.category : 'archaeological';
      dom.fieldEra.value = editSite.era || '';
      dom.fieldPeriod.value = editSite.periodBucket || 'other';
      dom.fieldCondition.value = editSite.condition || 'Preserved Structure';
      dom.fieldArea.value = editSite.area || '';
      dom.fieldLat.value = Number(editSite.lat).toFixed(5);
      dom.fieldLng.value = Number(editSite.lng).toFixed(5);
      dom.fieldSummary.value = editSite.summary || '';
      dom.fieldDescription.value = editSite.description || '';
      dom.fieldHighlights.value = (editSite.highlights || []).join(', ');
      dom.fieldAccess.value = editSite.accessNotes || '';

      dom.fieldEraKa.value = editSite.eraKa || '';
      dom.fieldAreaKa.value = editSite.areaKa || '';
      dom.fieldSummaryKa.value = editSite.summaryKa || '';
      dom.fieldDescriptionKa.value = editSite.descriptionKa || '';
      dom.fieldHighlightsKa.value = (editSite.highlightsKa || []).join(', ');
      dom.fieldAccessKa.value = editSite.accessNotesKa || '';

      if (editSite.imageUrl && editSite.imageUrl.startsWith('data:image/')) {
        state.uploadedImageDataUrl = editSite.imageUrl;
        dom.fieldImageUrl.value = '';
        showPhotoPreview(editSite.imageUrl);
      } else {
        dom.fieldImageUrl.value = editSite.imageUrl || '';
        if (editSite.imageUrl) showPhotoPreview(editSite.imageUrl);
        else hidePhotoPreview();
      }
    } else {
      dom.siteForm.reset();
      dom.dialogTitle.textContent = t('editorAddTitle');
      dom.saveSiteBtn.textContent = t('saveToDraft');
      dom.fieldId.value = '';
      hidePhotoPreview();

      if (presetCoords) {
        dom.fieldLat.value = presetCoords.lat;
        dom.fieldLng.value = presetCoords.lng;
      } else if (map) {
        const c = map.getCenter();
        dom.fieldLat.value = c.lat.toFixed(4);
        dom.fieldLng.value = c.lng.toFixed(4);
      } else {
        dom.fieldLat.value = BORJOMI_CENTER[0];
        dom.fieldLng.value = BORJOMI_CENTER[1];
      }
    }

    dom.siteDialog.showModal();
    dom.fieldName.focus();
  }

  function showPhotoPreview(src) {
    const safe = sanitizeImageUrl(src);
    if (!safe) {
      hidePhotoPreview();
      return;
    }
    dom.photoPreviewImg.src = safe;
    dom.photoPreviewWrap.classList.remove('hidden');
  }

  function hidePhotoPreview() {
    dom.photoPreviewImg.removeAttribute('src');
    dom.photoPreviewWrap.classList.add('hidden');
    dom.fieldImageFile.value = '';
  }

  function handleImageUpload(file) {
    if (!state.isCurator) return;
    if (!file || !file.type.startsWith('image/')) {
      showToast('Please select a valid image file.', true);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 720;
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.72);
        state.uploadedImageDataUrl = compressed;
        dom.fieldImageUrl.value = '';
        showPhotoPreview(compressed);
        showToast('Photo compressed and ready to publish.');
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    if (!state.isCurator) return;

    dom.formErrorBanner.classList.add('hidden');

    const name = dom.fieldName.value.trim();
    const lat = parseFloat(dom.fieldLat.value);
    const lng = parseFloat(dom.fieldLng.value);
    const summary = dom.fieldSummary.value.trim();

    if (!name) {
      return showFormError('Please enter a name for the cultural heritage site.');
    }
    if (!Number.isFinite(lat) || lat < 40.5 || lat > 44.0) {
      return showFormError('Latitude must be a valid coordinate within Georgia (e.g., 41.8389).');
    }
    if (!Number.isFinite(lng) || lng < 39.5 || lng > 47.0) {
      return showFormError('Longitude must be a valid coordinate within Georgia (e.g., 43.3792).');
    }
    if (!summary) {
      return showFormError('Please provide a short one-sentence summary.');
    }

    const rawImgUrl = dom.fieldImageUrl.value.trim();
    if (rawImgUrl && !sanitizeImageUrl(rawImgUrl)) {
      return showFormError('Photo URL must begin with https:// or http://.');
    }

    const finalImageUrl = state.uploadedImageDataUrl || sanitizeImageUrl(rawImgUrl);
    const splitList = (val) => val.split(',').map(item => item.trim()).filter(Boolean);

    const existingId = dom.fieldId.value.trim();
    const existingIndex = existingId ? state.sites.findIndex(s => s.id === existingId) : -1;

    const record = normalizeSite({
      id: existingIndex >= 0 ? existingId : generateId(name),
      name,
      georgianName: dom.fieldGeorgian.value.trim(),
      category: dom.fieldCategory.value,
      era: dom.fieldEra.value.trim() || 'Historical',
      eraKa: dom.fieldEraKa.value.trim(),
      periodBucket: dom.fieldPeriod.value || 'other',
      condition: dom.fieldCondition.value || 'Preserved Structure',
      area: dom.fieldArea.value.trim() || 'Borjomi Municipality',
      areaKa: dom.fieldAreaKa.value.trim(),
      lat,
      lng,
      summary,
      summaryKa: dom.fieldSummaryKa.value.trim(),
      description: dom.fieldDescription.value.trim() || summary,
      descriptionKa: dom.fieldDescriptionKa.value.trim(),
      highlights: splitList(dom.fieldHighlights.value),
      highlightsKa: splitList(dom.fieldHighlightsKa.value),
      accessNotes: dom.fieldAccess.value.trim(),
      accessNotesKa: dom.fieldAccessKa.value.trim(),
      imageUrl: finalImageUrl
    });

    if (existingIndex >= 0) {
      state.sites[existingIndex] = record;
    } else {
      state.sites.unshift(record);
    }

    saveCuratorDraft();

    if (state.activeCategories.size > 0 && !state.activeCategories.has(record.category)) {
      state.activeCategories.add(record.category);
    }
    if (state.eraFilter !== 'all' && state.eraFilter !== record.periodBucket) {
      state.eraFilter = 'all';
      dom.eraFilter.value = 'all';
    }
    if (state.searchQuery) {
      state.searchQuery = '';
      dom.searchInput.value = '';
    }

    dom.siteDialog.close();
    if (tempPinMarker && map) {
      map.removeLayer(tempPinMarker);
      tempPinMarker = null;
    }

    selectSite(record.id, true);
    const displayName = getLocalizedSite(record).primaryName;
    showToast(existingIndex >= 0
      ? (state.lang === 'ka' ? `განახლდა „${displayName}“ — დააჭირეთ „გამოქვეყნებას“.` : `Updated "${displayName}" — click Publish Live when ready.`)
      : (state.lang === 'ka' ? `დაემატა „${displayName}“ — დააჭირეთ „გამოქვეყნებას“.` : `Added "${displayName}" — click Publish Live to make it public.`));
  }

  function showFormError(msg) {
    dom.formErrorBanner.textContent = msg;
    dom.formErrorBanner.classList.remove('hidden');
  }

  function handleDeleteSite(site) {
    if (!state.isCurator) return;
    const displayName = getLocalizedSite(site).primaryName;
    const confirmed = window.confirm(
      state.lang === 'ka'
        ? `წავშალოთ „${displayName}“ ბორჯომის მემკვიდრეობის ატლასიდან?`
        : `Remove "${displayName}" from the Borjomi Heritage Atlas?`
    );
    if (!confirmed) return;

    state.sites = state.sites.filter(s => s.id !== site.id);
    saveCuratorDraft();
    closeDetailPanel();
    showToast(state.lang === 'ka'
      ? `წაიშალა „${displayName}“ — დააჭირეთ „გამოქვეყნებას“.`
      : `Removed "${displayName}" — click Publish Live to update the public map.`);
  }

  /* --------------------------------------------------------------------------
     Curator Export / Import Backup Tools
     -------------------------------------------------------------------------- */

  function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportJson() {
    if (!state.isCurator) return;
    const cleanSites = state.sites.map(normalizeSite);
    downloadFile(JSON.stringify(cleanSites, null, 2) + '\n', 'sites.json', 'application/json');
    showToast(`Downloaded sites.json (${cleanSites.length} heritage sites).`);
  }

  function exportGeoJson() {
    if (!state.isCurator) return;
    const geojson = {
      type: 'FeatureCollection',
      name: 'Borjomi Cultural Heritage Atlas',
      features: state.sites.map(site => ({
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [site.lng, site.lat]
        },
        properties: {
          id: site.id,
          name: site.name,
          georgianName: site.georgianName || '',
          category: site.category,
          categoryLabel: getCategory(site.category).label,
          era: site.era || '',
          condition: site.condition || '',
          area: site.area || '',
          summary: site.summary || '',
          description: site.description || '',
          accessNotes: site.accessNotes || ''
        }
      }))
    };
    downloadFile(JSON.stringify(geojson, null, 2), 'borjomi-heritage-atlas.geojson', 'application/geo+json');
    showToast(`Exported ${state.sites.length} sites as GeoJSON.`);
  }

  function handleImportJson(file) {
    if (!state.isCurator || !file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        const incoming = Array.isArray(parsed) ? parsed : parsed.sites;
        if (!Array.isArray(incoming)) {
          throw new Error('JSON must contain an array of heritage sites.');
        }

        let addedCount = 0;
        const existingIds = new Set(state.sites.map(s => s.id));

        incoming.forEach(item => {
          if (!isValidSiteObject(item)) return;
          if (item.id && existingIds.has(item.id)) return;
          const normalized = normalizeSite({
            ...item,
            id: item.id && !existingIds.has(item.id) ? item.id : generateId(item.name)
          });
          state.sites.unshift(normalized);
          existingIds.add(normalized.id);
          addedCount++;
        });

        saveCuratorDraft();
        renderAll();
        dom.dataDialog.close();
        showToast(addedCount > 0
          ? `Imported ${addedCount} site(s) into draft — click Publish Live when ready.`
          : 'All sites in that file are already in the registry.');
      } catch {
        showToast('Could not import file — invalid JSON format.', true);
      }
      dom.importJsonFile.value = '';
    };
    reader.readAsText(file);
  }

  /* --------------------------------------------------------------------------
     Mobile Sidebar & Dialog Backdrop Fallback
     -------------------------------------------------------------------------- */

  function toggleMobileSidebar() {
    const isOpen = dom.sidebar.classList.toggle('open');
    dom.sidebarToggle.setAttribute('aria-expanded', String(isOpen));
  }

  function closeMobileSidebar() {
    dom.sidebar.classList.remove('open');
    dom.sidebarToggle.setAttribute('aria-expanded', 'false');
  }

  function enableBackdropLightDismiss(dialogEl) {
    dialogEl.addEventListener('click', (e) => {
      if (e.target === dialogEl) {
        dialogEl.close();
      }
    });
  }

  /* --------------------------------------------------------------------------
     Event Wiring & Boot
     -------------------------------------------------------------------------- */

  function bindEvents() {
    dom.sidebarToggle.addEventListener('click', toggleMobileSidebar);
    dom.themeToggle.addEventListener('click', toggleTheme);

    // Language Switcher (EN / KA)
    dom.langBtns.forEach(btn => {
      btn.addEventListener('click', () => setLanguage(btn.dataset.lang));
    });

    dom.searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderAll();
    });

    dom.clearSearchBtn.addEventListener('click', () => {
      state.searchQuery = '';
      dom.searchInput.value = '';
      dom.searchInput.focus();
      renderAll();
    });

    dom.eraFilter.addEventListener('change', (e) => {
      state.eraFilter = e.target.value;
      renderAll();
    });

    dom.resetFiltersBtn.addEventListener('click', resetFilters);

    dom.basemapBtns.forEach(btn => {
      btn.addEventListener('click', () => setBasemap(btn.dataset.basemap));
    });

    dom.fitAllBtn.addEventListener('click', () => fitMapToSites(getFilteredSites()));
    dom.centerBorjomiBtn.addEventListener('click', () => {
      if (map) map.flyTo(BORJOMI_CENTER, BORJOMI_ZOOM, { duration: 0.65 });
    });

    // Curator Auth Modal
    dom.curatorAuthBtn.addEventListener('click', () => {
      if (state.isCurator) {
        signOutCurator();
        return;
      }
      dom.curatorErrorBanner.classList.add('hidden');
      dom.curatorTokenInput.value = '';
      dom.localPreviewBox.classList.toggle('hidden', !IS_LOCAL_ENV);
      dom.curatorDialog.showModal();
      dom.curatorTokenInput.focus();
    });

    dom.closeCuratorDialogBtn.addEventListener('click', () => dom.curatorDialog.close());
    dom.cancelCuratorDialogBtn.addEventListener('click', () => dom.curatorDialog.close());
    enableBackdropLightDismiss(dom.curatorDialog);

    dom.curatorForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      dom.curatorErrorBanner.classList.add('hidden');

      const token = dom.curatorTokenInput.value.trim();
      if (!token) {
        dom.curatorErrorBanner.textContent = 'Please paste your GitHub Personal Access Token.';
        dom.curatorErrorBanner.classList.remove('hidden');
        return;
      }

      dom.verifyCuratorBtn.disabled = true;
      dom.verifyCuratorBtn.textContent = t('verifying');

      try {
        const { username } = await verifyGitHubToken(token);
        clearSavedTokens();
        if (dom.curatorRemember.checked) {
          localStorage.setItem(TOKEN_LOCAL_KEY, token);
        } else {
          sessionStorage.setItem(TOKEN_SESSION_KEY, token);
        }
        dom.curatorTokenInput.value = '';
        dom.curatorDialog.close();
        unlockCurator({ mode: 'github', username, token });
        showToast(state.lang === 'ka' ? `კურატორის რეჟიმი გაიხსნა (@${username}).` : `Curator Mode unlocked for @${username}.`);
      } catch (err) {
        dom.curatorErrorBanner.textContent = err.message || 'Verification failed.';
        dom.curatorErrorBanner.classList.remove('hidden');
      } finally {
        dom.verifyCuratorBtn.disabled = false;
        dom.verifyCuratorBtn.textContent = t('verifyUnlock');
      }
    });

    if (dom.localCuratorBtn) {
      dom.localCuratorBtn.addEventListener('click', () => {
        if (!IS_LOCAL_ENV) return;
        dom.curatorDialog.close();
        unlockCurator({ mode: 'local-preview', username: 'local' });
        showToast(state.lang === 'ka' ? 'ლოკალური კურატორის რეჟიმი გაიხსნა.' : 'Local Preview Curator Mode unlocked.');
      });
    }

    // Curator Bar Actions
    dom.publishLiveBtn.addEventListener('click', publishToGitHub);
    dom.discardDraftBtn.addEventListener('click', discardCuratorDraft);
    dom.curatorSignoutBtn.addEventListener('click', signOutCurator);

    // Curator Editing Controls
    dom.dropPinBtn.addEventListener('click', () => {
      if (!state.isCurator) return;
      setDropPinMode(!state.dropPinMode, false);
    });

    dom.cancelDropPinBtn.addEventListener('click', () => {
      const shouldReopen = state.returningToDialog;
      setDropPinMode(false, false);
      if (shouldReopen && state.isCurator) dom.siteDialog.showModal();
    });

    dom.addSiteBtn.addEventListener('click', () => {
      if (!state.isCurator) return;
      setDropPinMode(false, false);
      openSiteDialog();
    });

    dom.closeDetailBtn.addEventListener('click', closeDetailPanel);

    // Site Modal
    dom.siteForm.addEventListener('submit', handleFormSubmit);
    dom.closeSiteDialogBtn.addEventListener('click', () => dom.siteDialog.close());
    dom.cancelSiteDialogBtn.addEventListener('click', () => dom.siteDialog.close());
    dom.pickOnMapBtn.addEventListener('click', () => {
      if (!state.isCurator) return;
      dom.siteDialog.close();
      setDropPinMode(true, true);
    });

    dom.fieldImageUrl.addEventListener('input', () => {
      state.uploadedImageDataUrl = '';
      if (dom.fieldImageUrl.value.trim()) showPhotoPreview(dom.fieldImageUrl.value.trim());
      else hidePhotoPreview();
    });

    dom.fieldImageFile.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) handleImageUpload(e.target.files[0]);
    });

    dom.removePhotoBtn.addEventListener('click', () => {
      state.uploadedImageDataUrl = '';
      dom.fieldImageUrl.value = '';
      hidePhotoPreview();
    });

    enableBackdropLightDismiss(dom.siteDialog);

    // Data Tools Modal (Curator Only)
    dom.dataToolsBtn.addEventListener('click', () => {
      if (!state.isCurator) return;
      dom.dataDialog.showModal();
    });
    dom.closeDataDialogBtn.addEventListener('click', () => dom.dataDialog.close());
    dom.exportJsonBtn.addEventListener('click', exportJson);
    dom.exportGeojsonBtn.addEventListener('click', exportGeoJson);
    dom.importJsonFile.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) handleImportJson(e.target.files[0]);
    });
    enableBackdropLightDismiss(dom.dataDialog);

    // Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (state.dropPinMode) {
          const shouldReopen = state.returningToDialog;
          setDropPinMode(false, false);
          if (shouldReopen && state.isCurator) dom.siteDialog.showModal();
        } else if (!dom.siteDialog.open && !dom.dataDialog.open && !dom.curatorDialog.open && state.selectedId) {
          closeDetailPanel();
        }
      }
    });
  }

  async function init() {
    initTheme();
    initLanguage();
    initMap();
    bindEvents();

    const loaded = await loadPublishedSites();
    state.publishedSites = cloneSites(loaded);
    state.sites = cloneSites(loaded);
    renderAll();
    updateCuratorUI();

    setTimeout(() => fitMapToSites(state.sites), 180);

    await tryAutoRestoreCuratorSession();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
