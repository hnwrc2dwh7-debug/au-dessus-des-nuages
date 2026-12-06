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
- Imagerie satellite : Esri World Imagery, Maxar, Earthstar Geographics et contributeurs (attributions également visibles sur la carte).
- Modèle numérique de terrain : [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/), encodage Terrarium.
- Recherche de communes : [Base Adresse Nationale](https://adresse.data.gouv.fr/api-doc/adresse).
- Polices DM Sans et DM Serif Display : licences SIL Open Font License dans `vendor/`.

Les coordonnées des sommets principaux proviennent des articles géographiques francophones de Wikipédia ; pour le Mâconnais, les altitudes de la Roche de Solutré, de la Roche de Vergisson et du Mont de Pouilly sont indiquées par [Mâcon Sud Bourgogne Tourisme](https://www.macon-tourisme.com/nos-essentiels/grand-site-de-france-solutre-pouilly-vergisson/). Les mesures et sources peuvent varier ; l'altitude du mont Blanc change notamment avec la neige.
