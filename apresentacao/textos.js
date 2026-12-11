/* Traduções da apresentação. O português fica no próprio HTML (funciona sem JavaScript);
   aqui estão o inglês e o espanhol, pela mesma chave do atributo data-i18n. */
(() => {
  "use strict";
  window.MalDataGenTextos = {
    "titulo-doc": {
      en: "MalDataGen: synthetic data against Android malware (presentation)",
      es: "MalDataGen: datos sintéticos contra el malware Android (presentación)",
    },
    descricao: {
      en: "Presentation of Angelo Nogueira's master's research: problem, challenges, state of the art, MalDataGen, contributions and results.",
      es: "Presentación de la maestría de Angelo Nogueira: problema, desafíos, estado del arte, MalDataGen, contribuciones y resultados.",
    },
    idioma: { en: "Language", es: "Idioma" },
    nav: { en: "Slide navigation", es: "Navegación de diapositivas" },
    anterior: { en: "Previous slide", es: "Diapositiva anterior" },
    proximo: { en: "Next slide", es: "Diapositiva siguiente" },
    tela: { en: "Full screen (F)", es: "Pantalla completa (F)" },

    "s1-rot": { en: "Master's thesis", es: "Tesis de maestría" },
    "s1-titulo": { en: "Synthetic data against Android malware", es: "Datos sintéticos contra el malware Android" },
    "s1-sub": { en: "From the first cGAN to MalDataGen", es: "De la primera cGAN a MalDataGen" },
    "s1-inst": {
      en: "Master's in Software Engineering, UNIPAMPA, 2024 to 2026",
      es: "Maestría en Ingeniería de Software, UNIPAMPA, 2024 a 2026",
    },

    "s2-rot": { en: "Problem", es: "Problema" },
    "s2-titulo": {
      en: "A detector is only as good as the data that trains it",
      es: "Un detector es tan bueno como los datos que lo entrenan",
    },
    "s2-a": { en: "Scarcity", es: "Escasez" },
    "s2-a2": { en: "labeling requires expert analysis", es: "etiquetar exige análisis especializado" },
    "s2-b": { en: "Imbalance", es: "Desbalance" },
    "s2-b2": { en: "from 10.5% to 53% malware", es: "del 10,5% al 53% de malware" },
    "s2-c": { en: "Sharing", es: "Intercambio" },
    "s2-c2": { en: "legal and privacy barriers", es: "barreras legales y de privacidad" },
    "s2-d": { en: "Aging", es: "Envejecimiento" },
    "s2-d2": { en: "malware evolves and the dataset ages", es: "el malware evoluciona y el dataset envejece" },

    "s3-rot": { en: "Challenges", es: "Desafíos" },
    "s3-titulo": { en: "Malware data is not images", es: "Los datos de malware no son imágenes" },
    "s3-a": { en: "Tabular, binary and sparse", es: "Tabulares, binarios y dispersos" },
    "s3-b": {
      en: "Image and text augmentation does not transfer",
      es: "El aumento de datos de imagen y texto no se transfiere",
    },
    "s3-c": { en: "Every dataset required hyperparameter tuning", es: "Cada dataset exigía ajustar hiperparámetros" },
    "s3-d": { en: "Unstable, conflicting fidelity metrics", es: "Métricas de fidelidad inestables y contradictorias" },

    "s4-rot": { en: "State of the art", es: "Estado del arte" },
    "s4-titulo": { en: "What already existed", es: "Lo que ya existía" },
    "s4-a2": {
      en: "the group's cGAN for dataset augmentation (SBSeg 2023)",
      es: "cGAN del grupo para aumentar datasets (SBSeg 2023)",
    },
    "s4-b2": { en: "Gaussian Copula, CTGAN and TVAE", es: "Gaussian Copula, CTGAN y TVAE" },
    "s4-c": { en: "Fidelity", es: "Fidelidad" },
    "s4-c2": { en: "measured by distance and cosine similarity", es: "medida por distancia y similitud del coseno" },
    "s4-d": { en: "Gap:", es: "Brecha:" },
    "s4-d2": {
      en: "comparing generator families under the same protocol",
      es: "comparar familias de generadores bajo el mismo protocolo",
    },

    "s5-rot": { en: "Proposed solution", es: "Solución propuesta" },
    "s5-sub": {
      en: "An open, modular framework to generate and evaluate synthetic tabular data",
      es: "Framework abierto y modular para generar y evaluar datos tabulares sintéticos",
    },
    "s5-a": {
      en: "6 generators: cGAN, WGAN-GP, autoencoder, VAE, VQ-VAE and latent diffusion",
      es: "6 generadores: cGAN, WGAN-GP, autoencoder, VAE, VQ-VAE y difusión latente",
    },
    "s5-b": { en: "SDV baselines through the same interface", es: "Baselines de SDV con la misma interfaz" },
    "s5-c": { en: "TR–TS and TS–TR evaluation with 7 classifiers", es: "Evaluación TR–TS y TS–TR con 7 clasificadores" },

    "s6-rot": { en: "Contributions", es: "Contribuciones" },
    "s6-titulo": { en: "From artifact to method", es: "Del artefacto al método" },
    "s6-a2": {
      en: "cGAN with fidelity and utility evaluation (JBCS 2026)",
      es: "cGAN con evaluación de fidelidad y utilidad (JBCS 2026)",
    },
    "s6-b2": { en: "best tool at SBSeg 2025", es: "mejor herramienta en el SBSeg 2025" },
    "s6-c": { en: "Super-metric", es: "Supermétrica" },
    "s6-c2": {
      en: "standard deviation of 0.026 versus 0.083 for cosine",
      es: "desviación estándar de 0,026 frente a 0,083 del coseno",
    },
    "s6-d2": {
      en: "up to 44% less hyperparameter search time",
      es: "hasta un 44% menos de tiempo de búsqueda de hiperparámetros",
    },
    "s6-e2": {
      en: "76 participants, 84.6% task completion, NPS of about 81",
      es: "76 participantes, 84,6% de tareas completadas, NPS cercano a 81",
    },

    "s7-rot": { en: "Comparative study (manuscript in preparation)", es: "Estudio comparativo (manuscrito en preparación)" },
    "s7-titulo": { en: "Three questions per fold", es: "Tres preguntas por fold" },
    "s7-a": { en: "TS–TR, utility", es: "TS–TR, utilidad" },
    "s7-a2": {
      en: "can synthetic data replace real data in training?",
      es: "¿el sintético sustituye al real en el entrenamiento?",
    },
    "s7-b": { en: "TR–TS, plausibility", es: "TR–TS, plausibilidad" },
    "s7-b2": {
      en: "does a detector trained on real data get the samples right?",
      es: "¿un detector entrenado con datos reales acierta las muestras?",
    },
    "s7-c": { en: "TR–TR, reference", es: "TR–TR, referencia" },
    "s7-c2": {
      en: "how much is lost by swapping real for synthetic?",
      es: "¿cuánto se pierde al cambiar lo real por lo sintético?",
    },
    "s7-d": {
      en: "8 datasets, 141 to 6,002 binary features, 5 folds, 7 classifiers",
      es: "8 datasets, de 141 a 6.002 features binarias, 5 folds, 7 clasificadores",
    },

    "s8-rot": { en: "Results", es: "Resultados" },
    "s8-num": { en: "93–96%", es: "93–96%" },
    "s8-titulo": { en: "of the real-data reference", es: "de la referencia real" },
    "s8-a": {
      en: "VAE, WGAN-GP and TVAE tie at the top, with no significant difference",
      es: "VAE, WGAN-GP y TVAE empatan en la cima, sin diferencia significativa",
    },
    "s8-b": {
      en: "With feature selection, WGAN-GP leads in 7 of 8 datasets",
      es: "Con selección de características, WGAN-GP lidera en 7 de 8 datasets",
    },
    "s8-leg-sdv": { en: "SDV, default settings", es: "SDV, configuración predeterminada" },
    "s8-leg-ref": { en: "Real-data reference (TR–TR)", es: "Referencia real (TR–TR)" },
    "s8-fonte": {
      en: "Mean F1 (%) of Random Forest in TS–TR, 8 full datasets",
      es: "F1 medio (%) del Random Forest en TS–TR, 8 datasets completos",
    },
    "s8-aria": { en: "F1 by generator", es: "F1 por generador" },

    "s9-rot": { en: "Key finding", es: "Hallazgo central" },
    "s9-titulo": {
      en: "Average distance rewards the generator that forgets the rare",
      es: "La distancia media premia a quien olvida lo raro",
    },
    "s9-a": {
      en: "The closest generator was the most useful in only 3 of 8 full datasets",
      es: "El generador más cercano fue el más útil en solo 3 de 8 datasets completos",
    },
    "s9-b": {
      en: "MMD got it right in 7 of 8 full and 8 of 8 reduced",
      es: "La MMD acertó en 7 de 8 completos y 8 de 8 reducidos",
    },
    "s9-c": { en: "Fidelity filters, utility decides.", es: "La fidelidad descarta, la utilidad decide." },

    "s10-rot": { en: "Output", es: "Producción" },
    "s10-titulo": { en: "Three years of open work", es: "Tres años de trabajo abierto" },
    "s10-a": { en: "publications", es: "publicaciones" },
    "s10-b": { en: "public repositories", es: "repositorios públicos" },
    "s10-c": { en: "commits by Angelo", es: "commits de Angelo" },
    "s10-d": { en: "awards and honors", es: "premios y distinciones" },
    "s10-e": {
      en: "Best tool at SBSeg 2025 and best paper at WRSeg 2024",
      es: "Mejor herramienta en el SBSeg 2025 y mejor artículo en el WRSeg 2024",
    },

    "s11-rot": { en: "Closing", es: "Cierre" },
    "s11-titulo": { en: "Thank you", es: "Gracias" },
    "s11-site": { en: "Website", es: "Sitio" },
    "s11-artigo": { en: "Paper", es: "Artículo" },
  };
})();
