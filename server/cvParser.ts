import * as fs from 'fs/promises';
import * as mammoth from 'mammoth';
import { createRequire } from 'module';
import { extractTechnologies, inferJobType, inferProfileType } from './constants/techKeywords';
import { mapYearsToExperienceLevel, type ExperienceLevel } from '@shared/schema';
import { ObjectStorageService } from './objectStorage';
import type { InsertCandidate } from '@shared/schema';

export interface CVParseResult {
  suggested: Partial<InsertCandidate>;
  cvFilePath: string;
  confidence: number;
  warnings: string[];
  detectedText?: string; // Pour debug
}

export interface CVParseInput {
  objectPath: string;
  filename?: string;
}

export interface FilenameParseResult {
  trigramme?: string;
  profileType?: string;
  experience?: string;
  isEtixwayFormat: boolean;
}

// Patterns regex pour l'extraction de données en français
const EMAIL_REGEX = /[\w\.-]+@[\w\.-]+\.\w+/g;
const PHONE_REGEX = /(?:(?:\+33|0)[1-9](?:[0-9]{8})|(?:\+33|0)[1-9](?:\s[0-9]{2}){4})/g;
const POSTAL_CODE_REGEX = /\b\d{5}\b/g;
const EXPERIENCE_PATTERNS = [
  /(\d+)\s*(?:ans?|années?)\s*(?:d'|d')?(?:expérience|exp)/gi,
  /(?:expérience|exp)\s*(?:de\s*)?(\d+)\s*(?:ans?|années?)/gi,
  /(\d+)\s*(?:ans?|années?)\s*(?:dans|en|sur)/gi,
];

// Mots-clés pour identifier les sections
const SECTION_KEYWORDS = {
  name: ['nom', 'prénom', 'name', 'candidate', 'candidat'],
  position: ['poste', 'fonction', 'titre', 'position', 'job', 'métier', 'profession'],
  experience: ['expérience', 'experience', 'professional', 'professionnel', 'carrière'],
  education: ['formation', 'education', 'diplôme', 'études', 'university', 'université'],
  skills: ['compétences', 'skills', 'technologies', 'technical', 'technique'],
  location: ['localisation', 'location', 'adresse', 'address', 'basé', 'résidence'],
  contact: ['contact', 'coordonnées', 'telephone', 'email', 'mail']
};

/**
 * Parse le nom de fichier pour extraire les informations selon le format 
 * CV_ETIXWAY_Trigramme_TypeProfil_Experience
 */
function parseFilename(filename?: string): FilenameParseResult {
  if (!filename) {
    return { isEtixwayFormat: false };
  }

  // Nettoyer le nom de fichier (enlever l'extension)
  const nameWithoutExt = filename.replace(/\.(pdf|docx)$/i, '');
  
  // Vérifier si c'est le format ETIXWAY
  if (!nameWithoutExt.startsWith('CV_ETIXWAY_')) {
    return { isEtixwayFormat: false };
  }

  // Séparer les parties : CV_ETIXWAY_Trigramme_TypeProfil_Experience
  const parts = nameWithoutExt.split('_');
  
  if (parts.length < 5) { // CV + ETIXWAY + Trigramme + au moins 1 partie pour profil + 1 pour experience
    return { isEtixwayFormat: false };
  }

  const trigramme = parts[2];
  
  // Les parties du type de profil peuvent contenir des tirets ou espaces
  // Trouver la dernière partie qui pourrait être l'expérience
  const experienceKeywords = ['Junior', 'Confirmé', 'Senior', 'Expert', 'Débutant', 'junior', 'confirmé', 'senior', 'expert', 'débutant'];
  
  let experienceIndex = -1;
  for (let i = parts.length - 1; i >= 3; i--) {
    if (experienceKeywords.some(keyword => parts[i].toLowerCase().includes(keyword.toLowerCase()))) {
      experienceIndex = i;
      break;
    }
  }
  
  let profileType: string;
  let experience: string;
  
  if (experienceIndex > 3) {
    // Les parties entre l'index 3 et experienceIndex-1 forment le type de profil
    profileType = parts.slice(3, experienceIndex).join(' ');
    experience = parts.slice(experienceIndex).join(' ');
  } else {
    // Prendre les 2 dernières parties comme experience, le reste comme profil
    profileType = parts.slice(3, -2).join(' ');
    experience = parts.slice(-2).join(' ');
  }

  // Nettoyer et formater
  profileType = profileType.replace(/[-_]/g, ' ').trim();
  experience = experience.replace(/[-_]/g, ' ').trim();
  
  // Mapper l'expérience vers les valeurs standardisées
  experience = mapExperienceFromFilename(experience);

  return {
    trigramme,
    profileType,
    experience,
    isEtixwayFormat: true
  };
}

