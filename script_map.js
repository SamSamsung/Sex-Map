const ADMIN_UID = "dtbRFLH60vVn7T7czh3dZTVguck2";
var userProfileMap = {};
// Variable globale pour stocker les infos du créateur original
window.currentEditingOriginalCreator = null;
window.currentEditingKey = null;
window.allLeafletMarkers = {};

let locationCircle = null;
let locationMarker = null;
let currentEditingPosition = null;
let friendsChanged = false;
let notifsUnsubscribe = null;
let friendReqUnsubscribe = null;
let knownNotifKeys = null;
let mapInitialized = false;
let userInteractedWithMap = false;

// =================================================
// == UTILITAIRES GÉNÉRAUX & SÉCURITÉ ==
// =================================================
function escapeHTML(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatTextWithBreaks(str) {
    return escapeHTML(str).replace(/\r?\n/g, '<br>');
}

function formatFrenchDate(dateStr) {
    if (!dateStr) return '';
    const match = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (match) {
        return `${match[3]}/${match[2]}/${match[1]}`;
    }
    return escapeHTML(dateStr);
}

function isWebGLAvailable() {
    try {
        const canvas = document.createElement('canvas');
        return !!(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
    } catch (e) {
        return false;
    }
}

function onFirebaseReady(callback) {
    if (window.firebaseReady && window.auth) {
        callback();
    } else {
        window.addEventListener('firebase-ready', callback, { once: true });
    }
}

// =================================================
// == CONFIGURATION DES ICÔNES DE PROFIL ==
// =================================================
// Dictionnaire qui lie un ID de couleur au fichier de l'icône
const ICON_COLOR_MAP = {
    "red": './icons_map/boutique-de-sexe-red.png',
    "blue": './icons_map/boutique-de-sexe-blue.png',
    "lightblue": './icons_map/boutique-de-sexe-lightblue.png',
    "orange": './icons_map/boutique-de-sexe-orange.png',
    "lightgreen": './icons_map/boutique-de-sexe-lightgreen.png',
    "gray": './icons_map/boutique-de-sexe-gray.png',
    "magenta": './icons_map/boutique-de-sexe-magenta.png',
    "green": './icons_map/boutique-de-sexe-green.png',
    "pink": './icons_map/boutique-de-sexe-pink.png',
    "yellow": './icons_map/boutique-de-sexe-yellow.png',
    "purple" : './icons_map/boutique-de-sexe-purple.png',
    "darkgray" : './icons_map/boutique-de-sexe-darkgray.png',
    "black": './icons_map/boutique-de-sexe-black.png',
    "bed": './icons_map/lit.png',
    "google": null // Cas spécial pour la photo de profil Google
};

const ICON_HEX_COLORS = {
    "red": "#e53935",
    "blue": "#1e88e5",
    "lightblue": "#29b6f6",
    "orange": "#fb8c00",
    "lightgreen": "#66bb6a",
    "gray": "#78909c",
    "magenta": "#d81b60",
    "green": "#2e7d32",
    "pink": "#ec407a",
    "yellow": "#fbc02d",
    "purple": "#8e24aa",
    "darkgray": "#455a64",
    "black": "#212121",
    "bed": "#ff5f6d",
    "google": "#5c6bc0"
};

const DARK_MAP_THEMES = new Set(["Moderne (Sombre)", "Gris (Sombre)"]);

const POSITIONS_CONFIG = [
    // H / F
    { id: 'doggy-style', baseId: 'doggy-style', group: 'hf', icon: 'icons_map/dog.png', short: 'Levrette', title: 'La levrette - Doggy style' },
    { id: 'lazy-doggy-style', baseId: 'lazy-doggy-style', group: 'hf', icon: 'icons_map/anal.png', short: 'Allongée', title: "L'union de l'éléphant (Levrette allongée) - The Lazy doggy style" },
    { id: 'standing-doggy-style', baseId: 'standing-doggy-style', group: 'hf', icon: 'icons_map/doggy.png', short: 'Debout', title: 'La vache (levrette debout) - The Standing doggy style' },
    { id: 'missionary', baseId: 'missionary', group: 'hf', icon: 'icons_map/sex-2.png', short: 'Missionnaire', title: 'Missionnaire - Missionary' },
    { id: 'cowgirl', baseId: 'cowgirl', group: 'hf', icon: 'icons_map/cowgirl.png', short: 'Andromaque', title: "L'andromaque - Cowgirl" },
    { id: 'cunnilingus', baseId: 'cunnilingus', group: 'hf', icon: 'icons_map/licking.png', short: 'Cunnilingus', title: 'Le cunnilingus - The cunnilingus' },
    { id: 'blowjob', baseId: 'blowjob', group: 'hf', icon: 'icons_map/oral-sex-2.png', short: 'Fellation', title: 'La fellation - The Blowjob' },
    { id: 'lazy-blowjob', baseId: 'lazy-blowjob', group: 'hf', icon: 'icons_map/oral-sex.png', short: 'Fell. allongée', title: 'La fellation allongée - The lazy Blowjob' },
    { id: 'upstanding-citizen', baseId: 'upstanding-citizen', group: 'hf', icon: 'icons_map/front.png', short: 'Debout face', title: "L'Homme debout - The Upstanding citizen" },
    { id: 'reversed-cowgirl', baseId: 'reversed-cowgirl', group: 'hf', icon: 'icons_map/back.png', short: 'Inversée', title: "L'andromaque inversée - Reversed cowgirl" },
    { id: 'leapfrog', baseId: 'leapfrog', group: 'hf', icon: 'icons_map/back (1).png', short: 'Grenouille', title: 'La grenouille à la nage - The Leapfrog' },
    { id: '69', baseId: '69', group: 'hf', icon: 'icons_map/man.png', short: '69', title: 'Le 69' },
    { id: 'lotus', baseId: 'lotus', group: 'hf', icon: 'icons_map/sex.png', short: 'Lotus', title: 'Le Lotus - The Lotus' },
    { id: 'spooning', baseId: 'spooning', group: 'hf', icon: 'icons_map/pos-spooning.png', short: 'Cuillère', title: 'La cuillère - Spooning' },
    { id: 'edge-of-bed', baseId: 'edge-of-bed', group: 'hf', icon: 'icons_map/pos-edge.png', short: 'Bord du lit', title: 'Au bord du lit / Table - Edge of bed' },
    { id: 'legs-on-shoulders', baseId: 'legs-on-shoulders', group: 'hf', icon: 'icons_map/pos-legs-up.png', short: 'Jambes hautes', title: 'Jambes sur les épaules - Legs on shoulders' },
    { id: 'amazon', baseId: 'amazon', group: 'hf', icon: 'icons_map/pos-amazon.png', short: 'Amazone', title: "L'amazone - Amazon" },
    { id: 'chair', baseId: 'chair', group: 'hf', icon: 'icons_map/pos-chair.png', short: 'Chaise', title: 'Sur une chaise / Fauteuil - Chair' },
    { id: 'butterfly', baseId: 'butterfly', group: 'hf', icon: 'icons_map/pos-butterfly.png', short: 'Papillon', title: 'Le papillon - Butterfly' },
    { id: 'wheelbarrow', baseId: 'wheelbarrow', group: 'hf', icon: 'icons_map/pos-wheelbarrow.png', short: 'Brouette', title: 'La brouette - Wheelbarrow' },
    { id: 'face-sitting', baseId: 'face-sitting', group: 'hf', icon: 'icons_map/pos-facesitting.png', short: 'Facesitting F/H', title: 'Facesitting (Femme sur Homme)' },
    { id: 'face-sitting-rev', baseId: 'face-sitting', group: 'hf', icon: 'icons_map/pos-facesitting-rev.png', short: 'Facesitting H/F', title: 'Facesitting / Chevauchement (Homme sur Femme)' },
    { id: 'standing-wall', baseId: 'standing-wall', group: 'hf', icon: 'icons_map/pos-wall.png', short: 'Contre le mur', title: 'Debout contre le mur - Against the wall' },
    { id: 'bridge', baseId: 'bridge', group: 'hf', icon: 'icons_map/pos-bridge.png', short: 'Le pont', title: "Le pont / L'arche - The Bridge" },
    { id: 'pretzel', baseId: 'pretzel', group: 'hf', icon: 'icons_map/pos-pretzel.png', short: 'Bretzel', title: 'Le bretzel - The Pretzel' },
    // H / H
    { id: 'hh-doggy-style', baseId: 'doggy-style', group: 'hh', icon: 'icons_map/hh-dog.png', short: 'Levrette', title: 'La levrette - Doggy style - (H/H)' },
    { id: 'hh-lazy-doggy-style', baseId: 'lazy-doggy-style', group: 'hh', icon: 'icons_map/hh-anal.png', short: 'Allongée', title: "L'union de l'éléphant (Levrette allongée) - The Lazy doggy style - (H/H)" },
    { id: 'hh-standing-doggy-style', baseId: 'standing-doggy-style', group: 'hh', icon: 'icons_map/hh-doggy.png', short: 'Debout', title: 'La vache (levrette debout) - The Standing doggy style - (H/H)' },
    { id: 'hh-missionary', baseId: 'missionary', group: 'hh', icon: 'icons_map/hh-sex-2.png', short: 'Missionnaire', title: 'Missionnaire - Missionary - (H/H)' },
    { id: 'hh-cowgirl', baseId: 'cowgirl', group: 'hh', icon: 'icons_map/hh-cowgirl.png', short: 'Cavalier', title: 'Cavalier - Cowboy - (H/H)' },
    { id: 'hh-blowjob', baseId: 'blowjob', group: 'hh', icon: 'icons_map/hh-oral-sex-2.png', short: 'Fellation', title: 'La fellation - The Blowjob - (H/H)' },
    { id: 'hh-lazy-blowjob', baseId: 'lazy-blowjob', group: 'hh', icon: 'icons_map/hh-oral-sex.png', short: 'Fell. allongée', title: 'La fellation allongée - The lazy Blowjob - (H/H)' },
    { id: 'hh-upstanding-citizen', baseId: 'upstanding-citizen', group: 'hh', icon: 'icons_map/hh-front.png', short: 'Debout face', title: "Debout face à face - The Upstanding citizen - (H/H)" },
    { id: 'hh-reversed-cowgirl', baseId: 'reversed-cowgirl', group: 'hh', icon: 'icons_map/hh-back.png', short: 'Cavalier inv.', title: 'Cavalier inversé - Reversed cowgirl - (H/H)' },
    { id: 'hh-leapfrog', baseId: 'leapfrog', group: 'hh', icon: 'icons_map/hh-leapfrog.png', short: 'Grenouille', title: 'La grenouille à la nage - The Leapfrog - (H/H)' },
    { id: 'hh-69', baseId: '69', group: 'hh', icon: 'icons_map/hh-69.png', short: '69', title: 'Le 69 - (H/H)' },
    { id: 'hh-lotus', baseId: 'lotus', group: 'hh', icon: 'icons_map/hh-lotus.png', short: 'Lotus', title: 'Le Lotus - The Lotus - (H/H)' },
    { id: 'hh-spooning', baseId: 'spooning', group: 'hh', icon: 'icons_map/hh-spooning.png', short: 'Cuillère', title: 'La cuillère - Spooning - (H/H)' },
    { id: 'hh-edge-of-bed', baseId: 'edge-of-bed', group: 'hh', icon: 'icons_map/hh-edge.png', short: 'Bord du lit', title: 'Au bord du lit / Table - Edge of bed - (H/H)' },
    { id: 'hh-legs-on-shoulders', baseId: 'legs-on-shoulders', group: 'hh', icon: 'icons_map/hh-legs-up.png', short: 'Jambes hautes', title: 'Jambes sur les épaules - Legs on shoulders - (H/H)' },
    { id: 'hh-amazon', baseId: 'amazon', group: 'hh', icon: 'icons_map/hh-amazon.png', short: 'Amazone', title: "L'amazone - Amazon - (H/H)" },
    { id: 'hh-chair', baseId: 'chair', group: 'hh', icon: 'icons_map/hh-chair.png', short: 'Chaise', title: 'Sur une chaise / Fauteuil - Chair - (H/H)' },
    { id: 'hh-butterfly', baseId: 'butterfly', group: 'hh', icon: 'icons_map/hh-butterfly.png', short: 'Papillon', title: 'Le papillon - Butterfly - (H/H)' },
    { id: 'hh-wheelbarrow', baseId: 'wheelbarrow', group: 'hh', icon: 'icons_map/hh-wheelbarrow.png', short: 'Brouette', title: 'La brouette - Wheelbarrow - (H/H)' },
    { id: 'hh-face-sitting', baseId: 'face-sitting', group: 'hh', icon: 'icons_map/hh-facesitting.png', short: 'Facesitting', title: 'Facesitting - Chevauchement - (H/H)' },
    { id: 'hh-standing-wall', baseId: 'standing-wall', group: 'hh', icon: 'icons_map/hh-wall.png', short: 'Contre le mur', title: 'Debout contre le mur - Against the wall - (H/H)' },
    { id: 'hh-bridge', baseId: 'bridge', group: 'hh', icon: 'icons_map/hh-bridge.png', short: 'Le pont', title: "Le pont / L'arche - The Bridge - (H/H)" },
    { id: 'hh-pretzel', baseId: 'pretzel', group: 'hh', icon: 'icons_map/hh-pretzel.png', short: 'Bretzel', title: 'Le bretzel - The Pretzel - (H/H)' },
    // F / F
    { id: 'ff-cunnilingus', baseId: 'cunnilingus', group: 'ff', icon: 'icons_map/ff-licking.png', short: 'Cunnilingus', title: 'Le cunnilingus - The cunnilingus - (F/F)' },
    { id: 'ff-69', baseId: '69', group: 'ff', icon: 'icons_map/ff-69.png', short: '69', title: 'Le 69 - (F/F)' },
    { id: 'scissor', baseId: 'scissor', group: 'ff', icon: 'icons_map/pos-scissor.png', short: 'Ciseaux', title: 'Les ciseaux (F/F) - Tribadism / Scissors' },
    { id: 'ff-face-sitting', baseId: 'face-sitting', group: 'ff', icon: 'icons_map/ff-facesitting.png', short: 'Facesitting', title: 'Facesitting - Chevauchement - (F/F)' },
    { id: 'ff-cowgirl', baseId: 'cowgirl', group: 'ff', icon: 'icons_map/ff-cowgirl.png', short: 'Andromaque', title: "L'andromaque - Cowgirl - (F/F)" },
    { id: 'ff-reversed-cowgirl', baseId: 'reversed-cowgirl', group: 'ff', icon: 'icons_map/ff-back.png', short: 'Inversée', title: "L'andromaque inversée - Reversed cowgirl - (F/F)" },
    { id: 'ff-missionary', baseId: 'missionary', group: 'ff', icon: 'icons_map/ff-sex-2.png', short: 'Missionnaire', title: 'Missionnaire - Missionary - (F/F)' },
    { id: 'ff-doggy-style', baseId: 'doggy-style', group: 'ff', icon: 'icons_map/ff-dog.png', short: 'Levrette', title: 'La levrette - Doggy style - (F/F)' },
    { id: 'ff-lazy-doggy-style', baseId: 'lazy-doggy-style', group: 'ff', icon: 'icons_map/ff-anal.png', short: 'Allongée', title: "L'union de l'éléphant (Levrette allongée) - The Lazy doggy style - (F/F)" },
    { id: 'ff-spooning', baseId: 'spooning', group: 'ff', icon: 'icons_map/ff-spooning.png', short: 'Cuillère', title: 'La cuillère - Spooning - (F/F)' },
    { id: 'ff-lotus', baseId: 'lotus', group: 'ff', icon: 'icons_map/ff-lotus.png', short: 'Lotus', title: 'Le Lotus - The Lotus - (F/F)' },
    { id: 'ff-chair', baseId: 'chair', group: 'ff', icon: 'icons_map/ff-chair.png', short: 'Chaise', title: 'Sur une chaise / Fauteuil - Chair - (F/F)' },
    { id: 'ff-edge-of-bed', baseId: 'edge-of-bed', group: 'ff', icon: 'icons_map/ff-edge.png', short: 'Bord du lit', title: 'Au bord du lit / Table - Edge of bed - (F/F)' },
    { id: 'ff-legs-on-shoulders', baseId: 'legs-on-shoulders', group: 'ff', icon: 'icons_map/ff-legs-up.png', short: 'Jambes hautes', title: 'Jambes sur les épaules - Legs on shoulders - (F/F)' },
    { id: 'ff-butterfly', baseId: 'butterfly', group: 'ff', icon: 'icons_map/ff-butterfly.png', short: 'Papillon', title: 'Le papillon - Butterfly - (F/F)' },
    { id: 'ff-pretzel', baseId: 'pretzel', group: 'ff', icon: 'icons_map/ff-pretzel.png', short: 'Bretzel', title: 'Le bretzel - The Pretzel - (F/F)' },
    { id: 'ff-bridge', baseId: 'bridge', group: 'ff', icon: 'icons_map/ff-bridge.png', short: 'Le pont', title: "Le pont / L'arche - The Bridge - (F/F)" },
    { id: 'ff-standing-wall', baseId: 'standing-wall', group: 'ff', icon: 'icons_map/ff-wall.png', short: 'Contre le mur', title: 'Debout contre le mur - Against the wall - (F/F)' },
    // Global
    { id: 'others', baseId: 'others', group: 'all', icon: 'icons_map/autre.png', short: 'Autres', title: 'Autres...' }
];

const POSITION_MAP = Object.fromEntries(POSITIONS_CONFIG.map(p => [p.id, p]));
const TOTAL_BASE_POSITIONS = new Set(POSITIONS_CONFIG.filter(p => p.id !== 'others').map(p => p.baseId)).size;

let allVisibleMarkers = {};
let currentFriendIds = new Set();
let userClusterGroups = {};
let markerToClusterGroup = {};
let activeFilters = {
    search: '',
    person: 'all',
    minRating: 0,
    position: 'all',
    period: 'all',
    sort: 'date-desc'
};
let leaderboardSortBy = 'spots';
let lieuManuallyEdited = false;
let reverseGeoAbortController = null;
let activePositionsTab = 'hf';

function applyAdaptiveTheme(themeName) {
    if (DARK_MAP_THEMES.has(themeName)) {
        document.body.classList.add('dark-theme');
    } else {
        document.body.classList.remove('dark-theme');
    }
}
// =================================================
// On définit les "coins" du monde (compatible Mercator / MapLibre)
var coinSudOuest = L.latLng(-85, -180);
var coinNordEst = L.latLng(85, 180);
var limitesMonde = L.latLngBounds(coinSudOuest, coinNordEst);

var map = L.map('map', {
    worldCopyJump: true,
    maxBounds: limitesMonde,
    maxBoundsViscosity: 1.0,
    minZoom: 3,
    maxZoom: 19
});

// Ajouter le contrôle de géocodage à la carte
L.Control.geocoder({
    placeholder: 'Rechercher un lieu...',
    errorMessage: 'Aucun résultat trouvé.'
}).addTo(map);

const OPENFREEMAP_ATTRIBUTION = '<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> &copy; <a href="https://www.openmaptiles.org/" target="_blank">OpenMapTiles</a> &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>';

function createOpenFreeMapLayer(styleUrl, fallbackLayer) {
    if (typeof L.maplibreGL === 'function' && isWebGLAvailable()) {
        return L.maplibreGL({
            style: styleUrl,
            attribution: OPENFREEMAP_ATTRIBUTION,
            maxZoom: 19
        });
    }
    return fallbackLayer;
}

function initMap(lat, lon, zoom = 13) {
    if (mapInitialized) return;
    mapInitialized = true;

    map.setView([lat, lon], zoom);

    // 1. Définir les fonds de carte sans clé API
    var esriLightGrayFallback = L.layerGroup([
        L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
            attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
            maxZoom: 16
        }),
        L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}', {
            attribution: 'Tiles &copy; Esri',
            maxZoom: 16
        })
    ]);

    var esriDarkGray = L.layerGroup([
        L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
            attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
            maxZoom: 16
        }),
        L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}', {
            attribution: 'Tiles &copy; Esri',
            maxZoom: 16
        })
    ]);

    var esriSatellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community',
        maxZoom: 19
    });

    var openTopo = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
        maxZoom: 17,
        attribution: 'Map data: &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, <a href="http://viewfinderpanoramas.org">SRTM</a> | Map style: &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC-BY-SA</a>)'
    });

    var osmClassic = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    });

    var moderneClair = createOpenFreeMapLayer('https://tiles.openfreemap.org/styles/positron', esriLightGrayFallback);
    var moderneSombre = createOpenFreeMapLayer('https://tiles.openfreemap.org/styles/dark', esriDarkGray);
    var moderneColore = createOpenFreeMapLayer('https://tiles.openfreemap.org/styles/liberty', osmClassic);

    // 2. Créer l'objet pour le contrôle
    var baseMaps = {
        "Moderne (Clair)": moderneClair,
        "Moderne (Sombre)": moderneSombre,
        "Moderne (Coloré)": moderneColore,
        "Gris (Sombre)": esriDarkGray,
        "Satellite": esriSatellite,
        "Terrain": openTopo,
        "Classique (OSM)": osmClassic
    };

    // 3. Ajouter le contrôle à la carte
    L.control.layers(baseMaps).addTo(map);

    const savedThemeName = localStorage.getItem('userMapTheme');
    let defaultLayer;
    let activeThemeName = "Moderne (Clair)";

    if (savedThemeName && baseMaps[savedThemeName]) {
        defaultLayer = baseMaps[savedThemeName];
        activeThemeName = savedThemeName;
    } else {
        defaultLayer = moderneClair;
    }

    // 4. Ajouter le thème par défaut
    defaultLayer.addTo(map);
    applyAdaptiveTheme(activeThemeName);

    // On écoute l'événement 'baselayerchange' (quand l'utilisateur change de thème)
    map.on('baselayerchange', function(e) {
        localStorage.setItem('userMapTheme', e.name);
        applyAdaptiveTheme(e.name);
    });

    // Suivre les interactions utilisateur et sauvegarder la dernière vue
    map.on('dragstart zoomstart', function() {
        userInteractedWithMap = true;
    });

    map.on('moveend', function() {
        try {
            const center = map.getCenter();
            localStorage.setItem('lastMapView', JSON.stringify({
                lat: center.lat,
                lng: center.lng,
                zoom: map.getZoom()
            }));
        } catch (e) {
            // Ignorer les erreurs de stockage
        }
    });

    map.on('zoomend', function() {
        setTimeout(separateOverlappingPersonClusters, 150);
    });
}

