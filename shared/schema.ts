import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, boolean, jsonb, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Define experience level enum
export const experienceLevelEnum = pgEnum('experience_level', ['Debutant', 'Junior', 'Junior+', 'Confirme', 'Senior', 'Expert']);

// Export experience level values for frontend use
export const experienceLevels = ['Debutant', 'Junior', 'Junior+', 'Confirme', 'Senior', 'Expert'] as const;
export type ExperienceLevel = typeof experienceLevels[number];

export const candidates = pgTable("candidates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  trigramme: text("trigramme").notNull(), // Code 3 lettres pour la nomenclature
  email: text("email"),
  position: text("position").notNull(),
  experience: experienceLevelEnum("experience").notNull(),
  location: text("location").notNull(),
  technologies: jsonb("technologies").$type<string[]>().notNull().default([]),
  jobType: text("job_type").notNull(),
  profileType: text("profile_type").notNull(), // Junior, Confirmé, Senior
  cvFilePath: text("cv_file_path"), // Object storage path
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const searchCriteria = pgTable("search_criteria", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  userId: varchar("user_id").references(() => users.id), // Track who created the search
  jobType: text("job_type"),
  profileType: text("profile_type"),
  experience: experienceLevelEnum("experience"),
  location: text("location"),
  technologies: jsonb("technologies").$type<string[]>().default([]),
  additionalCriteria: text("additional_criteria"),
  isShared: boolean("is_shared").notNull().default(false), // Can other users see this search?
  createdAt: timestamp("created_at").defaultNow(),
});

export const candidateActions = pgTable("candidate_actions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  candidateId: varchar("candidate_id").notNull().references(() => candidates.id),
  userId: varchar("user_id").references(() => users.id), // Track who performed the action
  action: text("action").notNull(), // proposed, downloaded, retained, validated
  searchCriteriaId: varchar("search_criteria_id").references(() => searchCriteria.id),
  matchScore: integer("match_score"), // 0-100
  createdAt: timestamp("created_at").defaultNow(),
});

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email").notNull().unique(),
  role: text("role").notNull().default("commercial"), // commercial, manager, admin
  department: text("department"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const searchHistory = pgTable("search_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  searchCriteriaId: varchar("search_criteria_id").references(() => searchCriteria.id),
  searchQuery: jsonb("search_query").$type<SearchQuery>().notNull(),
  resultsCount: integer("results_count").notNull(),
  executionTime: integer("execution_time"), // in milliseconds
  createdAt: timestamp("created_at").defaultNow(),
});

