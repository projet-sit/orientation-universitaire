import coefficientsData from '../data/coefficients.json';
import filieresData from '../data/filieres.json';

export interface Filiere {
  id: string;
  university: string;
  category: 'ecole' | 'faculte';
  etablissement: string;
  nom: string;
  series: string[];
  matieres: string[];
  customCoefficients?: {
    [series: string]: {
      [subject: string]: number;
    };
  };
}

// Table de correspondance pour faire le pont entre les libellés génériques des filières
// et les libellés plus techniques de la table des coefficients officielle.
// Facilement modifiable ici sans toucher au reste de la logique.
export const MATIERE_MAPPING: Record<string, Record<string, string>> = {
  "Maths": {
    "G2": "Maths_Appliquees_Stats",
    "DT/BTP": "Maths_Appliquees_RDM",
    "DT/FM_CEMS": "Maths_PCT_Appliquees",
    "DEAT/Agroequipement": "Maths_PCT_Appliquees",
    "default": "Maths"
  },
  "PCT": {
    "DT/FM_CEMS": "Maths_PCT_Appliquees",
    "DEAT/Agroequipement": "Maths_PCT_Appliquees",
    "default": "PCT"
  },
  "SPCT": {
    "DT/FM_CEMS": "Maths_PCT_Appliquees",
    "DEAT/Agroequipement": "Maths_PCT_Appliquees",
    "default": "PCT"
  },
  "SVT/PCT": {
    "default": "SVT"
  },
  "Français": {
    "DT/BTP": "Français_Anglais",
    "DT/FM_CEMS": "Français_Legislation",
    "DEAT/Agroequipement": "Français_Economie_Rurale",
    "default": "Français"
  },
  "Anglais": {
    "DT/BTP": "Français_Anglais",
    "default": "Anglais"
  },
  "RDM": {
    "DT/BTP": "Maths_Appliquees_RDM",
    "default": "RDM"
  },
  "Economie": {
    "G1": "Economie_Droit",
    "G3": "Economie_Droit",
    "default": "Economie"
  },
  "Droit": {
    "G1": "Economie_Droit",
    "G3": "Economie_Droit",
    "default": "Droit"
  },
  "Secretariat": {
    "G1": "Secretariat_Bureautique",
    "default": "Secretariat_Bureautique"
  },
  "Comptabilité": {
    "G2": "Comptabilite_Etude_Cas",
    "default": "Comptabilite_Etude_Cas"
  },
  "Etude de cas": {
    "G2": "Comptabilite_Etude_Cas",
    "default": "Comptabilite_Etude_Cas"
  },
  "Techn Compta": {
    "G2": "Comptabilite_Etude_Cas",
    "default": "Comptabilite_Etude_Cas"
  },
  "Etude de cas/Maths": {
    "G2": "Comptabilite_Etude_Cas",
    "default": "Comptabilite_Etude_Cas"
  },
  "Economie/Techn Compta": {
    "G2": "Comptabilite_Etude_Cas",
    "default": "Economie"
  },
  "Construction mécanique": {
    "default": "Construction_Mecanique"
  },
  "Construction_Mecanique": {
    "default": "Construction_Mecanique"
  },
  "Electrotech": {
    "default": "Electrotechnique"
  },
  "Electrotechnique": {
    "default": "Electrotechnique"
  },
  "Hist-Géo": {
    "default": "Hist-Géo"
  },
  "Philo": {
    "default": "Philo"
  },
  "SVT": {
    "default": "SVT"
  }
};

/**
 * Résout le coefficient d'une matière donnée pour une série spécifique.
 * Si le coefficient n'est pas trouvé dans la table de coefficients.json, 
 * un coefficient de secours égal à 1 est retourné (cas de repli).
 */
