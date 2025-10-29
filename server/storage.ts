import { 
  type Candidate, 
  type InsertCandidate,
  type SearchCriteria,
  type InsertSearchCriteria,
  type CandidateAction,
  type InsertCandidateAction,
  type User,
  type InsertUser,
  type SearchHistoryRecord,
  type InsertSearchHistory,
  type UserAction,
  type InsertUserAction,
  type Metrics,
  type InsertMetrics,
  type SearchQuery,
  type CandidateWithActions,
  type DashboardMetrics,
  type UserActivitySummary,
  type SearchHistoryWithCriteria,
  type UserActionWithDetails,
  candidates,
  searchCriteria,
  candidateActions,
  users,
  searchHistory,
  userActions,
  metrics,
  getExperienceLevelRank,
  detectDuplicateCandidates,
  type DuplicateDetectionResult,
  type DuplicateResolution
} from "@shared/schema";
import { randomUUID } from "crypto";
import { db } from "./db";
import { eq, and, sql, desc } from "drizzle-orm";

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

// Normalize profile types to treat equivalent terms as the same
function normalizeProfileType(profileType: string): string {
  const profileTypeMapping: Record<string, string> = {
    "Architecte technique applicatif": "Architecte Applicatif",
    "Architecte logiciel": "Architecte Applicatif",
    "Architecte applicatif": "Architecte Applicatif",
    "Architecte Applicatif": "Architecte Applicatif",
    "Urbaniste": "Architecte fonctionnel",
    "Architecte fonctionnel": "Architecte fonctionnel",
    "Développeur java": "Développeur Full Stack",
    "Développeur Java": "Développeur Full Stack",
    "Développeur fullstack": "Développeur Full Stack",
    "Développeur Full Stack": "Développeur Full Stack"
  };
  return profileTypeMapping[profileType] || profileType;
}

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, user: Partial<InsertUser>): Promise<User | undefined>;
  deleteUser(id: string): Promise<boolean>;
  getUserActivitySummary(userId: string, days?: number): Promise<UserActivitySummary>;
  
  // Candidates
  getCandidate(id: string): Promise<Candidate | undefined>;
  getAllCandidates(): Promise<Candidate[]>;
  searchCandidates(query: SearchQuery, userId?: string): Promise<CandidateWithActions[]>;
  createCandidate(candidate: InsertCandidate): Promise<Candidate>;
  updateCandidate(id: string, candidate: Partial<InsertCandidate>): Promise<Candidate | undefined>;
  deleteCandidate(id: string): Promise<boolean>;
  
  // Duplicate management
  detectDuplicates(): Promise<DuplicateDetectionResult>;
  resolveDuplicates(resolution: DuplicateResolution): Promise<boolean>;
  checkForDuplicateBeforeCreate(candidate: InsertCandidate): Promise<Candidate[]>;
  
  // Search Criteria
  getSearchCriteria(id: string): Promise<SearchCriteria | undefined>;
  getAllSearchCriteria(): Promise<SearchCriteria[]>;
  getUserSearchCriteria(userId: string): Promise<SearchCriteria[]>;
  getSharedSearchCriteria(): Promise<SearchCriteria[]>;
  createSearchCriteria(criteria: InsertSearchCriteria): Promise<SearchCriteria>;
  
  // Search History
  createSearchHistory(search: InsertSearchHistory): Promise<SearchHistoryRecord>;
  getSearchHistory(userId?: string, limit?: number): Promise<SearchHistoryWithCriteria[]>;
  getUserSearchHistory(userId: string, limit?: number): Promise<SearchHistoryWithCriteria[]>;
  
  // User Actions
  createUserAction(action: InsertUserAction): Promise<UserAction>;
  getUserActions(userId: string, candidateId?: string): Promise<UserActionWithDetails[]>;
  getAllUserActions(limit?: number): Promise<UserActionWithDetails[]>;
  getCandidateUserActions(candidateId: string): Promise<UserActionWithDetails[]>;
  
  // Candidate Actions
  getCandidateActions(candidateId: string): Promise<CandidateAction[]>;
  createCandidateAction(action: InsertCandidateAction): Promise<CandidateAction>;
  getCandidatesByAction(action: string): Promise<CandidateWithActions[]>;
  
  // Metrics
  getDashboardMetrics(): Promise<DashboardMetrics>;
  updateMetrics(date: Date): Promise<void>;
  
  // Utility
  calculateMatchScore(candidate: Candidate, query: SearchQuery): number;
  clearAllData(): Promise<void>;
}

export class MemStorage implements IStorage {
  private candidates: Map<string, Candidate>;
  private searchCriteria: Map<string, SearchCriteria>;
  private candidateActions: Map<string, CandidateAction>;
  private metrics: Map<string, Metrics>;
  private users: Map<string, User>;
  private searchHistoryRecords: Map<string, SearchHistoryRecord>;
  private userActionsMap: Map<string, UserAction>;

  constructor() {
    this.candidates = new Map();
    this.searchCriteria = new Map();
    this.candidateActions = new Map();
    this.metrics = new Map();
    this.users = new Map();
    this.searchHistoryRecords = new Map();
    this.userActionsMap = new Map();
  }

  async getCandidate(id: string): Promise<Candidate | undefined> {
    return this.candidates.get(id);
  }

  async getAllCandidates(): Promise<Candidate[]> {
    return Array.from(this.candidates.values());
  }