// Initialisation immédiate (vue sauvegardée ou Paris par défaut) pour éviter tout écran vide
let initialLat = 48.8566;
let initialLon = 2.3522;
let initialZoom = 13;
let hasSavedView = false;

try {
    const savedViewRaw = localStorage.getItem('lastMapView');
    if (savedViewRaw) {
        const parsed = JSON.parse(savedViewRaw);
        if (parsed && Number.isFinite(parsed.lat) && Number.isFinite(parsed.lng) && Number.isFinite(parsed.zoom)) {
            initialLat = parsed.lat;
            initialLon = parsed.lng;
            initialZoom = parsed.zoom;
            hasSavedView = true;
        }
    }
} catch (e) {
    // Fallback Paris
}

initMap(initialLat, initialLon, initialZoom);

// Géolocalisation asynchrone sans bloquer l'affichage initial
if (!hasSavedView && navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
        (position) => {
            if (!userInteractedWithMap) {
                map.setView([position.coords.latitude, position.coords.longitude], 13);
            }
        },
        (error) => {
            console.warn('Géo non autorisée ou erreur, maintien de la vue par défaut :', error.message);
        },
        { timeout: 8000, maximumAge: 60000 }
    );
}


function loadMarkers() {
    if (!window.auth || !window.auth.currentUser) return;

    const currentUserId = window.auth.currentUser.uid;
    const isAdmin = (currentUserId === ADMIN_UID);
    
    // On réinitialise les données
    userProfileMap = {}; 
    currentFriendIds = new Set();
    let markerDataMap = {};

    // --- ÉTAPE 1: On lance DEUX requêtes en parallèle ---
    // 1. Récupérer les amis
    const friendsPromise = get(ref(db, `friendships/${currentUserId}`)).then((friendsSnapshot) => {
        if (friendsSnapshot.exists()) {
            const relations = friendsSnapshot.val();
            for (const friendId in relations) {
                if (relations[friendId] === "friends") {
                    currentFriendIds.add(friendId);
                }
            }
        }
        console.log("Amis autorisés:", Array.from(currentFriendIds));
        return true;
    });

    // 2. Récupérer TOUS les utilisateurs (pour avoir noms, photos, et icônes choisies)
    const usersPromise = get(ref(db, 'users')).then((usersSnapshot) => {
        if (usersSnapshot.exists()) {
            userProfileMap = usersSnapshot.val();
        }
        console.log("Carte des profils utilisateur chargée.");
        return true;
    });

    // --- ÉTAPE 2: Quand on a les amis ET les profils, on charge les marqueurs ---
    Promise.all([friendsPromise, usersPromise]).then(() => {
        const markersRef = ref(db, 'markers');
        return get(markersRef); 

    }).then((markersSnapshot) => {
        // --- ÉTAPE 3: On a les marqueurs. On nettoie la carte ---
        clearMapMarkers();

        if (!markersSnapshot.exists()) return [];
        
        // --- ÉTAPE 4: On filtre les marqueurs (amis + confidentialité) et on prépare les commentaires ---
        const markers = markersSnapshot.val();
        let commentPromises = []; 

        for (const key in markers) {
            if (Object.prototype.hasOwnProperty.call(markers, key)) {
                const markerData = markers[key];
                
                if (canUserSeeMarker(markerData, currentUserId, isAdmin)) {
                    markerDataMap[key] = { ...markerData };
                    
                    const commentsRef = ref(db, `comments/${key}`);
                    commentPromises.push(
                        get(commentsRef).then(commentSnapshot => {
                            return { markerKey: key, comments: commentSnapshot.val() || {} };
                        })
                    );
                }
            }
        }
        
        return Promise.all(commentPromises);

    }).then((commentResults) => {
        if (!Array.isArray(commentResults)) return;

        // --- ÉTAPE 5: On a les commentaires, on attache tout ---
        commentResults.forEach(result => {
            if (markerDataMap[result.markerKey]) {
                markerDataMap[result.markerKey].allComments = result.comments;
            }
        });

        const validMarkerDataMap = {};
        for (const key in markerDataMap) {
            const markerData = markerDataMap[key];
            const creatorProfile = userProfileMap[markerData.creator_id];
            if (!creatorProfile) {
                console.warn(`Marqueur ${key} ignoré car le créateur ${markerData.creator_id} n'existe pas dans /users/`);
                continue;
            }
            if (!markerData.position || markerData.position.length < 2) continue;
            validMarkerDataMap[key] = markerData;
        }

        // --- ÉTAPE 6: On mémorise les marqueurs visibles et on lance le rendu filtré + clusterisé ---
        allVisibleMarkers = validMarkerDataMap;
        populateFilterPersonSelect();
        renderFilteredMarkers();

    }).catch((error) => {
        console.error("Erreur majeure lors du chargement :", error);
    });
}

/**
 * Construit le HTML du popup en utilisant les données brutes
 * @param {object} markerData - Les données du marqueur (/markers/)
 * @param {object} userData - Les données À JOUR du créateur (/users/)
 * @param {string} key - L'ID du marqueur
 * @param {object} allComments - Les commentaires (/comments/)
 */
function getPopupContent(markerData, userData, key, allComments) {
    const currentUserId = window.auth.currentUser ? window.auth.currentUser.uid : '';
    const isAdmin = (currentUserId === ADMIN_UID);
    const isCreator = (currentUserId === markerData.creator_id);

    // --- 1. Notes ---
    const note_map = {
        "1": "🤮", "2": "🫥", "3": "🥱", "4": "🙃", "5": "😏",
        "6": "😋", "7": "🥴", "8": "😍", "9": "😈", "10": "🥵", "none": "❌"
    };

    // --- 2. HTML des positions (dynamique depuis POSITIONS_CONFIG / POSITION_MAP) ---
    let popuptexte = '';
    if (markerData.positions && Array.isArray(markerData.positions)) {
        markerData.positions.forEach(pos_id => {
            const posInfo = POSITION_MAP[pos_id];
            if (posInfo) {
                popuptexte += `<img src="${escapeHTML(posInfo.icon)}" alt="${escapeHTML(posInfo.short)}" title="${escapeHTML(posInfo.title)}" />`;
            }
        });
    }

    // --- 2b. Badge de visibilité ---
    const visibility = markerData.visibility || 'friends';
    let visibilityBadge = '';
    if (visibility === 'private') {
        visibilityBadge = '<div class="visibility-badge private">🔒 Privé (moi uniquement)</div>';
    } else if (visibility === 'selected') {
        const countAllowed = normalizeAllowedFriends(markerData.allowed_friends).length;
        visibilityBadge = `<div class="visibility-badge selected">👥 Partagé avec ${countAllowed} ami${countAllowed > 1 ? 's' : ''}</div>`;
    }
    
    // --- 3. Note ---
    const note_num = markerData.note || "none";
    const note_emoji = note_map[note_num.toString()] || "❌";
    const noteText = (note_num === "none") ? "Pas de note" : `${escapeHTML(note_num)}/10`;

    // --- 4. HTML des commentaires (uniquement depuis /comments/) ---
    let commentsHTML = ''; 
    for (const commentKey in allComments) {
        const comment = allComments[commentKey];
        
        const proxyImageURL = comment.authorPhoto ?
            `https://images.weserv.nl/?url=${encodeURIComponent(comment.authorPhoto)}&w=100&h=100&t=circle` :
            './icons_map/default-avatar.png';
        
        const adminDeleteButton = isAdmin ? 
            `<button type="button" class="comment-delete-button" title="Supprimer ce commentaire (Admin)" data-marker-key="${escapeHTML(key)}" data-comment-key="${escapeHTML(commentKey)}" onclick="removeComment(this.dataset.markerKey, this.dataset.commentKey)">
                <img src="./icons_map/delete.png" alt="Supprimer" style="width: 12px; height: 12px; vertical-align: middle;">
            </button>` : '';

        commentsHTML += `
        <div class="custom-comment-container" style="
            margin-top: 15px; padding: 10px; border: 1px solid #ddd;
            border-radius: 5px; background-color: #f9f9f9; display: flex;
            width: calc(100% - 20px); position: relative;
        ">
            ${adminDeleteButton}
            <div style="flex: 0 0 60px; margin-right: 10px; display: flex; flex-direction: column; align-items: center;">
                <img src="${proxyImageURL}" referrerpolicy="no-referrer" style="width: 50px; height: 50px; border-radius: 50%; object-fit: cover; border: 2px solid #4285F4; margin-bottom: 5px;"
                     onerror="this.src='./icons_map/default-avatar.png'">
            </div>
            <div style="flex: 1; min-width: 0;">
                <div style="font-weight: bold; color: #4285F4; margin-bottom: 5px; border-bottom: 1px solid #eee; padding-bottom: 5px; font-size: 14px;">
                    ${escapeHTML(comment.authorName || 'Utilisateur')}
                </div>
                <div style="font-size: 13px; color: #333; word-break: break-word;">
                    ${formatTextWithBreaks(comment.text || '')}
                </div>
            </div>
        </div>
        `;
    }

    const creatorCommentRaw = markerData.commentaires ? String(markerData.commentaires).trim() : '';
    const positionsSection = popuptexte ? `
        <p class="header_popup">Les positions</p>
        <div class="popup-images">${popuptexte}</div>
    ` : '';
    const creatorCommentSection = creatorCommentRaw ? `
        <p class="header_popup">Les commentaires (du créateur)</p>
        <p class="popup-data-box">${formatTextWithBreaks(creatorCommentRaw)}</p>
    ` : '';
    const commentsSectionContent = commentsHTML || '<p class="popup-empty-hint">Aucun commentaire pour le moment.</p>';

    // --- 5. On assemble le contenu principal ---
    const mainPopupContent = `
        ${visibilityBadge}
        <p class="header_popup">L'heureux·se élu·e</p>
        <p class="popup-data-box">${escapeHTML(userData.displayName || '???')}</p>
        
        <p class="header_popup">Date</p>
        <p class="popup-data-box">${formatFrenchDate(markerData.date)}</p>
        
        <p class="header_popup">Lieu</p>
        <p class="popup-data-box">${formatTextWithBreaks(markerData.lieu || '')}</p>
        
        ${positionsSection}
        
        <p class="header_popup">Note</p>
        <div class="popup-data-box note-box-stacked" id="note-box-stacked">
            <span class="note-emoji-stacked">${note_emoji}</span>
            <span class="note-number-stacked">${noteText}</span>
        </div>
        
        ${creatorCommentSection}
        
        <p class="header_popup">Section commentaire</p>
        ${commentsSectionContent}`;
    
    // --- 6. On ajoute les boutons d'action ---
    const iconEdit = './icons_map/edit.png';
    const iconDelete = './icons_map/delete.png';
    const iconComment = './icons_map/comment.png';
    const safeKey = escapeHTML(key);

    return `
    <div>
        ${mainPopupContent}
        <div class="popup-actions-container">
            ${(isCreator || isAdmin) ? `
                <button type="button" class="popup-action-button" data-marker-key="${safeKey}" onclick="modifyMarker(this.dataset.markerKey)" title="Modifier">
                    <img src="${iconEdit}" alt="Modifier" />
                </button>
                <button type="button" class="popup-action-button" data-marker-key="${safeKey}" onclick="removeMarker(this.dataset.markerKey)" title="Supprimer">
                    <img src="${iconDelete}" alt="Supprimer" />
                </button>
            ` : ''}
            <button type="button" class="popup-action-button" data-marker-key="${safeKey}" onclick="showCommentPopup(this.dataset.markerKey)" title="Ajouter un commentaire">
                <img src="${iconComment}" alt="Commenter" />
            </button>
        </div>
    </div>
    `;
}