export const userActions = pgTable("user_actions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  candidateId: varchar("candidate_id").notNull().references(() => candidates.id),
  actionType: text("action_type").notNull(), // view_profile, download_cv, retain, validate, comment
  actionData: jsonb("action_data").$type<Record<string, any>>().default({}),
  searchHistoryId: varchar("search_history_id").references(() => searchHistory.id),
  comments: text("comments"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const metrics = pgTable("metrics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  date: timestamp("date").notNull(),
  profilesProposed: integer("profiles_proposed").notNull().default(0),
  profilesDownloaded: integer("profiles_downloaded").notNull().default(0),
  profilesRetained: integer("profiles_retained").notNull().default(0),
  profilesValidated: integer("profiles_validated").notNull().default(0),
  activeCvs: integer("active_cvs").notNull().default(0),
});

// Insert schemas
export const insertCandidateSchema = createInsertSchema(candidates).omit({ 
  id: true, 
  createdAt: true, 
  updatedAt: true 
});

export const insertSearchCriteriaSchema = createInsertSchema(searchCriteria).omit({ 
  id: true, 
  createdAt: true 
}).extend({
  userId: z.string().optional(),
});

export const insertCandidateActionSchema = createInsertSchema(candidateActions).omit({ 
  id: true, 
  createdAt: true 
}).extend({
  userId: z.string().optional(),
});

export const insertUserSchema = createInsertSchema(users).omit({ 
  id: true, 
  createdAt: true, 
  updatedAt: true 
});

export const insertSearchHistorySchema = createInsertSchema(searchHistory).omit({ 
  id: true, 
  createdAt: true 
});

export const insertUserActionSchema = createInsertSchema(userActions).omit({ 
  id: true, 
  createdAt: true 
});

export const insertMetricsSchema = createInsertSchema(metrics).omit({ 
  id: true 
});

// Search schema
export const searchSchema = z.object({
  jobType: z.string().optional(),
  profileType: z.string().optional(),
  experience: z.enum(experienceLevels).optional(),
  technologies: z.array(z.string()).optional(),
  additionalCriteria: z.string().optional(),
});

// Types
export type Candidate = typeof candidates.$inferSelect;
export type InsertCandidate = z.infer<typeof insertCandidateSchema>;
export type SearchCriteria = typeof searchCriteria.$inferSelect;
export type InsertSearchCriteria = z.infer<typeof insertSearchCriteriaSchema>;
export type CandidateAction = typeof candidateActions.$inferSelect;
export type InsertCandidateAction = z.infer<typeof insertCandidateActionSchema>;
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type SearchHistoryRecord = typeof searchHistory.$inferSelect;
export type InsertSearchHistory = z.infer<typeof insertSearchHistorySchema>;
export type UserAction = typeof userActions.$inferSelect;
export type InsertUserAction = z.infer<typeof insertUserActionSchema>;
export type Metrics = typeof metrics.$inferSelect;
export type InsertMetrics = z.infer<typeof insertMetricsSchema>;
export type SearchQuery = z.infer<typeof searchSchema>;

// Additional types for frontend
export type CandidateWithActions = Candidate & {
  actions: CandidateAction[];
  isRetained: boolean;
  isValidated: boolean;
  downloadCount: number;
  lastAction?: CandidateAction;
  userActions?: UserActionWithDetails[];
  lastViewedBy?: Pick<User, 'firstName' | 'lastName'>;
  retainedBy?: Pick<User, 'firstName' | 'lastName'>;
  validatedBy?: Pick<User, 'firstName' | 'lastName'>;
};

export type DashboardMetrics = {
  profilesProposed: number;
  profilesDownloaded: number;
  profilesRetained: number;
  profilesValidated: number;
  matchingRate: number;
  activeCvs: number;
  jobTypeDistribution: Array<{
    type: string;
    count: number;
    percentage: number;
  }>;
};

// Additional types for user activity tracking
export type UserActivitySummary = {
  userId: string;
  userName: string;
  totalSearches: number;
  totalActions: number;
  candidatesRetained: number;
  candidatesValidated: number;
  lastActivity: Date;
  activityByDay: Array<{
    date: string;
    searches: number;
    actions: number;
  }>;
};

export type SearchHistoryWithCriteria = SearchHistoryRecord & {
  user: Pick<User, 'firstName' | 'lastName' | 'email'>;
  searchCriteria?: SearchCriteria;
};

export type UserActionWithDetails = UserAction & {
  user: Pick<User, 'firstName' | 'lastName' | 'email'>;
  candidate: Pick<Candidate, 'name' | 'position' | 'email'>;
  searchHistory?: Pick<SearchHistoryRecord, 'searchQuery'>;
};

// Duplicate detection types
export type DuplicateGroup = {
  criteria: string;
  candidates: Candidate[];
  confidence: number;
};

export type DuplicateDetectionResult = {
  groups: DuplicateGroup[];
  totalDuplicates: number;
  suggestions: string[];
};

export type DuplicateResolution = {
  action: 'merge' | 'delete' | 'keep_separate';
  primaryCandidateId: string;
  duplicateIds: string[];
  mergedData?: Partial<InsertCandidate>;
};

// Helper function to map years to experience level
export function mapYearsToExperienceLevel(years: number): ExperienceLevel {
  if (years <= 1) return 'Debutant';
  if (years <= 2) return 'Junior';
  if (years <= 3) return 'Junior+';
  if (years <= 5) return 'Confirme';
  if (years <= 8) return 'Senior';
  return 'Expert';
}

// Helper function to get rank for experience level comparison
export function getExperienceLevelRank(level: ExperienceLevel): number {
  const rankMap = {
    'Debutant': 0,
    'Junior': 1,
    'Junior+': 2,
    'Confirme': 3,
    'Senior': 4,
    'Expert': 5
  };
  return rankMap[level];
}

// Helper function to detect duplicates
export function detectDuplicateCandidates(candidates: Candidate[]): DuplicateDetectionResult {
  const duplicateGroups: DuplicateGroup[] = [];
  const processed = new Set<string>();

  // Group by email (if exists and not empty)
  const emailGroups = new Map<string, Candidate[]>();
  candidates.forEach(candidate => {
    if (candidate.email && candidate.email.trim() && !processed.has(candidate.id)) {
      const email = candidate.email.toLowerCase().trim();
      if (!emailGroups.has(email)) {
        emailGroups.set(email, []);
      }
      emailGroups.get(email)!.push(candidate);
    }
  });

  // Add email-based duplicates
  emailGroups.forEach((candidateList, email) => {
    if (candidateList.length > 1) {
      duplicateGroups.push({
        criteria: `Email identique: ${email}`,
        candidates: candidateList,
        confidence: 95
      });
      candidateList.forEach(c => processed.add(c.id));
    }
  });

  // Group by exact name match (if name is meaningful)
  const nameGroups = new Map<string, Candidate[]>();
  candidates.forEach(candidate => {
    if (!processed.has(candidate.id) && 
        candidate.name && 
        candidate.name.trim() &&
        candidate.name !== 'Autre' &&
        candidate.name.length > 3) {
      const name = candidate.name.toLowerCase().trim();
      if (!nameGroups.has(name)) {
        nameGroups.set(name, []);
      }
      nameGroups.get(name)!.push(candidate);
    }
  });

  // Add name-based duplicates
  nameGroups.forEach((candidateList, name) => {
    if (candidateList.length > 1) {
      duplicateGroups.push({
        criteria: `Nom identique: ${name}`,
        candidates: candidateList,
        confidence: 80
      });
      candidateList.forEach(c => processed.add(c.id));
    }
  });

  // Group by similar profiles (same position + similar experience)
  const profileGroups = new Map<string, Candidate[]>();
  candidates.forEach(candidate => {
    if (!processed.has(candidate.id) && 
        candidate.position && 
        candidate.position.trim() &&
        candidate.position.length > 5) {
      const key = `${candidate.position.toLowerCase().trim()}_${candidate.experience}`;
      if (!profileGroups.has(key)) {
        profileGroups.set(key, []);
      }
      profileGroups.get(key)!.push(candidate);
    }
  });

  // Add profile-based duplicates (lower confidence)
  profileGroups.forEach((candidateList, key) => {
    if (candidateList.length > 1) {
      const [position, experience] = key.split('_');
      duplicateGroups.push({
        criteria: `Profil similaire: ${position} (${experience})`,
        candidates: candidateList,
        confidence: 60
      });
    }
  });

  const totalDuplicates = duplicateGroups.reduce((sum, group) => sum + group.candidates.length, 0);
  
  const suggestions = [
    'Fusionner les candidats avec le même email',
    'Vérifier manuellement les candidats avec des noms identiques',
    'Considérer la fusion des profils très similaires'
  ];

  return {
    groups: duplicateGroups.sort((a, b) => b.confidence - a.confidence),
    totalDuplicates,
    suggestions
  };
}
