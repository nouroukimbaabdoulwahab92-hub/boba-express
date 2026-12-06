# Boba Express | site vitrine avec atelier de composition

Site statique (HTML, CSS, JS, sans dépendance) pour Boba Express, bubble tea à Niamey.

## Ce que fait le site

- **Accueil** : accroche et accès direct à l'atelier.
- **L'atelier** : le client choisit un parfum, puis compose son boba en 8 étapes :
  parfum, gobelet (M ou L), perles, coulis sur les parois, glaçons, versage (bouton à maintenir,
  avec une ligne à viser), topping (chantilly, perles en plus), fermeture et secouage.
  Le gobelet se remplit en direct à chaque étape. À la fin : récapitulatif, prix, et commande
  par WhatsApp ou par appel vers la boutique choisie (message déjà rédigé).
- **La carte** : les 43 recettes et les prix, toujours visibles. Toucher un parfum ouvre l'atelier avec ce parfum.
- **Boba Plus**, **l'équipe** (photos) et **les six adresses**.

## Modifier les contenus

- Parfums, gammes, prix, couleurs : directement dans la section `#carte` de `index.html`
  (attributs `data-m`, `data-l`, `data-couleur`). L'atelier lit la carte, il n'y a rien d'autre à changer.
- Boutiques pour la commande, perles, coulis, glaçons, toppings : en tête de `js/main.js`.
- Après chaque modification, changer le numéro `?v=` des liens CSS et JS dans `index.html`.

## Photos

`img/` contient les recadrages en WebP. Les captures d'origine sont dans `_photos-originales/`
(à ne pas mettre en ligne).

## À faire confirmer par Boba Express

- Les quatre numéros servent-ils aussi pour WhatsApp ?
- Numéros de Niamey 2000 et de Koubia (pour l'instant : lien vers Instagram).
- Lien de la page Facebook officielle (pas encore dans le pied de page).
- Horaires d'ouverture (non affichés).
- Prix et existence des perles de fruits (fraise, mangue, passion) et du coulis au choix.