function saveMarker(position, date, lieu, positions, note_num, commentaires, creator, visibility = 'friends', allowedFriends = []) {
    const markersRef = ref(db, 'markers');
    const newMarkerRef = push(markersRef);
    
    // Le marqueur ne contient QUE les données de l'événement
    const markerData = {
        position: [position.lat, position.lng],
        date: date,
        lieu: lieu,
        positions: positions,
        note: note_num,
        commentaires: commentaires,
        creator_id: creator,
        visibility: visibility || 'friends'
    };
    if (markerData.visibility === 'selected' && Array.isArray(allowedFriends) && allowedFriends.length > 0) {
        markerData.allowed_friends = allowedFriends;
    }

    // On sauvegarde et on renvoie une promesse avec les données
    return set(newMarkerRef, markerData).then(() => {
        return { key: newMarkerRef.key, data: markerData };
    });
}

// Supprimer un marqueur de la base de données
function removeMarker(key) {
    if (!window.auth || !window.auth.currentUser) return;
    if (!confirm("Voulez-vous vraiment supprimer ce marqueur ? Cette action est irréversible.")) return;

    const markerRef = ref(db, `markers/${key}`);

    get(markerRef).then((snapshot) => {
        const markerData = snapshot.val();
        if (!markerData) {
            console.error("Aucune donnée trouvée pour ce marqueur.");
            return;
        }

        const currentUserId = window.auth.currentUser.uid;
        const isAdmin = (currentUserId === ADMIN_UID);
        const isCreator = (currentUserId === markerData.creator_id);

        if (!isAdmin && !isCreator) {
            alert("Vous essayez de supprimer un marqueur que vous n'avez pas créé et ce n'est pas autorisé.");
            return;
        }
        
        // Supprimer les commentaires AVANT le marqueur pour satisfaire les règles RTDB
        remove(ref(db, `comments/${key}`))
            .catch((err) => {
                console.warn("Impossible de supprimer les commentaires associés :", err);
            })
            .then(() => remove(markerRef))
            .then(() => {
                console.log("Marqueur supprimé avec succès !");
                loadMarkers();
            })
            .catch((error) => {
                console.error("Erreur lors de la suppression du marqueur :", error);
                alert("Erreur lors de la suppression du marqueur.");
            });

    }).catch((error) => {
        console.error("Erreur lors de la récupération des données du marqueur :", error);
    });
}



function modifyMarker(key) {
    if (!window.auth || !window.auth.currentUser) return;

    const markerRef = ref(db, `markers/${key}`);

    // 1. On charge les données du MARQUEUR
    get(markerRef).then((markerSnapshot) => {
        if (!markerSnapshot.exists()) throw new Error("Marqueur non trouvé");
        const markerData = markerSnapshot.val(); 

        // 2. On vérifie les permissions
        const currentUserId = window.auth.currentUser.uid;
        const isAdmin = (currentUserId === ADMIN_UID);
        const isCreator = (currentUserId === markerData.creator_id);
        if (!isCreator && !isAdmin) throw new Error("Permission refusée");

        // 3. ON VA CHERCHER LE PROFIL DU CRÉATEUR (depuis la map globale)
        const creatorProfile = userProfileMap[markerData.creator_id];
        if (!creatorProfile) throw new Error("Profil créateur non trouvé.");

        // 4. Mémoriser le créateur et la position immédiatement
        currentEditingPosition = markerData.position;
        window.currentEditingOriginalCreator = {
            uid: markerData.creator_id,
            name: creatorProfile.displayName, 
            photo: creatorProfile.chosen_icon || creatorProfile.photoURL
        };

        // 5. On pré-remplit le formulaire
        lieuManuallyEdited = true;
        const geoStatus = document.getElementById("lieu-geo-status");
        if (geoStatus) geoStatus.textContent = "";

        document.getElementById("creator-name-display").innerText = creatorProfile.displayName || ""; 
        document.getElementById("date").value = markerData.date || new Date().toISOString().slice(0, 10);
        document.getElementById("lieu").value = markerData.lieu || "";
        document.getElementById("commentaires").value = markerData.commentaires || ""; 

        const visibilitySelect = document.getElementById("marker-visibility");
        if (visibilitySelect) {
            visibilitySelect.value = markerData.visibility || 'friends';
        }
        populateAllowedFriendsPicker(markerData.allowed_friends || []);
        onVisibilityChange();

        const positions = markerData.positions || [];
        document.querySelectorAll("#positions input[type=checkbox]").forEach(checkbox => {
            checkbox.checked = positions.includes(checkbox.id);
        });
        const firstTypedPosId = positions.find(id => POSITION_MAP[id] && POSITION_MAP[id].group !== 'all');
        const initialGroup = firstTypedPosId ? POSITION_MAP[firstTypedPosId].group : 'hf';
        switchPositionsTab(initialGroup);
        updatePositionsTabCounts();
        const noteVal = String(markerData.note || 'none');
        const radio = document.querySelector(`input[name="rating"][value="${CSS.escape(noteVal)}"]`) || document.getElementById('rating-none');
        if (radio) radio.checked = true;
        updateSelectedRatingLabel();

        // 6. On ferme tout popup Leaflet ouvert et on affiche le formulaire de modification
        map.closePopup();
        document.getElementById("informations").classList.add("active");
        document.getElementById("overlay").classList.add("show");
        document.querySelector('#map').style.pointerEvents = 'none';

        // 7. On stocke la clé
        window.currentEditingKey = key;

        // Réinitialise le formulaire à la première page
        showFormPage(1);

    }).catch((error) => {
        console.error("Erreur lors de la préparation de la modification :", error.message);
        if (error.message === "Permission refusée") {
            alert("Vous essayez de modifier un marqueur que vous n'avez pas créé et ce n'est pas autorisé.");
        }
        currentEditingPosition = null;
        window.currentEditingOriginalCreator = null;
        window.currentEditingKey = null;
    });
}


function showCommentPopup(key) {
    if (!window.auth || !window.auth.currentUser) return;

    const uid = window.auth.currentUser.uid;
    const displayPseudo = (userProfileMap[uid] && userProfileMap[uid].displayName) || window.auth.currentUser.displayName || 'Moi';

    document.getElementById("overlay").classList.add("show");
    document.getElementById("comments").classList.add("active");
    document.querySelector('#map').style.pointerEvents = 'none';
    document.getElementById("pseudo").innerText = displayPseudo;
    document.getElementById("key").textContent = key;
    document.getElementById("comment_box").value = "";
    setTimeout(() => document.getElementById("comment_box").focus(), 100);
}


function getPositions() {
    var L_pos = [];
    var all = document.getElementById("positions").children;
    for (var i = 0; i < all.length; i++) {
        if (all[i].children[0] && all[i].children[0].checked) {
            L_pos.push(all[i].children[0].id);
        }
    }
    return L_pos;
}


// Fonction pour récupérer la note sélectionnée
function getSelectedRating() {
    const selectedRating = document.querySelector('input[name="rating"]:checked');
    if (selectedRating) {
        const label = document.querySelector(`label[for="${selectedRating.id}"]`);
        return label ? [label.textContent, selectedRating.value] : [selectedRating.value, selectedRating.value];
    }
    return null;
}

var customIcon = L.icon({
    iconUrl: './icons_map/boutique-de-sexe-black.png',
    iconSize:     [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16]
});
// Variable pour stocker le marqueur temporaire
var tempMarker = null;


function onMapClick(e) {
    if (!window.auth || !window.auth.currentUser) return;

    if (tempMarker) {
        map.removeLayer(tempMarker);
        tempMarker = null;
    }

    // Réinitialiser l'état d'édition et les champs du formulaire
    window.currentEditingKey = null;
    window.currentEditingOriginalCreator = null;
    currentEditingPosition = [e.latlng.lat, e.latlng.lng];
    lieuManuallyEdited = false;

    document.getElementById('date').value = new Date().toISOString().slice(0, 10);
    document.getElementById('lieu').value = "";
    const geoStatus = document.getElementById('lieu-geo-status');
    if (geoStatus) geoStatus.textContent = "";
    document.getElementById('commentaires').value = "";
    document.querySelectorAll("#positions input[type=checkbox]").forEach(cb => {
        cb.checked = false;
    });
    switchPositionsTab('hf');
    updatePositionsTabCounts();
    const defaultRating = document.getElementById('rating-none');
    if (defaultRating) defaultRating.checked = true;
    updateSelectedRatingLabel();

    const visibilitySelect = document.getElementById('marker-visibility');
    if (visibilitySelect) visibilitySelect.value = 'friends';
    populateAllowedFriendsPicker([]);
    onVisibilityChange();

    const uid = window.auth.currentUser.uid;
    const creatorProfile = userProfileMap[uid];
    const displayPseudo = (creatorProfile && creatorProfile.displayName) || window.auth.currentUser.displayName || '';
    document.getElementById("creator-name-display").innerText = displayPseudo;

    document.getElementById("informations").classList.add("active");
    document.getElementById("overlay").classList.add("show");
    document.querySelector('#map').style.pointerEvents = 'none';

    var popupContent = `
    <div>
        <p>Vous êtes en train de créer un marqueur !</p>
        <div class="popup-images"></div>
    </div>
    `;

    const markerIcon = creatorProfile ? createProfileIcon(creatorProfile) : customIcon;

    // Créer un nouveau marqueur temporaire
    tempMarker = L.marker(e.latlng, { icon: markerIcon }).addTo(map)
        .bindPopup(popupContent)
        .openPopup();

    showFormPage(1);
    detectPlaceName(e.latlng.lat, e.latlng.lng, false);
}

map.on('click', onMapClick);



function pop_up_close() {
    if (reverseGeoAbortController) {
        try { reverseGeoAbortController.abort(); } catch (e) { /* ignore */ }
        reverseGeoAbortController = null;
    }

    const geoStatus = document.getElementById('lieu-geo-status');
    if (geoStatus) geoStatus.textContent = "";

    document.getElementById("informations").classList.remove("active");
    document.getElementById("overlay").classList.remove("show");
    document.querySelector('#map').style.pointerEvents = 'auto';

    if (tempMarker) {
        map.removeLayer(tempMarker);
        tempMarker = null;
    }

    // Réinitialisation
    currentEditingPosition = null;
    window.currentEditingOriginalCreator = null; 
    window.currentEditingKey = null;
    lieuManuallyEdited = false;

    const visibilitySelect = document.getElementById('marker-visibility');
    if (visibilitySelect) visibilitySelect.value = 'friends';
    onVisibilityChange();

    // Réinitialise le formulaire à la page 1 pour la prochaine ouverture
    setTimeout(() => showFormPage(1), 200);
}

function pop_up_close_comments() {
    document.getElementById("comments").classList.remove("active");
    document.getElementById("overlay").classList.remove("show");
    document.querySelector('#map').style.pointerEvents = 'auto';
    document.getElementById("comment_box").value = "";
}


function reloadMapAndClosePopup() {
    pop_up_close();
    loadMarkers();
}


function yes() {
    if (!window.auth || !window.auth.currentUser) return;

    const position = tempMarker
        ? tempMarker.getLatLng()
        : (currentEditingPosition && currentEditingPosition.length >= 2
            ? L.latLng(currentEditingPosition[0], currentEditingPosition[1])
            : null);

    if (!position) {
        alert("Position introuvable. Veuillez réessayer.");
        return;
    }

    const visibilitySelect = document.getElementById("marker-visibility");
    const visibility = visibilitySelect ? visibilitySelect.value : "friends";
    const allowedFriends = (visibility === 'selected') ? getSelectedAllowedFriends() : [];

    if (visibility === 'selected' && allowedFriends.length === 0) {
        alert("Sélectionne au moins un ami ou choisis Privé.");
        showFormPage(1);
        return;
    }

    const saveBtn = document.getElementById("save-marker-button");
    const originalBtnText = saveBtn ? saveBtn.textContent : "Enregistrer";
    if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.textContent = "Enregistrement...";
    }

    // --- 1. Récupération des données ---
    const currentUser = window.auth.currentUser;
    const lieu = document.getElementById("lieu").value;
    const date = document.getElementById("date").value;
    const notes = getSelectedRating();
    const note_num = notes ? notes[1] : "none";
    const commentaires = document.getElementById("commentaires").value;
    const creator = currentUser.uid;
    const positions = getPositions();

    // --- 2. On prépare les données du marqueur ---
    const markerDataToSave = {
        position: [position.lat, position.lng],
        date: date,
        lieu: lieu,
        positions: positions,
        note: note_num,
        commentaires: commentaires,
        creator_id: creator,
        visibility: visibility
    };
    if (visibility === 'selected') {
        markerDataToSave.allowed_friends = allowedFriends;
    }

    // --- 3. Logique de sauvegarde ---
    let savePromise;
    if (window.currentEditingKey) {
        const markerRef = ref(db, `markers/${window.currentEditingKey}`);
        let finalData = markerDataToSave;
        const isAdmin = (currentUser.uid === ADMIN_UID);
        
        if (isAdmin && window.currentEditingOriginalCreator && window.currentEditingOriginalCreator.uid !== currentUser.uid) {
            finalData.creator_id = window.currentEditingOriginalCreator.uid;
        }

        savePromise = set(markerRef, finalData).then(() => {
            console.log("Marqueur mis à jour avec succès !");
            reloadMapAndClosePopup();
        });
    } else {
        savePromise = saveMarker(position, date, lieu, positions, note_num, commentaires, creator, visibility, allowedFriends)
            .then((result) => {
                if (tempMarker && userProfileMap[currentUser.uid]) {
                    const userProfile = userProfileMap[currentUser.uid];
                    const popupHTML = getPopupContent(result.data, userProfile, result.key, {});
                    const markerIcon = createProfileIcon(userProfile);
                    tempMarker.setIcon(markerIcon);
                    if (tempMarker.getPopup()) tempMarker.getPopup().setContent(popupHTML);
                }

                // On prévient les copains
                notifyFriendsOfNewMarker(result.data, result.key);
                reloadMapAndClosePopup();
            });
    }

    savePromise
        .catch((error) => {
            console.error("Erreur lors de l'enregistrement du marqueur :", error);
            alert("Erreur lors de l'enregistrement du marqueur. Veuillez réessayer.");
        })
        .finally(() => {
            if (saveBtn) {
                saveBtn.disabled = false;
                saveBtn.textContent = originalBtnText;
            }
        });
}