export function resoudreCoefficient(matiere: string, serie: string): number {
  const normMatiere = matiere.trim();
  const normSerie = serie.trim().replace('/', '_'); // exemple: DT/BTP -> DT_BTP
  
  // 1. Recherche du bloc de la série dans coefficients.json
  const coeffData = coefficientsData as Record<string, Record<string, number>>;
  let seriesBlock = coeffData[normSerie];
  
  if (!seriesBlock) {
    // Si pas trouvé directement, on cherche une clé groupée comme "A1/A2"
    for (const key of Object.keys(coeffData)) {
      const parts = key.split('/');
      if (parts.includes(serie) || parts.includes(normSerie)) {
        seriesBlock = coeffData[key];
        break;
      }
    }
  }

  // REPLI 1 : Si la série n'existe pas du tout dans la table de coefficients
  if (!seriesBlock) {
    /* 
      [CAS DE REPLI] La série choisie "${serie}" n'est pas définie dans la table des coefficients. 
      Nous appliquons un coefficient de secours de 1 par défaut.
    */
    return 1;
  }

  // 2. Résolution du nom de la matière avec la table de correspondance
  let searchKey = normMatiere;
  const mappings = MATIERE_MAPPING[normMatiere];
  if (mappings) {
    if (mappings[serie]) {
      searchKey = mappings[serie];
    } else if (mappings[normSerie]) {
      searchKey = mappings[normSerie];
    } else if (mappings["default"]) {
      searchKey = mappings["default"];
    }
  }

  // 3. Récupération du coefficient dans la série
  let coefficient = seriesBlock[searchKey];

  if (coefficient === undefined) {
    // Essai d'une recherche insensible à la casse
    const matchKey = Object.keys(seriesBlock).find(
      (k) => k.toLowerCase() === searchKey.toLowerCase()
    );
    if (matchKey) {
      coefficient = seriesBlock[matchKey];
    }
  }

  // REPLI 2 : Si la matière n'existe pas pour cette série
  if (coefficient === undefined) {
    return 1;
  }

  return coefficient;
}

/**
 * Calcule la moyenne générale officielle du Bac pour une série donnée.
 * Suivant les étapes spécifiées :
 * 1. Note * Coefficient pour chaque matière de la série
 * 2. Somme des résultats = Total des points
 * 3. Somme des coefficients (hors EPS) = Total des coefficients
 * 4. Moyenne générale = Total des points / Total des coefficients
 */
export function calculerMoyenneGeneraleBac(
  serie: string,
  notes: Record<string, number>
): { moyenne: number; totalPoints: number; totalCoeffs: number } {
  const matieres = obtenirMatieresRequisesPourSerie(serie);
  let totalPoints = 0;
  let totalCoeffs = 0;

  for (const matiere of matieres) {
    // L'EPS est saisie mais n'entre pas dans la moyenne de classement officielle
    if (matiere === 'EPS') continue;
    const note = notes[matiere] !== undefined ? notes[matiere] : 0;
    const coeff = resoudreCoefficient(matiere, serie);
    totalPoints += note * coeff;
    totalCoeffs += coeff;
  }

  const moyenne = totalCoeffs > 0 ? Number((totalPoints / totalCoeffs).toFixed(2)) : 0;
  return { moyenne, totalPoints, totalCoeffs };
}

/**
 * Calcule la moyenne d'un candidat pour une filière donnée.
 * @param filiere La filière pour laquelle calculer le score
 * @param serie La série du Bac choisie par l'utilisateur
 * @param notes Un objet contenant les notes saisies par l'utilisateur (matiere -> note)
 * @param modePondere Si vrai, utilise les coefficients. Si faux, applique coefficient 1 partout (moyenne simple).
 */
export function calculerMoyenne(
  filiere: Filiere,
  serie: string,
  notes: Record<string, number>,
  modePondere: boolean = true
): number | null {
  // Vérifie si la série est éligible pour cette filière
  const eligible = filiere.series.some((s) => {
    if (s === serie) return true;
    if (s === 'F' && serie.startsWith('F')) return true;
    if (s === 'DT' && serie.startsWith('DT')) return true;
    if (s === 'DEAT' && serie.startsWith('DEAT')) return true;
    if (s === 'A' && serie.startsWith('A')) return true;
    return false;
  });

  if (!eligible) return null;

  let totalPoints = 0;
  let totalCoeffs = 0;

  for (const matiere of filiere.matieres) {
    let note = 0;
    if (['A1', 'A2', 'B', 'C', 'D'].includes(serie)) {
      note = obtenirNotePourMatiere(matiere, serie, notes);
    } else {
      note = notes[matiere] !== undefined ? notes[matiere] : 0;
    }
    
    let coeff = 1;

    // Gestion des coefficients spéciaux (ex: Médecine Générale à la FSS de l'UAC)
    if (filiere.customCoefficients && filiere.customCoefficients[serie]) {
      const custom = filiere.customCoefficients[serie][matiere];
      if (custom !== undefined) {
        coeff = custom;
      } else {
        coeff = modePondere ? resoudreCoefficient(matiere, serie) : 1;
      }
    } else {
      coeff = modePondere ? resoudreCoefficient(matiere, serie) : 1;
    }

    totalPoints += note * coeff;
    totalCoeffs += coeff;
  }

  if (totalCoeffs === 0) return 0;
  return Number((totalPoints / totalCoeffs).toFixed(3));
}

