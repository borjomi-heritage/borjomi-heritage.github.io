/**
 * Borjomi Heritage Atlas — Main Application Logic
 * Interactive Leaflet map, filtering, pin placement, localStorage persistence, and GeoJSON export.
 */

(() => {
  'use strict';

  const STORAGE_KEY = 'borjomi_heritage_atlas_v1';
  const THEME_KEY = 'borjomi_atlas_theme';
  const BORJOMI_CENTER = [41.816, 43.368];
  const BORJOMI_ZOOM = 11;

  const CATEGORIES = window.BORJOMI_CATEGORIES;
  const DEFAULT_SITES = window.BORJOMI_DEFAULT_SITES;

  // Application State
  const state = {
    sites: [],
    selectedId: null,
    searchQuery: '',
    activeCategories: new Set(), // empty = all categories
    eraFilter: 'all',
    customOnly: false,
    basemap: 'topo',
    dropPinMode: false,
    returningToDialog: false,
    uploadedImageDataUrl: ''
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
    customOnlyFilter: document.getElementById('custom-only-filter'),
    siteCountLabel: document.getElementById('site-count-label'),
    customCountBadge: document.getElementById('custom-count-badge'),
    siteList: document.getElementById('site-list'),

    mapEl: document.getElementById('map'),
    dropPinBtn: document.getElementById('drop-pin-btn'),
    dropPinBanner: document.getElementById('drop-pin-banner'),
    cancelDropPinBtn: document.getElementById('cancel-drop-pin'),
    addSiteBtn: document.getElementById('add-site-btn'),
    fitAllBtn: document.getElementById('fit-all-btn'),
    centerBorjomiBtn: document.getElementById('center-borjomi-btn'),
    coordsReadout: document.getElementById('coords-readout'),
    basemapBtns: document.querySelectorAll('.basemap-btn'),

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
    resetDefaultsBtn: document.getElementById('reset-defaults-btn'),

    themeToggle: document.getElementById('theme-toggle'),
    toastRegion: document.getElementById('toast-region')
  };

  /* --------------------------------------------------------------------------
     Utilities: Escaping, Validation, Storage, Toasts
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

  function getCategory(catId) {
    return CATEGORIES[catId] || CATEGORIES.archaeological;
  }

  function generateId(name) {
    const slug = String(name || 'site')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 32);
    return `custom-${slug || 'heritage'}-${Date.now().toString(36)}`;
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
    }, 3200);
  }

  function loadSites() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return DEFAULT_SITES.map(s => ({ ...s }));
      }
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.filter(isValidSiteObject);
      }
    } catch (err) {
      console.warn('Could not load saved sites from localStorage:', err);
    }
    return DEFAULT_SITES.map(s => ({ ...s }));
  }

  function saveSites() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.sites));
      return true;
    } catch (err) {
      console.error('Failed to save sites:', err);
      showToast('Storage full — try removing large uploaded photos.', true);
      return false;
    }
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
      dom.coordsReadout.textContent = `${formatCoords(e.latlng.lat, e.latlng.lng)} · Borjomi Gorge`;
    });

    map.on('click', (e) => {
      if (!state.dropPinMode) return;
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
    const starBadge = site.isCustom ? `<span class="heritage-pin-star" title="Added by you">★</span>` : '';
    // Extract inner paths of category SVG and embed directly inside the pin SVG so Leaflet CSS can never hide it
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
        ${starBadge}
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

    // Clear previous markers
    markersById.forEach(marker => map.removeLayer(marker));
    markersById.clear();

    filteredSites.forEach(site => {
      const isSelected = site.id === state.selectedId;
      const marker = L.marker([site.lat, site.lng], {
        icon: createPinIcon(site, isSelected),
        zIndexOffset: isSelected ? 800 : (site.isCustom ? 200 : 0),
        title: site.name
      });

      const tooltipHtml = `
        <div>${escapeHtml(site.name)}</div>
        <div style="font-size:0.7rem;opacity:0.72;font-weight:500;">${escapeHtml(site.era || getCategory(site.category).label)}</div>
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
      if (state.customOnly && !site.isCustom) {
        return false;
      }
      if (q) {
        const haystack = [
          site.name,
          site.georgianName,
          site.area,
          site.era,
          site.condition,
          site.summary,
          site.description,
          getCategory(site.category).label,
          ...(site.highlights || [])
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
        <span>${escapeHtml(cat.label)}</span>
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
      state.eraFilter !== 'all' ||
      state.customOnly
    );
    dom.resetFiltersBtn.classList.toggle('hidden', !hasFilters);
    dom.clearSearchBtn.classList.toggle('hidden', !state.searchQuery);

    const total = state.sites.length;
    const shown = filteredSites.length;
    dom.siteCountLabel.textContent = shown === total
      ? `Showing all ${total} heritage sites`
      : `Showing ${shown} of ${total} sites`;

    const customCount = state.sites.filter(s => s.isCustom).length;
    dom.customCountBadge.textContent = `${customCount} added by you`;
    dom.customCountBadge.classList.toggle('hidden', customCount === 0);

    dom.siteList.innerHTML = '';

    if (filteredSites.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.innerHTML = `
        <h3>No Matching Monuments</h3>
        <p>Try clearing a filter, or add a new Borjomi cultural heritage site to the atlas.</p>
      `;
      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'btn btn-primary';
      addBtn.textContent = '+ Add Heritage Site';
      addBtn.addEventListener('click', () => openSiteDialog());
      empty.appendChild(addBtn);
      dom.siteList.appendChild(empty);
      return;
    }

    filteredSites.forEach(site => {
      const cat = getCategory(site.category);
      const card = document.createElement('button');
      card.type = 'button';
      card.role = 'listitem';
      card.className = `site-card${site.id === state.selectedId ? ' selected' : ''}`;
      card.style.setProperty('--cat-color', cat.color);
      card.dataset.siteId = site.id;

      card.innerHTML = `
        <div class="site-card-top">
          <span class="site-card-cat">${cat.iconSvg}<span>${escapeHtml(cat.label)}</span></span>
          ${site.era ? `<span class="site-card-era">${escapeHtml(site.era)}</span>` : ''}
        </div>
        <h3 class="site-card-title">${escapeHtml(site.name)}</h3>
        ${site.georgianName ? `<div class="site-card-ka" lang="ka">${escapeHtml(site.georgianName)}</div>` : ''}
        <p class="site-card-summary">${escapeHtml(site.summary || site.description || '')}</p>
        <div class="site-card-footer">
          <span>${escapeHtml(site.area || 'Borjomi Municipality')}</span>
          ${site.isCustom
            ? `<span class="user-pill">★ User Added</span>`
            : `<span>${escapeHtml(site.condition || '')}</span>`}
        </div>
      `;

      card.addEventListener('click', () => {
        selectSite(site.id, true);
        closeMobileSidebar();
      });

      dom.siteList.appendChild(card);
    });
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

    // Scroll matching card into view gently
    const activeCard = dom.siteList.querySelector(`[data-site-id="${CSS.escape(siteId)}"]`);
    if (activeCard) {
      activeCard.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  function renderDetailPanel(site) {
    const cat = getCategory(site.category);
    const safeImg = sanitizeImageUrl(site.imageUrl);
    const gmapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${site.lat},${site.lng}`)}`;
    const highlights = Array.isArray(site.highlights) ? site.highlights.filter(Boolean) : [];

    const heroMarkup = safeImg
      ? `
        <div class="detail-hero has-photo" style="--hero-color: ${cat.color}">
          <img class="detail-hero-photo" src="${escapeHtml(safeImg)}" alt="${escapeHtml(site.name)}">
          <div class="detail-hero-overlay">
            <div class="detail-badge-row">
              <span class="detail-cat-badge">${cat.iconSvg}<span>${escapeHtml(cat.label)}</span></span>
              ${site.isCustom ? `<span class="detail-cat-badge">★ Added by You</span>` : ''}
            </div>
            <h2>${escapeHtml(site.name)}</h2>
            ${site.georgianName ? `<p class="detail-hero-ka" lang="ka">${escapeHtml(site.georgianName)}</p>` : ''}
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
            <span class="detail-cat-badge">${cat.iconSvg}<span>${escapeHtml(cat.label)}</span></span>
            ${site.isCustom ? `<span class="detail-cat-badge">★ Added by You</span>` : ''}
          </div>
          <h2>${escapeHtml(site.name)}</h2>
          ${site.georgianName ? `<p class="detail-hero-ka" lang="ka">${escapeHtml(site.georgianName)}</p>` : ''}
        </div>
      `;

    dom.detailContent.innerHTML = `
      ${heroMarkup}
      <div class="detail-body">
        <div class="detail-meta-grid">
          <div class="meta-tile">
            <span class="meta-tile-label">Century / Era</span>
            <span class="meta-tile-value">${escapeHtml(site.era || 'Historical')}</span>
          </div>
          <div class="meta-tile">
            <span class="meta-tile-label">Condition</span>
            <span class="meta-tile-value">${escapeHtml(site.condition || 'Heritage Site')}</span>
          </div>
          <div class="meta-tile">
            <span class="meta-tile-label">Location</span>
            <span class="meta-tile-value">${escapeHtml(site.area || 'Borjomi Gorge')}</span>
          </div>
          <div class="meta-tile">
            <span class="meta-tile-label">Category (KA)</span>
            <span class="meta-tile-value georgian-script" lang="ka">${escapeHtml(cat.georgian)}</span>
          </div>
        </div>

        <div class="detail-section">
          <h3>Historical Overview</h3>
          <p class="detail-narrative">${escapeHtml(site.description || site.summary || 'No description provided yet.')}</p>
        </div>

        ${highlights.length > 0 ? `
          <div class="detail-section">
            <h3>Architectural & Cultural Highlights</h3>
            <ul class="highlights-list">
              ${highlights.map(h => `<li>${escapeHtml(h)}</li>`).join('')}
            </ul>
          </div>
        ` : ''}

        ${site.accessNotes ? `
          <div class="detail-section">
            <h3>Access & Visiting Notes</h3>
            <div class="access-box">${escapeHtml(site.accessNotes)}</div>
          </div>
        ` : ''}

        <div class="coords-action-bar">
          <span>${escapeHtml(formatCoords(site.lat, site.lng))}</span>
          <div class="coords-action-links">
            <button type="button" class="text-btn" id="copy-coords-btn">Copy</button>
            <a href="${escapeHtml(gmapsUrl)}" target="_blank" rel="noopener noreferrer" class="text-btn">Google Maps ↗</a>
          </div>
        </div>

        <div class="detail-actions">
          <button type="button" id="detail-edit-btn" class="btn btn-secondary">Edit Details</button>
          <button type="button" id="detail-delete-btn" class="btn btn-danger-outline">Delete Site</button>
        </div>
      </div>
    `;

    dom.detailPanel.classList.remove('hidden');

    // Bind detail actions
    const copyBtn = document.getElementById('copy-coords-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        const text = `${site.lat.toFixed(5)}, ${site.lng.toFixed(5)}`;
        try {
          await navigator.clipboard.writeText(text);
          showToast(`Copied coordinates: ${text}`);
        } catch {
          showToast(text);
        }
      });
    }

    document.getElementById('detail-edit-btn').addEventListener('click', () => {
      openSiteDialog({ editSite: site });
    });

    document.getElementById('detail-delete-btn').addEventListener('click', () => {
      handleDeleteSite(site);
    });
  }

  function closeDetailPanel() {
    state.selectedId = null;
    dom.detailPanel.classList.add('hidden');
    renderAll();
  }

  /* --------------------------------------------------------------------------
     Drop-Pin Placement Mode
     -------------------------------------------------------------------------- */

  function setDropPinMode(active, returningToDialog = false) {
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
     Add / Edit Heritage Site Dialog
     -------------------------------------------------------------------------- */

  function openSiteDialog({ editSite = null, presetCoords = null } = {}) {
    dom.formErrorBanner.classList.add('hidden');
    dom.formErrorBanner.textContent = '';
    state.uploadedImageDataUrl = '';

    if (editSite) {
      dom.dialogTitle.textContent = 'Edit Heritage Site';
      dom.saveSiteBtn.textContent = 'Update Heritage Site';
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

      if (editSite.imageUrl && editSite.imageUrl.startsWith('data:image/')) {
        state.uploadedImageDataUrl = editSite.imageUrl;
        dom.fieldImageUrl.value = '';
        showPhotoPreview(editSite.imageUrl);
      } else {
        dom.fieldImageUrl.value = editSite.imageUrl || '';
        if (editSite.imageUrl) {
          showPhotoPreview(editSite.imageUrl);
        } else {
          hidePhotoPreview();
        }
      }
    } else {
      dom.siteForm.reset();
      dom.dialogTitle.textContent = 'Add Cultural Heritage Site';
      dom.saveSiteBtn.textContent = 'Save to Borjomi Atlas';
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
    if (!file || !file.type.startsWith('image/')) {
      showToast('Please select a valid image file.', true);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 900;
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.78);
        state.uploadedImageDataUrl = compressed;
        dom.fieldImageUrl.value = '';
        showPhotoPreview(compressed);
        showToast('Photo ready to save.');
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function handleFormSubmit(e) {
    e.preventDefault();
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
    const highlights = dom.fieldHighlights.value
      .split(',')
      .map(item => item.trim())
      .filter(Boolean);

    const existingId = dom.fieldId.value.trim();
    const existingIndex = existingId ? state.sites.findIndex(s => s.id === existingId) : -1;

    const record = {
      id: existingIndex >= 0 ? existingId : generateId(name),
      name,
      georgianName: dom.fieldGeorgian.value.trim(),
      category: CATEGORIES[dom.fieldCategory.value] ? dom.fieldCategory.value : 'archaeological',
      era: dom.fieldEra.value.trim() || 'Historical',
      periodBucket: dom.fieldPeriod.value || 'other',
      condition: dom.fieldCondition.value || 'Preserved Structure',
      area: dom.fieldArea.value.trim() || 'Borjomi Municipality',
      lat: Number(lat.toFixed(5)),
      lng: Number(lng.toFixed(5)),
      summary,
      description: dom.fieldDescription.value.trim() || summary,
      highlights,
      accessNotes: dom.fieldAccess.value.trim(),
      imageUrl: finalImageUrl,
      isCustom: existingIndex >= 0 ? state.sites[existingIndex].isCustom : true
    };

    if (existingIndex >= 0) {
      state.sites[existingIndex] = record;
    } else {
      state.sites.unshift(record);
    }

    if (!saveSites()) return;

    // Ensure the new/updated site is visible even if filters were active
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
    showToast(existingIndex >= 0 ? `Updated "${record.name}"` : `Added "${record.name}" to the Borjomi Atlas!`);
  }

  function showFormError(msg) {
    dom.formErrorBanner.textContent = msg;
    dom.formErrorBanner.classList.remove('hidden');
  }

  function handleDeleteSite(site) {
    const confirmed = window.confirm(`Remove "${site.name}" from your Borjomi Heritage Atlas?`);
    if (!confirmed) return;

    state.sites = state.sites.filter(s => s.id !== site.id);
    saveSites();
    closeDetailPanel();
    showToast(`Removed "${site.name}"`);
  }

  /* --------------------------------------------------------------------------
     Export / Import / Reset Data Tools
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
    const payload = {
      atlas: 'Borjomi Heritage Atlas',
      exportedAt: new Date().toISOString(),
      sites: state.sites
    };
    downloadFile(JSON.stringify(payload, null, 2), 'borjomi-heritage-atlas.json', 'application/json');
    showToast(`Exported ${state.sites.length} heritage sites (JSON).`);
  }

  function exportGeoJson() {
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
          accessNotes: site.accessNotes || '',
          isCustom: Boolean(site.isCustom)
        }
      }))
    };
    downloadFile(JSON.stringify(geojson, null, 2), 'borjomi-heritage-atlas.geojson', 'application/geo+json');
    showToast(`Exported ${state.sites.length} sites as GeoJSON.`);
  }

  function handleImportJson(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        const incoming = Array.isArray(parsed) ? parsed : parsed.sites;
        if (!Array.isArray(incoming)) {
          throw new Error('JSON must contain a sites array.');
        }

        let addedCount = 0;
        const existingIds = new Set(state.sites.map(s => s.id));

        incoming.forEach(item => {
          if (!isValidSiteObject(item)) return;
          const id = item.id && !existingIds.has(item.id) ? String(item.id) : generateId(item.name);
          if (existingIds.has(item.id)) return; // avoid exact duplicate IDs

          state.sites.unshift({
            id,
            name: String(item.name).trim(),
            georgianName: String(item.georgianName || '').trim(),
            category: CATEGORIES[item.category] ? item.category : 'archaeological',
            era: String(item.era || 'Historical').trim(),
            periodBucket: item.periodBucket || 'other',
            condition: String(item.condition || 'Preserved Structure').trim(),
            area: String(item.area || 'Borjomi Municipality').trim(),
            lat: Number(item.lat),
            lng: Number(item.lng),
            summary: String(item.summary || '').trim(),
            description: String(item.description || item.summary || '').trim(),
            highlights: Array.isArray(item.highlights) ? item.highlights.map(String) : [],
            accessNotes: String(item.accessNotes || '').trim(),
            imageUrl: sanitizeImageUrl(item.imageUrl),
            isCustom: item.isCustom !== false
          });
          existingIds.add(id);
          addedCount++;
        });

        saveSites();
        renderAll();
        dom.dataDialog.close();
        showToast(addedCount > 0 ? `Imported ${addedCount} new heritage site(s)!` : 'All sites in that file were already on your map.');
      } catch (err) {
        showToast('Could not import file — invalid JSON format.', true);
      }
      dom.importJsonFile.value = '';
    };
    reader.readAsText(file);
  }

  function resetToDefaults() {
    const ok = window.confirm('Restore the 17 original curated Borjomi heritage landmarks and clear custom additions?');
    if (!ok) return;
    state.sites = DEFAULT_SITES.map(s => ({ ...s }));
    localStorage.removeItem(STORAGE_KEY);
    closeDetailPanel();
    dom.dataDialog.close();
    renderAll();
    fitMapToSites(state.sites);
    showToast('Restored curated Borjomi Heritage defaults.');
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

    dom.customOnlyFilter.addEventListener('change', (e) => {
      state.customOnly = e.target.checked;
      renderAll();
    });

    dom.resetFiltersBtn.addEventListener('click', () => {
      state.searchQuery = '';
      state.activeCategories.clear();
      state.eraFilter = 'all';
      state.customOnly = false;
      dom.searchInput.value = '';
      dom.eraFilter.value = 'all';
      dom.customOnlyFilter.checked = false;
      renderAll();
    });

    dom.basemapBtns.forEach(btn => {
      btn.addEventListener('click', () => setBasemap(btn.dataset.basemap));
    });

    dom.fitAllBtn.addEventListener('click', () => fitMapToSites(getFilteredSites()));
    dom.centerBorjomiBtn.addEventListener('click', () => {
      if (map) map.flyTo(BORJOMI_CENTER, BORJOMI_ZOOM, { duration: 0.65 });
    });

    dom.dropPinBtn.addEventListener('click', () => {
      setDropPinMode(!state.dropPinMode, false);
    });

    dom.cancelDropPinBtn.addEventListener('click', () => {
      const shouldReopen = state.returningToDialog;
      setDropPinMode(false, false);
      if (shouldReopen) dom.siteDialog.showModal();
    });

    dom.addSiteBtn.addEventListener('click', () => {
      setDropPinMode(false, false);
      openSiteDialog();
    });

    dom.closeDetailBtn.addEventListener('click', closeDetailPanel);

    // Site Modal
    dom.siteForm.addEventListener('submit', handleFormSubmit);
    dom.closeSiteDialogBtn.addEventListener('click', () => dom.siteDialog.close());
    dom.cancelSiteDialogBtn.addEventListener('click', () => dom.siteDialog.close());
    dom.pickOnMapBtn.addEventListener('click', () => {
      dom.siteDialog.close();
      setDropPinMode(true, true);
    });

    dom.fieldImageUrl.addEventListener('input', () => {
      state.uploadedImageDataUrl = '';
      if (dom.fieldImageUrl.value.trim()) {
        showPhotoPreview(dom.fieldImageUrl.value.trim());
      } else {
        hidePhotoPreview();
      }
    });

    dom.fieldImageFile.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) {
        handleImageUpload(e.target.files[0]);
      }
    });

    dom.removePhotoBtn.addEventListener('click', () => {
      state.uploadedImageDataUrl = '';
      dom.fieldImageUrl.value = '';
      hidePhotoPreview();
    });

    enableBackdropLightDismiss(dom.siteDialog);

    // Data Tools Modal
    dom.dataToolsBtn.addEventListener('click', () => dom.dataDialog.showModal());
    dom.closeDataDialogBtn.addEventListener('click', () => dom.dataDialog.close());
    dom.exportJsonBtn.addEventListener('click', exportJson);
    dom.exportGeojsonBtn.addEventListener('click', exportGeoJson);
    dom.importJsonFile.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) {
        handleImportJson(e.target.files[0]);
      }
    });
    dom.resetDefaultsBtn.addEventListener('click', resetToDefaults);
    enableBackdropLightDismiss(dom.dataDialog);

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (state.dropPinMode) {
          const shouldReopen = state.returningToDialog;
          setDropPinMode(false, false);
          if (shouldReopen) dom.siteDialog.showModal();
        } else if (!dom.siteDialog.open && !dom.dataDialog.open && state.selectedId) {
          closeDetailPanel();
        }
      }
    });
  }

  function init() {
    initTheme();
    state.sites = loadSites();
    initMap();
    bindEvents();
    renderAll();
    // Gently fit all 16 Borjomi sites into view on initial load
    setTimeout(() => fitMapToSites(state.sites), 180);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