function yes_comments() {
    if (!window.auth || !window.auth.currentUser) return;

    var key = document.getElementById("key").textContent;
    var texte = document.getElementById("comment_box").value.trim();

    if (!texte) {
        alert("Veuillez écrire un commentaire avant d'enregistrer.");
        return;
    }

    const saveBtn = document.getElementById("save-comment-button");
    const originalBtnText = saveBtn ? saveBtn.textContent : "Enregistrer";
    if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.textContent = "Enregistrement...";
    }

    var creator_uid = window.auth.currentUser.uid;
    var pseudo = (userProfileMap[creator_uid] && userProfileMap[creator_uid].displayName) || window.auth.currentUser.displayName;
    var photo = window.auth.currentUser.photoURL;

    const commentsRef = ref(db, `comments/${key}`);
    const newCommentRef = push(commentsRef); 

    set(newCommentRef, {
        authorName: pseudo,
        authorPhoto: photo,
        text: texte,
        authorUid: creator_uid,
        timestamp: new Date().toISOString()
    }).then(() => {
        console.log("Commentaire ajouté avec succès dans /comments/ !");
        pop_up_close_comments();
        notifyOwnerOfComment(key, texte);
        loadMarkers();
    }).catch((error) => {
        console.error("Erreur lors de l'ajout du commentaire :", error);
        alert("Erreur lors de l'ajout du commentaire. Veuillez réessayer.");
    }).finally(() => {
        if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.textContent = originalBtnText;
        }
    });
}


// Fonction de connexion avec Google
function loginWithGoogle() {
    if (!window.auth || !window.provider) return;

    window.signInWithPopup(window.auth, window.provider)
        .then(async (result) => {
            const firebaseUser = result.user;
            const additionalInfo = window.getAdditionalUserInfo(result);
            const googlePicture = additionalInfo && additionalInfo.profile ? additionalInfo.profile.picture : null;

            if (googlePicture && firebaseUser.photoURL !== googlePicture) {
                console.warn("Mise à jour de la photo de profil (Firebase Auth)...");
                await window.updateProfile(firebaseUser, {
                    photoURL: googlePicture 
                });
                console.log("Photo de profil (Auth) mise à jour.");
            }

            login_pop_up_close();
        })
        .catch((error) => {
            if (error.code === 'auth/admin-restricted-operation') {
                const email = error.customData && error.customData.email ? error.customData.email : '';
                console.warn("Tentative de connexion bloquée (admin-restricted-operation) :", email);
                alert("Accès refusé. Votre compte n'est pas autorisé pour cette application. Veuillez contacter l'administrateur pour obtenir un accès.");
            } else if (error.code === 'auth/popup-closed-by-user') {
                console.log("Connexion annulée par l'utilisateur.");
            } else {
                console.error("Erreur de connexion inconnue :", error);
                alert("Une erreur est survenue lors de la connexion. Veuillez réessayer.");
            }
        });
}

// Fonction de déconnexion
function logout() {
    if (!window.auth) return;
    window.signOut(window.auth)
        .then(() => {
            window.location.reload();
        })
        .catch((error) => {
            console.error("Erreur de déconnexion :", error);
        });
}

// Afficher le popup de connexion
function show_login_popup() {
    document.getElementById("login-popup").classList.add("active");
    document.getElementById("overlay").classList.add("show");
    document.querySelector('#map').style.pointerEvents = 'none';
}

// Fermer le popup de connexion
function login_pop_up_close() {
    document.getElementById("login-popup").classList.remove("active");
    document.getElementById("overlay").classList.remove("show");
    document.querySelector('#map').style.pointerEvents = 'auto';
}

function closeActiveNonLoginModal() {
    if (document.getElementById("informations").classList.contains("active")) {
        pop_up_close();
        return true;
    }
    if (document.getElementById("comments").classList.contains("active")) {
        pop_up_close_comments();
        return true;
    }
    if (document.getElementById("friends-popup").classList.contains("active")) {
        friends_pop_up_close();
        return true;
    }
    if (document.getElementById("profile-popup").classList.contains("active")) {
        closeProfilePopup();
        return true;
    }
    if (document.getElementById("news-popup").classList.contains("active")) {
        closeNewsPopup();
        return true;
    }
    if (document.getElementById("explorer-popup") && document.getElementById("explorer-popup").classList.contains("active")) {
        closeExplorerPopup();
        return true;
    }
    if (document.getElementById("stats-popup") && document.getElementById("stats-popup").classList.contains("active")) {
        closeStatsPopup();
        return true;
    }
    return false;
}

// Mettre à jour l'UI en fonction de l'état de connexion
function updateUI(user) {
    if (user) {
        const userRef = ref(db, `users/${user.uid}`);

        get(userRef).then((userSnapshot) => {
            if (userSnapshot.exists()) {
                console.log("Utilisateur connu, synchronisation de la photoURL...");
                update(userRef, {
                    photoURL: user.photoURL || null
                }).then(() => {
                    loadApp(user);
                }).catch((error) => {
                    console.error("Erreur lors de la mise à jour du profil :", error);
                    loadApp(user);
                });
            } else {
                console.log("Nouvel utilisateur ! Création du profil...");
                const firstName = (user.displayName || "Nouvel utilisateur").split(' ')[0] || "Nouvel utilisateur";
                
                const userData = {
                    displayName: firstName,
                    displayName_lowercase: firstName.toLowerCase(),
                    email: user.email || "",
                    photoURL: user.photoURL || "",
                    chosen_color: "google"
                };
                
                set(userRef, userData).then(() => {
                    loadApp(user);
                }).catch((error) => {
                    console.error("Erreur lors de la création du profil :", error);
                });
            }
        }).catch((error) => {
            console.error("Erreur lors de la lecture du profil utilisateur :", error);
        });
    } else {
        if (typeof notifsUnsubscribe === 'function') {
            notifsUnsubscribe();
            notifsUnsubscribe = null;
        }
        if (typeof friendReqUnsubscribe === 'function') {
            friendReqUnsubscribe();
            friendReqUnsubscribe = null;
        }
        knownNotifKeys = null;
        allVisibleMarkers = {};
        currentFriendIds = new Set();
        clearMapMarkers();

        document.getElementById('map').setAttribute('disabled', 'true');
        document.getElementById('explorer-button').style.display = 'none';
        document.getElementById('stats-button').style.display = 'none';
        document.getElementById('logout-button').style.display = 'none';
        document.getElementById('friends-button').style.display = 'none';
        document.getElementById('profile-button').style.display = 'none';
        document.getElementById('news-button').style.display = 'none';
        updateFilterIndicators(0);
        show_login_popup(); 
    }
}


/**
 * Active l'interface utilisateur et charge les marqueurs.
 * Appelé SEULEMENT après que updateUI ait vérifié/créé le profil.
 */
function loadApp(user) {
    login_pop_up_close();

    document.getElementById('map').removeAttribute('disabled');
    document.getElementById('explorer-button').style.display = 'flex';
    document.getElementById('stats-button').style.display = 'flex';
    document.getElementById('logout-button').style.display = 'flex';
    document.getElementById('friends-button').style.display = 'flex';
    document.getElementById('profile-button').style.display = 'flex';
    document.getElementById('news-button').style.display = 'flex';
    
    loadMarkers();
    listenToMyNotifications();
    updateFriendRequestCount();
}


// Écouteur pour le bouton de connexion Google
document.getElementById('google-login-button').addEventListener('click', loginWithGoogle);

// Écouter pour le bouton des news
document.getElementById('news-button').addEventListener('click', openNewsPopup);

// Écouteur pour le bouton de déconnexion
document.getElementById('logout-button').addEventListener('click', logout);

document.addEventListener('DOMContentLoaded', function() {
    renderPositionsPicker();

    // Désactiver la carte et cacher les boutons auth-only par défaut
    document.getElementById('map').setAttribute('disabled', 'true');
    document.getElementById('explorer-button').style.display = 'none';
    document.getElementById('stats-button').style.display = 'none';
    document.getElementById('logout-button').style.display = 'none';
    document.getElementById('friends-button').style.display = 'none';
    document.getElementById('profile-button').style.display = 'none';
    document.getElementById('news-button').style.display = 'none';

    onFirebaseReady(() => {
        window.onAuthStateChanged(window.auth, (user) => {
            updateUI(user);
        });
    });
    
    if (!window.friendsListenerAdded) {
        document.getElementById('friends-button').addEventListener('click', show_friends_popup);
        document.getElementById('user-search-button').addEventListener('click', searchUsers);
        document.getElementById('user-search-input').addEventListener('keydown', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                searchUsers();
            }
        });
        window.friendsListenerAdded = true;
    }

    if (document.getElementById('profile-button')) {
        document.getElementById('profile-button').addEventListener('click', openProfilePopup);
    }
    if (document.getElementById('explorer-button')) {
        document.getElementById('explorer-button').addEventListener('click', openExplorerPopup);
    }
    if (document.getElementById('stats-button')) {
        document.getElementById('stats-button').addEventListener('click', openStatsPopup);
    }

    const filterSearch = document.getElementById('filter-search');
    if (filterSearch) {
        filterSearch.addEventListener('input', applyMapFilters);
    }
    ['filter-person', 'filter-min-rating', 'filter-position', 'filter-period', 'filter-sort'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('change', applyMapFilters);
    });

    const lieuInput = document.getElementById('lieu');
    if (lieuInput) {
        lieuInput.addEventListener('input', function() {
            lieuManuallyEdited = true;
            const statusEl = document.getElementById('lieu-geo-status');
            if (statusEl) statusEl.textContent = '';
        });
    }

    document.querySelectorAll('input[name="rating"]').forEach(radio => {
        radio.addEventListener('change', updateSelectedRatingLabel);
    });
    updateSelectedRatingLabel();

    document.getElementById('overlay').addEventListener('click', function() {
        closeActiveNonLoginModal();
    });

    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            if (!closeActiveNonLoginModal()) {
                map.closePopup();
            }
        }
    });
    
    // Ajouter le gestionnaire d'événement pour le bouton de localisation
    document.getElementById('locate-button').addEventListener('click', function() {
        map.locate({setView: true, maxZoom: 16});
    });

    function onLocationFound(e) {
        if (locationCircle) {
            map.removeLayer(locationCircle);
        }

        var radius = e.accuracy / 2;

        locationCircle = L.circle(e.latlng, radius, {
            color: '#3388ff',
            fillColor: '#3388ff',
            fillOpacity: 0.25
        }).addTo(map);

        if (locationMarker) {
            map.removeLayer(locationMarker);
        }

        locationMarker = L.circleMarker(e.latlng, {
            radius: 5,
            color: '#3388ff',
            fillColor: '#3388ff',
            fillOpacity: 1
        }).addTo(map);
    }

    map.on('locationfound', onLocationFound);

    function onLocationError(e) {
        alert("Impossible de vous localiser : " + e.message);
        map.setView([48.8566, 2.3522], 13);
    }

    map.on('locationerror', onLocationError);

    map.on('popupopen', function(e) {
        var latLng = e.popup.getLatLng();
        var px = map.project(latLng);
        var mapHeight = map.getSize().y || 600;
        var offset = Math.min(window.innerWidth <= 600 ? 150 : 200, mapHeight * 0.25);
        px.y -= offset;
        var newCenter = map.unproject(px);
        map.panTo(newCenter);
    });
});



// Gerer l'amitié :

function show_friends_popup() {
    if (!window.auth || !window.auth.currentUser) return;

    friendsChanged = false;
    document.getElementById("friends-popup").classList.add("active");
    document.getElementById("overlay").classList.add("show");
    document.querySelector('#map').style.pointerEvents = 'none';
    
    loadCurrentFriends();
    loadPendingRequests();
    
    document.getElementById("user-search-results").innerHTML = "";
    document.getElementById("user-search-input").value = "";
}

function friends_pop_up_close() {
    document.getElementById("friends-popup").classList.remove("active");
    document.getElementById("overlay").classList.remove("show");
    document.querySelector('#map').style.pointerEvents = 'auto';
    
    if (friendsChanged) {
        friendsChanged = false;
        loadMarkers();
    }
}


async function searchUsers() {
    if (!window.auth || !window.auth.currentUser) return;

    const searchInput = document.getElementById("user-search-input").value.trim().toLowerCase();
    const resultsContainer = document.getElementById("user-search-results");
    resultsContainer.innerHTML = "<i>Recherche...</i>";

    if (searchInput.length < 3) {
        resultsContainer.innerHTML = "<i>Veuillez entrer au moins 3 caractères.</i>";
        return;
    }

    const currentUserId = window.auth.currentUser.uid;
    const usersRef = ref(db, 'users');
    const userQuery = query(usersRef, 
        orderByChild('displayName_lowercase'), 
        startAt(searchInput), 
        endAt(searchInput + '\uf8ff')
    );

    const snapshot = await get(userQuery);
    if (!snapshot.exists()) {
        resultsContainer.innerHTML = "<i>Aucun utilisateur trouvé.</i>";
        return;
    }

    const usersData = snapshot.val();
    const friendshipRef = ref(db, `friendships/${currentUserId}`);
    const relationsSnapshot = await get(friendshipRef);
    const relations = relationsSnapshot.exists() ? relationsSnapshot.val() : {};

    let htmlToRender = []; 

    for (const userId in usersData) {
        if (userId === currentUserId) continue; 
        
        const userData = usersData[userId];
        const relationStatus = relations[userId];
        const displayName = userData.displayName || 'Utilisateur';
        const safeName = escapeHTML(displayName);
        const safeUserId = escapeHTML(userId);
        const photoURL = escapeHTML(userData.photoURL || './icons_map/default-avatar.png');
        const imageHTML = `<img src="${photoURL}" referrerpolicy="no-referrer" class="result-avatar" onerror="this.src='./icons_map/default-avatar.png'">`;

        let buttonHTML = "";
        if (relationStatus === "friends") {
            buttonHTML = `<button type="button" disabled>Amis</button>`;
        } else if (relationStatus === "sent") {
            buttonHTML = `<button type="button" disabled>Demande envoyée</button>`;
        } else if (relationStatus === "pending") {
            buttonHTML = `<button type="button" class="accept" data-uid="${safeUserId}" data-name="${safeName}" onclick="acceptFriendRequest(this.dataset.uid, this.dataset.name)">Accepter</button>`;
        } else {
            buttonHTML = `<button type="button" data-uid="${safeUserId}" data-name="${safeName}" onclick="sendFriendRequest(this.dataset.uid, this.dataset.name)">Ajouter</button>`;
        }

        htmlToRender.push(`
            <div class="user-result">
                <div class="user-result-identity">
                    ${imageHTML}
                    <span>${safeName}</span>
                </div>
                ${buttonHTML}
            </div>
        `);
    }

    if (htmlToRender.length > 0) {
        resultsContainer.innerHTML = htmlToRender.join('');
    } else {
        resultsContainer.innerHTML = "<i>Aucun autre utilisateur trouvé.</i>";
    }
}

async function sendFriendRequest(friendId, friendName) {
    if (!window.auth || !window.auth.currentUser) return;
    const currentUserId = window.auth.currentUser.uid;

    const userRef = ref(db, `friendships/${currentUserId}/${friendId}`);
    await set(userRef, "sent");

    const friendRef = ref(db, `friendships/${friendId}/${currentUserId}`);
    await set(friendRef, "pending");

    alert(`Demande d'ami envoyée à ${friendName} !`);
    searchUsers();
}

async function acceptFriendRequest(friendId, friendName) {
    if (!window.auth || !window.auth.currentUser) return;
    const currentUserId = window.auth.currentUser.uid;

    const userRef = ref(db, `friendships/${currentUserId}/${friendId}`);
    await set(userRef, "friends");

    const friendRef = ref(db, `friendships/${friendId}/${currentUserId}`);
    await set(friendRef, "friends");

    friendsChanged = true;
    alert(`Vous êtes maintenant ami avec ${friendName} !`);
    
    loadCurrentFriends();
    loadPendingRequests();
    if (document.getElementById("user-search-input").value.trim().length >= 3) {
        searchUsers();
    }
}

async function declineFriendRequest(friendId, friendName) {
    if (!window.auth || !window.auth.currentUser) return;
    if (!confirm(`Voulez-vous vraiment refuser la demande de ${friendName} ?`)) return;

    const currentUserId = window.auth.currentUser.uid;

    const userRef = ref(db, `friendships/${currentUserId}/${friendId}`);
    await remove(userRef);

    const friendRef = ref(db, `friendships/${friendId}/${currentUserId}`);
    await remove(friendRef);

    alert(`Demande de ${friendName} refusée.`);
    loadPendingRequests();
}

async function removeFriend(friendId, friendName) {
    if (!window.auth || !window.auth.currentUser) return;
    if (!confirm(`Voulez-vous vraiment retirer ${friendName} de vos amis ?`)) return;

    const currentUserId = window.auth.currentUser.uid;

    const userRef = ref(db, `friendships/${currentUserId}/${friendId}`);
    await remove(userRef);

    const friendRef = ref(db, `friendships/${friendId}/${currentUserId}`);
    await remove(friendRef);

    friendsChanged = true;
    alert(`${friendName} a été retiré(e) de vos amis.`);
    loadCurrentFriends();
}

