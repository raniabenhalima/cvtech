// Dictionnaire de technologies et mots-clés pour l'extraction automatique de CVs
// Organisé par catégories pour faciliter l'inférence du type de poste

export const techKeywords = {
  // Technologies de développement
  development: {
    languages: [
      'javascript', 'typescript', 'python', 'java', 'c#', 'csharp', 'c++', 'cpp',
      'go', 'rust', 'kotlin', 'swift', 'php', 'ruby', 'scala', 'r', 'matlab',
      'html', 'css', 'sql', 'bash', 'powershell', 'dart', 'lua', 'haskell'
    ],
    frameworks: [
      'react', 'vue', 'angular', 'svelte', 'nextjs', 'nuxt', 'gatsby',
      'express', 'fastapi', 'django', 'flask', 'spring', 'laravel', 'symfony',
      'rails', 'asp.net', 'blazor', 'xamarin', 'flutter', 'ionic',
      'nodejs', 'node.js', 'deno', 'bun'
    ],
    databases: [
      'mysql', 'postgresql', 'mongodb', 'redis', 'elasticsearch', 'cassandra',
      'oracle', 'sqlite', 'mariadb', 'neo4j', 'dynamodb', 'firebase',
      'supabase', 'prisma', 'typeorm', 'sequelize', 'mongoose'
    ],
    tools: [
      'git', 'github', 'gitlab', 'bitbucket', 'jenkins', 'circleci', 'travis',
      'docker', 'kubernetes', 'terraform', 'ansible', 'vagrant',
      'webpack', 'vite', 'rollup', 'babel', 'eslint', 'prettier',
      'jest', 'cypress', 'playwright', 'selenium', 'postman'
    ],
    cloud: [
      'aws', 'azure', 'gcp', 'google cloud', 'heroku', 'vercel', 'netlify',
      'digitalocean', 'linode', 'ovh', 'scaleway'
    ]
  },

  // Technologies marketing/digital
  marketing: {
    analytics: [
      'google analytics', 'ga4', 'google tag manager', 'gtm', 'facebook pixel',
      'mixpanel', 'amplitude', 'hotjar', 'crazy egg', 'segment', 'tableau',
      'power bi', 'looker', 'dataiku'
    ],
    automation: [
      'hubspot', 'salesforce', 'marketo', 'pardot', 'mailchimp', 'sendinblue',
      'klaviyo', 'zapier', 'make', 'integromat'
    ],
    social: [
      'facebook ads', 'google ads', 'linkedin ads', 'twitter ads', 'tiktok ads',
      'instagram', 'youtube', 'pinterest', 'snapchat'
    ],
    seo: [
      'seo', 'sem', 'google search console', 'ahrefs', 'semrush', 'moz',
      'screaming frog', 'yoast', 'rankmath'
    ]
  },

  // Technologies design
  design: {
    tools: [
      'figma', 'sketch', 'adobe xd', 'invision', 'zeplin', 'principle',
      'framer', 'protopie', 'adobe illustrator', 'photoshop', 'after effects',
      'premiere', 'indesign', 'canva', 'gimp', 'inkscape'
    ],
    skills: [
      'ui/ux', 'ui', 'ux', 'design system', 'wireframing', 'prototyping',
      'user research', 'usability testing', 'design thinking'
    ]
  },

  // Technologies finance
  finance: {
    tools: [
      'excel', 'sap', 'oracle financials', 'quickbooks', 'sage', 'cegid',
      'hyperion', 'cognos', 'business objects', 'qlikview', 'qlik sense'
    ],
    skills: [
      'comptabilité', 'contrôle de gestion', 'audit', 'fiscalité', 'ifrs',
      'gaap', 'consolidation', 'budget', 'forecast', 'reporting'
    ]
  },

  // Technologies RH
  hr: {
    tools: [
      'workday', 'successfactors', 'bamboohr', 'namely', 'zenefits',
      'adp', 'payfit', 'lucca', 'talentsoft', 'cornerstone'
    ],
    skills: [
      'recrutement', 'talent acquisition', 'formation', 'développement',
      'paie', 'relations sociales', 'droit du travail', 'sirh'
    ]
  }
};

