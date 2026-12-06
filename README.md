# Au-dessus des nuages

Site web français de consultation du relief 3D et de prévisions météorologiques heure par heure. Les prévisions sont issues de modèles et peuvent différer des conditions observées, surtout dans les vallées et en montagne.

**La hauteur du sommet du brouillard n'est pas disponible dans la source utilisée.** Le site ne dessine donc pas de nappe et ne classe pas les sommets comme étant au-dessus du brouillard. Une éclaircie possible est une prévision au lieu sélectionné, pas une garantie de soleil au sommet.

## Utilisation

Ouvrir depuis un serveur HTTP, par exemple `python3 -m http.server 3000`, puis visiter `http://localhost:3000`. C'est un site statique, sans construction ni clé API, compatible avec GitHub Pages.

- Chercher un lieu ou toucher la carte pour consulter sa prévision locale.
- Toucher le nom d'un sommet puis « Voir la météo ici » pour demander une prévision près de ce sommet. Le modèle utilise une maille géographique, qui peut ne pas représenter précisément son altitude ou sa météo.
- Faire glisser le curseur pour consulter les 24 prochaines heures ; l'heure est celle du lieu choisi. La nuit, le brouillard et les nuages en altitude sont traités séparément. Les données manquantes ne sont pas remplacées par une valeur inventée.
- Les favoris et réglages restent sur l'appareil. La carte et la météo nécessitent une connexion ; seule l'interface peut être conservée hors ligne.

## Sources et limites

- Prévisions météorologiques : [Open-Meteo.com](https://open-meteo.com/), issues de modèles dont Météo-France, sous [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Les modèles, la disponibilité et les limites peuvent varier. L'accès gratuit à l'API est réservé à un usage non commercial et soumis aux [conditions du fournisseur](https://open-meteo.com/en/terms) ; il n'y a pas de garantie de service ni de quota illimité.
- Moteur [MapLibre GL JS](https://maplibre.org/), licence dans `vendor/LICENSE-maplibre.txt`.
- Photographies aériennes : IGN BD ORTHO®, Géoplateforme.
- Modèle numérique de terrain : [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/), avec les attributions détaillées dans `credits.html`.
- Recherche de communes : Géoplateforme IGN et Base Adresse Nationale.
- Polices DM Sans et DM Serif Display : licences SIL Open Font License dans `vendor/`.

Les altitudes et positions des sommets sont indicatives ; l'altitude du mont Blanc varie notamment avec la neige. Le code original du projet n'est pas placé sous licence open source ; les composants et données tiers conservent leurs propres licences.