/**
 * Écoute en temps réel les demandes d'amis en attente et met à jour le badge.
 */
function updateFriendRequestCount() {
    if (!window.auth || !window.auth.currentUser) {
        return;
    }

    if (typeof friendReqUnsubscribe === 'function') {
        friendReqUnsubscribe();
        friendReqUnsubscribe = null;
    }
    
    const currentUserId = window.auth.currentUser.uid;
    const badge = document.getElementById('friend-request-badge');
    const friendsRef = ref(db, `friendships/${currentUserId}`);

    friendReqUnsubscribe = onValue(friendsRef, (snapshot) => {
        let pendingCount = 0;
        
        if (snapshot.exists()) {
            const relations = snapshot.val();
            for (const friendId in relations) {
                if (relations[friendId] === "pending") {
                    pendingCount++;
                }
            }
        }
        
        if (pendingCount > 0) {
            badge.innerText = pendingCount;
            badge.style.display = 'flex';
        } else {
            badge.style.display = 'none';
        }
    }, (error) => {
        console.error("Erreur lors de la mise à jour du compteur d'amis :", error);
        badge.style.display = 'none';
    });
}


// --- Fonctions d'affichage des listes ---

async function loadCurrentFriends() {
    if (!window.auth || !window.auth.currentUser) return;
    const currentUserId = window.auth.currentUser.uid;
    const listContainer = document.getElementById("current-friends-list");
    listContainer.innerHTML = "<i>Chargement...</i>";

    try {
        const friendsRef = ref(db, `friendships/${currentUserId}`);
        const snapshot = await get(friendsRef);

        if (!snapshot.exists()) {
            listContainer.innerHTML = "<i>Vous n'avez pas encore d'amis.</i>";
            return;
        }
        
        const relations = snapshot.val();
        const promises = [];
        let friendCount = 0;

        for (const friendId in relations) {
            if (relations[friendId] === "friends") {
                friendCount++;
                promises.push(
                    get(ref(db, `users/${friendId}`)).then(userSnapshot => {
                        let friendName = "Utilisateur inconnu";
                        let photoURL = './icons_map/default-avatar.png';

                        if (userSnapshot.exists()) {
                            friendName = userSnapshot.val().displayName || "Utilisateur inconnu";
                            photoURL = userSnapshot.val().photoURL || './icons_map/default-avatar.png';
                        }

                        const safeName = escapeHTML(friendName);
                        const safeId = escapeHTML(friendId);
                        const safePhoto = escapeHTML(photoURL);
                        
                        return `
                            <div class="friend-item">
                                <div class="user-result-identity">
                                    <img src="${safePhoto}" referrerpolicy="no-referrer" class="result-avatar" onerror="this.src='./icons_map/default-avatar.png'">
                                    <span>${safeName}</span>
                                </div>
                                <button type="button" data-uid="${safeId}" data-name="${safeName}" onclick="removeFriend(this.dataset.uid, this.dataset.name)">Retirer</button>
                            </div>
                        `;
                    }).catch(err => {
                        console.error(`Erreur au chargement de l'ami ${friendId}:`, err);
                        return ''; 
                    })
                );
            }
        }

        if (friendCount === 0) {
            listContainer.innerHTML = "<i>Vous n'avez pas encore d'amis.</i>";
            return;
        }

        const friendsHTMLArray = await Promise.all(promises);
        listContainer.innerHTML = friendsHTMLArray.join('');

    } catch (error) {
        console.error("Erreur majeure dans loadCurrentFriends :", error);
        listContainer.innerHTML = "<i style='color: red;'>Erreur de chargement. Vérifiez la console.</i>";
    }
}


async function loadPendingRequests() {
    if (!window.auth || !window.auth.currentUser) return;
    const currentUserId = window.auth.currentUser.uid;
    const listContainer = document.getElementById("pending-friends-list");
    listContainer.innerHTML = "<i>Chargement...</i>";

    try {
        const friendsRef = ref(db, `friendships/${currentUserId}`);
        const snapshot = await get(friendsRef);

        if (!snapshot.exists()) {
            listContainer.innerHTML = "<i>Aucune demande en attente.</i>";
            return;
        }
        
        listContainer.innerHTML = ""; 
        const relations = snapshot.val();
        let pendingCount = 0;
        const promises = [];

        for (const friendId in relations) {
            if (relations[friendId] === "pending") {
                pendingCount++;
                promises.push(
                    get(ref(db, `users/${friendId}`)).then(userSnapshot => {
                        let friendName = "Utilisateur inconnu";
                        let photoURL = './icons_map/default-avatar.png';

                        if (userSnapshot.exists()) {
                            friendName = userSnapshot.val().displayName || "Utilisateur inconnu";
                            photoURL = userSnapshot.val().photoURL || './icons_map/default-avatar.png';
                        }

                        const safeName = escapeHTML(friendName);
                        const safeId = escapeHTML(friendId);
                        const safePhoto = escapeHTML(photoURL);

                        return `
                            <div class="pending-item">
                                <div class="user-result-identity">
                                    <img src="${safePhoto}" referrerpolicy="no-referrer" class="result-avatar" onerror="this.src='./icons_map/default-avatar.png'">
                                    <span>${safeName}</span>
                                </div>
                                <div>
                                    <button type="button" class="accept" data-uid="${safeId}" data-name="${safeName}" onclick="acceptFriendRequest(this.dataset.uid, this.dataset.name)">Accepter</button>
                                    <button type="button" class="decline" data-uid="${safeId}" data-name="${safeName}" onclick="declineFriendRequest(this.dataset.uid, this.dataset.name)">Refuser</button>
                                </div>
                            </div>
                        `;
                    }).catch(err => {
                        console.error(`Erreur au chargement du demandeur ${friendId}:`, err);
                        return ''; 
                    })
                );
            }
        }

        if (pendingCount === 0) {
            listContainer.innerHTML = "<i>Aucune demande en attente.</i>";
            return;
        }

        const pendingHTMLArray = await Promise.all(promises);
        listContainer.innerHTML = pendingHTMLArray.join('');

    } catch (error) {
        console.error("Erreur majeure dans loadPendingRequests :", error);
        listContainer.innerHTML = "<i style='color: red;'>Erreur de chargement. Vérifiez la console.</i>";
    }
}


/**
 * NOUVELLE FONCTION ADMIN : Supprime un commentaire spécifique
 * @param {string} markerKey - L'ID du marqueur parent
 * @param {string} commentKey - L'ID du commentaire à supprimer
 */
function removeComment(markerKey, commentKey) {
    if (!window.auth || !window.auth.currentUser) return;

    if (window.auth.currentUser.uid !== ADMIN_UID) {
        alert("Action réservée à l'administrateur.");
        return;
    }

    if (!confirm("ADMIN : Voulez-vous vraiment supprimer ce commentaire ? Cette action est irréversible.")) {
        return;
    }

    const commentRef = ref(db, `comments/${markerKey}/${commentKey}`);

    remove(commentRef)
        .then(() => {
            console.log("Commentaire supprimé avec succès par l'admin.");
            loadMarkers();
        })
        .catch((error) => {
            console.error("Erreur (Admin) lors de la suppression du commentaire :", error);
            alert("Erreur : Le commentaire n'a pas pu être supprimé. (Vos règles Firebase sont-elles à jour ?)");
        });
}

/**
 * CRÉATION 1/5 : OUVRE LE POPUP DE PROFIL
 * (Charge les couleurs et pré-remplit les champs)
 */
function openProfilePopup() {
    if (!window.auth || !window.auth.currentUser) return;

    const uid = window.auth.currentUser.uid;
    const userRef = ref(db, `users/${uid}`);

    get(userRef).then((snapshot) => {
        if (!snapshot.exists()) {
            alert("Erreur : profil utilisateur introuvable.");
            return;
        }
        
        const userData = snapshot.val();
        
        // --- 1. Pré-remplir le nom ---
        document.getElementById('profile-name-input').value = userData.displayName || "";
        
        // --- 2. Définir l'icône actuelle ---
        const currentColor = userData.chosen_color || "google";
        let previewIconSrc;
        let googlePhotoUrl = userData.photoURL;

        if (currentColor === "google") {
            const proxyImageURL = googlePhotoUrl ?
                `https://images.weserv.nl/?url=${encodeURIComponent(googlePhotoUrl)}&w=80&h=80&t=circle` :
                './icons_map/default-avatar.png';
            previewIconSrc = proxyImageURL;
        } else {
            previewIconSrc = ICON_COLOR_MAP[currentColor] || ICON_COLOR_MAP["black"];
        }

        const previewEl = document.getElementById('profile-icon-preview');
        previewEl.onerror = () => { previewEl.src = './icons_map/default-avatar.png'; };
        previewEl.src = previewIconSrc;
        
        // --- 3. Construire la grille de couleurs ---
        const grid = document.getElementById('icon-color-grid');
        grid.innerHTML = '';
        
        const googlePhotoOption = document.createElement('div');
        googlePhotoOption.className = 'color-choice';
        googlePhotoOption.dataset.color = "google";
        googlePhotoOption.title = "Utiliser ma photo de profil Google";
        const googlePreviewSrc = (currentColor === "google") ? previewIconSrc : (googlePhotoUrl ? `https://images.weserv.nl/?url=${encodeURIComponent(googlePhotoUrl)}&w=80&h=80&t=circle` : './icons_map/default-avatar.png');
        googlePhotoOption.innerHTML = `<img src="${escapeHTML(googlePreviewSrc)}" referrerpolicy="no-referrer" alt="Photo Google" onerror="this.src='./icons_map/default-avatar.png'">`;
        if (currentColor === "google") {
            googlePhotoOption.classList.add('selected');
        }
        googlePhotoOption.onclick = () => selectColor(googlePhotoOption);
        grid.appendChild(googlePhotoOption);

        for (const colorName in ICON_COLOR_MAP) {
            if (colorName === "google") continue;
            
            const colorDiv = document.createElement('div');
            colorDiv.className = 'color-choice';
            colorDiv.dataset.color = colorName;
            colorDiv.title = colorName;
            colorDiv.style.backgroundImage = `url(${ICON_COLOR_MAP[colorName]})`;
            
            if (currentColor === colorName) {
                colorDiv.classList.add('selected');
            }
            colorDiv.onclick = () => selectColor(colorDiv);
            grid.appendChild(colorDiv);
        }

        // --- 4. Afficher le popup ---
        document.getElementById("profile-popup").classList.add("active");
        document.getElementById("overlay").classList.add("show");
        document.querySelector('#map').style.pointerEvents = 'none';
    
    }).catch(err => {
        console.error("Erreur de chargement du profil:", err);
    });
}

/**
 * CRÉATION 2/5 : Gère le clic sur une couleur dans la grille
 */
function selectColor(selectedColorElement) {
    document.querySelectorAll('#icon-color-grid .color-choice').forEach(el => {
        el.classList.remove('selected');
    });
    
    selectedColorElement.classList.add('selected');
    
    const selectedColor = selectedColorElement.dataset.color;
    let previewIconSrc;

    if (selectedColor === "google") {
        previewIconSrc = selectedColorElement.querySelector('img').src;
    } else {
        previewIconSrc = ICON_COLOR_MAP[selectedColor];
    }
    
    document.getElementById('profile-icon-preview').src = previewIconSrc;
}

/**
 * CRÉATION 3/5 : FERME LE POPUP DE PROFIL
 */
function closeProfilePopup() {
    document.getElementById("profile-popup").classList.remove("active");
    document.getElementById("overlay").classList.remove("show");
    document.querySelector('#map').style.pointerEvents = 'auto';
}

/**
 * CRÉATION 4/5 : ENREGISTRE LES CHANGEMENTS DU PROFIL
 */
function saveProfile() {
    if (!window.auth || !window.auth.currentUser) return;

    const uid = window.auth.currentUser.uid;
    const newName = document.getElementById('profile-name-input').value.trim();
    
    if (!newName) {
        alert("Le pseudo ne peut pas être vide.");
        return;
    }
    
    const selectedColorEl = document.querySelector('.color-choice.selected');
    if (!selectedColorEl) {
        alert("Veuillez sélectionner une icône.");
        return;
    }
    
    const newColor = selectedColorEl.dataset.color;

    const updates = {};
    updates[`/users/${uid}/displayName`] = newName;
    updates[`/users/${uid}/displayName_lowercase`] = newName.toLowerCase();
    updates[`/users/${uid}/chosen_color`] = newColor;
        
    const authUpdatePromise = window.updateProfile(window.auth.currentUser, { 
        displayName: newName 
    });

    Promise.all([
        update(ref(db), updates),
        authUpdatePromise
    ]).then(() => {
        console.log("Profil mis à jour avec succès !");
        closeProfilePopup();
        loadMarkers();
        
    }).catch(error => {
        console.error("Erreur lors de la sauvegarde du profil :", error);
        alert("Une erreur est survenue lors de la sauvegarde.");
    });
}

/**
 * CRÉATION 5/5 : CRÉE L'ICÔNE DE MARQUEUR (L.divIcon ou L.Icon)
 * @param {object} userProfile - L'objet utilisateur (de /users/)
 */
function createProfileIcon(userProfile) {
    if (!userProfile) userProfile = {}; 
    
    const color = userProfile.chosen_color || "google";

    if (color === "google") {
        const photoToUse = userProfile.photoURL || null;
        
        const proxyImageURL = photoToUse ?
            `https://images.weserv.nl/?url=${encodeURIComponent(photoToUse)}&w=40&h=40&t=circle` :
            './icons_map/default-avatar.png';

        const iconHTML = `
            <div class="profile-marker-container">
                <img src="${proxyImageURL}" referrerpolicy="no-referrer" class="profile-marker-image" onerror="this.src='./icons_map/default-avatar.png'">
            </div>
        `;

        return L.divIcon({
            className: 'profile-marker',
            html: iconHTML,
            iconSize: [36, 36],
            iconAnchor: [18, 18],
            popupAnchor: [0, -20]
        });
        
    } else {
        const iconPath = ICON_COLOR_MAP[color] || ICON_COLOR_MAP["black"];
        
        return L.icon({
            iconUrl: iconPath,
            iconSize:     [32, 32], 
            iconAnchor: [16, 16], 
            popupAnchor: [0, -16] 
        });
    }
}

var currentFormPage = 1;

/**
 * Affiche la page N du formulaire et cache les autres
 * @param {number} pageNumber - Le numéro de la page (1-4)
 */
function showFormPage(pageNumber) {
    if (pageNumber < 1) pageNumber = 1;
    if (pageNumber > 4) pageNumber = 4;
    currentFormPage = pageNumber;
    
    document.querySelectorAll('#informations .form-page').forEach(page => {
        page.style.display = 'none';
        page.classList.remove('active-page');
    });
    
    const targetPage = document.querySelector(`#informations .form-page[data-page="${pageNumber}"]`);
    if (targetPage) {
        targetPage.style.display = 'block';
        targetPage.classList.add('active-page');
    }

    document.querySelectorAll('.form-steps .step-dot').forEach(dot => {
        const step = Number(dot.dataset.step);
        dot.classList.toggle('active', step === pageNumber);
        dot.classList.toggle('completed', step < pageNumber);
    });
}

function updateSelectedRatingLabel() {
    const selected = document.querySelector('input[name="rating"]:checked');
    const labelEl = document.getElementById('selected-rating-label');
    if (!labelEl) return;
    if (!selected) {
        labelEl.textContent = 'Pas de note';
        return;
    }
    const assocLabel = document.querySelector(`label[for="${selected.id}"]`);
    labelEl.textContent = (assocLabel && assocLabel.title) ? assocLabel.title : 'Pas de note';
}

/**
 * Passe à la page suivante du formulaire
 */
function formNext() {
    showFormPage(currentFormPage + 1);
}

/**
 * Revient à la page précédente du formulaire
 */
function formPrev() {
    showFormPage(currentFormPage - 1);
}

// =================================================
// == SYSTÈME DE NEWSLETTER / NOTIFICATIONS IN-APP ==
// =================================================

const NOTIF_PHRASES = [
    "vient de marquer son territoire ! 🐕",
    "a ajouté un nouveau spot coquin... 👀",
    "a encore frappé ! Va voir où c'est.",
    "partage ses exploits. Curieux ?",
    "a agrandi la carte. C'est chaud ! 🔥",
    "ne s'arrête plus ! Nouveau lieu ajouté.",
    "a laissé une trace sur la carte.",
    "vient de pécho ici ! 👇",
    "a validé un nouveau terrain de jeu.",
    "te recommande ce coin..."
];


