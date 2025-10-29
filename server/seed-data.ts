import { db } from "./db";
import { candidates, candidateActions, users, mapYearsToExperienceLevel } from "@shared/schema";

const sampleCandidates = [
  {
    name: "Sophie Dubois",
    email: "sophie.dubois@email.com",
    position: "Développeuse Frontend",
    experience: 4,
    location: "Paris",
    technologies: ["React", "TypeScript", "Next.js", "CSS"],
    jobType: "Développement",
    profileType: "Développeur Front-End",
    cvFilePath: null,
  },
  {
    name: "Camille Bernard",
    email: "camille.bernard@email.com",
    position: "UX/UI Designer",
    experience: 3,
    location: "Marseille",
    technologies: ["Figma", "Adobe XD", "Sketch", "Prototyping"],
    jobType: "Design",
    profileType: "UX/UI Designer",
    cvFilePath: null,
  },
  {
    name: "Thomas Leroy",
    email: "thomas.leroy@email.com",
    position: "Développeur Full Stack",
    experience: 6,
    location: "Toulouse",
    technologies: ["Node.js", "React", "PostgreSQL", "AWS"],
    jobType: "Développement",
    profileType: "Développeur Full Stack",
    cvFilePath: null,
  },
  {
    name: "Emma Moreau",
    email: "emma.moreau@email.com",
    position: "Directrice Finance",
    experience: 10,
    location: "Paris",
    technologies: ["SAP", "Excel", "PowerBI", "Financial Modeling"],
    jobType: "Finance",
    profileType: "Directeur Finance",
    cvFilePath: null,
  },
  {
    name: "Lucas Petit",
    email: "lucas.petit@email.com",
    position: "Commercial Senior",
    experience: 5,
    location: "Nantes",
    technologies: ["Salesforce", "CRM", "B2B Sales", "Négociation"],
    jobType: "Commercial",
    profileType: "Commercial",
    cvFilePath: null,
  },
  {
    name: "Julie Roux",
    email: "julie.roux@email.com",
    position: "Responsable RH",
    experience: 8,
    location: "Strasbourg",
    technologies: ["SIRH", "Recrutement", "Formation", "Droit Social"],
    jobType: "RH",
    profileType: "Responsable RH",
    cvFilePath: null,
  },
  {
    name: "Nicolas Simon",
    email: "nicolas.simon@email.com",
    position: "Développeur Backend",
    experience: 2,
    location: "Remote",
    technologies: ["Python", "Django", "API REST", "Docker"],
    jobType: "Développement",
    profileType: "Développeur Back-End",
    cvFilePath: null,
  },
  {
    name: "Léa Girard",
    email: "lea.girard@email.com",
    position: "Graphiste",
    experience: 4,
    location: "Lyon",
    technologies: ["Illustrator", "Photoshop", "InDesign", "Branding"],
    jobType: "Design",
    profileType: "Graphiste",
    cvFilePath: null,
  },
  {
    name: "Sarah Bonnet",
    email: "sarah.bonnet@email.com",
    position: "DevOps Engineer",
    experience: 5,
    location: "Remote",
    technologies: ["Kubernetes", "Docker", "AWS", "CI/CD"],
    jobType: "Développement",
    profileType: "DevOps",
    cvFilePath: null,
  },
  {
    name: "Pierre Rousseau",
    email: "pierre.rousseau@email.com",
    position: "Consultant Finance",
    experience: 6,
    location: "Paris",
    technologies: ["Excel", "SAP", "Financial Analysis", "Risk Management"],
    jobType: "Finance",
    profileType: "Consultant Finance",
    cvFilePath: null,
  },
  {
    name: "Jean-Baptiste Moreau",
    email: "jb.moreau@email.com",
    position: "Architecte Logiciel",
    experience: 8,
    location: "Paris",
    technologies: ["Java", "Spring", "Microservices", "Kafka", "Docker"],
    jobType: "Développement",
    profileType: "Architecte Applicatif",
    cvFilePath: null,
  },
  {
    name: "Marie Lefebvre",
    email: "marie.lefebvre@email.com",
    position: "Architecte Technique",
    experience: 10,
    location: "Lyon",
    technologies: ["Java", "Spring Boot", "Redis", "PostgreSQL", "Kubernetes"],
    jobType: "Développement",
    profileType: "Architecte Applicatif",
    cvFilePath: null,
  }
];

const actions = [
  "proposed", "downloaded", "retained", "validated"
];

