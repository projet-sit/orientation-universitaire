import { useState, useMemo, useRef } from 'react';
import filieresData from './data/filieres.json';
import type { Filiere } from './utils/calcul';
import { 
  calculerMoyenne, 
  calculerMoyenneGeneraleBac,
  obtenirMatieresRequisesPourSerie 
} from './utils/calcul';

const SERIES_OPTIONS = [
  { id: 'A1', label: 'Série A1', desc: 'Lettres & Langues' },
  { id: 'A2', label: 'Série A2', desc: 'Lettres & Sciences Humaines' },
  { id: 'B', label: 'Série B', desc: 'Sciences Économiques & Sociales' },
  { id: 'C', label: 'Série C', desc: 'Mathématiques & Sciences Physiques' },
  { id: 'D', label: 'Série D', desc: 'Sciences de la Nature' }
];

const UNIVERSITIES_ORDER = [
  "Université d'Abomey-Calavi",
  "Université de Parakou",
  "Université Nationale des Sciences, Technologies, Ingénierie et Mathématiques",
  "Université Nationale d'Agriculture"
];

const UNIV_SHORT: Record<string, string> = {
  "Université d'Abomey-Calavi": "UAC",
  "Université de Parakou": "UP",
  "Université Nationale des Sciences, Technologies, Ingénierie et Mathématiques": "UNSTIM",
  "Université Nationale d'Agriculture": "UNA"
};

