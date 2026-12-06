# Orientation Universitaire Bénin

Calculateur d'orientation universitaire pour le Bénin — permet aux futurs étudiants de simuler leur admission dans les filières des universités publiques béninoises (UAC, Université de Parakou, UNSTIM, Université Nationale d'Agriculture).

## 🎯 Fonctionnalités

- Sélection de la série du Baccalauréat (Séries **A1**, **A2**, **B**, **C**, **D**)
- Saisie des notes du Bac (7 matières selon la série)
- Calcul automatique de la **moyenne générale pondérée** selon la formule officielle du Ministère de l'Enseignement Supérieur du Bénin (coefficients par matière)
- Affichage des **filières éligibles**, groupées par université
- Filtre par **seuil de moyenne minimale** (10 à 19)
- Recherche de filière / établissement

## 🛠️ Stack technique

- **React 19** + **TypeScript**
- **Vite 8** (dev server + build)
- **Tailwind CSS v4**
- **OxLint** (linting)

## 📁 Structure du projet

```
src/
├── App.tsx                  # Interface principale (wizard : série → notes → résultats)
├── main.tsx                 # Point d'entrée
├── index.css                # Thème (Tailwind v4 + styles custom)
├── App.css                  # (non utilisé — styles custom sont dans index.css)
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

## ⚠️ Disclaimer

Cet outil donne une **estimation indicative** basée sur la formule officielle de classement. Il ne garantit pas une bourse ou une place, et le classement final dépend du nombre total de candidats.

## 👨‍💻 Auteur

Projet développé par [Ton Nom].