// Mots-clés pour identifier le type de profil basé sur l'expérience
export const experienceKeywords = {
  junior: ['débutant', 'junior', 'stage', 'apprenti', 'alternant', 'trainee'],
  confirmed: ['confirmé', 'expérimenté', 'autonome', 'polyvalent'],
  senior: ['senior', 'expert', 'lead', 'chef', 'responsable', 'manager'],
  expert: ['directeur', 'head of', 'cto', 'ceo', 'architect', 'consultant senior']
};

// Mots-clés pour identifier le poste/fonction
export const positionKeywords = {
  'Développement': [
    'développeur', 'developer', 'ingénieur logiciel', 'programmeur', 'full stack',
    'front end', 'frontend', 'back end', 'backend', 'devops', 'architecte logiciel',
    'tech lead', 'lead developer', 'cto', 'directeur technique'
  ],
  'Marketing': [
    'marketing', 'digital marketing', 'growth', 'acquisition', 'content manager',
    'social media', 'seo', 'sem', 'traffic manager', 'marketing automation',
    'product marketing', 'brand manager', 'communication'
  ],
  'Design': [
    'designer', 'ui designer', 'ux designer', 'ui/ux', 'product designer',
    'graphic designer', 'web designer', 'creative director', 'art director',
    'motion designer'
  ],
  'Finance': [
    'comptable', 'contrôleur de gestion', 'analyste financier', 'auditeur',
    'directeur financier', 'cfo', 'chef comptable', 'trésorier', 'credit manager'
  ],
  'RH': [
    'rh', 'ressources humaines', 'recruteur', 'talent acquisition', 'drh',
    'responsable rh', 'hr business partner', 'formation', 'paie', 'sirh'
  ],
  'Commercial': [
    'commercial', 'sales', 'business developer', 'account manager', 'key account',
    'sales manager', 'directeur commercial', 'business development', 'hunter',
    'farmer', 'inside sales', 'field sales'
  ]
};