/**
 * Récupère la note saisie par l'utilisateur pour une matière requise par une filière,
 * en gérant la correspondance avec les libellés de matières officiels de chaque série.
 */
export function obtenirNotePourMatiere(
  matiere: string,
  serie: string,
  notes: Record<string, number>
): number {
  const normMatiere = matiere.trim();

  const getNote = (keys: string[]): number => {
    for (const key of keys) {
      if (notes[key] !== undefined) {
        return notes[key];
      }
    }
    return 0;
  };

  switch (normMatiere) {
    case 'Français':
      return getNote(['Français']);
    case 'Anglais':
      return getNote(['Anglais']);
    case 'Philo':
      return getNote(['Philosophie']);
    case 'Hist-Géo':
      return getNote(['Histoire-Géographie']);
    case 'SVT':
      return getNote(['SVT', 'Sciences de la Vie et de la Terre (SVT)']);
    case 'PCT':
    case 'SVT/PCT':
      return getNote(['Sciences Physiques']);
    case 'Maths':
    case 'Maths Appliquées':
    case 'Etude de cas/Maths':
      if (serie === 'B') {
        return getNote(['Mathématiques appliquées']);
      }
      return getNote(['Mathématiques']);
    case 'Espagnol':
    case 'Allemand':
      if (serie === 'A1') {
        return getNote(['Espagnol/Allemand']);
      }
      if (serie === 'A2') {
        return getNote(['Langue vivante II']);
      }
      return getNote(['Anglais']); // Repli
    case 'Economie':
    case 'Economie/Techn Compta':
      if (serie === 'B') {
        return getNote(['Sciences Économiques et Sociales (SES)']);
      }
      return 0;
    case 'Culture générale':
      const fr = getNote(['Français']);
      const philo = getNote(['Philosophie']);
      return (fr + philo) / 2;
    // Replis pour les matières techniques (pour les séries générales C, D, B)
    case 'RDM':
    case 'Electrotechnique':
    case 'Technologie Automobile':
    case 'Tech Froid':
    case 'Tech BR':
    case 'EST':
    case 'Construction_Mecanique':
      return getNote(['Sciences Physiques', 'Mathématiques']);
    case 'Secretariat_Bureautique':
      return getNote(['Français', 'Anglais']);
    case 'Educ santé':
    case 'Agriculture spéciale':
      return getNote(['SVT', 'Sciences de la Vie et de la Terre (SVT)']);
    default:
      if (notes[normMatiere] !== undefined) {
        return notes[normMatiere];
      }
      return 0;
  }
}

/**
 * Extrait toutes les matières requises uniques pour une série donnée
 * parmi toutes les filières compatibles.
 */
export function obtenirMatieresRequisesPourSerie(serie: string): string[] {
  switch (serie) {
    case 'A1':
      return [
        "Français",
        "Anglais",
        "Espagnol/Allemand",
        "Philosophie",
        "Histoire-Géographie",
        "Mathématiques",
        "Sciences de la Vie et de la Terre (SVT)",
        "EPS"
      ];
    case 'A2':
      return [
        "Français",
        "Anglais",
        "Langue vivante II",
        "Philosophie",
        "Histoire-Géographie",
        "Mathématiques",
        "SVT",
        "EPS"
      ];
    case 'B':
      return [
        "Français",
        "Anglais",
        "Mathématiques appliquées",
        "Sciences Économiques et Sociales (SES)",
        "Histoire-Géographie",
        "Philosophie",
        "SVT",
        "EPS"
      ];
    case 'C':
      return [
        "Mathématiques",
        "Sciences Physiques",
        "SVT",
        "Français",
        "Anglais",
        "Histoire-Géographie",
        "Philosophie",
        "EPS"
      ];
    case 'D':
      return [
        "SVT",
        "Sciences Physiques",
        "Mathématiques",
        "Français",
        "Anglais",
        "Histoire-Géographie",
        "Philosophie",
        "EPS"
      ];
    default:
      const matieresUniques = new Set<string>();
      (filieresData as Filiere[]).forEach((filiere) => {
        const eligible = filiere.series.some((s) => {
          if (s === serie) return true;
          if (s === 'F' && serie.startsWith('F')) return true;
          if (s === 'DT' && serie.startsWith('DT')) return true;
          if (s === 'DEAT' && serie.startsWith('DEAT')) return true;
          if (s === 'A' && serie.startsWith('A')) return true;
          return false;
        });

        if (eligible) {
          filiere.matieres.forEach((m) => matieresUniques.add(m));
        }
      });
      return Array.from(matieresUniques);
  }
}