function getRandomPhrase() {
    const index = Math.floor(Math.random() * NOTIF_PHRASES.length);
    return NOTIF_PHRASES[index];
}

// 1. Ouvrir/Fermer le Popup
function openNewsPopup() {
    if (!window.auth || !window.auth.currentUser) return;

    document.getElementById("news-popup").classList.add("active");
    document.getElementById("overlay").classList.add("show");
    document.querySelector('#map').style.pointerEvents = 'none';
    
    document.getElementById("admin-news-panel").style.display =
        (window.auth.currentUser.uid === ADMIN_UID) ? "block" : "none";
}

function closeNewsPopup() {
    document.getElementById("news-popup").classList.remove("active");
    document.getElementById("overlay").classList.remove("show");
    document.querySelector('#map').style.pointerEvents = 'auto';
}

// 2. Écouter mes notifications (Lecture + Badge)
function listenToMyNotifications() {
    if (!window.auth || !window.auth.currentUser) return;

    if (typeof notifsUnsubscribe === 'function') {
        notifsUnsubscribe();
        notifsUnsubscribe = null;
    }
    knownNotifKeys = null;

    const uid = window.auth.currentUser.uid;
    const notifsRef = ref(db, `notifications/${uid}`);
    
    notifsUnsubscribe = onValue(notifsRef, (snapshot) => {
        const listContainer = document.getElementById("news-list");
        const badge = document.getElementById("news-badge");
        
        if (!snapshot.exists()) {
            knownNotifKeys = new Set();
            listContainer.innerHTML = '<p style="text-align: center; color: #888; padding: 20px;">Rien à signaler pour l\'instant 😴</p>';
            badge.style.display = 'none';
            return;
        }

        const notifs = snapshot.val();
        const currentKeys = new Set(Object.keys(notifs));

        // Ne recharger les marqueurs que lorsqu'une NOUVELLE notification de carte/commentaire arrive
        let hasNewMapActivity = false;
        if (knownNotifKeys !== null) {
            for (const [k, val] of Object.entries(notifs)) {
                if (!knownNotifKeys.has(k) && val && (val.type === 'marker_add' || val.type === 'comment_add')) {
                    hasNewMapActivity = true;
                    break;
                }
            }
        }
        knownNotifKeys = currentKeys;

        let html = "";
        let count = 0;
        
        const notifArray = Object.entries(notifs).map(([key, val]) => ({ key, ...val }));
        notifArray.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

        notifArray.forEach(n => {
            count++;
            
            let clickAttr = "";
            let locationHTML = "";
            const safeTitle = escapeHTML(n.title || "Notification");
            const safeBody = escapeHTML(n.body || "");
            const safeKey = escapeHTML(n.key);
            
            if (n.lat !== undefined && n.lng !== undefined && n.lat !== null && n.lng !== null) {
                const safeLocName = escapeHTML(n.locationName || "Lieu");
                const safeMarkerKey = escapeHTML(n.markerKey || "");
                clickAttr = `data-lat="${escapeHTML(n.lat)}" data-lng="${escapeHTML(n.lng)}" data-marker-key="${safeMarkerKey}" data-location-name="${safeLocName}" data-notif-key="${safeKey}" onclick="openAndDismissFromEl(this)"`;
                locationHTML = `<div class="notif-location">Voir : ${escapeHTML(n.locationName || "Sur la carte")}</div>`;
            }

            html += `
            <div class="notif-item" ${clickAttr}>
                <button type="button" class="notif-dismiss-btn" title="Supprimer cette notification" data-notif-key="${safeKey}" onclick="event.stopPropagation(); dismissNotification(this.dataset.notifKey)">&times;</button>
                <div class="notif-title">${safeTitle}</div>
                <div class="notif-body">${safeBody}</div>
                ${locationHTML}
            </div>
            `;
        });

        listContainer.innerHTML = html;
        
        if (count > 0) {
            badge.innerText = count;
            badge.style.display = "flex";
        } else {
            badge.style.display = "none";
        }

        if (hasNewMapActivity) {
            loadMarkers();
        }
    });
}

window.dismissNotification = function(notifKey) {
    if (!window.auth || !window.auth.currentUser || !notifKey) return;
    const uid = window.auth.currentUser.uid;
    const notifRef = ref(db, `notifications/${uid}/${notifKey}`);
    remove(notifRef).catch(error => {
        console.error("Erreur suppression notif :", error);
    });
};

window.openAndDismissFromEl = function(el) {
    const lat = Number(el.dataset.lat);
    const lng = Number(el.dataset.lng);
    const markerKey = el.dataset.markerKey || '';
    const locationName = el.dataset.locationName || 'Lieu';
    const notifKey = el.dataset.notifKey || '';
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
        window.openAndDismiss(lat, lng, markerKey, locationName, notifKey);
    }
};

// Fonction qui ouvre le lieu PUIS supprime la notif
window.openAndDismiss = function(lat, lng, markerKey, locationName, notifKey) {
    window.goToLocation(lat, lng, markerKey, locationName);

    if (notifKey) {
        window.dismissNotification(notifKey);
    }
};

// 3. Action : Aller sur le lieu (Clic notif / Explorer / Stats)
window.goToLocation = function(lat, lng, markerKey, lieuName) {
    closeNewsPopup();
    if (typeof closeExplorerPopup === 'function') closeExplorerPopup();
    if (typeof closeStatsPopup === 'function') closeStatsPopup();

    // Si le marqueur est masqué par un filtre actif, on réinitialise les filtres pour pouvoir l'afficher
    if (markerKey && !window.allLeafletMarkers[markerKey] && allVisibleMarkers[markerKey]) {
        if (typeof resetMapFilters === 'function') {
            resetMapFilters();
        }
    }

    const revealMarker = () => {
        const marker = window.allLeafletMarkers[markerKey];
        const clusterGroup = markerToClusterGroup[markerKey];
        if (marker) {
            if (clusterGroup && typeof clusterGroup.zoomToShowLayer === 'function') {
                clusterGroup.zoomToShowLayer(marker, () => {
                    marker.openPopup();
                });
            } else {
                marker.openPopup();
            }
        } else {
            console.warn("Marker non trouvé sur la carte (peut-être filtré ?)");
            L.popup()
                .setLatLng([lat, lng])
                .setContent(`<b>${escapeHTML(lieuName || 'Lieu')}</b><br>Ce marqueur n'est pas affiché actuellement.`)
                .openOn(map);
        }
    };

    map.flyTo([lat, lng], 16, { duration: 1.2 });

    let revealed = false;
    const triggerReveal = () => {
        if (revealed) return;
        revealed = true;
        revealMarker();
    };
    map.once('moveend', triggerReveal);
    setTimeout(triggerReveal, 1350);
};

// 4. Action : Tout effacer
function clearAllNotifications() {
    if (!window.auth || !window.auth.currentUser) return;
    const uid = window.auth.currentUser.uid;
    if (confirm("Tout marquer comme lu et effacer ?")) {
        remove(ref(db, `notifications/${uid}`));
    }
}

// 5. FONCTION D'ENVOI (Appelée quand on crée un marker)
async function notifyFriendsOfNewMarker(markerData, markerKey) {
    if (!window.auth || !window.auth.currentUser) return;

    const visibility = markerData.visibility || 'friends';
    if (visibility === 'private') {
        console.log("Marqueur privé : aucune notification envoyée.");
        return;
    }

    const currentUser = window.auth.currentUser;
    const friendsRef = ref(db, `friendships/${currentUser.uid}`);
    
    const snapshot = await get(friendsRef);
    if (!snapshot.exists()) return;
    
    const relations = snapshot.val();
    const myName = (userProfileMap[currentUser.uid] && userProfileMap[currentUser.uid].displayName) || currentUser.displayName || 'Un ami';
    const lieu = markerData.lieu || "un lieu mystère";
    const allowedSelectedSet = new Set(normalizeAllowedFriends(markerData.allowed_friends));

    const phrase = getRandomPhrase();
    for (const friendId in relations) {
        if (relations[friendId] === "friends") {
            if (visibility === 'selected' && !allowedSelectedSet.has(friendId)) {
                continue;
            }
            const notifRef = push(ref(db, `notifications/${friendId}`));
            
            set(notifRef, {
                title: `Nouvelle activité de ${myName} !`,
                body: `${myName} ${phrase}`,
                timestamp: Date.now(),
                lat: markerData.position[0],
                lng: markerData.position[1],
                markerKey: markerKey,
                locationName: lieu,
                type: "marker_add"
            });
        }
    }
    console.log("Notifications envoyées aux amis !");
}

// 6. FONCTION ADMIN (Broadcast global)
async function sendAdminBroadcast() {
    if (!window.auth || !window.auth.currentUser) return;
    if (window.auth.currentUser.uid !== ADMIN_UID) return;
    
    const title = document.getElementById("admin-msg-title").value.trim();
    const body = document.getElementById("admin-msg-body").value.trim();
    
    if (!title || !body) return alert("Remplis le titre et le message !");
    
    if (!confirm("Envoyer ce message à TOUS les utilisateurs de l'app ?")) return;
    
    const usersSnap = await get(ref(db, 'users'));
    if (!usersSnap.exists()) return;
    
    const users = usersSnap.val();
    let count = 0;
    
    for (const userId in users) {
        const notifRef = push(ref(db, `notifications/${userId}`));
        set(notifRef, {
            title: `📢 ${title}`,
            body: body,
            timestamp: Date.now(),
            type: "admin_msg"
        });
        count++;
    }
    
    alert(`Message envoyé à ${count} utilisateurs !`);
    document.getElementById("admin-msg-title").value = "";
    document.getElementById("admin-msg-body").value = "";
    closeNewsPopup();
}

async function notifyOwnerOfComment(markerKey, commentText) {
    if (!window.auth || !window.auth.currentUser) return;
    const currentUser = window.auth.currentUser;
    const markerRef = ref(db, `markers/${markerKey}`);
    
    const snapshot = await get(markerRef);
    if (!snapshot.exists()) return;
    
    const markerData = snapshot.val();
    const ownerId = markerData.creator_id;
    const spotName = markerData.lieu || "Emplacement";
    
    if (ownerId === currentUser.uid) return;

    const myName = (userProfileMap[currentUser.uid] && userProfileMap[currentUser.uid].displayName) || currentUser.displayName || 'Un ami';
    const shortText = commentText.length > 40 ? commentText.substring(0, 40) + "..." : commentText;
    
    const notifRef = push(ref(db, `notifications/${ownerId}`));
    
    set(notifRef, {
        title: `💬 Nouveau com' de ${myName}`,
        body: `"${shortText}"`,
        timestamp: Date.now(),
        lat: markerData.position[0],
        lng: markerData.position[1],
        markerKey: markerKey,
        locationName: spotName,
        type: "comment_add"
    });
    
    console.log(`Notif de commentaire envoyée au créateur (${ownerId})`);
}

// =================================================
// == POSITIONS DYNAMIQUES & CONFIDENTIALITÉ ==
// =================================================

function renderPositionsPicker() {
    const ul = document.getElementById("positions");
    if (ul) {
        ul.innerHTML = POSITIONS_CONFIG.map(pos => `
            <li data-group="${escapeHTML(pos.group)}">
                <input type="checkbox" class="cb" id="${escapeHTML(pos.id)}" />
                <label for="${escapeHTML(pos.id)}" title="${escapeHTML(pos.title)}">
                    <img src="${escapeHTML(pos.icon)}" alt="${escapeHTML(pos.short)}" />
                    <span class="pos-label">${escapeHTML(pos.short)}</span>
                </label>
            </li>
        `).join('');

        if (!ul.dataset.tabCountBound) {
            ul.addEventListener('change', (e) => {
                if (e.target && e.target.matches('input[type="checkbox"]')) {
                    updatePositionsTabCounts();
                }
            });
            ul.dataset.tabCountBound = 'true';
        }
    }

    switchPositionsTab(activePositionsTab);
    updatePositionsTabCounts();

    const filterPosSelect = document.getElementById("filter-position");
    if (filterPosSelect) {
        const previousVal = filterPosSelect.value || 'all';
        const groups = [
            { key: 'hf', label: 'H / F' },
            { key: 'hh', label: 'H / H' },
            { key: 'ff', label: 'F / F' }
        ];
        const optgroupsHtml = groups.map(g => {
            const items = POSITIONS_CONFIG.filter(p => p.group === g.key);
            return `<optgroup label="${g.label}">${items.map(pos => `<option value="${escapeHTML(pos.id)}">${escapeHTML(pos.short)}</option>`).join('')}</optgroup>`;
        }).join('');
        const otherPos = POSITIONS_CONFIG.find(p => p.group === 'all');
        const otherHtml = otherPos ? `<option value="${escapeHTML(otherPos.id)}">${escapeHTML(otherPos.short)}</option>` : '';
        filterPosSelect.innerHTML = `<option value="all">🤸 Toutes les positions</option>${optgroupsHtml}${otherHtml}`;
        if (Array.from(filterPosSelect.options).some(o => o.value === previousVal)) {
            filterPosSelect.value = previousVal;
        }
    }
}