// Normalize job types to match frontend categories
function normalizeJobType(jobType: string): string {
  const jobTypeMapping: Record<string, string> = {
    "Développement": "Développement & Ingénierie Logicielle",
    "Design": "Fonctionnel & Conseil",
    "Finance": "Fonctionnel & Conseil", 
    "Commercial": "Fonctionnel & Conseil",
    "RH": "Fonctionnel & Conseil",
    "Marketing": "Fonctionnel & Conseil"
  };
  return jobTypeMapping[jobType] || jobType;
}

export async function seedDatabase() {
  try {
    console.log("🌱 Début de l'ensemencement de la base de données...");
    
    // Insert demo users first
    const demoUsers = [
      {
        firstName: "Marie",
        lastName: "Dupont",
        email: "marie.dupont@cvconnect.fr",
        role: "commercial",
        department: "Équipe Paris",
      },
      {
        firstName: "Pierre",
        lastName: "Martin",
        email: "pierre.martin@cvconnect.fr",
        role: "manager",
        department: "Direction Commerciale",
      },
      {
        firstName: "Sophie",
        lastName: "Bernard",
        email: "sophie.bernard@cvconnect.fr",
        role: "commercial",
        department: "Équipe Lyon",
      },
      {
        firstName: "Admin",
        lastName: "Système",
        email: "admin@cvconnect.fr",
        role: "admin",
        department: "IT",
      }
    ];
    
    const insertedUsers = await db.insert(users).values(demoUsers).onConflictDoNothing().returning();
    console.log(`✅ ${insertedUsers.length} utilisateurs créés`);
    
    // Insert candidates with normalized data
    const normalizedCandidates = sampleCandidates.map(candidate => ({
      ...candidate,
      experience: typeof candidate.experience === 'number' 
        ? mapYearsToExperienceLevel(candidate.experience)
        : candidate.experience,
      jobType: normalizeJobType(candidate.jobType),
      technologies: candidate.technologies // Keep as array, jsonb column handles it
    }));
    
    const insertedCandidates = await db.insert(candidates).values(normalizedCandidates).onConflictDoNothing().returning();
    
    console.log(`✅ ${insertedCandidates.length} candidats ajoutés`);
    
    // Create actions for candidates
    const candidateActionsData = [];
    
    for (const candidate of insertedCandidates) {
      // Every candidate gets a "proposed" action
      candidateActionsData.push({
        candidateId: candidate.id,
        action: "proposed",
        matchScore: Math.floor(Math.random() * 40) + 60, // 60-100
      });
      
      // 70% chance of download
      if (Math.random() < 0.7) {
        candidateActionsData.push({
          candidateId: candidate.id,
          action: "downloaded",
          matchScore: null,
        });
      }
      
      // 40% chance of being retained  
      if (Math.random() < 0.4) {
        candidateActionsData.push({
          candidateId: candidate.id,
          action: "retained",
          matchScore: Math.floor(Math.random() * 20) + 80, // 80-100
        });
        
        // 60% chance of being validated if retained
        if (Math.random() < 0.6) {
          candidateActionsData.push({
            candidateId: candidate.id,
            action: "validated",
            matchScore: Math.floor(Math.random() * 15) + 85, // 85-100
          });
        }
      }
    }
    
    await db.insert(candidateActions).values(candidateActionsData);
    console.log(`✅ ${candidateActionsData.length} actions créées`);
    
    console.log("🎉 Ensemencement terminé avec succès !");
    console.log("📊 Résumé :");
    console.log(`   - Utilisateurs : ${insertedUsers.length}`);
    console.log(`   - Candidats : ${insertedCandidates.length}`);
    console.log(`   - Actions : ${candidateActionsData.length}`);
    console.log(`   - Types d'emploi : ${new Set(sampleCandidates.map(c => c.jobType)).size}`);
    console.log(`   - Localisations : ${new Set(sampleCandidates.map(c => c.location)).size}`);
    
  } catch (error) {
    console.error("❌ Erreur lors de l'ensemencement :", error);
    throw error;
  }
}

// Run seed if this file is executed directly AND we're in development
if (import.meta.url === `file://${process.argv[1]}` && process.env.NODE_ENV === 'development') {
  seedDatabase().then(() => {
    console.log("✨ Script d'ensemencement terminé");
    process.exit(0);
  }).catch((error) => {
    console.error("💥 Échec de l'ensemencement :", error);
    process.exit(1);
  });
}