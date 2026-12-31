# Importer un guide dans Scrybe

_English version: [README.en.md](README.en.md)._

Scrybe recommande sorts, runes, build et conseils d'après des **règles**. Un guide trouvé ailleurs (PDF, site, vidéo, notes) peut être transformé en règles, puis importé dans l'application.

Le plus simple est de passer par l'application : onglet Aide, « Convertir un guide avec une IA ». Un bouton copie tous les textes ci-dessous en une fois.

Le parcours :

1. **Convertir le guide hors de l'application**, avec l'IA de ton choix. Donne-lui :
   - le guide (texte, PDF, transcription…) ;
   - [`PROMPT.fr.md`](PROMPT.fr.md), le texte à lui donner tel quel ;
   - [`FORMAT.fr.md`](FORMAT.fr.md), la description du format ;
   - [`pack.schema.json`](pack.schema.json), le schéma qui permet de vérifier le fichier ;
   - [`exemple-guide.json`](exemple-guide.json), un petit exemple complet.
2. **Relire le fichier** obtenu, au moins les points marqués à vérifier (`review`).
3. **L'importer** : _Paramètres → Guides et packs → Importer_. L'application vérifie tout, te montre un bilan et un aperçu, et ne touche à rien avant ta confirmation. Une sauvegarde est faite juste avant.

Le même format sert à **partager tes règles** : _Paramètres → Guides et packs → Exporter mes règles_.

Un pack est un fichier de **données uniquement** : il ne contient pas de code et l'application ne suit aucun lien qu'il contiendrait.

Respecte le travail des auteurs : un guide converti reste leur contenu. Garde-le pour toi, ou demande-leur l'autorisation avant de le partager.