function switchPositionsTab(group) {
    activePositionsTab = ['hf', 'hh', 'ff'].includes(group) ? group : 'hf';
    document.querySelectorAll('.pos-tab-btn').forEach(btn => {
        const isActive = btn.dataset.group === activePositionsTab;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
    document.querySelectorAll('#positions > li').forEach(li => {
        const liGroup = li.dataset.group;
        const visible = liGroup === activePositionsTab || liGroup === 'all';
        li.classList.toggle('hidden-by-tab', !visible);
    });
}

function updatePositionsTabCounts() {
    const counts = { hf: 0, hh: 0, ff: 0 };
    document.querySelectorAll('#positions input[type="checkbox"]:checked').forEach(cb => {
        const pos = POSITION_MAP[cb.id];
        if (pos && Object.prototype.hasOwnProperty.call(counts, pos.group)) {
            counts[pos.group] += 1;
        }
    });
    ['hf', 'hh', 'ff'].forEach(group => {
        const badge = document.querySelector(`.pos-tab-count[data-count-for="${group}"]`);
        if (badge) {
            badge.textContent = counts[group] > 0 ? String(counts[group]) : '';
            badge.classList.toggle('visible', counts[group] > 0);
        }
    });
}

function normalizeAllowedFriends(raw) {
    if (Array.isArray(raw)) {
        return raw.filter(Boolean);
    }
    if (raw && typeof raw === 'object') {
        return Object.keys(raw).filter(uid => Boolean(raw[uid]));
    }
    return [];
}

function canUserSeeMarker(markerData, currentUserId, isAdmin) {
    if (!markerData) return false;
    const visibility = markerData.visibility || 'friends';
    if (markerData.creator_id === currentUserId) return true;
    if (visibility === 'private') return false;
    if (visibility === 'selected') {
        const allowed = normalizeAllowedFriends(markerData.allowed_friends);
        return isAdmin || allowed.includes(currentUserId);
    }
    return isAdmin || currentFriendIds.has(markerData.creator_id);
}

function populateAllowedFriendsPicker(selectedIds) {
    const container = document.getElementById("allowed-friends-list");
    if (!container) return;

    const selectedSet = new Set(normalizeAllowedFriends(selectedIds));
    const friendUids = Array.from(currentFriendIds).sort((a, b) => {
        const nameA = (userProfileMap[a] && userProfileMap[a].displayName) || 'Ami';
        const nameB = (userProfileMap[b] && userProfileMap[b].displayName) || 'Ami';
        return nameA.localeCompare(nameB, 'fr', { sensitivity: 'base' });
    });

    if (friendUids.length === 0) {
        container.innerHTML = `<p class="empty-hint">Aucun ami accepté pour le moment.</p>`;
        return;
    }

    container.innerHTML = friendUids.map(uid => {
        const profile = userProfileMap[uid] || {};
        const name = profile.displayName || 'Ami';
        const checked = selectedSet.has(uid) ? 'checked' : '';
        return `
            <label class="allowed-friend-option">
                <input type="checkbox" value="${escapeHTML(uid)}" ${checked}>
                <span>${escapeHTML(name)}</span>
            </label>
        `;
    }).join('');
}

function getSelectedAllowedFriends() {
    const container = document.getElementById("allowed-friends-list");
    if (!container) return [];
    return Array.from(container.querySelectorAll('input[type="checkbox"]:checked')).map(cb => cb.value);
}

function onVisibilityChange() {
    const select = document.getElementById("marker-visibility");
    const picker = document.getElementById("allowed-friends-picker");
    if (!select || !picker) return;
    picker.style.display = (select.value === 'selected') ? 'block' : 'none';
}

// =================================================
// == DÉTECTION AUTOMATIQUE DU LIEU (NOMINATIM) ==
// =================================================

function formatNominatimPlace(data) {
    if (!data) return '';
    const addr = data.address || {};
    const road = [addr.house_number, addr.road].filter(Boolean).join(' ')
        || addr.pedestrian || addr.footway || addr.path || addr.cycleway || addr.square || '';
    const venue = data.name || addr.amenity || addr.tourism || addr.leisure || addr.hotel || addr.building || addr.park || '';
    const area = addr.neighbourhood || addr.suburb || addr.quarter || '';
    const city = addr.city || addr.town || addr.village || addr.municipality || '';

    const parts = [];
    if (venue && venue !== road && venue !== city) {
        parts.push(venue);
    }
    if (road) {
        parts.push(road);
    } else if (area && area !== city) {
        parts.push(area);
    }
    if (city) {
        parts.push(city);
    }

    const deduped = parts.filter((item, idx) => item && parts.indexOf(item) === idx);
    if (deduped.length > 0) {
        return deduped.join(', ');
    }
    if (data.display_name) {
        return String(data.display_name).split(',').slice(0, 2).map(s => s.trim()).filter(Boolean).join(', ');
    }
    return '';
}

async function detectPlaceName(lat, lng, force = false) {
    const lieuInput = document.getElementById("lieu");
    const statusEl = document.getElementById("lieu-geo-status");
    if (!lieuInput) return;
    if (!force && lieuManuallyEdited) return;

    if (reverseGeoAbortController) {
        try { reverseGeoAbortController.abort(); } catch (e) { /* ignore */ }
    }

    const controller = new AbortController();
    reverseGeoAbortController = controller;
    let timedOut = false;
    const timeoutId = setTimeout(() => {
        timedOut = true;
        controller.abort();
    }, 5500);

    if (statusEl) {
        statusEl.textContent = "Détection de l'adresse en cours...";
    }

    try {
        const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&accept-language=fr&zoom=18`;
        const response = await fetch(url, {
            signal: controller.signal,
            headers: { 'Accept': 'application/json' }
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();
        if (!force && lieuManuallyEdited) {
            if (statusEl) statusEl.textContent = "";
            return;
        }

        const placeText = formatNominatimPlace(data);
        if (placeText) {
            lieuInput.value = placeText;
            lieuManuallyEdited = false;
            if (statusEl) statusEl.textContent = "Adresse détectée automatiquement (modifiable)";
        } else if (statusEl) {
            statusEl.textContent = "Adresse introuvable, saisis le lieu manuellement.";
        }
    } catch (err) {
        if (err && err.name === 'AbortError' && !timedOut) {
            return;
        }
        if (statusEl) {
            statusEl.textContent = timedOut
                ? "Délai dépassé : saisis le lieu manuellement."
                : "Détection auto indisponible : saisis le lieu manuellement.";
        }
    } finally {
        clearTimeout(timeoutId);
        if (reverseGeoAbortController === controller) {
            reverseGeoAbortController = null;
        }
    }
}

function triggerManualReverseGeocode() {
    let lat = null;
    let lng = null;
    if (tempMarker) {
        const ll = tempMarker.getLatLng();
        lat = ll.lat;
        lng = ll.lng;
    } else if (currentEditingPosition && currentEditingPosition.length >= 2) {
        lat = currentEditingPosition[0];
        lng = currentEditingPosition[1];
    }

    if (lat === null || lng === null) {
        const statusEl = document.getElementById("lieu-geo-status");
        if (statusEl) statusEl.textContent = "Position introuvable pour détecter l'adresse.";
        return;
    }

    lieuManuallyEdited = false;
    detectPlaceName(lat, lng, true);
}

// =================================================
// == CLUSTERING PAR PERSONNE & FILTRES CARTE ==
// =================================================

function getUserAccentColor(userProfile) {
    const colorKey = (userProfile && userProfile.chosen_color) || "google";
    return ICON_HEX_COLORS[colorKey] || "#5c6bc0";
}

function getContrastTextColor(colorKey) {
    if (colorKey === "yellow" || colorKey === "lightblue" || colorKey === "lightgreen") {
        return "#111111";
    }
    return "#ffffff";
}

function clearMapMarkers() {
    Object.values(userClusterGroups).forEach(group => {
        if (group && map.hasLayer(group)) {
            map.removeLayer(group);
        }
    });
    userClusterGroups = {};
    markerToClusterGroup = {};
    window.allLeafletMarkers = {};

    map.eachLayer(layer => {
        if (layer instanceof L.Marker && layer !== tempMarker && layer !== locationMarker) {
            map.removeLayer(layer);
        }
    });
}

function createPersonClusterGroup(creatorId) {
    if (typeof L.markerClusterGroup !== 'function') {
        return L.layerGroup();
    }

    return L.markerClusterGroup({
        maxClusterRadius: 48,
        spiderfyOnMaxZoom: true,
        showCoverageOnHover: false,
        zoomToBoundsOnClick: true,
        iconCreateFunction: function(cluster) {
            const profile = userProfileMap[creatorId] || {};
            const colorKey = profile.chosen_color || "google";
            const hex = getUserAccentColor(profile);
            const count = cluster.getChildCount();

            if (colorKey === "google") {
                const photoToUse = profile.photoURL || null;
                const proxyImageURL = photoToUse
                    ? `https://images.weserv.nl/?url=${encodeURIComponent(photoToUse)}&w=80&h=80&t=circle`
                    : './icons_map/default-avatar.png';

                return L.divIcon({
                    html: `
                        <div class="person-cluster-wrapper is-avatar" style="border-color: ${hex};">
                            <img src="${proxyImageURL}" referrerpolicy="no-referrer" class="person-cluster-avatar" onerror="this.src='./icons_map/default-avatar.png'">
                            <span class="person-cluster-count" style="background-color: ${hex};">${count}</span>
                        </div>
                    `,
                    className: 'person-cluster-container',
                    iconSize: [44, 44],
                    iconAnchor: [22, 22]
                });
            }

            const textColor = getContrastTextColor(colorKey);
            return L.divIcon({
                html: `
                    <div class="person-cluster-wrapper">
                        <div class="person-cluster-icon" style="background-color: ${hex}; color: ${textColor};">
                            ${count}
                        </div>
                    </div>
                `,
                className: 'person-cluster-container',
                iconSize: [38, 38],
                iconAnchor: [19, 19]
            });
        }
    });
}

function populateFilterPersonSelect() {
    const select = document.getElementById("filter-person");
    if (!select || !window.auth || !window.auth.currentUser) return;

    const currentUserId = window.auth.currentUser.uid;
    const prevValue = activeFilters.person || 'all';
    const personIds = new Set();

    currentFriendIds.forEach(uid => {
        if (uid !== currentUserId) personIds.add(uid);
    });
    Object.values(allVisibleMarkers).forEach(m => {
        if (m && m.creator_id && m.creator_id !== currentUserId) {
            personIds.add(m.creator_id);
        }
    });

    const sortedUids = Array.from(personIds).sort((a, b) => {
        const nameA = (userProfileMap[a] && userProfileMap[a].displayName) || 'Utilisateur';
        const nameB = (userProfileMap[b] && userProfileMap[b].displayName) || 'Utilisateur';
        return nameA.localeCompare(nameB, 'fr', { sensitivity: 'base' });
    });

    let html = `<option value="all">👥 Tout le monde</option><option value="me">👤 Moi uniquement</option>`;
    sortedUids.forEach(uid => {
        const name = (userProfileMap[uid] && userProfileMap[uid].displayName) || 'Utilisateur';
        html += `<option value="${escapeHTML(uid)}">${escapeHTML(name)}</option>`;
    });
    select.innerHTML = html;

    if (Array.from(select.options).some(o => o.value === prevValue)) {
        select.value = prevValue;
    } else {
        select.value = 'all';
        activeFilters.person = 'all';
    }
}

function getFilteredMarkerEntries() {
    const currentUserId = window.auth && window.auth.currentUser ? window.auth.currentUser.uid : '';
    const searchLower = (activeFilters.search || '').trim().toLowerCase();
    const now = new Date();
    const currentYear = String(now.getFullYear());
    const lastYear = String(now.getFullYear() - 1);

    const cutoff30 = new Date(now);
    cutoff30.setDate(cutoff30.getDate() - 30);
    const cutoff30Str = cutoff30.toISOString().slice(0, 10);

    const cutoff6m = new Date(now);
    cutoff6m.setMonth(cutoff6m.getMonth() - 6);
    const cutoff6mStr = cutoff6m.toISOString().slice(0, 10);

    const entries = Object.entries(allVisibleMarkers).filter(([, data]) => {
        if (!data) return false;

        if (activeFilters.person === 'me') {
            if (data.creator_id !== currentUserId) return false;
        } else if (activeFilters.person !== 'all') {
            if (data.creator_id !== activeFilters.person) return false;
        }

        if (activeFilters.minRating > 0) {
            const noteNum = Number(data.note);
            if (!Number.isFinite(noteNum) || noteNum < activeFilters.minRating) return false;
        }

        if (activeFilters.position !== 'all') {
            if (!Array.isArray(data.positions) || !data.positions.includes(activeFilters.position)) return false;
        }

        if (activeFilters.period !== 'all') {
            const dateStr = data.date || '';
            if (!dateStr) return false;
            if (activeFilters.period === '30d' && dateStr < cutoff30Str) return false;
            if (activeFilters.period === '6m' && dateStr < cutoff6mStr) return false;
            if (activeFilters.period === 'year' && !dateStr.startsWith(currentYear)) return false;
            if (activeFilters.period === 'last-year' && !dateStr.startsWith(lastYear)) return false;
        }

        if (searchLower) {
            const creatorName = (userProfileMap[data.creator_id] && userProfileMap[data.creator_id].displayName) || '';
            const posNames = Array.isArray(data.positions)
                ? data.positions.map(pid => (POSITION_MAP[pid] ? `${POSITION_MAP[pid].short} ${POSITION_MAP[pid].title}` : pid)).join(' ')
                : '';
            const haystack = `${data.lieu || ''} ${data.commentaires || ''} ${creatorName} ${posNames}`.toLowerCase();
            if (!haystack.includes(searchLower)) return false;
        }

        return true;
    });

    entries.sort(([, a], [, b]) => {
        if (activeFilters.sort === 'rating-desc') {
            const na = Number.isFinite(Number(a.note)) ? Number(a.note) : -1;
            const nb = Number.isFinite(Number(b.note)) ? Number(b.note) : -1;
            if (nb !== na) return nb - na;
            return (b.date || '').localeCompare(a.date || '');
        }
        if (activeFilters.sort === 'place-asc') {
            return (a.lieu || '').localeCompare(b.lieu || '', 'fr', { sensitivity: 'base' });
        }
        return (b.date || '').localeCompare(a.date || '');
    });

    return entries;
}

function getActiveFilterCount() {
    let count = 0;
    if ((activeFilters.search || '').trim()) count++;
    if (activeFilters.person !== 'all') count++;
    if (activeFilters.minRating > 0) count++;
    if (activeFilters.position !== 'all') count++;
    if (activeFilters.period !== 'all') count++;
    return count;
}

function updateFilterIndicators(visibleCount) {
    const count = getActiveFilterCount();
    const badge = document.getElementById("filter-active-badge");
    const banner = document.getElementById("active-filter-banner");
    const bannerText = document.getElementById("active-filter-text");
    const isSignedIn = Boolean(window.auth && window.auth.currentUser);

    if (badge) {
        if (count > 0 && isSignedIn) {
            badge.innerText = count;
            badge.style.display = 'flex';
        } else {
            badge.style.display = 'none';
        }
    }

    if (banner && bannerText) {
        if (count > 0 && isSignedIn) {
            const parts = [];
            if (activeFilters.person === 'me') {
                parts.push('Moi');
            } else if (activeFilters.person !== 'all') {
                const name = (userProfileMap[activeFilters.person] && userProfileMap[activeFilters.person].displayName) || 'Ami';
                parts.push(name);
            }
            if (activeFilters.minRating > 0) parts.push(`≥ ${activeFilters.minRating}/10`);
            if (activeFilters.position !== 'all' && POSITION_MAP[activeFilters.position]) {
                parts.push(POSITION_MAP[activeFilters.position].short);
            }
            if (activeFilters.period !== 'all') {
                const pLabels = { '30d': '30j', '6m': '6 mois', 'year': 'Cette année', 'last-year': 'An dernier' };
                parts.push(pLabels[activeFilters.period] || activeFilters.period);
            }
            if ((activeFilters.search || '').trim()) parts.push(`"${activeFilters.search.trim()}"`);

            const suffix = `${visibleCount} spot${visibleCount > 1 ? 's' : ''}`;
            bannerText.textContent = `Filtres (${parts.join(' · ')}) — ${suffix}`;
            banner.style.display = 'flex';
        } else {
            banner.style.display = 'none';
        }
    }
}

function separateOverlappingPersonClusters() {
    const wrappers = Array.from(document.querySelectorAll('.person-cluster-wrapper'));
    wrappers.forEach(w => {
        w.style.setProperty('--dx', '0px');
        w.style.setProperty('--dy', '0px');
    });

    const containers = Array.from(document.querySelectorAll('.person-cluster-container'));
    if (containers.length < 2) return;

    const items = containers.map(el => {
        const rect = el.getBoundingClientRect();
        return {
            el,
            wrapper: el.querySelector('.person-cluster-wrapper'),
            cx: rect.left + rect.width / 2,
            cy: rect.top + rect.height / 2,
            visited: false
        };
    }).filter(item => item.wrapper && (item.cx !== 0 || item.cy !== 0));

    for (let i = 0; i < items.length; i++) {
        if (items[i].visited) continue;
        const group = [items[i]];
        items[i].visited = true;

        for (let j = i + 1; j < items.length; j++) {
            if (items[j].visited) continue;
            const dist = Math.hypot(items[j].cx - items[i].cx, items[j].cy - items[i].cy);
            if (dist < 30) {
                group.push(items[j]);
                items[j].visited = true;
            }
        }

        if (group.length === 2) {
            group[0].wrapper.style.setProperty('--dx', '-20px');
            group[1].wrapper.style.setProperty('--dx', '20px');
        } else if (group.length >= 3) {
            const radius = 24;
            group.forEach((item, idx) => {
                const angle = (2 * Math.PI * idx) / group.length - Math.PI / 2;
                item.wrapper.style.setProperty('--dx', `${Math.round(Math.cos(angle) * radius)}px`);
                item.wrapper.style.setProperty('--dy', `${Math.round(Math.sin(angle) * radius)}px`);
            });
        }
    }
}

function renderFilteredMarkers() {
    clearMapMarkers();

    const filteredEntries = getFilteredMarkerEntries();
    filteredEntries.forEach(([key, markerData]) => {
        const creatorProfile = userProfileMap[markerData.creator_id];
        if (!creatorProfile) return;

        const position = markerData.position;
        if (!position || position.length < 2) return;

        const creatorId = markerData.creator_id;
        if (!userClusterGroups[creatorId]) {
            userClusterGroups[creatorId] = createPersonClusterGroup(creatorId);
            userClusterGroups[creatorId].addTo(map);
        }

        const finalPopupContent = getPopupContent(markerData, creatorProfile, key, markerData.allComments || {});
        const markerIcon = createProfileIcon(creatorProfile);

        const marker = L.marker(position, { icon: markerIcon });
        marker.options.key = key;
        marker.bindPopup(finalPopupContent);

        userClusterGroups[creatorId].addLayer(marker);
        window.allLeafletMarkers[key] = marker;
        markerToClusterGroup[key] = userClusterGroups[creatorId];
    });

    updateFilterIndicators(filteredEntries.length);

    if (document.getElementById("explorer-popup") && document.getElementById("explorer-popup").classList.contains("active")) {
        renderSpotsList();
    }
    if (document.getElementById("stats-popup") && document.getElementById("stats-popup").classList.contains("active")) {
        renderMyStats();
        renderLeaderboard();
    }

    setTimeout(separateOverlappingPersonClusters, 180);
}

// =================================================
// == EXPLORER & LISTE FILTRABLE ==
// =================================================