  // User methods (stub implementations)
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    for (const user of this.users.values()) {
      if (user.email === email) return user;
    }
    return undefined;
  }

  async getAllUsers(): Promise<User[]> {
    return Array.from(this.users.values()).filter(u => u.isActive);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const now = new Date();
    const user: User = {
      ...insertUser,
      id,
      role: insertUser.role || 'commercial',
      isActive: insertUser.isActive ?? true,
      createdAt: now,
      updatedAt: now,
    };
    this.users.set(id, user);
    return user;
  }

  async updateUser(id: string, updates: Partial<InsertUser>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    
    const updatedUser = {
      ...user,
      ...updates,
      updatedAt: new Date(),
    };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  async deleteUser(id: string): Promise<boolean> {
    const user = this.users.get(id);
    if (!user) return false;
    
    user.isActive = false;
    user.updatedAt = new Date();
    this.users.set(id, user);
    return true;
  }

  async getUserActivitySummary(userId: string, days: number = 30): Promise<UserActivitySummary> {
    const user = this.users.get(userId);
    if (!user) {
      throw new Error(`User ${userId} not found`);
    }

    return {
      userId,
      userName: `${user.firstName} ${user.lastName}`,
      totalSearches: 0,
      totalActions: 0,
      candidatesRetained: 0,
      candidatesValidated: 0,
      lastActivity: new Date(0),
      activityByDay: [],
    };
  }

  // Search criteria methods
  async getUserSearchCriteria(userId: string): Promise<SearchCriteria[]> {
    return Array.from(this.searchCriteria.values()).filter(c => c.userId === userId);
  }

  async getSharedSearchCriteria(): Promise<SearchCriteria[]> {
    return Array.from(this.searchCriteria.values()).filter(c => c.isShared);
  }

  // Search history methods (stub implementations)
  async createSearchHistory(search: InsertSearchHistory): Promise<SearchHistoryRecord> {
    const id = randomUUID();
    const record: SearchHistoryRecord = {
      ...search,
      id,
      createdAt: new Date(),
    };
    this.searchHistoryRecords.set(id, record);
    return record;
  }

  async getSearchHistory(userId?: string, limit?: number): Promise<SearchHistoryWithCriteria[]> {
    // Stub implementation
    return [];
  }

  async getUserSearchHistory(userId: string, limit?: number): Promise<SearchHistoryWithCriteria[]> {
    // Stub implementation
    return [];
  }

  // User actions methods (stub implementations)
  async createUserAction(action: InsertUserAction): Promise<UserAction> {
    const id = randomUUID();
    const userAction: UserAction = {
      ...action,
      id,
      createdAt: new Date(),
    };
    this.userActionsMap.set(id, userAction);
    return userAction;
  }

  async getUserActions(userId: string, candidateId?: string): Promise<UserActionWithDetails[]> {
    // Stub implementation
    return [];
  }

  async getAllUserActions(limit?: number): Promise<UserActionWithDetails[]> {
    // Stub implementation
    return [];
  }

  async getCandidateUserActions(candidateId: string): Promise<UserActionWithDetails[]> {
    // Stub implementation
    return [];
  }

  async searchCandidates(query: SearchQuery, userId?: string): Promise<CandidateWithActions[]> {
    const allCandidates = await this.getAllCandidates();
    const filtered = allCandidates.filter(candidate => {
      if (query.jobType && candidate.jobType !== query.jobType) return false;
      if (query.profileType && candidate.profileType !== query.profileType) return false;
      if (query.location && !candidate.location.toLowerCase().includes(query.location.toLowerCase())) return false;
      if (query.experience) {
        const candidateRank = getExperienceLevelRank(candidate.experience);
        const queryRank = getExperienceLevelRank(query.experience);
        // Only include candidates with experience level >= query level
        if (candidateRank < queryRank) return false;
      }
      if (query.technologies && query.technologies.length > 0) {
        const hasMatchingTech = query.technologies.some(tech => 
          candidate.technologies.some(candidateTech => 
            candidateTech.toLowerCase().includes(tech.toLowerCase())
          )
        );
        if (!hasMatchingTech) return false;
      }
      return true;
    });

    const candidatesWithActions = await Promise.all(
      filtered.map(async candidate => {
        const actions = await this.getCandidateActions(candidate.id);
        const retainedAction = actions.find(a => a.action === 'retained');
        const validatedAction = actions.find(a => a.action === 'validated');
        const downloadActions = actions.filter(a => a.action === 'downloaded');
        
        return {
          ...candidate,
          actions,
          isRetained: !!retainedAction,
          isValidated: !!validatedAction,
          downloadCount: downloadActions.length,
          lastAction: actions.sort((a, b) => 
            new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime()
          )[0],
        };
      })
    );

    return candidatesWithActions.sort((a, b) => {
      const scoreA = this.calculateMatchScore(a, query);
      const scoreB = this.calculateMatchScore(b, query);
      return scoreB - scoreA;
    });
  }

  async createCandidate(insertCandidate: InsertCandidate): Promise<Candidate> {
    const id = randomUUID();
    const now = new Date();
    const candidate: Candidate = { 
      ...insertCandidate,
      email: insertCandidate.email || null,
      cvFilePath: insertCandidate.cvFilePath || null,
      technologies: insertCandidate.technologies || [],
      id, 
      createdAt: now,
      updatedAt: now
    };
    this.candidates.set(id, candidate);
    
    // Create initial "proposed" action
    await this.createCandidateAction({
      candidateId: id,
      action: 'proposed',
      matchScore: 85 // Default score, should be calculated based on search criteria
    });
    
    return candidate;
  }

  async updateCandidate(id: string, updates: Partial<InsertCandidate>): Promise<Candidate | undefined> {
    const existing = this.candidates.get(id);
    if (!existing) return undefined;
    
    const updated: Candidate = {
      ...existing,
      ...updates,
      email: updates.email !== undefined ? updates.email : existing.email,
      cvFilePath: updates.cvFilePath !== undefined ? updates.cvFilePath : existing.cvFilePath,
      technologies: updates.technologies !== undefined ? updates.technologies : existing.technologies,
      updatedAt: new Date()
    };
    
    this.candidates.set(id, updated);
    return updated;
  }

  async deleteCandidate(id: string): Promise<boolean> {
    return this.candidates.delete(id);
  }

  async detectDuplicates(): Promise<DuplicateDetectionResult> {
    const allCandidates = await this.getAllCandidates();
    return detectDuplicateCandidates(allCandidates);
  }

  async checkForDuplicateBeforeCreate(candidate: InsertCandidate): Promise<Candidate[]> {
    const allCandidates = await this.getAllCandidates();
    const potentialDuplicates: Candidate[] = [];

    // 1. Check for email match (strongest indicator)
    if (candidate.email && candidate.email.trim()) {
      const emailMatch = allCandidates.find(c => 
        c.email && c.email.toLowerCase().trim() === candidate.email!.toLowerCase().trim()
      );
      if (emailMatch) potentialDuplicates.push(emailMatch);
    }

    // 2. Check for exact name match (if meaningful)
    if (candidate.name && candidate.name.trim() && candidate.name !== 'Autre') {
      const nameMatches = allCandidates.filter(c => 
        c.name && c.name.toLowerCase().trim() === candidate.name!.toLowerCase().trim()
      );
      nameMatches.forEach(match => {
        if (!potentialDuplicates.find(p => p.id === match.id)) {
          potentialDuplicates.push(match);
        }
      });
    }

    // 3. Check for file name similarity (same CV uploaded multiple times)
    if (candidate.cvFilePath) {
      const candidateFileName = candidate.cvFilePath.split('/').pop()?.toLowerCase() || '';
      const fileMatches = allCandidates.filter(c => {
        if (!c.cvFilePath) return false;
        const existingFileName = c.cvFilePath.split('/').pop()?.toLowerCase() || '';
        return candidateFileName && existingFileName && candidateFileName === existingFileName;
      });
      fileMatches.forEach(match => {
        if (!potentialDuplicates.find(p => p.id === match.id)) {
          potentialDuplicates.push(match);
        }
      });
    }

    // 4. Check for strong combination match: position + experience + profileType
    if (candidate.position && candidate.experience && candidate.profileType) {
      const strongMatches = allCandidates.filter(c => {
        const positionMatch = c.position && 
          c.position.toLowerCase().trim() === candidate.position!.toLowerCase().trim();
        const experienceMatch = c.experience === candidate.experience;
        const profileMatch = c.profileType === candidate.profileType;
        
        return positionMatch && experienceMatch && profileMatch;
      });
      strongMatches.forEach(match => {
        if (!potentialDuplicates.find(p => p.id === match.id)) {
          potentialDuplicates.push(match);
        }
      });
    }

    // 5. Check for technology overlap (if candidate has meaningful technologies)
    if (candidate.technologies && candidate.technologies.length >= 3) {
      const techMatches = allCandidates.filter(c => {
        if (!c.technologies || c.technologies.length < 3) return false;
        
        // Calculate technology overlap percentage
        const candidateTechs = new Set(candidate.technologies!.map(t => t.toLowerCase()));
        const existingTechs = new Set(c.technologies.map(t => t.toLowerCase()));
        
        const intersection = new Set([...candidateTechs].filter(x => existingTechs.has(x)));
        const union = new Set([...candidateTechs, ...existingTechs]);
        
        const overlapPercentage = intersection.size / union.size;
        return overlapPercentage >= 0.8; // 80% technology overlap
      });
      techMatches.forEach(match => {
        if (!potentialDuplicates.find(p => p.id === match.id)) {
          potentialDuplicates.push(match);
        }
      });
    }

    // 6. Check for phone number match
    if (candidate.phone && candidate.phone.trim()) {
      const normalizePhone = (phone: string) => phone.replace(/[\s\-\.\(\)]/g, '');
      const candidatePhone = normalizePhone(candidate.phone);
      
      const phoneMatches = allCandidates.filter(c => {
        if (!c.phone) return false;
        const existingPhone = normalizePhone(c.phone);
        return candidatePhone && existingPhone && candidatePhone === existingPhone;
      });
      phoneMatches.forEach(match => {
        if (!potentialDuplicates.find(p => p.id === match.id)) {
          potentialDuplicates.push(match);
        }
      });
    }

    return potentialDuplicates;
  }

  async resolveDuplicates(resolution: DuplicateResolution): Promise<boolean> {
    try {
      // Validation: check that primary candidate exists
      const primaryCandidate = await this.getCandidate(resolution.primaryCandidateId);
      if (!primaryCandidate) {
        console.error('Primary candidate not found:', resolution.primaryCandidateId);
        return false;
      }

      // Validation: check that all duplicate IDs exist and are different from primary
      const duplicatesToProcess: Candidate[] = [];
      for (const duplicateId of resolution.duplicateIds) {
        if (duplicateId === resolution.primaryCandidateId) {
          console.error('Duplicate ID cannot be the same as primary ID:', duplicateId);
          return false;
        }
        const duplicate = await this.getCandidate(duplicateId);
        if (!duplicate) {
          console.error('Duplicate candidate not found:', duplicateId);
          return false;
        }
        duplicatesToProcess.push(duplicate);
      }

      if (resolution.action === 'merge') {
        // Smart merge strategy: combine information from duplicates
        const mergedData: Partial<InsertCandidate> = { ...resolution.mergedData };
        
        // Union technologies from all candidates
        const allTechnologies = new Set<string>();
        [primaryCandidate, ...duplicatesToProcess].forEach(candidate => {
          if (candidate.technologies) {
            candidate.technologies.forEach(tech => allTechnologies.add(tech));
          }
        });
        if (allTechnologies.size > 0) {
          mergedData.technologies = Array.from(allTechnologies);
        }

        // Use first non-empty value for other fields
        for (const duplicate of duplicatesToProcess) {
          if (!mergedData.email && duplicate.email) mergedData.email = duplicate.email;
          if (!mergedData.phone && duplicate.phone) mergedData.phone = duplicate.phone;
          if (!mergedData.location && duplicate.location) mergedData.location = duplicate.location;
          if (!mergedData.profileType && duplicate.profileType) mergedData.profileType = duplicate.profileType;
          if (!mergedData.experience && duplicate.experience) mergedData.experience = duplicate.experience;
        }
        
        // Update primary candidate with merged data
        await this.updateCandidate(resolution.primaryCandidateId, mergedData);
        
        // Reassign all candidate actions to the primary candidate (for MemStorage)
        if (this instanceof MemStorage) {
          for (const duplicateId of resolution.duplicateIds) {
            const actions = Array.from((this as any).candidateActions.values()).filter(
              (action: any) => action.candidateId === duplicateId
            );
            for (const action of actions) {
              action.candidateId = resolution.primaryCandidateId;
            }
          }
        }
        
        // Delete duplicates
        for (const duplicateId of resolution.duplicateIds) {
          await this.deleteCandidate(duplicateId);
        }
      } else if (resolution.action === 'delete') {
        // Delete all specified duplicates and their related actions
        for (const duplicateId of resolution.duplicateIds) {
          // For MemStorage, remove related candidate actions
          if (this instanceof MemStorage) {
            const actionsToRemove = Array.from((this as any).candidateActions.entries()).filter(
              ([_, action]: [string, any]) => action.candidateId === duplicateId
            );
            for (const [actionId, _] of actionsToRemove) {
              (this as any).candidateActions.delete(actionId);
            }
          }
          
          await this.deleteCandidate(duplicateId);
        }
      }
      // For 'keep_separate', do nothing
      
      console.log(`Successfully resolved duplicates: ${resolution.action} for primary ${resolution.primaryCandidateId} with ${resolution.duplicateIds.length} duplicates`);
      return true;
    } catch (error) {
      console.error('Error resolving duplicates:', error);
      return false;
    }
  }

  async getSearchCriteria(id: string): Promise<SearchCriteria | undefined> {
    return this.searchCriteria.get(id);
  }

  async getAllSearchCriteria(): Promise<SearchCriteria[]> {
    return Array.from(this.searchCriteria.values());
  }

  async createSearchCriteria(insertCriteria: InsertSearchCriteria): Promise<SearchCriteria> {
    const id = randomUUID();
    const criteria: SearchCriteria = { 
      ...insertCriteria,
      jobType: insertCriteria.jobType || null,
      profileType: insertCriteria.profileType || null,
      experience: insertCriteria.experience || null,
      location: insertCriteria.location || null,
      technologies: insertCriteria.technologies || null,
      additionalCriteria: insertCriteria.additionalCriteria || null,
      id, 
      createdAt: new Date()
    };
    this.searchCriteria.set(id, criteria);
    return criteria;
  }

  async getCandidateActions(candidateId: string): Promise<CandidateAction[]> {
    return Array.from(this.candidateActions.values()).filter(
      action => action.candidateId === candidateId
    );
  }

  async createCandidateAction(insertAction: InsertCandidateAction): Promise<CandidateAction> {
    const id = randomUUID();
    const action: CandidateAction = { 
      ...insertAction,
      searchCriteriaId: insertAction.searchCriteriaId || null,
      matchScore: insertAction.matchScore || null,
      id, 
      createdAt: new Date()
    };
    this.candidateActions.set(id, action);
    return action;
  }

  async getCandidatesByAction(actionType: string): Promise<CandidateWithActions[]> {
    const relevantActions = Array.from(this.candidateActions.values()).filter(
      action => action.action === actionType
    );
    
    const candidateIds = Array.from(new Set(relevantActions.map(action => action.candidateId)));
    
    const candidatesWithActions = await Promise.all(
      candidateIds.map(async candidateId => {
        const candidate = await this.getCandidate(candidateId);
        if (!candidate) return null;
        
        const actions = await this.getCandidateActions(candidateId);
        const retainedAction = actions.find(a => a.action === 'retained');
        const validatedAction = actions.find(a => a.action === 'validated');
        const downloadActions = actions.filter(a => a.action === 'downloaded');
        
        return {
          ...candidate,
          actions,
          isRetained: !!retainedAction,
          isValidated: !!validatedAction,
          downloadCount: downloadActions.length,
          lastAction: actions.sort((a, b) => 
            new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime()
          )[0],
        };
      })
    );

    return candidatesWithActions.filter(c => c !== null) as CandidateWithActions[];
  }

  async getDashboardMetrics(): Promise<DashboardMetrics> {
    const allActions = Array.from(this.candidateActions.values());
    const allCandidates = await this.getAllCandidates();
    
    const profilesProposed = allActions.filter(a => a.action === 'proposed').length;
    const profilesDownloaded = allActions.filter(a => a.action === 'downloaded').length;
    const profilesRetained = allActions.filter(a => a.action === 'retained').length;
    const profilesValidated = allActions.filter(a => a.action === 'validated').length;
    
    const matchingRate = profilesProposed > 0 ? (profilesRetained / profilesProposed) * 100 : 0;
    const activeCvs = allCandidates.length;
    
    // Calculate job type distribution - normalize first to avoid duplicates
    const jobTypeCounts = allCandidates.reduce((acc, candidate) => {
      const normalizedType = normalizeJobType(candidate.jobType);
      acc[normalizedType] = (acc[normalizedType] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    const jobTypeDistribution = Object.entries(jobTypeCounts).map(([type, count]) => ({
      type,
      count,
      percentage: (count / activeCvs) * 100
    }));
    
    return {
      profilesProposed,
      profilesDownloaded,
      profilesRetained,
      profilesValidated,
      matchingRate: Math.round(matchingRate * 10) / 10,
      activeCvs,
      jobTypeDistribution
    };
  }

  async updateMetrics(date: Date): Promise<void> {
    const metrics = await this.getDashboardMetrics();
    const dateKey = date.toISOString().split('T')[0];
    
    const metricsRecord: Metrics = {
      id: randomUUID(),
      date,
      profilesProposed: metrics.profilesProposed,
      profilesDownloaded: metrics.profilesDownloaded,
      profilesRetained: metrics.profilesRetained,
      profilesValidated: metrics.profilesValidated,
      activeCvs: metrics.activeCvs
    };
    
    this.metrics.set(dateKey, metricsRecord);
  }

  calculateMatchScore(candidate: Candidate, query: SearchQuery): number {
    let score = 0;
    let maxScore = 0;
    
    // Job type match (30 points)
    maxScore += 30;
    if (query.jobType && candidate.jobType === query.jobType) {
      score += 30;
    } else if (query.jobType) {
      score += 10; // Partial match
    }
    
    // Profile type match (20 points)
    maxScore += 20;
    if (query.profileType && candidate.profileType === query.profileType) {
      score += 20;
    }
    
    // Experience match (20 points)
    maxScore += 20;
    if (query.experience && candidate.experience) {
      const candidateRank = getExperienceLevelRank(candidate.experience);
      const queryRank = getExperienceLevelRank(query.experience);
      const expDiff = Math.abs(candidateRank - queryRank);
      if (expDiff === 0) score += 20;
      else if (expDiff === 1) score += 15;
      else if (expDiff === 2) score += 10;
      else if (expDiff <= 3) score += 5;
    }
    
    // Location match (15 points)
    maxScore += 15;
    if (query.location && candidate.location) {
      if (candidate.location.toLowerCase().includes(query.location.toLowerCase())) {
        score += 15;
      }
    }
    
    // Technology match (15 points)
    maxScore += 15;
    if (query.technologies && query.technologies.length > 0 && candidate.technologies) {
      const matchingTechs = query.technologies.filter(tech => 
        candidate.technologies.some(candidateTech => 
          candidateTech.toLowerCase().includes(tech.toLowerCase())
        )
      );
      score += (matchingTechs.length / query.technologies.length) * 15;
    }
    
    return Math.round((score / maxScore) * 100);
  }

  async clearAllData(): Promise<void> {
    this.candidates.clear();
    this.searchCriteria.clear();
    this.candidateActions.clear();
    this.metrics.clear();
    this.users.clear();
    this.searchHistoryRecords.clear();
    this.userActionsMap.clear();
    console.log("Base de données vidée - toutes les données supprimées");
  }
}

// Database Storage Implementation
export class DatabaseStorage implements IStorage {
  // User methods
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).where(eq(users.isActive, true));
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values({
      firstName: insertUser.firstName,
      lastName: insertUser.lastName,
      email: insertUser.email,
      role: insertUser.role || 'commercial',
      department: insertUser.department || null,
      isActive: insertUser.isActive ?? true,
    }).returning();
    
    return user;
  }

  async updateUser(id: string, updates: Partial<InsertUser>): Promise<User | undefined> {
    const updateData: any = {
      updatedAt: new Date()
    };
    if (updates.firstName) updateData.firstName = updates.firstName;
    if (updates.lastName) updateData.lastName = updates.lastName;
    if (updates.email) updateData.email = updates.email;
    if (updates.role) updateData.role = updates.role;
    if (updates.department !== undefined) updateData.department = updates.department;
    if (updates.isActive !== undefined) updateData.isActive = updates.isActive;
    
    const [updated] = await db.update(users)
      .set(updateData)
      .where(eq(users.id, id))
      .returning();
    
    return updated || undefined;
  }

  async deleteUser(id: string): Promise<boolean> {
    // Soft delete by setting isActive to false
    const [updated] = await db.update(users)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    
    return !!updated;
  }

  async getUserActivitySummary(userId: string, days: number = 30): Promise<UserActivitySummary> {
    const user = await this.getUser(userId);
    if (!user) {
      throw new Error(`User ${userId} not found`);
    }

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // Get search history count
    const searchHistoryCount = await db.select({ count: sql<number>`count(*)` })
      .from(searchHistory)
      .where(and(
        eq(searchHistory.userId, userId),
        sql`${searchHistory.createdAt} >= ${startDate}`
      ));

    // Get user actions count
    const userActionsCount = await db.select({ count: sql<number>`count(*)` })
      .from(userActions)
      .where(and(
        eq(userActions.userId, userId),
        sql`${userActions.createdAt} >= ${startDate}`
      ));

    // Get retained and validated counts
    const retainedCount = await db.select({ count: sql<number>`count(*)` })
      .from(userActions)
      .where(and(
        eq(userActions.userId, userId),
        eq(userActions.actionType, 'retain'),
        sql`${userActions.createdAt} >= ${startDate}`
      ));

    const validatedCount = await db.select({ count: sql<number>`count(*)` })
      .from(userActions)
      .where(and(
        eq(userActions.userId, userId),
        eq(userActions.actionType, 'validate'),
        sql`${userActions.createdAt} >= ${startDate}`
      ));

    // Get last activity
    const lastActivity = await db.select({ createdAt: userActions.createdAt })
      .from(userActions)
      .where(eq(userActions.userId, userId))
      .orderBy(desc(userActions.createdAt))
      .limit(1);

    return {
      userId,
      userName: `${user.firstName} ${user.lastName}`,
      totalSearches: searchHistoryCount[0]?.count || 0,
      totalActions: userActionsCount[0]?.count || 0,
      candidatesRetained: retainedCount[0]?.count || 0,
      candidatesValidated: validatedCount[0]?.count || 0,
      lastActivity: lastActivity[0]?.createdAt || new Date(0),
      activityByDay: [], // TODO: Implement daily breakdown
    };
  }

  async getCandidate(id: string): Promise<Candidate | undefined> {
    const [candidate] = await db.select().from(candidates).where(eq(candidates.id, id));
    return candidate || undefined;
  }

  async getAllCandidates(): Promise<Candidate[]> {
    return await db.select().from(candidates);
  }

  async searchCandidates(query: SearchQuery, userId?: string): Promise<CandidateWithActions[]> {
    console.log('🔍 Search query received:', JSON.stringify(query, null, 2));
    let dbQuery = db.select().from(candidates);
    
    const conditions = [];

    // Filter by job type
    if (query.jobType) {
      const normalizedJobType = normalizeJobType(query.jobType);
      conditions.push(sql`(
        ${candidates.jobType} = ${query.jobType} OR
        ${candidates.jobType} = ${normalizedJobType}
      )`);
    }

    // Filter by profile type
    if (query.profileType) {
      const normalizedQueryProfileType = normalizeProfileType(query.profileType);
      
      // Flexible search for profile types
      conditions.push(sql`(
        ${candidates.profileType} = ${query.profileType} OR
        ${candidates.profileType} = ${normalizedQueryProfileType} OR
        ${candidates.profileType} ILIKE ${'%' + query.profileType + '%'} OR
        ${candidates.profileType} ILIKE ${'%' + normalizedQueryProfileType + '%'} OR
        ${candidates.name} ILIKE ${'%' + query.profileType + '%'} OR
        ${candidates.name} ILIKE ${'%' + normalizedQueryProfileType + '%'}
      )`);
    }

    // Filter by location
    if (query.location) {
      conditions.push(sql`${candidates.location} ILIKE ${'%' + query.location + '%'}`);
    }

    // Filter by experience level (candidates must have experience >= query level)
    if (query.experience) {
      const queryRank = getExperienceLevelRank(query.experience);
      conditions.push(sql`
        CASE 
          WHEN ${candidates.experience} = 'Débutant' THEN 0
          WHEN ${candidates.experience} = 'Junior' THEN 1
          WHEN ${candidates.experience} = 'Junior+' THEN 2
          WHEN ${candidates.experience} = 'Confirmé' THEN 3
          WHEN ${candidates.experience} = 'Senior' THEN 4
          WHEN ${candidates.experience} = 'Expert' THEN 5
          ELSE 0
        END >= ${queryRank}
      `);
    }

    // Filter by technologies
    if (query.technologies && query.technologies.length > 0) {
      const techConditions = query.technologies.map(tech => 
        sql`${candidates.technologies}::text ILIKE ${'%' + tech + '%'}`
      );
      conditions.push(sql`(${techConditions.reduce((acc, cond, i) => i === 0 ? cond : sql`${acc} OR ${cond}`)})`);
    }

    // Apply search criteria with additional text search if specified
    if (query.additionalCriteria) {
      const additionalSearch = query.additionalCriteria.toLowerCase();
      conditions.push(sql`(
        lower(${candidates.name}) ILIKE ${'%' + additionalSearch + '%'} OR
        lower(${candidates.position}) ILIKE ${'%' + additionalSearch + '%'} OR
        lower(${candidates.location}) ILIKE ${'%' + additionalSearch + '%'} OR
        lower(${candidates.profileType}) ILIKE ${'%' + additionalSearch + '%'} OR
        lower(${candidates.jobType}) ILIKE ${'%' + additionalSearch + '%'} OR
        lower(${candidates.technologies}::text) ILIKE ${'%' + additionalSearch + '%'}
      )`);
    }
    
    if (conditions.length > 0) {
      dbQuery = dbQuery.where(and(...conditions));
    }
    
    const filteredCandidates = await dbQuery;
    
    const candidatesWithActions = await Promise.all(
      filteredCandidates.map(async candidate => {
        const actions = await this.getCandidateActions(candidate.id);
        const retainedAction = actions.find(a => a.action === 'retained');
        const validatedAction = actions.find(a => a.action === 'validated');
        const downloadActions = actions.filter(a => a.action === 'downloaded');
        
        return {
          ...candidate,
          actions,
          isRetained: !!retainedAction,
          isValidated: !!validatedAction,
          downloadCount: downloadActions.length,
          lastAction: actions.sort((a, b) => 
            new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime()
          )[0],
        };
      })
    );

    // Sort by match score (highest first)
    return candidatesWithActions.sort((a, b) => {
      const scoreA = this.calculateMatchScore(a, query);
      const scoreB = this.calculateMatchScore(b, query);
      return scoreB - scoreA;
    });
  }

  async createCandidate(insertCandidate: InsertCandidate): Promise<Candidate> {
    const [candidate] = await db.insert(candidates).values({
      name: insertCandidate.name,
      position: insertCandidate.position,
      experience: insertCandidate.experience,
      location: insertCandidate.location,
      jobType: insertCandidate.jobType,
      profileType: insertCandidate.profileType,
      email: insertCandidate.email || null,
      cvFilePath: insertCandidate.cvFilePath || null,
      technologies: JSON.stringify(insertCandidate.technologies || []),
    }).returning();
    
    // Create initial "proposed" action
    await this.createCandidateAction({
      candidateId: candidate.id,
      action: 'proposed',
      matchScore: 85 // Default score, should be calculated based on search criteria
    });
    
    return candidate;
  }

  async updateCandidate(id: string, updates: Partial<InsertCandidate>): Promise<Candidate | undefined> {
    const updateData: any = {
      updatedAt: new Date()
    };
    if (updates.name) updateData.name = updates.name;
    if (updates.position) updateData.position = updates.position;
    if (updates.experience !== undefined) updateData.experience = updates.experience;
    if (updates.location) updateData.location = updates.location;
    if (updates.jobType) updateData.jobType = updates.jobType;
    if (updates.profileType) updateData.profileType = updates.profileType;
    if (updates.email !== undefined) updateData.email = updates.email;
    if (updates.cvFilePath !== undefined) updateData.cvFilePath = updates.cvFilePath;
    if (updates.technologies) updateData.technologies = JSON.stringify(updates.technologies);
    
    const [updated] = await db.update(candidates)
      .set(updateData)
      .where(eq(candidates.id, id))
      .returning();
    
    return updated || undefined;
  }

  async deleteCandidate(id: string): Promise<boolean> {
    const result = await db.delete(candidates).where(eq(candidates.id, id));
    return (result.rowCount || 0) > 0;
  }

  async detectDuplicates(): Promise<DuplicateDetectionResult> {
    const allCandidates = await this.getAllCandidates();
    return detectDuplicateCandidates(allCandidates);
  }

  async checkForDuplicateBeforeCreate(candidate: InsertCandidate): Promise<Candidate[]> {
    const potentialDuplicates: Candidate[] = [];

    // Check for email match
    if (candidate.email && candidate.email.trim()) {
      const emailMatches = await db.select().from(candidates)
        .where(sql`lower(trim(${candidates.email})) = ${candidate.email.toLowerCase().trim()}`);
      potentialDuplicates.push(...emailMatches);
    }

    // Check for exact name match (if meaningful)
    if (candidate.name && candidate.name.trim() && candidate.name !== 'Autre') {
      const nameMatches = await db.select().from(candidates)
        .where(sql`lower(trim(${candidates.name})) = ${candidate.name.toLowerCase().trim()}`);
      
      nameMatches.forEach(match => {
        if (!potentialDuplicates.find(p => p.id === match.id)) {
          potentialDuplicates.push(match);
        }
      });
    }

    return potentialDuplicates;
  }

  async resolveDuplicates(resolution: DuplicateResolution): Promise<boolean> {
    try {
      // Validation: check that primary candidate exists
      const primaryCandidate = await this.getCandidate(resolution.primaryCandidateId);
      if (!primaryCandidate) {
        console.error('Primary candidate not found:', resolution.primaryCandidateId);
        return false;
      }

      // Validation: check that all duplicate IDs exist and are different from primary
      const duplicatesToProcess: Candidate[] = [];
      for (const duplicateId of resolution.duplicateIds) {
        if (duplicateId === resolution.primaryCandidateId) {
          console.error('Duplicate ID cannot be the same as primary ID:', duplicateId);
          return false;
        }
        const duplicate = await this.getCandidate(duplicateId);
        if (!duplicate) {
          console.error('Duplicate candidate not found:', duplicateId);
          return false;
        }
        duplicatesToProcess.push(duplicate);
      }

      if (resolution.action === 'merge') {
        // Smart merge strategy: combine information from duplicates
        const mergedData: Partial<InsertCandidate> = { ...resolution.mergedData };
        
        // Union technologies from all candidates
        const allTechnologies = new Set<string>();
        [primaryCandidate, ...duplicatesToProcess].forEach(candidate => {
          if (candidate.technologies) {
            candidate.technologies.forEach(tech => allTechnologies.add(tech));
          }
        });
        if (allTechnologies.size > 0) {
          mergedData.technologies = Array.from(allTechnologies);
        }

        // Use first non-empty value for other fields
        for (const duplicate of duplicatesToProcess) {
          if (!mergedData.email && duplicate.email) mergedData.email = duplicate.email;
          if (!mergedData.phone && duplicate.phone) mergedData.phone = duplicate.phone;
          if (!mergedData.location && duplicate.location) mergedData.location = duplicate.location;
          if (!mergedData.profileType && duplicate.profileType) mergedData.profileType = duplicate.profileType;
          if (!mergedData.experience && duplicate.experience) mergedData.experience = duplicate.experience;
        }
        
        // Update primary candidate with merged data
        await this.updateCandidate(resolution.primaryCandidateId, mergedData);
        
        // Reassign all candidate actions to the primary candidate (for MemStorage)
        if (this instanceof MemStorage) {
          for (const duplicateId of resolution.duplicateIds) {
            const actions = Array.from((this as any).candidateActions.values()).filter(
              (action: any) => action.candidateId === duplicateId
            );
            for (const action of actions) {
              action.candidateId = resolution.primaryCandidateId;
            }
          }
        }
        
        // Delete duplicates
        for (const duplicateId of resolution.duplicateIds) {
          await this.deleteCandidate(duplicateId);
        }
      } else if (resolution.action === 'delete') {
        // Delete all specified duplicates and their related actions
        for (const duplicateId of resolution.duplicateIds) {
          // For MemStorage, remove related candidate actions
          if (this instanceof MemStorage) {
            const actionsToRemove = Array.from((this as any).candidateActions.entries()).filter(
              ([_, action]: [string, any]) => action.candidateId === duplicateId
            );
            for (const [actionId, _] of actionsToRemove) {
              (this as any).candidateActions.delete(actionId);
            }
          }
          
          await this.deleteCandidate(duplicateId);
        }
      }
      // For 'keep_separate', do nothing
      
      console.log(`Successfully resolved duplicates: ${resolution.action} for primary ${resolution.primaryCandidateId} with ${resolution.duplicateIds.length} duplicates`);
      return true;
    } catch (error) {
      console.error('Error resolving duplicates:', error);
      return false;
    }
  }

  async getSearchCriteria(id: string): Promise<SearchCriteria | undefined> {
    const [criteria] = await db.select().from(searchCriteria).where(eq(searchCriteria.id, id));
    return criteria || undefined;
  }

  async getAllSearchCriteria(): Promise<SearchCriteria[]> {
    return await db.select().from(searchCriteria);
  }

  async createSearchCriteria(insertCriteria: InsertSearchCriteria): Promise<SearchCriteria> {
    const [criteria] = await db.insert(searchCriteria).values({
      name: insertCriteria.name,
      jobType: insertCriteria.jobType || null,
      profileType: insertCriteria.profileType || null,
      experience: insertCriteria.experience || null,
      location: insertCriteria.location || null,
      technologies: insertCriteria.technologies ? JSON.stringify(insertCriteria.technologies) : null,
      additionalCriteria: insertCriteria.additionalCriteria || null,
    }).returning();
    
    return criteria;
  }

  async getCandidateActions(candidateId: string): Promise<CandidateAction[]> {
    return await db.select().from(candidateActions)
      .where(eq(candidateActions.candidateId, candidateId))
      .orderBy(desc(candidateActions.createdAt));
  }

  async createCandidateAction(insertAction: InsertCandidateAction): Promise<CandidateAction> {
    const [action] = await db.insert(candidateActions).values({
      ...insertAction,
      searchCriteriaId: insertAction.searchCriteriaId || null,
      matchScore: insertAction.matchScore || null,
    }).returning();
    
    return action;
  }

  async getCandidatesByAction(actionType: string): Promise<CandidateWithActions[]> {
    const relevantActions = await db.select().from(candidateActions)
      .where(eq(candidateActions.action, actionType));
    
    const candidateIds = Array.from(new Set(relevantActions.map(action => action.candidateId)));
    
    const candidatesWithActions = await Promise.all(
      candidateIds.map(async candidateId => {
        const candidate = await this.getCandidate(candidateId);
        if (!candidate) return null;
        
        const actions = await this.getCandidateActions(candidateId);
        const retainedAction = actions.find(a => a.action === 'retained');
        const validatedAction = actions.find(a => a.action === 'validated');
        const downloadActions = actions.filter(a => a.action === 'downloaded');
        
        return {
          ...candidate,
          actions,
          isRetained: !!retainedAction,
          isValidated: !!validatedAction,
          downloadCount: downloadActions.length,
          lastAction: actions.sort((a, b) => 
            new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime()
          )[0],
        };
      })
    );

    return candidatesWithActions.filter(c => c !== null) as CandidateWithActions[];
  }

  async getDashboardMetrics(): Promise<DashboardMetrics> {
    const allActions = await db.select().from(candidateActions);
    const allCandidates = await this.getAllCandidates();
    
    const profilesProposed = allActions.filter(a => a.action === 'proposed').length;
    const profilesDownloaded = allActions.filter(a => a.action === 'downloaded').length;
    const profilesRetained = allActions.filter(a => a.action === 'retained').length;
    const profilesValidated = allActions.filter(a => a.action === 'validated').length;
    
    const matchingRate = profilesProposed > 0 ? (profilesRetained / profilesProposed) * 100 : 0;
    const activeCvs = allCandidates.length;
    
    // Calculate job type distribution
    const jobTypeCounts = allCandidates.reduce((acc, candidate) => {
      acc[candidate.jobType] = (acc[candidate.jobType] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    const jobTypeDistribution = Object.entries(jobTypeCounts).map(([type, count]) => ({
      type: normalizeJobType(type),
      count,
      percentage: (count / activeCvs) * 100
    }));
    
    return {
      profilesProposed,
      profilesDownloaded,
      profilesRetained,
      profilesValidated,
      matchingRate: Math.round(matchingRate * 10) / 10,
      activeCvs,
      jobTypeDistribution
    };
  }

  async updateMetrics(date: Date): Promise<void> {
    const dashboardMetrics = await this.getDashboardMetrics();
    
    await db.insert(metrics).values({
      date,
      profilesProposed: dashboardMetrics.profilesProposed,
      profilesDownloaded: dashboardMetrics.profilesDownloaded,
      profilesRetained: dashboardMetrics.profilesRetained,
      profilesValidated: dashboardMetrics.profilesValidated,
      activeCvs: dashboardMetrics.activeCvs
    });
  }

  calculateMatchScore(candidate: Candidate, query: SearchQuery): number {
    let score = 0;
    let maxScore = 0;
    
    // Job type match (30 points)
    maxScore += 30;
    if (query.jobType && candidate.jobType === query.jobType) {
      score += 30;
    } else if (query.jobType) {
      score += 10; // Partial match
    }
    
    // Profile type match (20 points)
    maxScore += 20;
    if (query.profileType && candidate.profileType === query.profileType) {
      score += 20;
    }
    
    // Experience match (20 points)
    maxScore += 20;
    if (query.experience && candidate.experience) {
      const candidateRank = getExperienceLevelRank(candidate.experience);
      const queryRank = getExperienceLevelRank(query.experience);
      const expDiff = Math.abs(candidateRank - queryRank);
      if (expDiff === 0) score += 20;
      else if (expDiff === 1) score += 15;
      else if (expDiff === 2) score += 10;
      else if (expDiff <= 3) score += 5;
    }
    
    // Location match (15 points)
    maxScore += 15;
    if (query.location && candidate.location) {
      if (candidate.location.toLowerCase().includes(query.location.toLowerCase())) {
        score += 15;
      }
    }
    
    // Technology match (15 points)
    maxScore += 15;
    if (query.technologies && query.technologies.length > 0 && candidate.technologies) {
      const matchingTechs = query.technologies.filter(tech => 
        candidate.technologies.some(candidateTech => 
          candidateTech.toLowerCase().includes(tech.toLowerCase())
        )
      );
      score += (matchingTechs.length / query.technologies.length) * 15;
    }
    
    return Math.round((score / maxScore) * 100);
  }

  // Search criteria methods
  async getUserSearchCriteria(userId: string): Promise<SearchCriteria[]> {
    return await db.select().from(searchCriteria)
      .where(eq(searchCriteria.userId, userId))
      .orderBy(desc(searchCriteria.createdAt));
  }

  async getSharedSearchCriteria(): Promise<SearchCriteria[]> {
    return await db.select().from(searchCriteria)
      .where(eq(searchCriteria.isShared, true))
      .orderBy(desc(searchCriteria.createdAt));
  }

  // Search history methods
  async createSearchHistory(search: InsertSearchHistory): Promise<SearchHistoryRecord> {
    const [record] = await db.insert(searchHistory).values({
      userId: search.userId,
      searchCriteriaId: search.searchCriteriaId || null,
      searchQuery: search.searchQuery,
      resultsCount: search.resultsCount,
      executionTime: search.executionTime || null,
    }).returning();
    
    return record;
  }

  async getSearchHistory(userId?: string, limit?: number): Promise<SearchHistoryWithCriteria[]> {
    let query = db.select({
      id: searchHistory.id,
      userId: searchHistory.userId,
      searchCriteriaId: searchHistory.searchCriteriaId,
      searchQuery: searchHistory.searchQuery,
      resultsCount: searchHistory.resultsCount,
      executionTime: searchHistory.executionTime,
      createdAt: searchHistory.createdAt,
      user: {
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
      },
      searchCriteria: searchCriteria,
    })
    .from(searchHistory)
    .leftJoin(users, eq(searchHistory.userId, users.id))
    .leftJoin(searchCriteria, eq(searchHistory.searchCriteriaId, searchCriteria.id))
    .orderBy(desc(searchHistory.createdAt));

    if (userId) {
      query = query.where(eq(searchHistory.userId, userId));
    }

    if (limit) {
      query = query.limit(limit);
    }

    return await query;
  }

  async getUserSearchHistory(userId: string, limit?: number): Promise<SearchHistoryWithCriteria[]> {
    return this.getSearchHistory(userId, limit);
  }

  // User actions methods
  async createUserAction(action: InsertUserAction): Promise<UserAction> {
    const [userAction] = await db.insert(userActions).values({
      userId: action.userId,
      candidateId: action.candidateId,
      actionType: action.actionType,
      actionData: action.actionData || {},
      searchHistoryId: action.searchHistoryId || null,
      comments: action.comments || null,
    }).returning();
    
    return userAction;
  }

  async getUserActions(userId: string, candidateId?: string): Promise<UserActionWithDetails[]> {
    let query = db.select({
      id: userActions.id,
      userId: userActions.userId,
      candidateId: userActions.candidateId,
      actionType: userActions.actionType,
      actionData: userActions.actionData,
      searchHistoryId: userActions.searchHistoryId,
      comments: userActions.comments,
      createdAt: userActions.createdAt,
      user: {
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
      },
      candidate: {
        name: candidates.name,
        position: candidates.position,
        email: candidates.email,
      },
      searchHistory: {
        searchQuery: searchHistory.searchQuery,
      },
    })
    .from(userActions)
    .leftJoin(users, eq(userActions.userId, users.id))
    .leftJoin(candidates, eq(userActions.candidateId, candidates.id))
    .leftJoin(searchHistory, eq(userActions.searchHistoryId, searchHistory.id))
    .where(eq(userActions.userId, userId))
    .orderBy(desc(userActions.createdAt));

    if (candidateId) {
      query = query.where(and(
        eq(userActions.userId, userId),
        eq(userActions.candidateId, candidateId)
      ));
    }

    return await query;
  }

  async getAllUserActions(limit?: number): Promise<UserActionWithDetails[]> {
    let query = db.select({
      id: userActions.id,
      userId: userActions.userId,
      candidateId: userActions.candidateId,
      actionType: userActions.actionType,
      actionData: userActions.actionData,
      searchHistoryId: userActions.searchHistoryId,
      comments: userActions.comments,
      createdAt: userActions.createdAt,
      user: {
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
      },
      candidate: {
        name: candidates.name,
        position: candidates.position,
        email: candidates.email,
      },
      searchHistory: {
        searchQuery: searchHistory.searchQuery,
      },
    })
    .from(userActions)
    .leftJoin(users, eq(userActions.userId, users.id))
    .leftJoin(candidates, eq(userActions.candidateId, candidates.id))
    .leftJoin(searchHistory, eq(userActions.searchHistoryId, searchHistory.id))
    .orderBy(desc(userActions.createdAt));

    if (limit) {
      query = query.limit(limit);
    }

    return await query;
  }

  async getCandidateUserActions(candidateId: string): Promise<UserActionWithDetails[]> {
    return await db.select({
      id: userActions.id,
      userId: userActions.userId,
      candidateId: userActions.candidateId,
      actionType: userActions.actionType,
      actionData: userActions.actionData,
      searchHistoryId: userActions.searchHistoryId,
      comments: userActions.comments,
      createdAt: userActions.createdAt,
      user: {
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
      },
      candidate: {
        name: candidates.name,
        position: candidates.position,
        email: candidates.email,
      },
      searchHistory: {
        searchQuery: searchHistory.searchQuery,
      },
    })
    .from(userActions)
    .leftJoin(users, eq(userActions.userId, users.id))
    .leftJoin(candidates, eq(userActions.candidateId, candidates.id))
    .leftJoin(searchHistory, eq(userActions.searchHistoryId, searchHistory.id))
    .where(eq(userActions.candidateId, candidateId))
    .orderBy(desc(userActions.createdAt));
  }

  async clearAllData(): Promise<void> {
    // Clear all tables in proper order (respecting foreign key constraints)
    await db.delete(userActions);
    await db.delete(searchHistory);
    await db.delete(candidateActions);
    await db.delete(searchCriteria);
    await db.delete(candidates);
    await db.delete(users);
    await db.delete(metrics);
    console.log("Base de données PostgreSQL vidée - toutes les données supprimées");
  }
}

// Use MemStorage to avoid database connection issues
export const storage = new MemStorage();
