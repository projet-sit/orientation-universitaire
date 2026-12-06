# Orientation Universitaire Bénin

Calculateur d'orientation universitaire pour le Bénin — permet aux futurs bacheliers de simuler leur admission dans les filières des universités publiques béninoises (UAC, Université de Parakou, UNSTIM, Université Nationale d'Agriculture).

**🔗 Démo en ligne :** https://orientation-universitaire.vercel.app

## 🎯 Fonctionnalités

- Sélection de la série du Baccalauréat général (**A1**, **A2**, **B**, **C**, **D**)
- Saisie des notes du Bac (7 matières selon la série + **EPS**)
- Calcul automatique de la **moyenne générale pondérée** selon les coefficients officiels par matière
- L'**EPS** est comptée dans la moyenne générale (coefficient 1) mais reste exclue des matières de sélection des filières
- Affichage des **filières éligibles**, groupées par université (écoles et facultés)
- Filtre par **seuil de moyenne minimale** (10 à 19) et recherche par filière / établissement
- Guide « Comment ça marche », fiches des 4 universités et FAQ intégrés
- Interface **responsive** et accessible (navigation clavier, `prefers-reduced-motion`)

## 🛠️ Stack technique

- **React 19** + **TypeScript**
- **Vite 8** (dev server + build)
- **Tailwind CSS v4**
- **OxLint** (linting)
- Polices **Sora** (titres) et **Manrope** (texte)

## 📁 Structure du projet

```
src/
├── App.tsx                  # Interface principale (wizard : série → notes → résultats)
├── main.tsx                 # Point d'entrée
├── index.css                # Thème (Tailwind v4 + styles custom)
├── data/
│   ├── filieres.json        # Liste des filières éligibles par université
│   └── coefficients.json    # Coefficients officiels par série / matière
└── utils/
    └── calcul.ts            # Logique métier (moyennes, pondération, mapping matières)
```

## 🚀 Lancement en local

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # build de production
npm run preview  # prévisualisation du build
```

## ☁️ Déploiement

Le site est déployé sur **Vercel** :

```bash
npx vercel deploy --prod
```

## ⚠️ Disclaimer

Cet outil donne une **estimation indicative** basée sur la formule officielle de classement. Il ne garantit pas une bourse ou une place, et le classement final dépend du nombre total de candidats et de leurs moyennes pour chaque filière.

## 👨‍💻 Auteur

Projet développé par **Ulrich IDOHOU**.
