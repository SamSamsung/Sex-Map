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
// =================================================
// On définit les "coins" du monde (compatible Mercator / MapLibre)
var coinSudOuest = L.latLng(-85, -180);
var coinNordEst = L.latLng(85, 180);
var limitesMonde = L.latLngBounds(coinSudOuest, coinNordEst);

var map = L.map('map', {
    worldCopyJump: true,
    maxBounds: limitesMonde,
    maxBoundsViscosity: 1.0,
    minZoom: 3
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
            attribution: OPENFREEMAP_ATTRIBUTION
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

    if (savedThemeName && baseMaps[savedThemeName]) {
        defaultLayer = baseMaps[savedThemeName];
    } else {
        defaultLayer = moderneClair;
    }

    // 4. Ajouter le thème par défaut
    defaultLayer.addTo(map);

    // On écoute l'événement 'baselayerchange' (quand l'utilisateur change de thème)
    map.on('baselayerchange', function(e) {
        localStorage.setItem('userMapTheme', e.name);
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
    let allowedIds = [currentUserId];
    
    // On réinitialise les données
    userProfileMap = {}; 
    let markerDataMap = {};

    // --- ÉTAPE 1: On lance DEUX requêtes en parallèle ---
    // 1. Récupérer les amis
    const friendsPromise = get(ref(db, `friendships/${currentUserId}`)).then((friendsSnapshot) => {
        if (friendsSnapshot.exists()) {
            const relations = friendsSnapshot.val();
            for (const friendId in relations) {
                if (relations[friendId] === "friends") {
                    allowedIds.push(friendId);
                }
            }
        }
        console.log("Amis autorisés:", allowedIds);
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
        map.eachLayer(layer => {
            if (layer instanceof L.Marker && layer !== tempMarker) map.removeLayer(layer);
        });
        window.allLeafletMarkers = {};

        if (!markersSnapshot.exists()) return [];
        
        // --- ÉTAPE 4: On filtre les marqueurs et on prépare les commentaires ---
        const markers = markersSnapshot.val();
        let commentPromises = []; 

        for (const key in markers) {
            if (Object.prototype.hasOwnProperty.call(markers, key)) {
                const markerData = markers[key];
                
                // Si vous êtes Admin OU si le créateur est dans vos amis
                if (isAdmin || allowedIds.includes(markerData.creator_id)) {
                    markerDataMap[key] = markerData;
                    
                    // On prépare la promesse de charger les commentaires
                    const commentsRef = ref(db, `comments/${key}`);
                    commentPromises.push(
                        get(commentsRef).then(commentSnapshot => {
                            return { markerKey: key, comments: commentSnapshot.val() || {} };
                        })
                    );
                }
            }
        }
        
        // On lance toutes les promesses de commentaires
        return Promise.all(commentPromises);

    }).then((commentResults) => {
        if (!Array.isArray(commentResults)) return;

        // --- ÉTAPE 5: On a les commentaires, on attache tout ---
        commentResults.forEach(result => {
            if (markerDataMap[result.markerKey]) {
                markerDataMap[result.markerKey].allComments = result.comments;
            }
        });

        // --- ÉTAPE 6: On affiche les marqueurs ---
        for (const key in markerDataMap) {
            const markerData = markerDataMap[key];
            const allComments = markerData.allComments || {};
            
            // On va chercher le profil "à jour" du créateur
            const creatorProfile = userProfileMap[markerData.creator_id];
            
            // Sécurité : si le créateur d'un marqueur a été supprimé
            if (!creatorProfile) {
                console.warn(`Marqueur ${key} ignoré car le créateur ${markerData.creator_id} n'existe pas dans /users/`);
                continue; 
            }
            
            // On génère le contenu HTML avec les données À JOUR
            const finalPopupContent = getPopupContent(markerData, creatorProfile, key, allComments);
            
            // On génère l'icône avec les données À JOUR
            const markerIcon = createProfileIcon(creatorProfile);
            
            const position = markerData.position;
            if (!position || position.length < 2) continue;

            const marker = L.marker(position, { icon: markerIcon }).addTo(map);
            marker.options.key = key;
            marker.bindPopup(finalPopupContent);

            window.allLeafletMarkers[key] = marker;
        }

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

    // --- 1. Cartes de conversion ---
    const listpopup_map = {
        "doggy-style": '<img src="icons_map/dog.png" alt="Levrette" title="La levrette" />',
        "lazy-doggy-style": '<img src="icons_map/anal.png" alt="Levrette allongée" title="Levrette allongée" />',
        "standing-doggy-style": '<img src="icons_map/doggy.png" alt="Levrette debout" title="Levrette debout" />',
        "missionary": '<img src="icons_map/sex-2.png" alt="Missionnaire" title="Missionnaire" />',
        "cowgirl": '<img src="icons_map/cowgirl.png" alt="Andromaque" title="L\'andromaque" />',
        "cunnilingus": '<img src="icons_map/licking.png" alt="Cunnilingus" title="Cunnilingus" />',
        "blowjob": '<img src="icons_map/oral-sex-2.png" alt="Fellation" title="Fellation" />',
        "lazy-blowjob": '<img src="icons_map/oral-sex.png" alt="Fellation allongée" title="Fellation allongée" />',
        "upstanding-citizen": '<img src="icons_map/front.png" alt="Debout" title="L\'Homme debout" />',
        "reversed-cowgirl": '<img src="icons_map/back.png" alt="Andromaque inversée" title="Andromaque inversée" />',
        "leapfrog": '<img src="icons_map/back (1).png" alt="Grenouille" title="La grenouille à la nage" />',
        "69": '<img src="icons_map/man.png" alt="69" title="Le 69" />',
        "lotus": '<img src="icons_map/sex.png" alt="Lotus" title="Le Lotus" />',
        "others": '<img src="icons_map/autre.png" alt="Autres" title="Autres..." />'
    };
    const note_map = {
        "1": "🤮", "2": "🫥", "3": "🥱", "4": "🙃", "5": "😏",
        "6": "😋", "7": "🥴", "8": "😍", "9": "😈", "10": "🥵", "none": "❌"
    };

    // --- 2. HTML des positions ---
    let popuptexte = '';
    if (markerData.positions && Array.isArray(markerData.positions)) {
        markerData.positions.forEach(pos_id => {
            if (listpopup_map[pos_id]) popuptexte += listpopup_map[pos_id];
        });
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

function saveMarker(position, date, lieu, positions, note_num, commentaires, creator) {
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
        creator_id: creator
    };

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
        
        remove(markerRef)
            .then(() => {
                console.log("Marqueur supprimé avec succès !");
                // Nettoyage des commentaires associés (sans bloquer si les règles RTDB le restreignent)
                remove(ref(db, `comments/${key}`)).catch((err) => {
                    console.warn("Impossible de supprimer les commentaires associés :", err);
                });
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
        document.getElementById("creator-name-display").innerText = creatorProfile.displayName || ""; 
        document.getElementById("date").value = markerData.date || new Date().toISOString().slice(0, 10);
        document.getElementById("lieu").value = markerData.lieu || "";
        document.getElementById("commentaires").value = markerData.commentaires || ""; 

        const positions = markerData.positions || [];
        document.querySelectorAll("#positions input[type=checkbox]").forEach(checkbox => {
            checkbox.checked = positions.includes(checkbox.id);
        });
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

    document.getElementById('date').value = new Date().toISOString().slice(0, 10);
    document.getElementById('lieu').value = "";
    document.getElementById('commentaires').value = "";
    document.querySelectorAll("#positions input[type=checkbox]").forEach(cb => {
        cb.checked = false;
    });
    const defaultRating = document.getElementById('rating-none');
    if (defaultRating) defaultRating.checked = true;
    updateSelectedRatingLabel();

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
}

map.on('click', onMapClick);



function pop_up_close() {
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
        creator_id: creator
    };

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
        savePromise = saveMarker(position, date, lieu, positions, note_num, commentaires, creator)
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

        document.getElementById('map').setAttribute('disabled', 'true');
        document.getElementById('logout-button').style.display = 'none';
        document.getElementById('friends-button').style.display = 'none';
        document.getElementById('profile-button').style.display = 'none';
        document.getElementById('news-button').style.display = 'none';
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
    // Désactiver la carte et cacher les boutons auth-only par défaut
    document.getElementById('map').setAttribute('disabled', 'true');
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

// 3. Action : Aller sur le lieu (Clic notif)
window.goToLocation = function(lat, lng, markerKey, lieuName) {
    closeNewsPopup();
    
    map.flyTo([lat, lng], 16, { duration: 1.5 });
    
    setTimeout(() => {
        const marker = window.allLeafletMarkers[markerKey];
        if (marker) {
            marker.openPopup();
        } else {
            console.warn("Marker non trouvé sur la carte (peut-être filtré ?)");
            L.popup()
                .setLatLng([lat, lng])
                .setContent(`<b>${escapeHTML(lieuName || 'Lieu')}</b><br>Ce marqueur n'est pas affiché actuellement.`)
                .openOn(map);
        }
    }, 1600);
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
    const currentUser = window.auth.currentUser;
    const friendsRef = ref(db, `friendships/${currentUser.uid}`);
    
    const snapshot = await get(friendsRef);
    if (!snapshot.exists()) return;
    
    const relations = snapshot.val();
    const myName = (userProfileMap[currentUser.uid] && userProfileMap[currentUser.uid].displayName) || currentUser.displayName || 'Un ami';
    const lieu = markerData.lieu || "un lieu mystère";

    const phrase = getRandomPhrase();
    for (const friendId in relations) {
        if (relations[friendId] === "friends") {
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