// Fonction utilitaire pour extraire les technologies d'un texte
export function extractTechnologies(text: string): string[] {
  const foundTechs = new Set<string>();
  const lowerText = text.toLowerCase();

  // Parcourir toutes les catégories et sous-catégories
  Object.values(techKeywords).forEach(category => {
    Object.values(category).forEach(techs => {
      techs.forEach(tech => {
        // Recherche de mots complets ou avec des caractères spéciaux
        const patterns = [
          new RegExp(`\\b${tech.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i'),
          new RegExp(`${tech.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i')
        ];
        
        if (patterns.some(pattern => pattern.test(lowerText))) {
          foundTechs.add(tech);
        }
      });
    });
  });

  return Array.from(foundTechs);
}

// Fonction pour inférer le type de poste principal
export function inferJobType(technologies: string[], positionText: string): string {
  const scores: Record<string, number> = {};
  const lowerPositionText = positionText.toLowerCase();

  // Score basé sur les mots-clés de position
  Object.entries(positionKeywords).forEach(([jobType, keywords]) => {
    scores[jobType] = 0;
    keywords.forEach(keyword => {
      if (lowerPositionText.includes(keyword.toLowerCase())) {
        scores[jobType] += 3; // Poids fort pour les mots-clés de position
      }
    });
  });

  // Score basé sur les technologies détectées
  technologies.forEach(tech => {
    const lowerTech = tech.toLowerCase();
    
    // Développement
    if (techKeywords.development.languages.includes(lowerTech) ||
        techKeywords.development.frameworks.includes(lowerTech) ||
        techKeywords.development.databases.includes(lowerTech) ||
        techKeywords.development.tools.includes(lowerTech)) {
      scores['Développement'] = (scores['Développement'] || 0) + 1;
    }
    
    // Marketing
    if (techKeywords.marketing.analytics.includes(lowerTech) ||
        techKeywords.marketing.automation.includes(lowerTech) ||
        techKeywords.marketing.social.includes(lowerTech) ||
        techKeywords.marketing.seo.includes(lowerTech)) {
      scores['Marketing'] = (scores['Marketing'] || 0) + 1;
    }
    
    // Design
    if (techKeywords.design.tools.includes(lowerTech) ||
        techKeywords.design.skills.includes(lowerTech)) {
      scores['Design'] = (scores['Design'] || 0) + 1;
    }
    
    // Finance
    if (techKeywords.finance.tools.includes(lowerTech) ||
        techKeywords.finance.skills.includes(lowerTech)) {
      scores['Finance'] = (scores['Finance'] || 0) + 1;
    }
    
    // RH
    if (techKeywords.hr.tools.includes(lowerTech) ||
        techKeywords.hr.skills.includes(lowerTech)) {
      scores['RH'] = (scores['RH'] || 0) + 1;
    }
  });

  // Retourner le type avec le score le plus élevé
  const maxScore = Math.max(...Object.values(scores));
  if (maxScore === 0) return 'Autre';
  
  const bestJobType = Object.entries(scores).find(([_, score]) => score === maxScore)?.[0];
  return bestJobType || 'Autre';
}

// Mots-clés pour identifier les types de profils spécifiques
export const profileTypeKeywords = {
  'Développeur Front-End': [
    'front-end', 'frontend', 'front end', 'react', 'vue', 'angular', 'javascript', 'typescript',
    'html', 'css', 'ui', 'interface utilisateur', 'développeur web', 'intégrateur'
  ],
  'Développeur Back-End': [
    'back-end', 'backend', 'back end', 'api', 'serveur', 'java', 'python', 'php', 'c#',
    'node.js', 'nodejs', 'spring', 'django', 'laravel', 'asp.net', 'microservices'
  ],
  'Développeur Full Stack': [
    'full stack', 'fullstack', 'full-stack', 'développeur web', 'développeur', 'programmer',
    'ingénieur logiciel', 'software engineer', 'développement'
  ],
  'DevOps': [
    'devops', 'dev ops', 'docker', 'kubernetes', 'jenkins', 'ci/cd', 'terraform', 'ansible',
    'infrastructure', 'automatisation', 'déploiement', 'pipeline'
  ],
  'Architecte Applicatif': [
    'architecte', 'architect', 'architecture', 'conception', 'design patterns', 'microservices',
    'solutions', 'technical lead', 'tech lead', 'lead developer'
  ],
  'Data Engineer': [
    'data engineer', 'ingénieur données', 'big data', 'spark', 'hadoop', 'kafka', 'airflow',
    'pipeline de données', 'etl', 'datawarehouse'
  ],
  'Data Scientist': [
    'data scientist', 'scientifique des données', 'machine learning', 'ia', 'intelligence artificielle',
    'python', 'r', 'statistiques', 'deep learning', 'tensorflow', 'pytorch'
  ],
  'Data Analyst': [
    'data analyst', 'analyste de données', 'bi', 'business intelligence', 'tableau', 'power bi',
    'excel', 'sql', 'reporting', 'analyse'
  ],
  'Administrateur Systèmes': [
    'administrateur', 'admin sys', 'système', 'linux', 'windows', 'serveur', 'infrastructure',
    'sysadmin', 'system administrator'
  ],
  'Cloud': [
    'cloud', 'aws', 'azure', 'gcp', 'google cloud', 'cloud computing', 'saas', 'paas', 'iaas'
  ],
  'Cybersécurité': [
    'sécurité', 'cybersécurité', 'cyber', 'pentest', 'ethical hacking', 'soc', 'firewall',
    'antivirus', 'cryptographie', 'rssi'
  ],
  'Chef de Projet IT': [
    'chef de projet', 'project manager', 'gestion de projet', 'planning', 'coordination',
    'pilotage', 'management'
  ],
  'Scrum Master': [
    'scrum master', 'scrum', 'agile', 'méthodologie agile', 'facilitation', 'sprint'
  ],
  'Product Owner': [
    'product owner', 'po', 'product manager', 'product management', 'roadmap', 'backlog'
  ],
  'QA': [
    'qa', 'quality assurance', 'test', 'testeur', 'qualité', 'recette', 'validation',
    'selenium', 'cypress', 'automatisation des tests'
  ]
};

// Fonction pour déterminer le type de profil basé sur les technologies et le poste
export function inferProfileType(experienceYears: number, positionText: string, technologies: string[] = []): string {
  const lowerPositionText = positionText.toLowerCase();
  const scores: Record<string, number> = {};

  // Score basé sur les mots-clés de profil dans le texte du poste
  Object.entries(profileTypeKeywords).forEach(([profileType, keywords]) => {
    scores[profileType] = 0;
    keywords.forEach(keyword => {
      if (lowerPositionText.includes(keyword.toLowerCase())) {
        scores[profileType] += 3; // Poids fort pour les mots-clés dans le poste
      }
    });
  });

  // Score basé sur les technologies détectées
  technologies.forEach(tech => {
    const lowerTech = tech.toLowerCase();
    
    // Frontend technologies
    if (['react', 'vue', 'angular', 'javascript', 'typescript', 'html', 'css'].includes(lowerTech)) {
      scores['Développeur Front-End'] = (scores['Développeur Front-End'] || 0) + 1;
    }
    
    // Backend technologies
    if (['java', 'python', 'php', 'c#', 'nodejs', 'spring', 'django', 'laravel'].includes(lowerTech)) {
      scores['Développeur Back-End'] = (scores['Développeur Back-End'] || 0) + 1;
    }
    
    // DevOps technologies
    if (['docker', 'kubernetes', 'jenkins', 'terraform', 'ansible'].includes(lowerTech)) {
      scores['DevOps'] = (scores['DevOps'] || 0) + 2;
    }
    
    // Cloud technologies
    if (['aws', 'azure', 'gcp', 'google cloud'].includes(lowerTech)) {
      scores['Cloud'] = (scores['Cloud'] || 0) + 2;
    }
    
    // Data technologies
    if (['spark', 'hadoop', 'kafka', 'airflow', 'tensorflow', 'pytorch'].includes(lowerTech)) {
      scores['Data Engineer'] = (scores['Data Engineer'] || 0) + 2;
    }
    
    // BI/Analytics technologies
    if (['tableau', 'power bi', 'looker', 'qlik'].includes(lowerTech)) {
      scores['Data Analyst'] = (scores['Data Analyst'] || 0) + 2;
    }
  });

  // Si front-end ET back-end technologies détectées, considérer Full Stack
  if ((scores['Développeur Front-End'] || 0) > 0 && (scores['Développeur Back-End'] || 0) > 0) {
    scores['Développeur Full Stack'] = (scores['Développeur Front-End'] || 0) + (scores['Développeur Back-End'] || 0);
  }

  // Retourner le profil avec le score le plus élevé
  const maxScore = Math.max(...Object.values(scores));
  if (maxScore > 0) {
    const bestProfile = Object.entries(scores).find(([_, score]) => score === maxScore)?.[0];
    if (bestProfile) return bestProfile;
  }

  // Fallback basé sur le type de poste général si aucun profil spécifique détecté
  if (lowerPositionText.includes('développeur') || lowerPositionText.includes('developer') || 
      lowerPositionText.includes('programmeur') || lowerPositionText.includes('ingénieur logiciel')) {
    return 'Développeur Full Stack';
  }
  
  if (lowerPositionText.includes('data') || lowerPositionText.includes('données')) {
    return 'Data Analyst';
  }
  
  if (lowerPositionText.includes('projet') || lowerPositionText.includes('project')) {
    return 'Chef de Projet IT';
  }

  // Profil par défaut
  return 'Développeur Full Stack';
}