/**
 * Mappe l'expérience du nom de fichier vers les niveaux standards
 */
function mapExperienceFromFilename(experienceText: string): string {
  const text = experienceText.toLowerCase();
  
  if (text.includes('junior') || text.includes('débutant')) {
    return 'Junior';
  } else if (text.includes('confirmé')) {
    return 'Confirmé';
  } else if (text.includes('senior')) {
    return 'Senior';  
  } else if (text.includes('expert')) {
    return 'Expert';
  }
  
  return experienceText; // Retourner tel quel si pas de correspondance
}

/**
 * Parse un fichier CV (PDF ou DOCX) et extrait les informations candidat
 */
export async function parseCV(input: CVParseInput): Promise<CVParseResult> {
  const warnings: string[] = [];
  let confidence = 0;
  let text = '';

  try {
    // 1. D'abord, essayer d'extraire les informations du nom de fichier
    const filenameData = parseFilename(input.filename);
    
    if (filenameData.isEtixwayFormat) {
      console.log('📋 Format ETIXWAY détecté:', {
        trigramme: filenameData.trigramme,
        profileType: filenameData.profileType,
        experience: filenameData.experience
      });
      confidence += 30; // Bonus de confiance pour format structuré
    }
    // Déterminer le type de fichier
    const isPDF = input.filename?.toLowerCase().endsWith('.pdf') || input.objectPath.toLowerCase().includes('.pdf');
    const isDocx = input.filename?.toLowerCase().endsWith('.docx') || input.objectPath.toLowerCase().includes('.docx');

    if (!isPDF && !isDocx) {
      warnings.push('Type de fichier non supporté. Utilisez PDF ou DOCX.');
      return {
        suggested: {},
        cvFilePath: input.objectPath,
        confidence: 0,
        warnings
      };
    }

    // Lire le fichier depuis le stockage objet
    const fileBuffer = await readFileFromObjectStorage(input.objectPath);
    
    // Extraire le texte selon le type de fichier
    if (isPDF) {
      console.log('🔍 Début parsing PDF, taille buffer:', fileBuffer.length);
      try {
        // Utiliser createRequire pour accéder à pdf-parse en mode ES6
        const require = createRequire(import.meta.url);
        const pdfParse = require('pdf-parse');
        console.log('✅ Require pdf-parse réussi');
        console.log('🔍 Type de fonction de parsing:', typeof pdfParse);
        
        const pdfData = await pdfParse(fileBuffer);
        text = pdfData.text;
        console.log('✅ Parsing PDF réussi, texte extrait:', text.slice(0, 100));
      } catch (pdfError) {
        console.error('❌ Erreur parsing PDF:', pdfError);
        const errorMessage = pdfError instanceof Error ? pdfError.message : 'Erreur inconnue';
        throw new Error(`Erreur PDF parsing: ${errorMessage}`);
      }
    } else if (isDocx) {
      const result = await mammoth.extractRawText({ buffer: fileBuffer });
      text = result.value;
      if (result.messages.length > 0) {
        warnings.push('Avertissements lors de l\'extraction DOCX');
      }
    }

    if (!text || text.trim().length < 50) {
      warnings.push('Contenu textuel insuffisant détecté. Le fichier pourrait être scanné ou corrompu.');
      return {
        suggested: {},
        cvFilePath: input.objectPath,
        confidence: 10,
        warnings
      };
    }

    // Extraire les champs du contenu du CV
    const extractedData = extractCandidateFields(text);
    
    // Fusionner avec les données du nom de fichier (priorité au filename)
    const finalData = mergeCandidateData(extractedData, filenameData);
    
    // Calculer la confiance globale
    confidence += calculateConfidence(finalData, text);
    
    // Bonus de confiance si les données du fichier correspondent au contenu
    if (filenameData.isEtixwayFormat) {
      confidence = Math.min(95, confidence); // Plafonner à 95% pour format ETIXWAY
    }

    return {
      suggested: {
        ...finalData,
        cvFilePath: input.objectPath
      },
      cvFilePath: input.objectPath,
      confidence,
      warnings,
      detectedText: text.substring(0, 500) + '...' // Aperçu pour debug
    };

  } catch (error) {
    warnings.push(`Erreur lors du parsing: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    return {
      suggested: { cvFilePath: input.objectPath },
      cvFilePath: input.objectPath,
      confidence: 0,
      warnings
    };
  }
}

/**
 * Extrait les champs candidat du texte CV
 */
function extractCandidateFields(text: string): Partial<InsertCandidate> {
  const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
  const fullText = text.toLowerCase();

  const result: Partial<InsertCandidate> = {};

  // 1. Extraction de l'email
  const emailMatch = text.match(EMAIL_REGEX);
  if (emailMatch && emailMatch[0]) {
    result.email = emailMatch[0].toLowerCase();
  }

  // 2. Extraction du nom (généralement dans les premières lignes)
  result.name = extractName(lines, result.email || undefined);

  // 3. Extraction du poste/position
  result.position = extractPosition(lines, fullText);

  // 4. Extraction de l'expérience et conversion en niveau
  const experienceYears = extractExperience(text);
  result.experience = mapYearsToExperienceLevel(experienceYears);

  // 5. Extraction de la localisation
  result.location = extractLocation(text, lines);

  // 6. Extraction des technologies
  const technologies: string[] = extractTechnologies(text);
  result.technologies = technologies;

  // 7. Inférence du type de poste
  if (technologies.length > 0) {
    result.jobType = inferJobType(technologies, result.position ?? '');
  } else {
    result.jobType = 'Autre';
  }

  // 8. Inférence du type de profil basé sur la position, l'expérience et les technologies
  result.profileType = inferProfileType(experienceYears, result.position ?? '', technologies);

  return result;
}

/**
 * Extrait le nom complet du candidat
 */
function extractName(lines: string[], email?: string): string {
  // Stratégie 1: Chercher dans les 5 premières lignes non-vides
  for (let i = 0; i < Math.min(5, lines.length); i++) {
    const line = lines[i];
    
    // Ignorer les lignes avec des mots-clés de CV
    if (line.toLowerCase().includes('curriculum') || 
        line.toLowerCase().includes('cv') ||
        line.toLowerCase().includes('résumé') ||
        line.toLowerCase().includes('@') ||
        line.length < 4) {
      continue;
    }

    // Vérifier si ça ressemble à un nom (2-4 mots, pas de chiffres)
    const words = line.split(/\s+/).filter(w => w.length > 1);
    if (words.length >= 2 && words.length <= 4 && 
        words.every(word => /^[a-zA-ZÀ-ÿ\-']+$/.test(word))) {
      return words.join(' ');
    }
  }

  // Stratégie 2: Utiliser le nom d'utilisateur de l'email
  if (email) {
    const username = email.split('@')[0];
    const nameParts = username.split(/[._-]+/);
    if (nameParts.length >= 2) {
      return nameParts.map(part => 
        part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()
      ).join(' ');
    }
  }

  return 'Autre';
}

/**
 * Extrait le poste/fonction du candidat
 */
function extractPosition(lines: string[], fullText: string): string {
  // Stratégie 1: Chercher après les mots-clés de poste
  const positionKeywords = ['poste', 'fonction', 'titre', 'position', 'job'];
  
  for (const keyword of positionKeywords) {
    const keywordIndex = fullText.indexOf(keyword);
    if (keywordIndex !== -1) {
      // Chercher la ligne qui contient ce mot-clé et la suivante
      const textAfterKeyword = fullText.substring(keywordIndex);
      const nextLines = textAfterKeyword.split('\n').slice(0, 3);
      
      for (const line of nextLines) {
        const cleanLine = line.trim().replace(/[:;,.-]/g, '').trim();
        if (cleanLine.length > 5 && cleanLine.length < 100 && !cleanLine.includes(keyword)) {
          return cleanLine;
        }
      }
    }
  }

  // Stratégie 2: Chercher dans les premières lignes après le nom
  for (let i = 1; i < Math.min(8, lines.length); i++) {
    const line = lines[i];
    
    // Ignorer les lignes avec email, téléphone, ou mots-clés CV
    if (line.includes('@') || 
        /\d{2,}/.test(line) ||
        line.toLowerCase().includes('cv') ||
        line.length < 5) {
      continue;
    }

    // Si la ligne ressemble à un poste (pas trop longue, pas de caractères spéciaux)
    if (line.length <= 80 && line.length >= 5) {
      const words = line.split(/\s+/);
      if (words.length <= 8 && words.length >= 2) {
        return line;
      }
    }
  }

  return 'Poste non détecté';
}

/**
 * Extrait le nombre d'années d'expérience
 */
function extractExperience(text: string): number {
  let maxExperience = 0;

  // Chercher avec les patterns regex
  for (const pattern of EXPERIENCE_PATTERNS) {
    const matches = Array.from(text.matchAll(pattern));
    for (const match of matches) {
      const years = parseInt(match[1]);
      if (!isNaN(years) && years > 0 && years <= 50) {
        maxExperience = Math.max(maxExperience, years);
      }
    }
  }

  // Si pas trouvé, essayer d'inférer à partir des dates d'emploi
  if (maxExperience === 0) {
    maxExperience = inferExperienceFromDates(text);
  }

  return maxExperience;
}

/**
 * Infère l'expérience à partir des dates mentionnées
 */
function inferExperienceFromDates(text: string): number {
  const currentYear = new Date().getFullYear();
  const yearMatches = text.match(/\b(19|20)\d{2}\b/g);
  
  if (!yearMatches) return 0;

  const years = yearMatches
    .map(y => parseInt(y))
    .filter(y => y >= 1980 && y <= currentYear)
    .sort((a, b) => a - b);

  if (years.length >= 2) {
    const earliestYear = years[0];
    const latestYear = Math.max(...years.slice(-3)); // Prendre parmi les 3 plus récents
    return Math.min(currentYear - earliestYear, 50); // Limiter à 50 ans max
  }

  // Si on trouve qu'une seule année, supposer qu'elle est récente
  if (years.length === 1 && years[0] >= currentYear - 15) {
    return currentYear - years[0];
  }

  return 0;
}

/**
 * Extrait la localisation/ville
 */
function extractLocation(text: string, lines: string[]): string {
  // Stratégie 1: Chercher les codes postaux français + ville
  const postalMatches = text.match(POSTAL_CODE_REGEX);
  if (postalMatches) {
    for (const postal of postalMatches) {
      // Chercher le contexte autour du code postal
      const postalIndex = text.indexOf(postal);
      const context = text.substring(Math.max(0, postalIndex - 50), postalIndex + 100);
      
      // Extraire la ville qui suit le code postal
      const afterPostal = context.substring(context.indexOf(postal) + 5).trim();
      const cityMatch = afterPostal.match(/^([A-ZÀ-Ÿ][a-zA-ZÀ-ÿ\s\-']{2,30})/);
      if (cityMatch) {
        return `${postal} ${cityMatch[1].trim()}`;
      }
    }
  }

  // Stratégie 2: Chercher les grandes villes françaises
  const frenchCities = [
    'Paris', 'Lyon', 'Marseille', 'Toulouse', 'Nice', 'Nantes', 'Strasbourg',
    'Montpellier', 'Bordeaux', 'Lille', 'Rennes', 'Reims', 'Saint-Étienne',
    'Toulon', 'Le Havre', 'Grenoble', 'Dijon', 'Angers', 'Nîmes', 'Villeurbanne'
  ];

  for (const city of frenchCities) {
    const cityRegex = new RegExp(`\\b${city}\\b`, 'i');
    if (cityRegex.test(text)) {
      return city;
    }
  }

  // Stratégie 3: Chercher "Remote" ou télétravail
  if (/\b(remote|télétravail|distanciel|home\s*office)\b/i.test(text)) {
    return 'Remote';
  }

  // Stratégie 4: Chercher dans les lignes avec mots-clés de localisation
  const locationKeywords = ['adresse', 'localisation', 'résidence', 'basé', 'location'];
  for (const line of lines) {
    const lowerLine = line.toLowerCase();
    if (locationKeywords.some(keyword => lowerLine.includes(keyword))) {
      // Extraire la partie après le mot-clé
      const words = line.split(/\s+/);
      const relevantWords = words.filter(word => 
        word.length > 2 && 
        /^[a-zA-ZÀ-ÿ0-9\-']+$/.test(word) &&
        !locationKeywords.includes(word.toLowerCase())
      );
      if (relevantWords.length > 0) {
        return relevantWords.slice(0, 3).join(' ');
      }
    }
  }

  return 'Localisation non détectée';
}

/**
 * Fusionne les données extraites du contenu avec celles du nom de fichier
 * Priorité au nom de fichier pour profileType et experience si format ETIXWAY
 */
function mergeCandidateData(
  contentData: Partial<InsertCandidate>, 
  filenameData: FilenameParseResult
): Partial<InsertCandidate> {
  const result = { ...contentData };
  
  if (filenameData.isEtixwayFormat) {
    // Utiliser le profileType du nom de fichier
    if (filenameData.profileType) {
      result.profileType = filenameData.profileType;
    }
    
    // Mapper l'expérience du nom de fichier vers ExperienceLevel
    if (filenameData.experience) {
      const experienceMapping: Record<string, ExperienceLevel> = {
        'Junior': 'Junior',
        'Confirmé': 'Confirmé',
        'Senior': 'Senior',
        'Expert': 'Expert',
        'Débutant': 'Junior' // Mapping débutant -> junior
      };
      
      result.experience = experienceMapping[filenameData.experience] || 'Junior';
    }
    
    // Inférer jobType basé sur profileType si disponible
    if (filenameData.profileType) {
      const techArray: string[] = Array.isArray(result.technologies) ? result.technologies as string[] : [];
      result.jobType = inferJobType(techArray, filenameData.profileType);
    }
  }
  
  return result;
}

/**
 * Calcule un score de confiance basé sur les données extraites
 */
function calculateConfidence(data: Partial<InsertCandidate>, text: string): number {
  let score = 0;
  let maxScore = 0;

  // Email (20 points)
  maxScore += 20;
  if (data.email && data.email.includes('@') && !data.email.includes('non détecté')) {
    score += 20;
  }

  // Nom (15 points)
  maxScore += 15;
  if (data.name && !data.name.includes('non détecté') && data.name.split(' ').length >= 2) {
    score += 15;
  } else if (data.name && !data.name.includes('non détecté')) {
    score += 8;
  }

  // Position (15 points)
  maxScore += 15;
  if (data.position && !data.position.includes('non détecté') && data.position.length > 5) {
    score += 15;
  }

  // Expérience (10 points)
  maxScore += 10;
  if (data.experience && typeof data.experience === 'string' && data.experience !== 'Débutant') {
    score += 10;
  }

  // Technologies (15 points)
  maxScore += 15;
  if (data.technologies && data.technologies.length > 0) {
    score += Math.min(15, data.technologies.length * 3);
  }

  // Localisation (10 points)
  maxScore += 10;
  if (data.location && !data.location.includes('non détectée')) {
    score += 10;
  }

  // Qualité du texte (15 points)
  maxScore += 15;
  if (text.length > 500) score += 5;
  if (text.length > 1500) score += 5;
  if (text.includes('expérience') || text.includes('compétences')) score += 5;

  return Math.round((score / maxScore) * 100);
}

/**
 * Lit un fichier depuis le stockage objet
 */
async function readFileFromObjectStorage(objectPath: string): Promise<Buffer> {
  try {
    const objectStorage = new ObjectStorageService();
    
    // Normaliser le chemin d'objet pour s'assurer qu'il commence par /objects/
    const normalizedPath = objectStorage.normalizeObjectEntityPath(objectPath);
    
    // Obtenir le fichier objet
    const objectFile = await objectStorage.getObjectEntityFile(normalizedPath);
    
    // Lire le contenu du fichier dans un Buffer
    return new Promise<Buffer>((resolve, reject) => {
      const chunks: Buffer[] = [];
      const stream = objectFile.createReadStream();
      
      stream.on('data', (chunk: Buffer) => {
        chunks.push(chunk);
      });
      
      stream.on('end', () => {
        resolve(Buffer.concat(chunks));
      });
      
      stream.on('error', (error) => {
        reject(new Error(`Erreur lors de la lecture du fichier: ${error.message}`));
      });
    });
  } catch (error) {
    throw new Error(`Impossible de lire le fichier depuis le stockage objet: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
  }
}