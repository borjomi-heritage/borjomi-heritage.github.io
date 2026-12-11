(() => {
  'use strict';

  const REPO = 'borjomi-heritage/borjomi-heritage.github.io';
  const SITES_PATH = 'sites.json';
  const BORJOMI_CENTER = [41.816, 43.368];
  const BORJOMI_ZOOM = 11;

  const $ = (id) => document.getElementById(id);

  const CATEGORIES = {
    fortress: {
      id: 'fortress', label: 'Fortresses & Towers', georgian: 'ციხესიმაგრეები და კოშკები', color: '#9c2f27',
      icon: '<path d="M4 21h16"/><path d="M5 21V9h14v12"/><path d="M5 9V5h3v2h2.5V5h3v2H16V5h3v4"/><path d="M10 21v-5a2 2 0 0 1 4 0v5"/><path d="M8.5 12h.01M15.5 12h.01"/>'
    },
    church: {
      id: 'church', label: 'Churches & Basilicas', georgian: 'ეკლესიები და ბაზილიკები', color: '#b47a1c',
      icon: '<path d="M12 2v5"/><path d="M9.5 4.5h5"/><path d="M8 10l4-3 4 3"/><path d="M6 21V11l6-4 6 4v10"/><path d="M3 21h18"/><path d="M10 21v-4a2 2 0 0 1 4 0v4"/>'
    },
    monastery: {
      id: 'monastery', label: 'Monasteries & Ruins', georgian: 'მონასტრები და ნანგრევები', color: '#215c45',
      icon: '<path d="M3 21h18"/><path d="M5 21V11a7 7 0 0 1 14 0v10"/><path d="M9 21v-7a3 3 0 0 1 6 0v7"/><path d="M12 4v2"/><path d="M5 11h14"/>'
    },
    palace: {
      id: 'palace', label: 'Palaces & Historic Estates', georgian: 'სასახლეები და მუზეუმები', color: '#344e7a',
      icon: '<path d="M3 21h18"/><path d="M5 21V9l7-4 7 4v12"/><path d="M9 21v-5h6v5"/><path d="M8 12h.01M12 12h.01M16 12h.01"/><path d="M12 2v3"/>'
    },
    landmark: {
      id: 'landmark', label: 'Bridges & Landmarks', georgian: 'ხიდები და ძეგლები', color: '#1b6b73',
      icon: '<path d="M2 16h20"/><path d="M4 16v-3a8 8 0 0 1 16 0v3"/><path d="M6 16v4M18 16v4"/><path d="M9 16v-5M12 16v-6M15 16v-5"/>'
    },
    archaeological: {
      id: 'archaeological', label: 'Archaeological & Other', georgian: 'არქეოლოგიური ძეგლები', color: '#6b4c3b',
      icon: '<path d="M4 20h16"/><path d="M7 20l1.5-10h7L17 20"/><path d="M9 10V6l3-2 3 2v4"/><path d="M10 15h4"/>'
    }
  };

  const I18N = {
    en: {
      pageTitle: 'Borjomi Heritage Atlas — Georgian Cultural Heritage Map',
      skipLink: 'Skip to Borjomi Map',
      brandTitle: 'Borjomi Heritage Atlas',
      brandSubPrimary: 'ბორჯომის კულტურული მემკვიდრეობის რუკა',
      brandSubSecondary: 'Historical Tori Gorge',
      dropPin: 'Drop Pin on Map',
      addSite: 'Add Heritage Site',
      curatorBtn: 'Curator',
      curatorSignOut: 'Sign Out',
      discardChanges: 'Discard Changes',
      publishLive: 'Publish Live',
      published: 'Published',
      publishing: 'Publishing…',
      curatorStatusLive: 'All heritage sites match live borjomi-heritage.github.io',
      curatorStatusDirty: 'Unpublished edits — click Publish Live to update the public map',
      curatorStatusPublishing: 'Publishing sites.json to GitHub…',
      unsavedBadge: 'Unsaved edits',
      searchPlaceholder: 'Search forts, churches, ruins…',
      categoriesHeading: 'Heritage Categories',
      resetFilters: 'Reset filters',
      eraAll: 'All Historical Eras',
      eraEarly: 'Early Medieval (4th–10th c.)',
      eraGolden: 'Golden Age (11th–13th c.)',
      eraLate: 'Late Medieval (14th–18th c.)',
      eraModern: '19th–20th Century',
      eraOther: 'Other / Unspecified',
      showingAll: (n) => `Showing all ${n} heritage sites`,
      showingFiltered: (s, t) => `Showing ${s} of ${t} sites`,
      noResultsTitle: 'No Matching Monuments',
      noResultsPublic: 'Try clearing or adjusting your search and category filters.',
      noResultsCurator: 'Try clearing a filter, or add a new Borjomi heritage site to the registry.',
      resetFiltersBtn: 'Reset Filters',
      addSiteShort: '+ Add Heritage Site',
      dropPinActiveTitle: 'Pin Placement Mode Active',
      dropPinActiveDesc: 'Click anywhere on the Borjomi map to mark the site location',
      cancel: 'Cancel',
      basemapTopo: 'Terrain',
      basemapVoyager: 'Atlas',
      basemapSatellite: 'Satellite',
      basemapLight: 'Clean',
      fitAll: 'Fit All',
      borjomiBtn: 'Borjomi',
      borjomiGorge: 'Borjomi Gorge',
      borjomiMunicipality: 'Borjomi Municipality',
      metaEra: 'Century / Era',
      metaCondition: 'Condition',
      metaLocation: 'Location',
      metaCategoryAlt: 'Category (KA)',
      detailOverview: 'Historical Overview',
      detailHighlights: 'Architectural & Cultural Highlights',
      detailAccess: 'Access & Visiting Notes',
      noDescription: 'No description provided yet.',
      copy: 'Copy',
      googleMaps: 'Google Maps ↗',
      editDetails: 'Edit Details',
      deleteSite: 'Delete Site',
      curatorEyebrow: 'Owner Access Only',
      curatorDialogTitle: 'Curator Sign-In',
      curatorIntro: `Only the repository owner with write permission to ${REPO} can add, edit, delete, and publish heritage sites live for all visitors.`,
      curatorTokenLabel: 'GitHub Personal Access Token',
      curatorRemember: 'Stay signed in on this browser (stored only on your device)',
      curatorGuideSummary: 'How to create your private Curator Token (takes 30 seconds)',
      verifyUnlock: 'Verify & Unlock',
      verifying: 'Verifying…',
      editorEyebrow: 'Curator Registry Editor',
      editorAddTitle: 'Add Cultural Heritage Site',
      editorEditTitle: 'Edit Heritage Site',
      saveToDraft: 'Save to Draft',
      updateDraft: 'Update Draft',
      conditions: {}
    },
    ka: {
      pageTitle: 'ბორჯომის მემკვიდრეობის ატლასი — კულტურული მემკვიდრეობის რუკა',
      skipLink: 'გადასვლა ბორჯომის რუკაზე',
      brandTitle: 'ბორჯომის მემკვიდრეობის ატლასი',
      brandSubPrimary: 'Borjomi Cultural Heritage Atlas',
      brandSubSecondary: 'ისტორიული თორის ხეობა',
      dropPin: 'რუკაზე მონიშვნა',
      addSite: 'ძეგლის დამატება',
      curatorBtn: 'კურატორი',
      curatorSignOut: 'გასვლა',
      discardChanges: 'გაუქმება',
      publishLive: 'გამოქვეყნება',
      published: 'გამოქვეყნებულია',
      publishing: 'ქვეყნდება…',
      curatorStatusLive: 'ყველა ძეგლი სინქრონიზებულია borjomi-heritage.github.io-სთან',
      curatorStatusDirty: 'გამოუქვეყნებელი ცვლილებები — დააჭირეთ „გამოქვეყნებას“',
      curatorStatusPublishing: 'sites.json იგზავნება GitHub-ზე…',
      unsavedBadge: 'გამოუქვეყნებელი',
      searchPlaceholder: 'ძებნა: ციხე, ტაძარი…',
      categoriesHeading: 'მემკვიდრეობის კატეგორიები',
      resetFilters: 'გასუფთავება',
      eraAll: 'ყველა ისტორიული ეპოქა',
      eraEarly: 'ადრეული შუა საუკუნეები (IV–X სს.)',
      eraGolden: 'ოქროს ხანა (XI–XIII სს.)',
      eraLate: 'გვიანი შუა საუკუნეები (XIV–XVIII სს.)',
      eraModern: 'XIX–XX საუკუნე',
      eraOther: 'სხვა / უცნობი',
      showingAll: (n) => `ნაჩვენებია ყველა ${n} ძეგლი`,
      showingFiltered: (s, t) => `ნაჩვენებია ${s} / ${t} ძეგლი`,
      noResultsTitle: 'ძეგლები ვერ მოიძებნა',
      noResultsPublic: 'სცადეთ ძებნის ან კატეგორიის ფილტრის გასუფთავება.',
      noResultsCurator: 'გაასუფთავეთ ფილტრი ან დაამატეთ ახალი კულტურული ძეგლი.',
      resetFiltersBtn: 'ფილტრის გასუფთავება',
      addSiteShort: '+ ძეგლის დამატება',
      dropPinActiveTitle: 'რუკაზე მონიშვნის რეჟიმი',
      dropPinActiveDesc: 'დააწკაპუნეთ ბორჯომის რუკაზე ძეგლის მდებარეობის ასარჩევად',
      cancel: 'გაუქმება',
      basemapTopo: 'რელიეფი',
      basemapVoyager: 'ატლასი',
      basemapSatellite: 'სატელიტი',
      basemapLight: 'მინიმალური',
      fitAll: 'ყველა ძეგლი',
      borjomiBtn: 'ბორჯომი',
      borjomiGorge: 'ბორჯომის ხეობა',
      borjomiMunicipality: 'ბორჯომის მუნიციპალიტეტი',
      metaEra: 'საუკუნე / ეპოქა',
      metaCondition: 'მდგომარეობა',
      metaLocation: 'მდებარეობა',
      metaCategoryAlt: 'კატეგორია (EN)',
      detailOverview: 'ისტორიული მიმოხილვა',
      detailHighlights: 'არქიტექტურული და კულტურული ღირებულება',
      detailAccess: 'მისასვლელი და ვიზიტის შენიშვნები',
      noDescription: 'აღწერა ჯერ არ არის დამატებული.',
      copy: 'კოპირება',
      googleMaps: 'Google რუკა ↗',
      editDetails: 'რედაქტირება',
      deleteSite: 'წაშლა',
      curatorEyebrow: 'მხოლოდ მფლობელისთვის',
      curatorDialogTitle: 'კურატორის შესვლა',
      curatorIntro: `ძეგლების დამატება, რედაქტირება, წაშლა და გამოქვეყნება შეუძლია მხოლოდ ${REPO} რეპოზიტორიის მფლობელს.`,
      curatorTokenLabel: 'GitHub პერსონალური წვდომის ტოკენი',
      curatorRemember: 'დამიმახსოვრე ამ ბრაუზერში (ინახება მხოლოდ თქვენს მოწყობილობაზე)',
      curatorGuideSummary: 'როგორ შევქმნათ კურატორის ტოკენი (30 წამში)',
      verifyUnlock: 'შემოწმება და გახსნა',
      verifying: 'მოწმდება…',
      editorEyebrow: 'კურატორის რეესტრი',
      editorAddTitle: 'კულტურული ძეგლის დამატება',
      editorEditTitle: 'ძეგლის რედაქტირება',
      saveToDraft: 'შენახვა მონახაზში',
      updateDraft: 'მონახაზის განახლება',
      conditions: {
        'Active Monastery': 'მოქმედი მონასტერი',
        'Active Monument': 'მოქმედი ძეგლი',
        'Preserved Structure': 'შემორჩენილი ნაგებობა',
        'Atmospheric Ruins': 'ნანგრევები',
        'Partially Restored': 'ნაწილობრივ აღდგენილი',
        'Archaeological Site': 'არქეოლოგიური ძეგლი'
      }
    }
  };

  const BASEMAPS = {
    topo: { url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', attr: 'Tiles &copy; Esri &mdash; Topographic Relief', maxZoom: 18, dark: true },
    voyager: { url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', attr: '&copy; OpenStreetMap &copy; CARTO', maxZoom: 19, dark: true },
    satellite: { url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', attr: 'Imagery &copy; Esri, Maxar', maxZoom: 18, dark: false },
    light: { url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', attr: '&copy; OpenStreetMap &copy; CARTO', maxZoom: 19, dark: true }
  };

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
    cursor: { lat: 41.8389, lng: 43.3792 },
    isCurator: false,
    curatorUser: '',
    curatorToken: '',
    hasPendingChanges: false,
    isPublishing: false
  };

  let map = null;
  let tileLayer = null;
  let tempPin = null;
  const markers = new Map();

  /* --- Helpers --- */

  const t = (key, ...args) => {
    const val = (I18N[state.lang] || I18N.en)[key] ?? I18N.en[key] ?? key;
    return typeof val === 'function' ? val(...args) : val;
  };

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const catOf = (id) => CATEGORIES[id] || CATEGORIES.archaeological;
  const catLabel = (id) => (state.lang === 'ka' ? catOf(id).georgian : catOf(id).label);
  const catIconSvg = (id) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${catOf(id).icon}</svg>`;
  const fmtCoords = (lat, lng) => `${Number(lat).toFixed(4)}° N, ${Number(lng).toFixed(4)}° E`;
  const cleanImg = (u) => (/^(https?:\/\/|data:image\/(png|jpeg|jpg|webp|gif);base64,)/i.test(String(u || '').trim()) ? String(u).trim() : '');

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }

  function showToast(msg, isError = false) {
    const el = document.createElement('div');
    el.className = `toast${isError ? ' toast-error' : ''}`;
    el.textContent = msg;
    $('toast-region').appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .25s'; setTimeout(() => el.remove(), 260); }, 3500);
  }

  function localized(site) {
    const ka = state.lang === 'ka';
    return {
      title: ka ? (site.georgianName || site.name) : site.name,
      sub: ka ? (site.georgianName ? site.name : '') : (site.georgianName || ''),
      subLang: ka ? 'en' : 'ka',
      era: ka ? (site.eraKa || site.era || '') : (site.era || ''),
      area: ka ? (site.areaKa || site.area || t('borjomiMunicipality')) : (site.area || t('borjomiMunicipality')),
      condition: (I18N[state.lang].conditions || {})[site.condition] || site.condition || '',
      summary: ka ? (site.summaryKa || site.summary || '') : (site.summary || ''),
      description: ka ? (site.descriptionKa || site.description || site.summaryKa || site.summary || t('noDescription')) : (site.description || site.summary || t('noDescription')),
      highlights: ka && site.highlightsKa?.length ? site.highlightsKa : (site.highlights || []),
      accessNotes: ka ? (site.accessNotesKa || site.accessNotes || '') : (site.accessNotes || '')
    };
  }

  /* --- Language & Theme --- */

  function applyLanguage() {
    document.documentElement.lang = state.lang;
    document.title = t('pageTitle');
    document.querySelectorAll('.lang-btn').forEach((b) => {
      const on = b.dataset.lang === state.lang;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    $('search-input').placeholder = t('searchPlaceholder');
    const sub = $('brand-sub-primary');
    sub.classList.toggle('georgian-script', state.lang === 'en');
    sub.lang = state.lang === 'en' ? 'ka' : 'en';
    $('coords-readout').textContent = `${fmtCoords(state.cursor.lat, state.cursor.lng)} · ${t('borjomiGorge')}`;
  }

  function setLanguage(lang) {
    state.lang = lang === 'ka' ? 'ka' : 'en';
    localStorage.setItem('borjomi_atlas_lang', state.lang);
    applyLanguage();
    updateCuratorBar();
    renderAll();
    if (state.selectedId) {
      const s = state.sites.find((x) => x.id === state.selectedId);
      if (s) renderDetail(s);
    }
  }

  function setBasemap(key) {
    if (!map || !BASEMAPS[key]) return;
    state.basemap = key;
    if (tileLayer) map.removeLayer(tileLayer);
    const def = BASEMAPS[key];
    tileLayer = L.tileLayer(def.url, { attribution: def.attr, maxZoom: def.maxZoom }).addTo(map);
    document.querySelectorAll('.basemap-btn').forEach((b) => b.classList.toggle('active', b.dataset.basemap === key));
    $('map').classList.toggle('darken-tiles', def.dark);
  }

  /* --- Map & Rendering --- */

  function makePin(site, selected) {
    const cat = catOf(site.category);
    return L.divIcon({
      className: 'heritage-marker-wrapper',
      iconSize: [38, 46],
      iconAnchor: [19, 44],
      tooltipAnchor: [0, -40],
      html: `<div class="heritage-pin${selected ? ' is-selected' : ''}" style="--pin-color:${cat.color}">
        <svg class="heritage-pin-shape" width="36" height="44" viewBox="0 0 36 44" fill="none" aria-hidden="true">
          <path d="M18 42.5C18 42.5 33 27.6 33 16.8C33 8.5 26.3 2 18 2C9.7 2 3 8.5 3 16.8C3 27.6 18 42.5 18 42.5Z" fill="${cat.color}" stroke="#ffffff" stroke-width="2.4"/>
          <circle cx="18" cy="16.5" r="11.4" stroke="rgba(255,255,255,0.28)" stroke-width="1"/>
          <svg x="9.5" y="8" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${cat.icon}</svg>
        </svg>
      </div>`
    });
  }

  function getFiltered() {
    const q = state.searchQuery.trim().toLowerCase();
    return state.sites.filter((s) => {
      if (state.activeCategories.size && !state.activeCategories.has(s.category)) return false;
      if (state.eraFilter !== 'all' && (s.periodBucket || 'other') !== state.eraFilter) return false;
      if (!q) return true;
      const cat = catOf(s.category);
      return [
        s.name, s.georgianName, s.area, s.areaKa, s.era, s.eraKa, s.condition,
        s.summary, s.summaryKa, s.description, s.descriptionKa, cat.label, cat.georgian,
        ...(s.highlights || []), ...(s.highlightsKa || [])
      ].join(' ').toLowerCase().includes(q);
    });
  }

  function fitSites(list) {
    if (!map) return;
    if (!list.length) return map.flyTo(BORJOMI_CENTER, BORJOMI_ZOOM, { duration: 0.7 });
    if (list.length === 1) return map.flyTo([list[0].lat, list[0].lng], 14, { duration: 0.7 });
    map.fitBounds(L.latLngBounds(list.map((s) => [s.lat, s.lng])), { padding: [56, 56], maxZoom: 14 });
  }

  function renderAll() {
    const filtered = getFiltered();

    // Category chips
    const counts = {};
    state.sites.forEach((s) => { const k = CATEGORIES[s.category] ? s.category : 'archaeological'; counts[k] = (counts[k] || 0) + 1; });
    const chipsEl = $('category-chips');
    chipsEl.innerHTML = '';
    Object.values(CATEGORIES).forEach((cat) => {
      const on = state.activeCategories.has(cat.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `category-chip${on ? ' active' : ''}`;
      btn.style.setProperty('--chip-color', cat.color);
      btn.setAttribute('aria-pressed', String(on));
      btn.innerHTML = `<span class="chip-dot" aria-hidden="true"></span><span>${esc(catLabel(cat.id))}</span><span class="chip-count">${counts[cat.id] || 0}</span>`;
      btn.onclick = () => { on ? state.activeCategories.delete(cat.id) : state.activeCategories.add(cat.id); renderAll(); };
      chipsEl.appendChild(btn);
    });

    // List & counters
    const hasFilter = Boolean(state.searchQuery.trim() || state.activeCategories.size || state.eraFilter !== 'all');
    $('reset-filters-btn').classList.toggle('hidden', !hasFilter);
    $('clear-search-btn').classList.toggle('hidden', !state.searchQuery);
    $('site-count-label').textContent = filtered.length === state.sites.length
      ? t('showingAll', state.sites.length)
      : t('showingFiltered', filtered.length, state.sites.length);

    const listEl = $('site-list');
    listEl.innerHTML = '';
    if (!filtered.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.innerHTML = `<h3>${esc(t('noResultsTitle'))}</h3><p>${esc(state.isCurator ? t('noResultsCurator') : t('noResultsPublic'))}</p>`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = state.isCurator ? 'btn btn-primary' : 'btn btn-secondary';
      btn.textContent = state.isCurator ? t('addSiteShort') : t('resetFiltersBtn');
      btn.onclick = () => (state.isCurator ? openSiteDialog() : resetFilters());
      empty.appendChild(btn);
      listEl.appendChild(empty);
    } else {
      filtered.forEach((site) => {
        const cat = catOf(site.category);
        const loc = localized(site);
        const card = document.createElement('button');
        card.type = 'button';
        card.role = 'listitem';
        card.className = `site-card${site.id === state.selectedId ? ' selected' : ''}`;
        card.style.setProperty('--cat-color', cat.color);
        card.dataset.siteId = site.id;
        card.innerHTML = `
          <div class="site-card-top">
            <span class="site-card-cat">${catIconSvg(site.category)}<span>${esc(catLabel(site.category))}</span></span>
            ${loc.era ? `<span class="site-card-era">${esc(loc.era)}</span>` : ''}
          </div>
          <h3 class="site-card-title">${esc(loc.title)}</h3>
          ${loc.sub ? `<div class="site-card-ka" lang="${loc.subLang}">${esc(loc.sub)}</div>` : ''}
          <p class="site-card-summary">${esc(loc.summary || loc.description)}</p>
          <div class="site-card-footer"><span>${esc(loc.area)}</span><span>${esc(loc.condition)}</span></div>`;
        card.onclick = () => { selectSite(site.id, true); $('atlas-sidebar').classList.remove('open'); };
        listEl.appendChild(card);
      });
    }

    // Map markers
    if (!map) return;
    markers.forEach((m) => map.removeLayer(m));
    markers.clear();
    filtered.forEach((site) => {
      const loc = localized(site);
      const selected = site.id === state.selectedId;
      const m = L.marker([site.lat, site.lng], { icon: makePin(site, selected), zIndexOffset: selected ? 800 : 0, title: loc.title })
        .bindTooltip(`<div>${esc(loc.title)}</div><div style="font-size:.7rem;opacity:.72;font-weight:500">${esc(loc.era || catLabel(site.category))}</div>`, { direction: 'top', className: 'atlas-tooltip', opacity: 0.96 })
        .on('click', () => { if (!state.dropPinMode) selectSite(site.id, true); })
        .addTo(map);
      markers.set(site.id, m);
    });
  }

  function resetFilters() {
    state.searchQuery = '';
    state.activeCategories.clear();
    state.eraFilter = 'all';
    $('search-input').value = '';
    $('era-filter').value = 'all';
    renderAll();
  }

  function selectSite(id, pan) {
    const site = state.sites.find((s) => s.id === id);
    if (!site) return closeDetail();
    state.selectedId = id;
    renderAll();
    renderDetail(site);
    if (pan && map) {
      const z = Math.max(map.getZoom(), 13);
      if (window.innerWidth > 960 && !$('detail-panel').classList.contains('hidden')) {
        const w = $('detail-panel').getBoundingClientRect().width || 360;
        const pt = map.project([site.lat, site.lng], z);
        map.flyTo(map.unproject(L.point(pt.x + w / 2, pt.y), z), z, { duration: 0.65 });
      } else {
        map.flyTo([site.lat, site.lng], z, { duration: 0.65 });
      }
    }
    const card = $('site-list').querySelector(`[data-site-id="${CSS.escape(id)}"]`);
    if (card) card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function renderDetail(site) {
    const cat = catOf(site.category);
    const loc = localized(site);
    const img = cleanImg(site.imageUrl);
    const altLang = state.lang === 'ka' ? 'en' : 'ka';
    const altCat = state.lang === 'ka' ? cat.label : cat.georgian;
    const gmaps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${site.lat},${site.lng}`)}`;

    const hero = img
      ? `<div class="detail-hero has-photo" style="--hero-color:${cat.color}">
          <img class="detail-hero-photo" src="${esc(img)}" alt="${esc(loc.title)}">
          <div class="detail-hero-overlay">
            <div class="detail-badge-row"><span class="detail-cat-badge">${catIconSvg(site.category)}<span>${esc(catLabel(site.category))}</span></span></div>
            <h2>${esc(loc.title)}</h2>
            ${loc.sub ? `<p class="detail-hero-ka" lang="${loc.subLang}">${esc(loc.sub)}</p>` : ''}
          </div></div>`
      : `<div class="detail-hero" style="--hero-color:${cat.color}">
          <svg class="detail-hero-pattern" viewBox="0 0 120 120" fill="none" aria-hidden="true"><circle cx="60" cy="60" r="52" stroke="currentColor" stroke-width="2"/><circle cx="60" cy="60" r="38" stroke="currentColor" stroke-width="1.5" stroke-dasharray="4 4"/><path d="M60 14L72 48L106 60L72 72L60 106L48 72L14 60L48 48Z" fill="currentColor"/></svg>
          <div class="detail-badge-row"><span class="detail-cat-badge">${catIconSvg(site.category)}<span>${esc(catLabel(site.category))}</span></span></div>
          <h2>${esc(loc.title)}</h2>
          ${loc.sub ? `<p class="detail-hero-ka" lang="${loc.subLang}">${esc(loc.sub)}</p>` : ''}
        </div>`;

    $('detail-content').innerHTML = `${hero}
      <div class="detail-body">
        <div class="detail-meta-grid">
          <div class="meta-tile"><span class="meta-tile-label">${esc(t('metaEra'))}</span><span class="meta-tile-value">${esc(loc.era || '—')}</span></div>
          <div class="meta-tile"><span class="meta-tile-label">${esc(t('metaCondition'))}</span><span class="meta-tile-value">${esc(loc.condition || '—')}</span></div>
          <div class="meta-tile"><span class="meta-tile-label">${esc(t('metaLocation'))}</span><span class="meta-tile-value">${esc(loc.area)}</span></div>
          <div class="meta-tile"><span class="meta-tile-label">${esc(t('metaCategoryAlt'))}</span><span class="meta-tile-value${altLang === 'ka' ? ' georgian-script' : ''}" lang="${altLang}">${esc(altCat)}</span></div>
        </div>
        <div class="detail-section"><h3>${esc(t('detailOverview'))}</h3><p class="detail-narrative">${esc(loc.description)}</p></div>
        ${loc.highlights.length ? `<div class="detail-section"><h3>${esc(t('detailHighlights'))}</h3><ul class="highlights-list">${loc.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul></div>` : ''}
        ${loc.accessNotes ? `<div class="detail-section"><h3>${esc(t('detailAccess'))}</h3><div class="access-box">${esc(loc.accessNotes)}</div></div>` : ''}
        <div class="coords-action-bar">
          <span>${esc(fmtCoords(site.lat, site.lng))}</span>
          <div class="coords-action-links">
            <button type="button" class="text-btn" id="copy-coords-btn">${esc(t('copy'))}</button>
            <a href="${esc(gmaps)}" target="_blank" rel="noopener noreferrer" class="text-btn">${esc(t('googleMaps'))}</a>
          </div>
        </div>
        ${state.isCurator ? `<div class="detail-actions curator-only"><button type="button" id="detail-edit-btn" class="btn btn-secondary">${esc(t('editDetails'))}</button><button type="button" id="detail-delete-btn" class="btn btn-danger-outline">${esc(t('deleteSite'))}</button></div>` : ''}
      </div>`;

    $('detail-panel').classList.remove('hidden');

    $('copy-coords-btn').onclick = async () => {
      const txt = `${site.lat.toFixed(5)}, ${site.lng.toFixed(5)}`;
      try { await navigator.clipboard.writeText(txt); } catch {}
      showToast(state.lang === 'ka' ? `კოორდინატები დაკოპირდა: ${txt}` : `Copied coordinates: ${txt}`);
    };
    if (state.isCurator) {
      $('detail-edit-btn').onclick = () => openSiteDialog({ editSite: site });
      $('detail-delete-btn').onclick = () => deleteSite(site);
    }
  }

  function closeDetail() {
    state.selectedId = null;
    $('detail-panel').classList.add('hidden');
    renderAll();
  }

  /* --- Owner-Only GitHub Curator Mode --- */

  const ghHeaders = (token) => ({
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json'
  });

  async function verifyToken(token) {
    const res = await fetch(`https://api.github.com/repos/${REPO}`, { headers: ghHeaders(token) });
    if (res.status === 401) throw new Error('Invalid or expired GitHub token.');
    if (!res.ok) throw new Error(`Could not verify access to ${REPO} (HTTP ${res.status}).`);
    const repo = await res.json();
    if (!repo.permissions?.push) throw new Error(`Token lacks Contents write permission on ${REPO}.`);
    let username = REPO.split('/')[0];
    try {
      const u = await fetch('https://api.github.com/user', { headers: ghHeaders(token) });
      if (u.ok) username = (await u.json()).login || username;
    } catch {}
    return username;
  }

  function saveDraft() {
    state.hasPendingChanges = JSON.stringify(state.sites) !== JSON.stringify(state.publishedSites);
    if (state.hasPendingChanges) localStorage.setItem('borjomi_curator_draft_v1', JSON.stringify(state.sites));
    else localStorage.removeItem('borjomi_curator_draft_v1');
    updateCuratorBar();
  }

  function unlockCurator(username, token) {
    state.isCurator = true;
    state.curatorUser = username;
    state.curatorToken = token;
    document.body.classList.add('is-curator');
    try {
      const draft = JSON.parse(localStorage.getItem('borjomi_curator_draft_v1') || 'null');
      if (Array.isArray(draft) && draft.length) {
        state.sites = draft;
        state.hasPendingChanges = JSON.stringify(state.sites) !== JSON.stringify(state.publishedSites);
      }
    } catch { localStorage.removeItem('borjomi_curator_draft_v1'); }
    updateCuratorBar();
    renderAll();
    if (state.selectedId) {
      const s = state.sites.find((x) => x.id === state.selectedId);
      if (s) renderDetail(s);
    }
    setTimeout(() => map?.invalidateSize(), 60);
  }

  function signOutCurator() {
    if (state.hasPendingChanges && !window.confirm('Sign out with unpublished changes? Your draft stays saved locally.')) return;
    sessionStorage.removeItem('borjomi_curator_token');
    localStorage.removeItem('borjomi_curator_token');
    setDropPin(false);
    state.isCurator = false;
    state.curatorUser = '';
    state.curatorToken = '';
    state.sites = structuredClone(state.publishedSites);
    state.hasPendingChanges = false;
    document.body.classList.remove('is-curator');
    updateCuratorBar();
    renderAll();
    if (state.selectedId) {
      const s = state.sites.find((x) => x.id === state.selectedId);
      s ? renderDetail(s) : closeDetail();
    }
    setTimeout(() => map?.invalidateSize(), 60);
    showToast(state.lang === 'ka' ? 'კურატორის რეჟიმი დახურულია.' : 'Signed out of Curator Mode.');
  }

  function updateCuratorBar() {
    if (!state.isCurator) {
      $('curator-btn-label').textContent = t('curatorBtn');
      $('unsaved-count-badge').classList.add('hidden');
      return;
    }
    $('curator-btn-label').textContent = `@${state.curatorUser}`;
    $('curator-identity').textContent = `${t('curatorBtn')} (@${state.curatorUser})`;
    $('curator-bar').classList.toggle('has-changes', state.hasPendingChanges);
    $('discard-draft-btn').classList.toggle('hidden', !state.hasPendingChanges || state.isPublishing);
    $('unsaved-count-badge').classList.toggle('hidden', !state.hasPendingChanges);

    if (state.isPublishing) {
      $('curator-dirty-status').textContent = t('curatorStatusPublishing');
      $('publish-live-btn').disabled = true;
      $('publish-btn-label').textContent = t('publishing');
    } else if (state.hasPendingChanges) {
      $('curator-dirty-status').textContent = t('curatorStatusDirty');
      $('publish-live-btn').disabled = false;
      $('publish-btn-label').textContent = t('publishLive');
    } else {
      $('curator-dirty-status').textContent = t('curatorStatusLive');
      $('publish-live-btn').disabled = true;
      $('publish-btn-label').textContent = t('published');
    }
  }

  async function publishLive() {
    if (!state.isCurator || state.isPublishing || !state.curatorToken) return;
    state.isPublishing = true;
    updateCuratorBar();
    const url = `https://api.github.com/repos/${REPO}/contents/${SITES_PATH}`;
    try {
      let sha;
      const get = await fetch(`${url}?ref=main&t=${Date.now()}`, { headers: ghHeaders(state.curatorToken), cache: 'no-store' });
      if (get.ok) sha = (await get.json()).sha;
      const body = {
        message: `Update Borjomi heritage sites (${state.sites.length} monuments)`,
        content: utf8ToBase64(JSON.stringify(state.sites, null, 2) + '\n'),
        branch: 'main',
        ...(sha ? { sha } : {})
      };
      const put = await fetch(url, { method: 'PUT', headers: ghHeaders(state.curatorToken), body: JSON.stringify(body) });
      if (!put.ok) throw new Error((await put.json().catch(() => ({}))).message || `Publish failed (HTTP ${put.status}).`);
      state.publishedSites = structuredClone(state.sites);
      state.hasPendingChanges = false;
      localStorage.removeItem('borjomi_curator_draft_v1');
      showToast(state.lang === 'ka' ? 'გამოქვეყნებულია! საიტი განახლდება ~30–60 წამში.' : 'Published live! Updates for everyone in ~30–60 seconds.');
    } catch (err) {
      showToast(err.message || 'Publish failed.', true);
    } finally {
      state.isPublishing = false;
      updateCuratorBar();
    }
  }

  /* --- Curator Site CRUD & Drop Pin --- */

  function setDropPin(on, returning = false) {
    if (on && !state.isCurator) return;
    state.dropPinMode = on;
    state.returningToDialog = returning;
    $('drop-pin-btn').setAttribute('aria-pressed', String(on));
    $('drop-pin-banner').classList.toggle('hidden', !on);
    $('map').classList.toggle('drop-pin-cursor', on);
    if (on) {
      $('atlas-sidebar').classList.remove('open');
      if (!returning) $('detail-panel').classList.add('hidden');
    } else if (tempPin && map) {
      map.removeLayer(tempPin);
      tempPin = null;
    }
  }

  function showPhoto(src) {
    const safe = cleanImg(src);
    $('photo-preview-wrap').classList.toggle('hidden', !safe);
    if (safe) $('photo-preview-img').src = safe;
    else { $('photo-preview-img').removeAttribute('src'); $('field-image-file').value = ''; }
  }

  function openSiteDialog({ editSite = null, coords = null } = {}) {
    if (!state.isCurator) return;
    $('form-error-banner').classList.add('hidden');
    state.uploadedImageDataUrl = '';

    if (editSite) {
      $('dialog-title').textContent = t('editorEditTitle');
      $('save-site-btn').textContent = t('updateDraft');
      $('site-id').value = editSite.id;
      $('field-name').value = editSite.name || '';
      $('field-georgian').value = editSite.georgianName || '';
      $('field-category').value = CATEGORIES[editSite.category] ? editSite.category : 'archaeological';
      $('field-era').value = editSite.era || '';
      $('field-period').value = editSite.periodBucket || 'other';
      $('field-condition').value = editSite.condition || 'Preserved Structure';
      $('field-area').value = editSite.area || '';
      $('field-lat').value = Number(editSite.lat).toFixed(5);
      $('field-lng').value = Number(editSite.lng).toFixed(5);
      $('field-summary').value = editSite.summary || '';
      $('field-description').value = editSite.description || '';
      $('field-highlights').value = (editSite.highlights || []).join(', ');
      $('field-access').value = editSite.accessNotes || '';
      $('field-era-ka').value = editSite.eraKa || '';
      $('field-area-ka').value = editSite.areaKa || '';
      $('field-summary-ka').value = editSite.summaryKa || '';
      $('field-description-ka').value = editSite.descriptionKa || '';
      $('field-highlights-ka').value = (editSite.highlightsKa || []).join(', ');
      $('field-access-ka').value = editSite.accessNotesKa || '';
      if (editSite.imageUrl?.startsWith('data:image/')) {
        state.uploadedImageDataUrl = editSite.imageUrl;
        $('field-image-url').value = '';
      } else {
        $('field-image-url').value = editSite.imageUrl || '';
      }
      showPhoto(editSite.imageUrl);
    } else {
      $('site-form').reset();
      $('dialog-title').textContent = t('editorAddTitle');
      $('save-site-btn').textContent = t('saveToDraft');
      $('site-id').value = '';
      showPhoto('');
      const pt = coords || (map ? map.getCenter() : { lat: BORJOMI_CENTER[0], lng: BORJOMI_CENTER[1] });
      $('field-lat').value = Number(pt.lat).toFixed(4);
      $('field-lng').value = Number(pt.lng).toFixed(4);
    }

    $('site-dialog').showModal();
    $('field-name').focus();
  }

  function deleteSite(site) {
    if (!state.isCurator) return;
    const name = localized(site).title;
    if (!window.confirm(state.lang === 'ka' ? `წავშალოთ „${name}“?` : `Remove "${name}" from the atlas?`)) return;
    state.sites = state.sites.filter((s) => s.id !== site.id);
    saveDraft();
    closeDetail();
    showToast(state.lang === 'ka' ? `წაიშალა „${name}“ — დააჭირეთ „გამოქვეყნებას“.` : `Removed "${name}" — click Publish Live.`);
  }

  /* --- Init & Events --- */

  function bindEvents() {
    $('sidebar-toggle').onclick = () => {
      const open = $('atlas-sidebar').classList.toggle('open');
      $('sidebar-toggle').setAttribute('aria-expanded', String(open));
    };

    $('theme-toggle').onclick = () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('borjomi_atlas_theme', next);
      $('map').classList.toggle('darken-tiles', BASEMAPS[state.basemap].dark);
    };

    document.querySelectorAll('.lang-btn').forEach((b) => { b.onclick = () => setLanguage(b.dataset.lang); });
    document.querySelectorAll('.basemap-btn').forEach((b) => { b.onclick = () => setBasemap(b.dataset.basemap); });

    $('search-input').oninput = (e) => { state.searchQuery = e.target.value; renderAll(); };
    $('clear-search-btn').onclick = () => { state.searchQuery = ''; $('search-input').value = ''; $('search-input').focus(); renderAll(); };
    $('era-filter').onchange = (e) => { state.eraFilter = e.target.value; renderAll(); };
    $('reset-filters-btn').onclick = resetFilters;
    $('fit-all-btn').onclick = () => fitSites(getFiltered());
    $('center-borjomi-btn').onclick = () => map?.flyTo(BORJOMI_CENTER, BORJOMI_ZOOM, { duration: 0.65 });
    $('close-detail-btn').onclick = closeDetail;

    // Curator Auth
    $('curator-auth-btn').onclick = () => {
      if (state.isCurator) return signOutCurator();
      $('curator-error-banner').classList.add('hidden');
      $('curator-token-input').value = '';
      $('curator-dialog').showModal();
      $('curator-token-input').focus();
    };
    $('close-curator-dialog').onclick = $('cancel-curator-dialog').onclick = () => $('curator-dialog').close();
    $('curator-dialog').onclick = (e) => { if (e.target === $('curator-dialog')) $('curator-dialog').close(); };

    $('curator-form').onsubmit = async (e) => {
      e.preventDefault();
      const errEl = $('curator-error-banner');
      errEl.classList.add('hidden');
      const token = $('curator-token-input').value.trim();
      if (!token) { errEl.textContent = 'Please paste your GitHub Personal Access Token.'; return errEl.classList.remove('hidden'); }
      $('verify-curator-btn').disabled = true;
      $('verify-curator-btn').textContent = t('verifying');
      try {
        const user = await verifyToken(token);
        sessionStorage.removeItem('borjomi_curator_token');
        localStorage.removeItem('borjomi_curator_token');
        ($('curator-remember').checked ? localStorage : sessionStorage).setItem('borjomi_curator_token', token);
        $('curator-token-input').value = '';
        $('curator-dialog').close();
        unlockCurator(user, token);
        showToast(state.lang === 'ka' ? `კურატორის რეჟიმი გაიხსნა (@${user}).` : `Curator Mode unlocked for @${user}.`);
      } catch (err) {
        errEl.textContent = err.message || 'Verification failed.';
        errEl.classList.remove('hidden');
      } finally {
        $('verify-curator-btn').disabled = false;
        $('verify-curator-btn').textContent = t('verifyUnlock');
      }
    };

    $('publish-live-btn').onclick = publishLive;
    $('curator-signout-btn').onclick = signOutCurator;
    $('discard-draft-btn').onclick = () => {
      if (!state.isCurator || !state.hasPendingChanges || !window.confirm('Discard all unpublished changes?')) return;
      state.sites = structuredClone(state.publishedSites);
      state.hasPendingChanges = false;
      localStorage.removeItem('borjomi_curator_draft_v1');
      updateCuratorBar();
      renderAll();
      if (state.selectedId) {
        const s = state.sites.find((x) => x.id === state.selectedId);
        s ? renderDetail(s) : closeDetail();
      }
      showToast(state.lang === 'ka' ? 'ცვლილებები გაუქმდა.' : 'Reverted to live published sites.');
    };

    // Curator Editor
    $('drop-pin-btn').onclick = () => setDropPin(!state.dropPinMode);
    $('cancel-drop-pin').onclick = () => { const r = state.returningToDialog; setDropPin(false); if (r) $('site-dialog').showModal(); };
    $('add-site-btn').onclick = () => { setDropPin(false); openSiteDialog(); };
    $('pick-on-map-btn').onclick = () => { $('site-dialog').close(); setDropPin(true, true); };
    $('close-site-dialog').onclick = $('cancel-site-dialog').onclick = () => $('site-dialog').close();
    $('site-dialog').onclick = (e) => { if (e.target === $('site-dialog')) $('site-dialog').close(); };

    $('field-image-url').oninput = () => { state.uploadedImageDataUrl = ''; showPhoto($('field-image-url').value); };
    $('remove-photo-btn').onclick = () => { state.uploadedImageDataUrl = ''; $('field-image-url').value = ''; showPhoto(''); };
    $('field-image-file').onchange = (e) => {
      const file = e.target.files?.[0];
      if (!file?.type.startsWith('image/')) return showToast('Please select a valid image file.', true);
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, 720 / img.width);
          const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * scale), height: Math.round(img.height * scale) });
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          state.uploadedImageDataUrl = canvas.toDataURL('image/jpeg', 0.72);
          $('field-image-url').value = '';
          showPhoto(state.uploadedImageDataUrl);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    };

    $('site-form').onsubmit = (e) => {
      e.preventDefault();
      if (!state.isCurator) return;
      const err = $('form-error-banner');
      err.classList.add('hidden');
      const fail = (m) => { err.textContent = m; err.classList.remove('hidden'); };

      const name = $('field-name').value.trim();
      const lat = parseFloat($('field-lat').value);
      const lng = parseFloat($('field-lng').value);
      const summary = $('field-summary').value.trim();
      if (!name) return fail('Please enter a site name.');
      if (!Number.isFinite(lat) || lat < 40.5 || lat > 44) return fail('Enter a valid latitude in Georgia (e.g., 41.8389).');
      if (!Number.isFinite(lng) || lng < 39.5 || lng > 47) return fail('Enter a valid longitude in Georgia (e.g., 43.3792).');
      if (!summary) return fail('Please enter a short summary.');

      const rawUrl = $('field-image-url').value.trim();
      if (rawUrl && !cleanImg(rawUrl)) return fail('Photo URL must begin with https:// or http://.');

      const split = (id) => $(id).value.split(',').map((s) => s.trim()).filter(Boolean);
      const existingId = $('site-id').value.trim();
      const idx = existingId ? state.sites.findIndex((s) => s.id === existingId) : -1;
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 32);

      const site = {
        id: idx >= 0 ? existingId : `${slug || 'heritage'}-${Date.now().toString(36)}`,
        name,
        georgianName: $('field-georgian').value.trim(),
        category: CATEGORIES[$('field-category').value] ? $('field-category').value : 'archaeological',
        era: $('field-era').value.trim() || 'Historical',
        eraKa: $('field-era-ka').value.trim(),
        periodBucket: $('field-period').value || 'other',
        condition: $('field-condition').value || 'Preserved Structure',
        area: $('field-area').value.trim() || 'Borjomi Municipality',
        areaKa: $('field-area-ka').value.trim(),
        lat: Number(lat.toFixed(5)),
        lng: Number(lng.toFixed(5)),
        summary,
        summaryKa: $('field-summary-ka').value.trim(),
        description: $('field-description').value.trim() || summary,
        descriptionKa: $('field-description-ka').value.trim(),
        highlights: split('field-highlights'),
        highlightsKa: split('field-highlights-ka'),
        accessNotes: $('field-access').value.trim(),
        accessNotesKa: $('field-access-ka').value.trim(),
        imageUrl: state.uploadedImageDataUrl || cleanImg(rawUrl)
      };

      if (idx >= 0) state.sites[idx] = site;
      else state.sites.unshift(site);

      saveDraft();
      $('site-dialog').close();
      if (tempPin && map) { map.removeLayer(tempPin); tempPin = null; }
      resetFilters();
      selectSite(site.id, true);
      showToast(state.lang === 'ka' ? 'მონახაზი შენახულია — დააჭირეთ „გამოქვეყნებას“.' : 'Saved to draft — click Publish Live when ready.');
    };

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (state.dropPinMode) {
        const r = state.returningToDialog;
        setDropPin(false);
        if (r) $('site-dialog').showModal();
      } else if (!$('site-dialog').open && !$('curator-dialog').open && state.selectedId) {
        closeDetail();
      }
    });
  }

  async function init() {
    document.documentElement.setAttribute('data-theme', localStorage.getItem('borjomi_atlas_theme') === 'dark' ? 'dark' : 'light');
    state.lang = localStorage.getItem('borjomi_atlas_lang') === 'ka' ? 'ka' : 'en';
    applyLanguage();

    if (typeof L !== 'undefined') {
      map = L.map('map', { center: BORJOMI_CENTER, zoom: BORJOMI_ZOOM, zoomControl: false, minZoom: 8, maxZoom: 18 });
      L.control.zoom({ position: 'topleft' }).addTo(map);
      setBasemap('topo');
      map.on('mousemove', (e) => {
        state.cursor = e.latlng;
        $('coords-readout').textContent = `${fmtCoords(e.latlng.lat, e.latlng.lng)} · ${t('borjomiGorge')}`;
      });
      map.on('click', (e) => {
        if (!state.isCurator || !state.dropPinMode) return;
        const lat = Number(e.latlng.lat.toFixed(5));
        const lng = Number(e.latlng.lng.toFixed(5));
        if (tempPin) map.removeLayer(tempPin);
        tempPin = L.circleMarker([lat, lng], { radius: 9, color: '#fff', weight: 3, fillColor: '#8e2c24', fillOpacity: 1 }).addTo(map);
        const returning = state.returningToDialog;
        setDropPin(false);
        if (returning) { $('field-lat').value = lat; $('field-lng').value = lng; $('site-dialog').showModal(); }
        else openSiteDialog({ coords: { lat, lng } });
      });
    }

    bindEvents();

    try {
      const res = await fetch(`./${SITES_PATH}?v=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) state.publishedSites = await res.json();
    } catch (err) {
      console.error('Failed to load sites.json:', err);
    }

    state.sites = structuredClone(state.publishedSites);
    renderAll();
    updateCuratorBar();
    setTimeout(() => fitSites(state.sites), 180);

    const savedToken = sessionStorage.getItem('borjomi_curator_token') || localStorage.getItem('borjomi_curator_token');
    if (savedToken) {
      try { unlockCurator(await verifyToken(savedToken), savedToken); }
      catch { sessionStorage.removeItem('borjomi_curator_token'); localStorage.removeItem('borjomi_curator_token'); }
    }
  }

  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
