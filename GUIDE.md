# 📱 MigraineTracker — Guide complet

## Ce que vous avez reçu

Voici la liste de tous les fichiers de votre application :

```
migraine-app/
├── index.html          ← L'application complète
├── manifest.json       ← Rend l'app installable sur smartphone
├── sw.js               ← Permet l'utilisation hors ligne
├── css/
│   └── style.css       ← Le design de l'application
├── js/
│   ├── db.js           ← Sauvegarde des données
│   ├── app.js          ← Navigation principale
│   ├── page-crisis.js  ← Page "Nouvelle crise"
│   ├── page-history.js ← Page "Historique"
│   ├── page-charts.js  ← Page "Graphiques"
│   ├── page-analysis.js← Page "Analyse"
│   ├── page-prediction.js ← Page "Risque"
│   ├── page-settings.js← Page "Paramètres"
│   ├── garmin.js       ← Intégration Garmin
│   └── pdf-report.js   ← Rapport PDF
└── icons/
    ├── icon-192.png
    └── icon-512.png
```

---

## 🚀 Étape 1 — Héberger gratuitement sur GitHub Pages

**GitHub Pages est gratuit, permanent et très fiable.**

### Créer un compte GitHub (si vous n'en avez pas)
1. Allez sur **github.com**
2. Cliquez sur **"Sign up"**
3. Créez votre compte (email + mot de passe)

### Créer un dépôt (repository)
1. Connectez-vous à github.com
2. Cliquez sur le **"+"** en haut à droite → **"New repository"**
3. Nom du dépôt : `migraine-tracker` (exactement comme ça, en minuscules)
4. Cochez **"Public"**
5. Cliquez **"Create repository"**

### Uploader vos fichiers
1. Dans votre nouveau dépôt, cliquez **"uploading an existing file"**
2. Glissez-déposez **TOUS** les fichiers et dossiers de votre application
3. ⚠️ Important : respectez l'arborescence exacte des dossiers (`css/`, `js/`, `icons/`)
4. Cliquez **"Commit changes"**

### Activer GitHub Pages
1. Dans votre dépôt → **Settings** (onglet en haut)
2. Dans le menu gauche → **Pages**
3. Source : **"Deploy from a branch"**
4. Branch : **"main"** → dossier **"/ (root)"**
5. Cliquez **"Save"**
6. Attendez 2-3 minutes

Votre application sera disponible à l'adresse :
```
https://VOTRE-NOM.github.io/migraine-tracker/
```

---

## 📲 Étape 2 — Installer sur smartphone

### Sur iPhone / iPad (Safari)
1. Ouvrez Safari (pas Chrome !)
2. Allez sur votre URL github.io
3. Attendez que la page se charge complètement
4. Appuyez sur le bouton **Partager** (carré avec flèche vers le haut)
5. Faites défiler vers le bas → **"Sur l'écran d'accueil"**
6. Nommez-la "Migraine" → **Ajouter**
7. L'icône apparaît sur votre écran d'accueil ✓

### Sur Android (Chrome)
1. Ouvrez Chrome
2. Allez sur votre URL github.io
3. Chrome affiche automatiquement une bannière **"Ajouter à l'écran d'accueil"**
4. Si la bannière n'apparaît pas : menu ⋮ → **"Ajouter à l'écran d'accueil"**
5. Confirmez → L'icône apparaît sur votre écran ✓

**L'application fonctionne ensuite hors ligne, comme une vraie app native !**

---

## 💾 Vos données sont-elles sécurisées ?

**Oui.** Toutes vos données sont stockées **uniquement sur votre téléphone**, dans une base de données locale (IndexedDB). Elles ne sont jamais envoyées sur Internet.

⚠️ **Sauvegardez régulièrement** via Paramètres → "Exporter sauvegarde JSON". 
Si vous désinstallez l'application ou effacez les données du navigateur, les données seront perdues.

---

## 📖 Utilisation de l'application

