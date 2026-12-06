# Au-dessus des nuages

Prototype web en français pour explorer le relief et visualiser le sommet **simulé** d'une couche de brouillard. Les scénarios de brouillard, d'ensoleillement et de nuit sont fictifs : ce n'est pas une prévision météo et cela ne doit pas servir à préparer une sortie.

## Utilisation

Ouvrir le site depuis un serveur HTTP, par exemple `python3 -m http.server 3000`, puis visiter `http://localhost:3000`. Le projet est un site statique, sans construction ni clé API, compatible avec GitHub Pages.

- Glisser la carte ; pincer pour zoomer ; utiliser deux doigts pour la rotation et l'inclinaison.
- Rechercher une commune française ou choisir un des lieux proposés.
- Déplacer le curseur pour modifier l'altitude simulée du **sommet** du brouillard. Les sommets de la sélection qui sont plus hauts sont nommés sur la carte.
- Le scénario indique séparément la nuit ou la présence possible de nuages au-dessus du brouillard. L'alternance jour/nuit est elle aussi fictive et ne dépend ni de la saison ni du lieu.

La nappe est une surface translucide uniforme et non une estimation de l'étendue géographique réelle du brouillard. La sélection des sommets et leurs altitudes sont indicatives, pas exhaustives ni destinées à la navigation. Les tuiles d'imagerie et de relief ainsi que la recherche de communes nécessitent une connexion Internet ; leur disponibilité dépend de services externes.

## Sources et licences

- Moteur [MapLibre GL JS](https://maplibre.org/), licence dans `vendor/LICENSE-maplibre.txt`.
- Photographies aériennes : IGN BD ORTHO®, Géoplateforme (attributions également visibles sur la carte).
- Modèle numérique de terrain : [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/), encodage Terrarium.
- Recherche de communes : [Géoplateforme IGN / Base Adresse Nationale](https://geoservices.ign.fr/services-geoplateforme/geocodage).
- Polices DM Sans et DM Serif Display : licences SIL Open Font License dans `vendor/`.

Les coordonnées des sommets principaux proviennent des articles géographiques francophones de Wikipédia ; pour le Mâconnais, les altitudes de la Roche de Solutré, de la Roche de Vergisson et du Mont de Pouilly sont indiquées par [Mâcon Sud Bourgogne Tourisme](https://www.macon-tourisme.com/nos-essentiels/grand-site-de-france-solutre-pouilly-vergisson/). Les mesures et sources peuvent varier ; l'altitude du mont Blanc change notamment avec la neige.

## Installation sur un téléphone

Le site comporte un manifeste d’application web et peut être ajouté à l’écran d’accueil sans magasin d’applications : sur iPhone, dans Safari, utiliser **Partager → Sur l’écran d’accueil → Ajouter** ; sur Android, utiliser l’option d’installation de Chrome. Il ne s’agit pas d’une application distribuée par l’App Store ou Google Play. Une URL HTTPS stable est nécessaire ; le lien d’aperçu cloud authentifié est temporaire et n’est pas une URL publique pérenne. Les favoris restent dans le stockage local du navigateur ; ils ne sont pas synchronisés. Une connexion reste nécessaire pour la carte et la recherche, même si l’interface peut s’ouvrir hors connexion après une première visite. Les tuiles des fournisseurs ne sont pas mises en cache hors ligne.

## Réglages et accès

La transparence du brouillard, l’affichage des sommets et les animations peuvent être ajustés dans Réglages. Ces préférences et les favoris sont conservés sur l’appareil, sans compte utilisateur. Le site ne propose ni paiement ni abonnement. La disponibilité des données et de l’hébergement dépend de services tiers. Le code original de ce projet n’est pas placé sous licence open source ; les composants et données tiers conservent leurs propres licences.