function App() {
  const [selectedSeries, setSelectedSeries] = useState<string>('');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [isCalculated, setIsCalculated] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [minAverageThreshold, setMinAverageThreshold] = useState<number>(0);

  const step2Ref = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const requiredSubjects = useMemo(() => {
    if (!selectedSeries) return [];
    return obtenirMatieresRequisesPourSerie(selectedSeries);
  }, [selectedSeries]);

  // Moyenne générale du Bac (pondérée par les coefficients officiels de la série, EPS incluse à coefficient 1)
  const generalBacStats = useMemo(() => {
    if (!isCalculated || !selectedSeries || requiredSubjects.length === 0) {
      return { moyenne: 0, totalPoints: 0, totalCoeffs: 0 };
    }
    const parsedNotes: Record<string, number> = {};
    requiredSubjects.forEach(subject => {
      parsedNotes[subject] = parseFloat(notes[subject] || '0');
    });
    return calculerMoyenneGeneraleBac(selectedSeries, parsedNotes);
  }, [isCalculated, selectedSeries, requiredSubjects, notes]);

  const generalBacAverage = generalBacStats.moyenne;

  const handleSeriesSelect = (seriesId: string) => {
    const initialNotes: Record<string, string> = {};
    obtenirMatieresRequisesPourSerie(seriesId).forEach(subject => {
      initialNotes[subject] = '';
    });
    setSelectedSeries(seriesId);
    setNotes(initialNotes);
    setIsCalculated(false);
    setTimeout(() => {
      step2Ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  const handleNoteChange = (subject: string, value: string) => {
    if (value === '') {
      setNotes(prev => ({ ...prev, [subject]: '' }));
      return;
    }
    const num = parseFloat(value);
    if (!isNaN(num) && num >= 0 && num <= 20) {
      setNotes(prev => ({ ...prev, [subject]: value }));
    }
  };

  const handleCalculate = (e: React.FormEvent) => {
    e.preventDefault();
    setIsCalculated(true);
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  const handleReset = () => {
    setSelectedSeries('');
    setNotes({});
    setIsCalculated(false);
    setSearchQuery('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Compute results — always weighted (modePondere = true)
  const groupedResults = useMemo(() => {
    if (!isCalculated || !selectedSeries) return [];

    const parsedNotes: Record<string, number> = {};
    requiredSubjects.forEach(subject => {
      parsedNotes[subject] = parseFloat(notes[subject] || '0');
    });

    const results = (filieresData as Filiere[]).map(filiere => {
      const average = calculerMoyenne(filiere, selectedSeries, parsedNotes, true);
      return { ...filiere, average };
    }).filter(f => f.average !== null && f.average >= minAverageThreshold) as Array<Filiere & { average: number }>;

    return UNIVERSITIES_ORDER.map(univName => {
      const univFilieres = results.filter(f => f.university === univName);
      
      const filteredFilieres = univFilieres.filter(f => {
        if (!searchQuery) return true;
        const q = searchQuery.toLowerCase();
        return f.nom.toLowerCase().includes(q) || f.etablissement.toLowerCase().includes(q);
      });

      const ecoles = filteredFilieres
        .filter(f => f.category === 'ecole')
        .sort((a, b) => b.average - a.average);

      const facultes = filteredFilieres
        .filter(f => f.category === 'faculte')
        .sort((a, b) => b.average - a.average);

      return {
        university: univName,
        ecoles,
        facultes,
        hasResults: ecoles.length > 0 || facultes.length > 0
      };
    });
  }, [isCalculated, selectedSeries, notes, requiredSubjects, searchQuery, minAverageThreshold]);

  // Meilleure moyenne toutes filières éligibles confondues (ne disparaît jamais)
  const maxAverage = useMemo(() => {
    if (!isCalculated || !selectedSeries) return 0;
    const parsedNotes: Record<string, number> = {};
    requiredSubjects.forEach(subject => {
      parsedNotes[subject] = parseFloat(notes[subject] || '0');
    });
    const allEligible = (filieresData as Filiere[])
      .map(filiere => calculerMoyenne(filiere, selectedSeries, parsedNotes, true))
      .filter((avg): avg is number => avg !== null);

    return allEligible.length > 0 ? Math.max(...allEligible) : 0;
  }, [isCalculated, selectedSeries, notes, requiredSubjects]);

  const totalResults = groupedResults.reduce((sum, g) => sum + g.ecoles.length + g.facultes.length, 0);

  const filledCount = requiredSubjects.filter(s => notes[s] && notes[s] !== '').length;
  const allFilled = filledCount === requiredSubjects.length && requiredSubjects.length > 0;

  return (
    <main className="light-theme bg-animated-gradient min-h-screen text-slate-700 antialiased relative flex flex-col">
      
      {/* Ambient light blobs */}
      <div className="fixed top-[-200px] left-[-100px] h-[600px] w-[600px] rounded-full bg-cyan-500/[0.07] blur-[150px] pointer-events-none" />
      <div className="fixed bottom-[-200px] right-[-100px] h-[700px] w-[700px] rounded-full bg-indigo-500/[0.06] blur-[180px] pointer-events-none" />
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[800px] w-[800px] rounded-full bg-purple-500/[0.03] blur-[200px] pointer-events-none" />

      {/* Header */}
      <header className="relative z-10 max-w-5xl mx-auto px-5 pt-10 pb-8">
        <div className="flex flex-col gap-6">
          <div className="space-y-3">
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-black tracking-tight text-white leading-[1.1]">
              Orientation
              <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-400 bg-clip-text text-transparent"> Universitaire</span>
            </h1>
            <p className="text-slate-400 text-sm md:text-base max-w-2xl leading-relaxed">
              Calculez votre moyenne d'éligibilité aux filières des universités publiques du Bénin — UAC, Parakou, UNSTIM et UNA.
            </p>
          </div>
        </div>
      </header>

      <section className="relative z-10 max-w-5xl mx-auto px-5 py-10 space-y-10 flex-1 w-full">
          <>
            {/* STEP 1 */}
            <div className="animate-fadeInUp space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-cyan-400 text-xs font-bold uppercase tracking-widest">Étape 1</span>
                  <h2 className="text-xl md:text-2xl font-bold text-white mt-1">Choisissez votre série</h2>
                </div>
                {selectedSeries && (
                  <button
                    onClick={handleReset}
                    className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-red-400 border border-slate-800 hover:border-red-500/30 rounded-lg transition-all duration-200"
                  >
                    Recommencer
                  </button>
                )}
              </div>
              
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                {SERIES_OPTIONS.map((series) => {
                  const isSelected = selectedSeries === series.id;
                  return (
                    <button
                      key={series.id}
                      onClick={() => handleSeriesSelect(series.id)}
                      className={`relative group rounded-2xl border p-4 text-left transition-all duration-300 glow-hover ${
                        isSelected 
                          ? 'border-cyan-500/60 bg-cyan-950/30 shadow-lg shadow-cyan-500/10 series-selected' 
                          : 'border-slate-800/60 glass-card hover:border-slate-700'
                      }`}
                    >
                      <div className="space-y-2">
                        <span className={`text-2xl font-black tracking-tight block ${isSelected ? 'text-cyan-400' : 'text-white'}`}>
                          {series.id}
                        </span>
                        <p className="text-slate-400 text-[11px] leading-snug">
                          {series.desc}
                        </p>
                      </div>
                      {isSelected && (
                        <div className="absolute bottom-0 left-3 right-3 h-0.5 bg-gradient-to-r from-cyan-500 to-indigo-500 rounded-full" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* STEP 2 */}
            {selectedSeries && (
              <div 
                ref={step2Ref}
                className="animate-fadeInUp-delay-1 space-y-5 scroll-mt-6"
              >
                <div>
                  <span className="text-cyan-400 text-xs font-bold uppercase tracking-widest">Étape 2</span>
                  <h2 className="text-xl md:text-2xl font-bold text-white mt-1">Vos notes du Baccalauréat</h2>
                  <p className="text-slate-500 text-xs mt-1">
                    {filledCount}/{requiredSubjects.length} matières renseignées
                  </p>
                </div>

                <form onSubmit={handleCalculate} className="glass-card rounded-2xl p-5 md:p-7 space-y-6">
                  {/* Progress bar */}
                  <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-cyan-500 to-indigo-500 rounded-full transition-all duration-500 ease-out"
                      style={{ width: `${requiredSubjects.length > 0 ? (filledCount / requiredSubjects.length) * 100 : 0}%` }}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {requiredSubjects.map((subject) => (
                      <div key={subject} className="group">
                        <label className="text-xs font-semibold text-slate-400 block mb-1.5 px-0.5 group-focus-within:text-cyan-400 transition-colors">
                          {subject}
                        </label>
                        <div className="relative">
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            max="20"
                            required
                            value={notes[subject] || ''}
                            onChange={(e) => handleNoteChange(subject, e.target.value)}
                            placeholder="12"
                            className="w-full bg-slate-950/60 border border-slate-800 focus:border-cyan-500/50 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-cyan-500/20 transition-all duration-200 font-medium"
                          />
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-slate-600 font-semibold group-focus-within:text-cyan-500/60 transition-colors">
                            / 20
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-4 justify-between pt-3">
                    <p className="text-slate-500 text-xs leading-relaxed max-w-md text-center sm:text-left">
                      Saisissez vos notes pour la série <strong className="text-slate-300">{selectedSeries}</strong> puis lancez le calcul. L'EPS est comptée dans la moyenne générale (coefficient 1) mais n'entre pas dans le calcul des filières.
                    </p>
                    <button
                      type="submit"
                      disabled={!allFilled}
                      className={`w-full sm:w-auto rounded-xl font-bold px-8 py-3 text-sm transition-all duration-300 ${
                        allFilled
                          ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/30 hover:scale-[1.02] active:scale-[0.98]'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      Calculer les moyennes
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* STEP 3 */}
            {isCalculated && selectedSeries && (
              <div 
                ref={resultsRef}
                className="animate-fadeInUp-delay-2 space-y-8 scroll-mt-6"
              >
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-2 border-b border-slate-800/40">
                  <div>
                    <span className="text-cyan-400 text-xs font-bold uppercase tracking-widest">Étape 3</span>
                    <h2 className="text-xl md:text-2xl font-extrabold text-white mt-1">Résultats d'orientation</h2>
                    <p className="text-slate-500 text-xs mt-1">
                      {totalResults} filière{totalResults > 1 ? 's' : ''} éligible{totalResults > 1 ? 's' : ''} {minAverageThreshold > 0 ? `(Moyenne ${minAverageThreshold.toFixed(2)})` : '(Toutes les filières)'}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
                    {/* Seuil de moyenne minimale (10 à 19) */}
                    <div className="flex items-center gap-1 bg-slate-950/40 border border-slate-800/80 rounded-xl p-1 shrink-0 overflow-x-auto max-w-full no-scrollbar">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-2 shrink-0">
                        Filtre :
                      </span>
                      {[
                        { label: 'Toutes', val: 0 },
                        ...Array.from({ length: 10 }, (_, i) => ({
                          label: `${10 + i}`,
                          val: 10 + i
                        }))
                      ].map((item) => (
                        <button
                          key={item.val}
                          onClick={() => setMinAverageThreshold(item.val)}
                          className={`px-2 py-1 text-xs font-bold rounded-lg transition-all shrink-0 ${
                            minAverageThreshold === item.val
                              ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>

                    <div className="relative w-full md:w-64">
                      <input
                        type="text"
                        placeholder="Rechercher une filière ou école..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-slate-950/40 border border-slate-800/80 focus:border-cyan-500/50 rounded-xl px-4 py-2.5 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-cyan-500/20 transition-all duration-200"
                      />
                      {searchQuery && (
                        <button 
                          onClick={() => setSearchQuery('')}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white text-xs font-semibold transition-colors"
                        >
                          Effacer
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Stats summary - Always visible when results calculated */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-fadeInUp">
                  {/* Card 1: Moyenne Générale Élève (Ex: 12,45) */}
                  <div className="glass-card rounded-2xl p-5 flex flex-col justify-between border-l-4 border-l-cyan-400 bg-gradient-to-br from-cyan-950/30 to-slate-950/60 shadow-md">
                    <span className="text-cyan-400 text-[10px] font-bold uppercase tracking-wider">Moyenne Générale du Bac</span>
                    <span className="text-3xl md:text-4xl font-black text-white mt-1 tabular-nums">
                      {generalBacAverage.toFixed(2).replace('.', ',')}
                      <span className="text-xs text-slate-400 font-semibold ml-1">/ 20</span>
                    </span>
                    <span className="text-[9px] text-slate-400 mt-1 font-medium">
                      Pondération officielle ({generalBacStats.totalPoints.toFixed(1)} pts / {generalBacStats.totalCoeffs} coeff)
                    </span>
                  </div>

                  {/* Card 2: Meilleure Moyenne Filière */}
                  <div className="glass-card rounded-2xl p-5 flex flex-col justify-between border-l-4 border-l-amber-400 bg-gradient-to-br from-amber-950/20 to-slate-950/60 shadow-md">
                    <span className="text-amber-400 text-[10px] font-bold uppercase tracking-wider">Meilleure Moyenne Filière</span>
                    <span className="text-3xl md:text-4xl font-black text-amber-300 mt-1 tabular-nums">
                      {maxAverage.toFixed(2).replace('.', ',')}
                      <span className="text-xs text-slate-400 font-semibold ml-1">/ 20</span>
                    </span>
                    <span className="text-[9px] text-slate-400 mt-1 font-medium">Score max avec coefficients</span>
                  </div>

                  {/* Card 3: Écoles */}
                  <div className="glass-card rounded-2xl p-5 flex flex-col justify-between border-l-4 border-l-indigo-500/60 shadow-md">
                    <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Écoles Éligibles</span>
                    <span className="text-3xl font-black text-indigo-400 mt-1">
                      {groupedResults.reduce((sum, g) => sum + g.ecoles.length, 0)}
                    </span>
                    <span className="text-[9px] text-slate-500 mt-1">Filières sélectives</span>
                  </div>

                  {/* Card 4: Facultés */}
                  <div className="glass-card rounded-2xl p-5 flex flex-col justify-between border-l-4 border-l-emerald-500/60 shadow-md">
                    <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Facultés Éligibles</span>
                    <span className="text-3xl font-black text-emerald-400 mt-1">
                      {groupedResults.reduce((sum, g) => sum + g.facultes.length, 0)}
                    </span>
                    <span className="text-[9px] text-slate-500 mt-1">Filières classiques</span>
                  </div>
                </div>

                {/* Results listing */}
                <div className="space-y-8">
                  {totalResults === 0 ? (
                    <div className="text-center py-16 glass-card rounded-2xl p-8 space-y-4 max-w-lg mx-auto border-l-4 border-l-amber-500/60 animate-fadeInUp">
                      <div className="h-10 w-10 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto text-lg font-black">
                        !
                      </div>
                      <h3 className="text-base font-bold text-white">Aucune filière admissible</h3>
                      <p className="text-slate-400 text-xs leading-relaxed max-w-sm mx-auto">
                        Aucune filière n'a été trouvée avec une moyenne d'admissibilité supérieure ou égale à <strong className="text-slate-200">{minAverageThreshold.toFixed(2)}</strong> pour vos notes saisies.
                      </p>
                      <button
                        onClick={handleReset}
                        className="mt-2 inline-flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 px-5 py-2 text-xs font-semibold text-white transition-colors"
                      >
                        Modifier mes notes
                      </button>
                    </div>
                  ) : (
                    groupedResults.map((group) => (
                      <div key={group.university} className="space-y-5 animate-fadeInUp">
                        {/* University header */}
                        <div className="glass-card rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 glow-hover border-l-2 border-l-cyan-500/40">
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-black text-cyan-400 bg-cyan-950/60 border border-cyan-800/30 px-2.5 py-1 rounded-lg shrink-0">
                              {UNIV_SHORT[group.university] || ''}
                            </span>
                            <h3 className="text-base md:text-lg font-bold text-white leading-tight">
                              {group.university}
                            </h3>
                          </div>
                          <span className="text-[11px] font-bold text-slate-400 shrink-0 bg-slate-950/40 border border-slate-800/60 px-3 py-1 rounded-full">
                            {group.ecoles.length + group.facultes.length} filière{group.ecoles.length + group.facultes.length !== 1 ? 's' : ''} admissible{group.ecoles.length + group.facultes.length !== 1 ? 's' : ''}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 gap-8 pl-0 sm:pl-3">
                          {!group.hasResults && (
                            <div className="rounded-2xl border border-slate-800/70 bg-slate-950/30 px-5 py-4">
                              <p className="text-xs text-slate-500 leading-relaxed">
                                Aucune filière admissible pour cette université avec les notes saisies.
                              </p>
                            </div>
                          )}

                          {/* Ecoles */}
                          {group.ecoles.length > 0 && (
                            <div className="space-y-3">
                              <h4 className="text-[11px] font-black uppercase tracking-widest text-indigo-400 px-0.5 flex items-center gap-1.5">
                                <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
                                Écoles ({group.ecoles.length})
                              </h4>
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {group.ecoles.map((filiere) => (
                                  <div
                                    key={filiere.id}
                                    className="result-card bg-gradient-to-br from-slate-900/60 to-slate-950/80 border border-slate-800/80 hover:border-indigo-500/30 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all duration-300 shadow-md hover:shadow-lg hover:shadow-indigo-500/5 group"
                                  >
                                    <div className="space-y-2">
                                      <div className="flex items-start justify-between gap-2">
                                        <span className="text-[9px] font-extrabold text-indigo-400 bg-indigo-950/40 border border-indigo-900/30 px-2 py-0.5 rounded uppercase tracking-wider block">
                                          {filiere.etablissement}
                                        </span>
                                      </div>
                                      <h5 className="text-xs md:text-sm font-bold text-white leading-snug group-hover:text-indigo-400 transition-colors">
                                        {filiere.nom}
                                      </h5>
                                    </div>
                                    
                                    <div>
                                      <div className="flex items-center justify-between pt-2 border-t border-slate-900">
                                        <span className="text-[10px] text-slate-500">Moyenne</span>
                                        <span className={`text-sm md:text-base font-black tabular-nums ${
                                          filiere.average >= 16 
                                            ? 'text-emerald-400' 
                                            : filiere.average >= 15
                                              ? 'text-green-400'
                                              : filiere.average >= 14
                                                ? 'text-cyan-400'
                                                : 'text-indigo-400'
                                        }`}>
                                          {filiere.average.toFixed(2).replace('.', ',')}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Facultés */}
                          {group.facultes.length > 0 && (
                            <div className="space-y-3">
                              <h4 className="text-[11px] font-black uppercase tracking-widest text-cyan-400 px-0.5 flex items-center gap-1.5">
                                <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
                                Facultés ({group.facultes.length})
                              </h4>
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {group.facultes.map((filiere) => (
                                  <div
                                    key={filiere.id}
                                    className="result-card bg-gradient-to-br from-slate-900/60 to-slate-950/80 border border-slate-800/80 hover:border-cyan-500/30 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all duration-300 shadow-md hover:shadow-lg hover:shadow-cyan-500/5 group"
                                  >
                                    <div className="space-y-2">
                                      <div className="flex items-start justify-between gap-2">
                                        <span className="text-[9px] font-extrabold text-cyan-400 bg-cyan-950/40 border border-cyan-900/30 px-2 py-0.5 rounded uppercase tracking-wider block">
                                          {filiere.etablissement}
                                        </span>
                                      </div>
                                      <h5 className="text-xs md:text-sm font-bold text-white leading-snug group-hover:text-cyan-400 transition-colors">
                                        {filiere.nom}
                                      </h5>
                                    </div>
                                    
                                    <div>
                                      <div className="flex items-center justify-between pt-2 border-t border-slate-900">
                                        <span className="text-[10px] text-slate-500">Moyenne</span>
                                        <span className={`text-sm md:text-base font-black tabular-nums ${
                                          filiere.average >= 16 
                                            ? 'text-emerald-400' 
                                            : filiere.average >= 15
                                              ? 'text-green-400'
                                              : filiere.average >= 14
                                                ? 'text-cyan-400'
                                                : 'text-indigo-400'
                                        }`}>
                                          {filiere.average.toFixed(2).replace('.', ',')}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </>

      </section>

      <footer className="relative z-10 border-t border-slate-800/30 mt-20 py-10 px-5 text-center">
        <div className="max-w-3xl mx-auto space-y-3">
          {isCalculated && selectedSeries && (
            <div className="rounded-2xl border border-slate-700 bg-black px-4 py-3 text-left shadow-sm">
              <p className="text-[12px] font-semibold leading-relaxed text-white">
                Ce simulateur donne une estimation indicative basée sur la formule officielle de classement. Il ne garantit pas l’obtention d’une bourse ou d’une place, et le classement final dépend du nombre total de candidats et de leurs moyennes respectives pour chaque filière.
              </p>
            </div>
          )}
          <p className="text-slate-600 text-[11px] leading-relaxed">
            Calculateur basé sur la formule officielle du Ministère de l'Enseignement Supérieur du Bénin pour les séries du Baccalauréat Général (A1, A2, B, C, D).
          </p>
          <p className="text-slate-700 text-[10px]">
            © {new Date().getFullYear()} — Ministère de l'Enseignement Supérieur et de la Recherche Scientifique (MESRS) du Bénin.
          </p>
        </div>
      </footer>
    </main>
  );
}

export default App;
