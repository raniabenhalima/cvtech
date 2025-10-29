import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  insertCandidateSchema, 
  insertSearchCriteriaSchema,
  insertCandidateActionSchema,
  searchSchema,
  type DuplicateResolution
} from "@shared/schema";
import { z } from "zod";
import { ObjectStorageService } from "./objectStorage";
import { seedDatabase } from "./seed-data";
import { parseCV, type CVParseInput } from "./cvParser";

export async function registerRoutes(app: Express): Promise<Server> {
  const objectStorage = new ObjectStorageService();
  
  // Development seed data endpoint
  app.post("/api/seed-data", async (req, res) => {
    try {
      if (process.env.NODE_ENV !== 'development') {
        return res.status(403).json({ error: "Seed data only available in development" });
      }
      
      await seedDatabase();
      res.json({ success: true, message: "Base de données ensemencée avec succès" });
    } catch (error) {
      console.error("Error seeding database:", error);
      res.status(500).json({ error: "Erreur lors de l'ensemencement" });
    }
  });

  // Object storage upload endpoint
  app.post("/api/objects/upload", async (req, res) => {
    try {
      const uploadURL = await objectStorage.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error getting upload URL:", error);
      res.status(500).json({ error: "Failed to get upload URL" });
    }
  });

  // CV serving endpoint - converts GCS URLs to proper object paths
  app.get("/api/cv/:candidateId", async (req, res) => {
    try {
      const candidateId = req.params.candidateId;
      
      // Get candidate CV path from database
      const candidate = await storage.getCandidate(candidateId);
      if (!candidate || !candidate.cvFilePath) {
        return res.status(404).json({ error: "CV not found" });
      }
      
      // Normalize the GCS URL to proper object path
      const normalizedPath = objectStorage.normalizeObjectEntityPath(candidate.cvFilePath);
      
      // Get and serve the file
      const objectFile = await objectStorage.getObjectEntityFile(normalizedPath);
      objectStorage.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error serving CV:", error);
      res.status(404).json({ error: "CV not found" });
    }
  });

  // Object serving endpoint
  app.get("/objects/:objectPath(*)", async (req, res) => {
    try {
      const objectFile = await objectStorage.getObjectEntityFile(req.path);
      objectStorage.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error serving object:", error);
      res.status(404).json({ error: "Object not found" });
    }
  });

  // Dashboard metrics
  app.get("/api/metrics", async (req, res) => {
    try {
      const metrics = await storage.getDashboardMetrics();
      res.json(metrics);
    } catch (error) {
      console.error("Error fetching metrics:", error);
      res.status(500).json({ error: "Failed to fetch metrics" });
    }
  });

  // Users endpoints
  app.get("/api/users", async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  app.get("/api/users/:id", async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ error: "Failed to fetch user" });
    }
  });

  // Candidates endpoints
  app.get("/api/candidates", async (req, res) => {
    try {
      const candidates = await storage.getAllCandidates();
      res.json(candidates);
    } catch (error) {
      console.error("Error fetching candidates:", error);
      res.status(500).json({ error: "Failed to fetch candidates" });
    }
  });

  app.get("/api/candidates/:id", async (req, res) => {
    try {
      const candidate = await storage.getCandidate(req.params.id);
      if (!candidate) {
        return res.status(404).json({ error: "Candidate not found" });
      }
      
      const actions = await storage.getCandidateActions(candidate.id);
      const retainedAction = actions.find(a => a.action === 'retained');
      const validatedAction = actions.find(a => a.action === 'validated');
      const downloadActions = actions.filter(a => a.action === 'downloaded');
      
      const candidateWithActions = {
        ...candidate,
        actions,
        isRetained: !!retainedAction,
        isValidated: !!validatedAction,
        downloadCount: downloadActions.length,
        lastAction: actions.sort((a, b) => 
          new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime()
        )[0],
      };
      
      res.json(candidateWithActions);
    } catch (error) {
      console.error("Error fetching candidate:", error);
      res.status(500).json({ error: "Failed to fetch candidate" });
    }
  });

  app.post("/api/candidates", async (req, res) => {
    try {
      const candidateData = insertCandidateSchema.parse(req.body);
      
      // Check for duplicates before creation unless forced
      const forceCreate = req.query.force === 'true';
      if (!forceCreate) {
        const potentialDuplicates = await storage.checkForDuplicateBeforeCreate(candidateData);
        if (potentialDuplicates.length > 0) {
          return res.status(409).json({
            error: "Des candidats similaires existent déjà",
            potentialDuplicates,
            suggestions: [
              "Vérifiez si ce candidat existe déjà dans la base",
              "Fusionnez avec un candidat existant si approprié",
              "Ajoutez ?force=true pour créer malgré les doublons"
            ]
          });
        }
      }
      
      const candidate = await storage.createCandidate(candidateData);
      res.status(201).json(candidate);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error creating candidate:", error);
      res.status(500).json({ error: "Failed to create candidate" });
    }
  });

  app.put("/api/candidates/:id", async (req, res) => {
    try {
      const updates = insertCandidateSchema.partial().parse(req.body);
      const candidate = await storage.updateCandidate(req.params.id, updates);
      if (!candidate) {
        return res.status(404).json({ error: "Candidate not found" });
      }
      res.json(candidate);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error updating candidate:", error);
      res.status(500).json({ error: "Failed to update candidate" });
    }
  });

  // Clear database endpoint for testing (BEFORE the :id route)
  app.delete("/api/candidates/clear-all", async (req, res) => {
    try {
      await storage.clearAllData();
      res.json({ success: true, message: "Base de données vidée avec succès" });
    } catch (error) {
      console.error("Error clearing database:", error);
      res.status(500).json({ error: "Failed to clear database" });
    }
  });

  app.delete("/api/candidates/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteCandidate(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Candidate not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting candidate:", error);
      res.status(500).json({ error: "Failed to delete candidate" });
    }
  });

  // Duplicate management endpoints
  app.get("/api/duplicates", async (req, res) => {
    try {
      const duplicateResult = await storage.detectDuplicates();
      res.json(duplicateResult);
    } catch (error) {
      console.error("Error detecting duplicates:", error);
      res.status(500).json({ error: "Failed to detect duplicates" });
    }
  });

  app.post("/api/duplicates/resolve", async (req, res) => {
    try {
      const resolutionSchema = z.object({
        action: z.enum(['merge', 'delete', 'keep_separate']),
        primaryCandidateId: z.string(),
        duplicateIds: z.array(z.string()),
        mergedData: insertCandidateSchema.partial().optional()
      });
      
      const resolution: DuplicateResolution = resolutionSchema.parse(req.body);
      const success = await storage.resolveDuplicates(resolution);
      
      if (success) {
        res.json({ success: true, message: "Doublons traités avec succès" });
      } else {
        res.status(400).json({ error: "Échec du traitement des doublons" });
      }
    } catch (error) {
      console.error("Error resolving duplicates:", error);
      res.status(500).json({ error: "Failed to resolve duplicates" });
    }
  });

  app.post("/api/candidates/check-duplicates", async (req, res) => {
    try {
      const candidateData = insertCandidateSchema.parse(req.body);
      const potentialDuplicates = await storage.checkForDuplicateBeforeCreate(candidateData);
      res.json({ 
        hasDuplicates: potentialDuplicates.length > 0,
        potentialDuplicates,
        suggestions: potentialDuplicates.length > 0 
          ? ["Vérifiez si ce candidat existe déjà", "Fusionnez avec un candidat existant si approprié"]
          : []
      });
    } catch (error) {
      console.error("Error checking for duplicates:", error);
      res.status(500).json({ error: "Failed to check for duplicates" });
    }
  });

  // CV parsing endpoint
  app.post("/api/cv/parse", async (req, res) => {
    try {
      // Validation schema for CV parse request
      const cvParseSchema = z.object({
        objectPath: z.string().min(1, "Object path is required"),
        filename: z.string().optional()
      });

      const { objectPath, filename } = cvParseSchema.parse(req.body);
      
      // Security validation: ensure objectPath is from our object storage namespace
      const normalizedPath = objectStorage.normalizeObjectEntityPath(objectPath);
      if (!normalizedPath.startsWith("/objects/")) {
        return res.status(400).json({ 
          error: "Chemin d'objet invalide. Le fichier doit être uploadé via notre système." 
        });
      }
      
      // Basic file type validation
      const supportedExtensions = ['.pdf', '.docx'];
      const fileExtension = filename ? 
        filename.toLowerCase().substring(filename.lastIndexOf('.')) :
        objectPath.toLowerCase().substring(objectPath.lastIndexOf('.'));
      
      if (!supportedExtensions.includes(fileExtension)) {
        return res.status(400).json({ 
          error: "Type de fichier non supporté. Utilisez PDF ou DOCX." 
        });
      }

      // Parse the CV
      const parseResult = await parseCV({ objectPath, filename });
      
      res.json(parseResult);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error parsing CV:", error);
      res.status(500).json({ 
        error: "Erreur lors du parsing du CV",
        details: error instanceof Error ? error.message : "Erreur inconnue"
      });
    }
  });

  // Search endpoint
  app.post("/api/search", async (req, res) => {
    try {
      const searchQuery = searchSchema.parse(req.body);
      const results = await storage.searchCandidates(searchQuery);
      res.json(results);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error searching candidates:", error);
      res.status(500).json({ error: "Failed to search candidates" });
    }
  });

  // Search criteria endpoints
  app.get("/api/search-criteria", async (req, res) => {
    try {
      const criteria = await storage.getAllSearchCriteria();
      res.json(criteria);
    } catch (error) {
      console.error("Error fetching search criteria:", error);
      res.status(500).json({ error: "Failed to fetch search criteria" });
    }
  });

  app.post("/api/search-criteria", async (req, res) => {
    try {
      const criteriaData = insertSearchCriteriaSchema.parse(req.body);
      const criteria = await storage.createSearchCriteria(criteriaData);
      res.status(201).json(criteria);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error creating search criteria:", error);
      res.status(500).json({ error: "Failed to create search criteria" });
    }
  });

  // Candidate actions endpoints
  app.get("/api/candidates/:id/actions", async (req, res) => {
    try {
      const actions = await storage.getCandidateActions(req.params.id);
      res.json(actions);
    } catch (error) {
      console.error("Error fetching candidate actions:", error);
      res.status(500).json({ error: "Failed to fetch candidate actions" });
    }
  });

  app.post("/api/candidates/:id/actions", async (req, res) => {
    try {
      const actionData = insertCandidateActionSchema.parse({
        ...req.body,
        candidateId: req.params.id
      });
      const action = await storage.createCandidateAction(actionData);
      res.status(201).json(action);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error creating candidate action:", error);
      res.status(500).json({ error: "Failed to create candidate action" });
    }
  });

  // Get candidates by action type
  app.get("/api/candidates/by-action/:action", async (req, res) => {
    try {
      const candidates = await storage.getCandidatesByAction(req.params.action);
      res.json(candidates);
    } catch (error) {
      console.error("Error fetching candidates by action:", error);
      res.status(500).json({ error: "Failed to fetch candidates by action" });
    }
  });

  // CV file upload completion endpoint
  app.put("/api/candidates/:id/cv-file", async (req, res) => {
    try {
      const { cvFileURL } = req.body;
      if (!cvFileURL) {
        return res.status(400).json({ error: "cvFileURL is required" });
      }

      const objectPath = objectStorage.normalizeObjectEntityPath(cvFileURL);
      const candidate = await storage.updateCandidate(req.params.id, {
        cvFilePath: objectPath
      });

      if (!candidate) {
        return res.status(404).json({ error: "Candidate not found" });
      }

      res.json({ objectPath, candidate });
    } catch (error) {
      console.error("Error updating CV file path:", error);
      res.status(500).json({ error: "Failed to update CV file" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