function openExplorerPopup() {
    if (!window.auth || !window.auth.currentUser) return;
    document.getElementById("explorer-popup").classList.add("active");
    document.getElementById("overlay").classList.add("show");
    document.querySelector('#map').style.pointerEvents = 'none';
    renderSpotsList();
}

function closeExplorerPopup() {
    const popup = document.getElementById("explorer-popup");
    if (!popup || !popup.classList.contains("active")) return;
    popup.classList.remove("active");
    document.getElementById("overlay").classList.remove("show");
    document.querySelector('#map').style.pointerEvents = 'auto';
}

function applyMapFilters() {
    const searchEl = document.getElementById("filter-search");
    const personEl = document.getElementById("filter-person");
    const minRatingEl = document.getElementById("filter-min-rating");
    const posEl = document.getElementById("filter-position");
    const periodEl = document.getElementById("filter-period");
    const sortEl = document.getElementById("filter-sort");

    activeFilters.search = searchEl ? searchEl.value : '';
    activeFilters.person = personEl ? personEl.value : 'all';
    const rawRating = minRatingEl ? minRatingEl.value : 'all';
    activeFilters.minRating = rawRating === 'all' ? 0 : (Number(rawRating) || 0);
    activeFilters.position = posEl ? posEl.value : 'all';
    activeFilters.period = periodEl ? periodEl.value : 'all';
    activeFilters.sort = sortEl ? sortEl.value : 'date-desc';

    renderFilteredMarkers();
}

function resetMapFilters() {
    activeFilters = {
        search: '',
        person: 'all',
        minRating: 0,
        position: 'all',
        period: 'all',
        sort: 'date-desc'
    };

    const setVal = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.value = val;
    };
    setVal("filter-search", '');
    setVal("filter-person", 'all');
    setVal("filter-min-rating", 'all');
    setVal("filter-position", 'all');
    setVal("filter-period", 'all');
    setVal("filter-sort", 'date-desc');

    renderFilteredMarkers();
}

function renderSpotsList() {
    const listContainer = document.getElementById("explorer-spots-list");
    const countEl = document.getElementById("explorer-results-count");
    if (!listContainer) return;

    const entries = getFilteredMarkerEntries();
    if (countEl) {
        countEl.textContent = `${entries.length} spot${entries.length > 1 ? 's' : ''}`;
    }

    if (entries.length === 0) {
        listContainer.innerHTML = `<p class="empty-hint" style="text-align: center; padding: 24px 10px;">Aucun spot ne correspond à ces filtres.</p>`;
        return;
    }

    const noteEmojis = {
        "1": "🤮", "2": "🫥", "3": "🥱", "4": "🙃", "5": "😏",
        "6": "😋", "7": "🥴", "8": "😍", "9": "😈", "10": "🥵"
    };

    listContainer.innerHTML = entries.map(([key, data]) => {
        const profile = userProfileMap[data.creator_id] || {};
        const creatorName = profile.displayName || 'Utilisateur';
        const accentColor = getUserAccentColor(profile);
        const lieuText = (data.lieu || '').trim() || 'Lieu non précisé';
        const dateText = formatFrenchDate(data.date) || 'Date inconnue';
        const noteStr = String(data.note || 'none');
        const noteBadge = (noteStr !== 'none' && noteEmojis[noteStr])
            ? `${noteEmojis[noteStr]} ${escapeHTML(noteStr)}/10`
            : '—';

        const visibility = data.visibility || 'friends';
        let privacyTag = '';
        if (visibility === 'private') {
            privacyTag = '<span class="spot-item-badge privacy">🔒 Privé</span>';
        } else if (visibility === 'selected') {
            privacyTag = '<span class="spot-item-badge privacy">👥 Restreint</span>';
        }

        const posIds = Array.isArray(data.positions) ? data.positions : [];
        const posPreview = posIds.slice(0, 4).map(pid => {
            const p = POSITION_MAP[pid];
            return p ? `<img src="${escapeHTML(p.icon)}" alt="${escapeHTML(p.short)}" title="${escapeHTML(p.short)}" class="stat-pos-icon">` : '';
        }).join('');
        const extraPos = posIds.length > 4 ? `<span class="spot-item-extra">+${posIds.length - 4}</span>` : '';

        const lat = data.position && data.position[0];
        const lng = data.position && data.position[1];
        const safeKey = escapeHTML(key);
        const safeLieu = escapeHTML(lieuText);

        return `
            <button type="button" class="spot-list-item" data-lat="${escapeHTML(lat)}" data-lng="${escapeHTML(lng)}" data-key="${safeKey}" data-lieu="${safeLieu}" onclick="goToLocation(Number(this.dataset.lat), Number(this.dataset.lng), this.dataset.key, this.dataset.lieu)">
                <div class="spot-item-top">
                    <span class="spot-creator-pill">
                        <span class="spot-color-dot" style="background-color: ${accentColor};"></span>
                        ${escapeHTML(creatorName)}
                    </span>
                    <span class="spot-item-date">${dateText}</span>
                </div>
                <div class="spot-item-title">${safeLieu}</div>
                <div class="spot-item-meta">
                    <span class="spot-item-badge rating">${noteBadge}</span>
                    ${privacyTag}
                    <span class="spot-item-positions">${posPreview}${extraPos}</span>
                </div>
            </button>
        `;
    }).join('');
}

// =================================================
// == STATISTIQUES & CLASSEMENT AMICAL ==
// =================================================

function openStatsPopup() {
    if (!window.auth || !window.auth.currentUser) return;
    document.getElementById("stats-popup").classList.add("active");
    document.getElementById("overlay").classList.add("show");
    document.querySelector('#map').style.pointerEvents = 'none';
    renderMyStats();
    renderLeaderboard();
}

function closeStatsPopup() {
    const popup = document.getElementById("stats-popup");
    if (!popup || !popup.classList.contains("active")) return;
    popup.classList.remove("active");
    document.getElementById("overlay").classList.remove("show");
    document.querySelector('#map').style.pointerEvents = 'auto';
}

function switchStatsTab(tabName) {
    document.querySelectorAll('#stats-popup .stats-tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    const mePanel = document.getElementById("stats-tab-me");
    const lbPanel = document.getElementById("stats-tab-leaderboard");
    if (mePanel) mePanel.style.display = (tabName === 'me') ? 'block' : 'none';
    if (lbPanel) lbPanel.style.display = (tabName === 'leaderboard') ? 'block' : 'none';
}

function setLeaderboardSort(sortKey) {
    leaderboardSortBy = sortKey;
    document.querySelectorAll('#stats-tab-leaderboard .lb-sort-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.sort === sortKey);
    });
    renderLeaderboard();
}

function computeUserStats(uid, entries) {
    const userEntries = entries.filter(([, m]) => m && m.creator_id === uid);
    const totalSpots = userEntries.length;
    let ratingSum = 0;
    let ratedCount = 0;
    const distinctBasePositions = new Set();
    const posCounts = {};
    let bestSpot = null;
    let bestNote = -1;
    let latestSpot = null;
    let latestDate = '';

    userEntries.forEach(([key, m]) => {
        const noteNum = Number(m.note);
        if (Number.isFinite(noteNum) && noteNum > 0) {
            ratingSum += noteNum;
            ratedCount++;
            if (noteNum > bestNote || (noteNum === bestNote && (m.date || '') > ((bestSpot && bestSpot.data.date) || ''))) {
                bestNote = noteNum;
                bestSpot = { key, data: m };
            }
        }
        const dateStr = m.date || '';
        if (!latestSpot || dateStr > latestDate) {
            latestDate = dateStr;
            latestSpot = { key, data: m };
        }
        if (Array.isArray(m.positions)) {
            m.positions.forEach(pid => {
                const posInfo = POSITION_MAP[pid];
                if (posInfo) {
                    if (pid !== 'others') {
                        distinctBasePositions.add(posInfo.baseId || pid);
                    }
                    posCounts[pid] = (posCounts[pid] || 0) + 1;
                }
            });
        }
    });

    const avgRatingNum = ratedCount > 0 ? (ratingSum / ratedCount) : null;
    return {
        uid,
        totalSpots,
        ratedCount,
        avgRatingNum,
        avgRatingLabel: avgRatingNum !== null ? avgRatingNum.toFixed(1) : '—',
        distinctPositionsCount: distinctBasePositions.size,
        posCounts,
        bestSpot,
        latestSpot
    };
}

function renderMyStats() {
    const container = document.getElementById("stats-tab-me");
    if (!container || !window.auth || !window.auth.currentUser) return;

    const uid = window.auth.currentUser.uid;
    const entries = Object.entries(allVisibleMarkers);
    const stats = computeUserStats(uid, entries);

    const kpisHTML = `
        <div class="stats-kpi-grid">
            <div class="stat-card">
                <div class="stat-kpi-value">${stats.totalSpots}</div>
                <div class="stat-kpi-label">Mes spots</div>
            </div>
            <div class="stat-card">
                <div class="stat-kpi-value">${stats.avgRatingLabel}${stats.avgRatingNum !== null ? '/10' : ''}</div>
                <div class="stat-kpi-label">Note moyenne</div>
            </div>
            <div class="stat-card">
                <div class="stat-kpi-value">${stats.distinctPositionsCount}/${TOTAL_BASE_POSITIONS}</div>
                <div class="stat-kpi-label">Positions testées</div>
            </div>
            <div class="stat-card">
                <div class="stat-kpi-value">${currentFriendIds.size}</div>
                <div class="stat-kpi-label">Amis connectés</div>
            </div>
        </div>
    `;

    const topPositions = Object.entries(stats.posCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);

    let topPosHTML = `<p class="header_popup">Top positions</p>`;
    if (topPositions.length === 0) {
        topPosHTML += `<p class="empty-hint">Ajoute des spots avec des positions pour voir ton classement perso.</p>`;
    } else {
        const maxCount = topPositions[0][1];
        topPosHTML += `<div class="top-positions-list">` + topPositions.map(([pid, count]) => {
            const p = POSITION_MAP[pid];
            const pct = Math.round((count / maxCount) * 100);
            return `
                <div class="top-pos-row">
                    <img src="${escapeHTML(p.icon)}" alt="${escapeHTML(p.short)}" class="stat-pos-icon">
                    <div class="top-pos-info">
                        <div class="top-pos-label-row">
                            <span>${escapeHTML(p.short)}</span>
                            <span class="top-pos-count">${count}×</span>
                        </div>
                        <div class="top-pos-bar-track">
                            <div class="top-pos-bar" style="width: ${pct}%;"></div>
                        </div>
                    </div>
                </div>
            `;
        }).join('') + `</div>`;
    }

    const buildHighlightCard = (title, spotObj, badgeText) => {
        if (!spotObj) return '';
        const d = spotObj.data;
        const lat = d.position && d.position[0];
        const lng = d.position && d.position[1];
        const lieu = (d.lieu || '').trim() || 'Lieu non précisé';
        return `
            <button type="button" class="stat-highlight-card" data-lat="${escapeHTML(lat)}" data-lng="${escapeHTML(lng)}" data-key="${escapeHTML(spotObj.key)}" data-lieu="${escapeHTML(lieu)}" onclick="goToLocation(Number(this.dataset.lat), Number(this.dataset.lng), this.dataset.key, this.dataset.lieu)">
                <div class="stat-highlight-head">
                    <span>${title}</span>
                    <span class="spot-item-badge rating">${badgeText}</span>
                </div>
                <div class="stat-highlight-place">${escapeHTML(lieu)}</div>
                <div class="stat-highlight-date">${formatFrenchDate(d.date)}</div>
            </button>
        `;
    };

    const highlightsHTML = (stats.bestSpot || stats.latestSpot) ? `
        <p class="header_popup">Temps forts</p>
        <div class="stats-highlights">
            ${stats.bestSpot ? buildHighlightCard('🏆 Meilleur souvenir', stats.bestSpot, `${escapeHTML(stats.bestSpot.data.note)}/10`) : ''}
            ${stats.latestSpot ? buildHighlightCard('🕒 Dernier ajout', stats.latestSpot, formatFrenchDate(stats.latestSpot.data.date) || 'Récent') : ''}
        </div>
    ` : '';

    container.innerHTML = kpisHTML + topPosHTML + highlightsHTML;
}

function renderLeaderboard() {
    const container = document.getElementById("leaderboard-list");
    if (!container || !window.auth || !window.auth.currentUser) return;

    const currentUserId = window.auth.currentUser.uid;
    const entries = Object.entries(allVisibleMarkers);
    const participants = new Set([currentUserId, ...currentFriendIds]);
    entries.forEach(([, m]) => {
        if (m && m.creator_id) participants.add(m.creator_id);
    });

    const rows = Array.from(participants)
        .filter(uid => userProfileMap[uid] || uid === currentUserId)
        .map(uid => computeUserStats(uid, entries));

    rows.sort((a, b) => {
        if (leaderboardSortBy === 'avgRating') {
            const ra = a.avgRatingNum !== null ? a.avgRatingNum : -1;
            const rb = b.avgRatingNum !== null ? b.avgRatingNum : -1;
            if (rb !== ra) return rb - ra;
            return b.totalSpots - a.totalSpots;
        }
        if (leaderboardSortBy === 'positions') {
            if (b.distinctPositionsCount !== a.distinctPositionsCount) {
                return b.distinctPositionsCount - a.distinctPositionsCount;
            }
            return b.totalSpots - a.totalSpots;
        }
        if (b.totalSpots !== a.totalSpots) return b.totalSpots - a.totalSpots;
        return (b.avgRatingNum || -1) - (a.avgRatingNum || -1);
    });

    if (rows.length === 0) {
        container.innerHTML = `<p class="empty-hint" style="text-align: center; padding: 20px;">Aucune donnée disponible pour le classement.</p>`;
        return;
    }

    const medals = ['🥇', '🥈', '🥉'];
    container.innerHTML = rows.map((row, index) => {
        const profile = userProfileMap[row.uid] || {};
        const name = profile.displayName || (row.uid === currentUserId ? 'Moi' : 'Utilisateur');
        const isMe = (row.uid === currentUserId);
        const rankDisplay = index < 3 ? medals[index] : `#${index + 1}`;
        const accentColor = getUserAccentColor(profile);
        const colorKey = profile.chosen_color || 'google';

        let avatarHTML = `<span class="lb-color-chip" style="background-color: ${accentColor};"></span>`;
        if (colorKey === 'google') {
            const proxyUrl = profile.photoURL
                ? `https://images.weserv.nl/?url=${encodeURIComponent(profile.photoURL)}&w=64&h=64&t=circle`
                : './icons_map/default-avatar.png';
            avatarHTML = `<img src="${proxyUrl}" referrerpolicy="no-referrer" class="lb-avatar" onerror="this.src='./icons_map/default-avatar.png'">`;
        }

        return `
            <button type="button" class="leaderboard-row${isMe ? ' is-me' : ''}" data-uid="${escapeHTML(row.uid)}" onclick="filterMapByPerson(this.dataset.uid)" title="Voir les spots de ${escapeHTML(name)} sur la carte">
                <span class="lb-rank">${rankDisplay}</span>
                ${avatarHTML}
                <div class="lb-user-info">
                    <div class="lb-name">${escapeHTML(name)}${isMe ? ' <span class="lb-me-tag">(Moi)</span>' : ''}</div>
                    <div class="lb-metrics">
                        <span>${row.totalSpots} spot${row.totalSpots > 1 ? 's' : ''}</span>
                        <span>⭐ ${row.avgRatingLabel}${row.avgRatingNum !== null ? '/10' : ''}</span>
                        <span>🤸 ${row.distinctPositionsCount} pos.</span>
                    </div>
                </div>
            </button>
        `;
    }).join('');
}

function filterMapByPerson(uid) {
    if (!window.auth || !window.auth.currentUser) return;
    const currentUserId = window.auth.currentUser.uid;
    activeFilters.person = (uid === currentUserId) ? 'me' : uid;

    const personSelect = document.getElementById("filter-person");
    if (personSelect) {
        personSelect.value = activeFilters.person;
    }

    closeStatsPopup();
    renderFilteredMarkers();

    const visibleMarkers = Object.values(window.allLeafletMarkers);
    if (visibleMarkers.length > 0) {
        const bounds = L.latLngBounds(visibleMarkers.map(m => m.getLatLng()));
        if (bounds.isValid()) {
            map.fitBounds(bounds, { padding: [55, 55], maxZoom: 15 });
        }
    }
}