### Enregistrer une crise (< 15 secondes)
1. Bouton **+** au centre de la barre de navigation
2. Remplissez les champs essentiels (date, intensité)
3. Les autres champs sont optionnels
4. Appuyez sur **"Enregistrer la crise"**

### Voir vos graphiques
→ Onglet **Graphiques** (icône barres)
- Swipez les onglets : Par mois / Intensité / Durée / Traitements
- Faites défiler pour voir le calendrier annuel et la heatmap

### Analyse intelligente
→ Onglet **Analyse** (icône loupe)
- L'application identifie automatiquement vos déclencheurs fréquents
- Plus vous avez de crises enregistrées, plus l'analyse est précise

### Risque du jour
→ Onglet **Risque** (icône onde)
- Score de 0 à 100 calculé à partir de vos données
- Consultez-le chaque matin

### Rapport pour votre neurologue
→ Onglet **Analyse** → bouton **"Générer rapport PDF"**
- Le PDF se télécharge automatiquement
- Contient résumé, graphiques, heatmap, analyse des déclencheurs

### Intégration Garmin
→ **Paramètres** → section "Intégration Garmin"
1. Sur votre montre Garmin : **Garmin Connect** → Profil → Paramètres → Exportation des données
2. Téléchargez le fichier JSON ou CSV
3. Dans l'application : **Importer fichier Garmin**
4. Vos données de sommeil améliorent la prédiction du risque

---

## 🎨 Personnaliser l'application

→ **Paramètres** (icône ⚙️ en haut à droite)

- **Mode clair/sombre** : toggle en haut
- **Couleur d'accent** : choisissez parmi 7 couleurs
- **Listes personnalisées** : ajoutez vos traitements spécifiques, symptômes, déclencheurs
- **Informations médicales** : votre nom et celui de votre médecin (pour les rapports)

---

## 🔮 Comment améliorer la prédiction dans le futur

### Court terme (sans code)
- **Enregistrez régulièrement** : plus vous avez de données, plus le modèle est précis
- **Soyez précis** sur les déclencheurs, le sommeil et le stress
- **Importez vos données Garmin** si vous avez une montre connectée

### Moyen terme (améliorations futures possibles)
Si vous trouvez un développeur ou apprenez les bases :

1. **Modèle de machine learning** : remplacer le score pondéré actuel par un modèle d'apprentissage (régression logistique ou arbre de décision entraîné sur vos données)

2. **Données météo** : ajouter l'API Open-Meteo (gratuite) pour intégrer pression atmosphérique et température

3. **Cycle menstruel** : ajouter un champ optionnel dans le formulaire

4. **Notifications push** : alerter si le score de risque dépasse 60% le matin

5. **Export vers Google Sheets** : synchronisation automatique via API Google

### Données à collecter dès maintenant pour améliorer la prédiction
- Notez systématiquement le **stress** et le **sommeil**
- Précisez les **déclencheurs** à chaque crise
- Importez vos données **Garmin** régulièrement
- Après 3 mois de données, la précision augmente significativement

---

## ❓ Problèmes courants

**L'app ne s'installe pas sur iPhone**
→ Utilisez absolument **Safari** (pas Chrome, pas Firefox)

**Les données ont disparu**
→ Vérifiez que vous n'avez pas effacé les données du navigateur. Récupérez votre dernière sauvegarde JSON.

**Les graphiques ne s'affichent pas**
→ Vérifiez votre connexion Internet pour le premier chargement (les librairies de graphiques doivent se télécharger une fois)

**Le PDF ne se génère pas**
→ Vérifiez que votre navigateur autorise les téléchargements

**Mettre à jour l'application**
→ Si vous modifiez des fichiers sur GitHub, rechargez l'app en maintenant appuyé sur le bouton de rechargement (vider le cache)

---

*MigraineTracker v1.2 — Application PWA — Données 100% locales — Gratuit pour toujours*
