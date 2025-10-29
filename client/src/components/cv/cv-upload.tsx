import { useState, useMemo, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertCandidateSchema, experienceLevels, type ExperienceLevel } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { ObjectUploader } from "@/components/ObjectUploader";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import type { UploadResult } from "@uppy/core";
import { Upload, Plus, Trash2, Loader2, CheckCircle, AlertCircle, RotateCcw } from "lucide-react";

const cvUploadSchema = insertCandidateSchema.extend({
  technologiesInput: z.string().optional(),
});

type CVUploadForm = z.infer<typeof cvUploadSchema>;

const jobTypes = [
  "Infrastructure & Systèmes",
  "Développement & Ingénierie Logicielle",
  "Data & Intelligence Artificielle",
  "Gestion de Projet & Méthodes",
  "Support & Exploitation",
  "Fonctionnel & Conseil",
  "Cybersécurité",
];

const profileTypes = [
  // Profils du fichier Excel
  "Administrateur Systèmes",
  "Administrateur Réseaux",
  "Réseaux",
  "Sécurité",
  "Architecte Systèmes & Réseaux",
  "DBA",
  "Cloud",
  "VMware",
  "Ingénieur Stockage & Sauvegarde",
  "DevOps",
  "Cybersécurité",
  "Développeur Front-End",
  "Développeur Back-End",
  "Développeur Full Stack",
  "QA",
  "Tech Lead",
  "Architecte Applicatif",
  "Data Engineer",
  "Data Analyst",
  "Data Scientist",
  "Machine Learning Engineer",
  "Architecte Data",
  "Ingénieur BI",
  "Big Data",
  "Chef de Projet IT",
  "Scrum Master",
  "Product Owner",
  "PMO",
  "Delivery Manager",
  "Ingénieur Exploitation",
  "Business Analyst",
  "Consultant AMOA",
  "ITSM",
  "Analyste SOC",
  "RSSI",
  // Anciens profils existants dans la DB (pour compatibilité)
  "Architecte fonctionnel",
  "Administrateur Systèmes (Linux / Windows)",
];

// Correspondance entre types de postes et types de profils
const jobTypeToProfileTypes: Record<string, string[]> = {
  "Infrastructure & Systèmes": [
    "Administrateur Systèmes",
    "Administrateur Réseaux",
    "Réseaux",
    "Sécurité",
    "Architecte Systèmes & Réseaux",
    "DBA",
    "Cloud",
    "VMware",
    "Ingénieur Stockage & Sauvegarde",
    "DevOps",
    "Cybersécurité"
  ],
  "Développement & Ingénierie Logicielle": [
    "Développeur Front-End",
    "Développeur Back-End",
    "Développeur Full Stack",
    "QA",
    "Tech Lead",
    "Architecte Applicatif"
  ],
  "Data & Intelligence Artificielle": [
    "Data Engineer",
    "Data Analyst",
    "Data Scientist",
    "Machine Learning Engineer",
    "Architecte Data",
    "Ingénieur BI",
    "Big Data"
  ],
  "Gestion de Projet & Méthodes": [
    "Chef de Projet IT",
    "Scrum Master",
    "Product Owner",
    "PMO",
    "Delivery Manager"
  ],
  "Support & Exploitation": [
    "Ingénieur Exploitation"
  ],
  "Fonctionnel & Conseil": [
    "Business Analyst",
    "Consultant AMOA",
    "ITSM"
  ],
  "Cybersécurité": [
    "Analyste SOC",
    "RSSI"
  ]
};


// Fonction pour parser la nomenclature des noms de fichier
const parseFileNameNomenclature = (filename: string) => {
  // Format attendu: CV_EtixWay_"Trigramme"_"TypeDeProfil"_Expérience.pdf
  // Exemple: CV_EtixWay_ABF_Architecte_applicatif_senior.pdf
  const nameWithoutExtension = filename.replace(/\.[^/.]+$/, ""); // Enlever l'extension
  const parts = nameWithoutExtension.split("_");
  
  if (parts.length >= 5 && parts[0] === "CV" && (parts[1] === "EtixWay" || parts[1] === "ETixWay")) {
    const trigramme = parts[2];
    const validExperiences = ['Debutant', 'Junior', 'Junior+', 'Confirme', 'Senior', 'Expert'];
    
    // Trouver l'index de l'expérience (le dernier élément qui correspond aux niveaux valides)
    let experienceIndex = -1;
    let experience = "";
    
    for (let i = parts.length - 1; i >= 3; i--) {
      // Comparaison insensible à la casse
      const foundExperience = validExperiences.find(exp => 
        exp.toLowerCase() === parts[i].toLowerCase()
      );
      if (foundExperience) {
        experienceIndex = i;
        experience = foundExperience; // Utiliser la version normalisée
        break;
      }
    }
    
    if (experienceIndex > 3) {
      // Le profileType est tout ce qui est entre le trigramme (index 2) et l'expérience
      const profileTypeParts = parts.slice(3, experienceIndex);
      const profileType = profileTypeParts.join("_");
      
      if (trigramme && profileType && experience) {
        return {
          trigramme,
          profileType,
          experience: experience as any,
          isValid: true
        };
      }
    } else if (experienceIndex === 3) {
      // Cas où l'expérience est directement après le trigramme (pas de type de profil)
      // Ce cas ne devrait pas arriver selon la nomenclature, mais on le gère
      return { isValid: false };
    }
  }
  
  return { isValid: false };
};

export default function CVUpload() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [uploadedCVPath, setUploadedCVPath] = useState<string | null>(null);
  const [technologies, setTechnologies] = useState<string[]>([]);
  const [currentTech, setCurrentTech] = useState("");
  const [isParsing, setIsParsing] = useState(false);
  const [parsedData, setParsedData] = useState<any>(null);
  const [uploadedFiles, setUploadedFiles] = useState<Array<{
    path: string;
    filename: string;
    status: 'uploaded' | 'parsing' | 'parsed' | 'error';
    parsedData?: any;
    error?: string;
  }>>([]);
  const [isProcessingBatch, setIsProcessingBatch] = useState(false);

  const form = useForm<CVUploadForm>({
    resolver: zodResolver(cvUploadSchema),
    defaultValues: {
      name: "",
      trigramme: "",
      email: "",
      position: "",
      experience: undefined,
      location: "",
      jobType: undefined,
      profileType: undefined,
      technologies: [],
      cvFilePath: "",
    },
  });

  // Surveiller le type de poste sélectionné
  const selectedJobType = form.watch("jobType");

  // Filtrer les types de profils selon le type de poste
  const filteredProfileTypes = useMemo(() => {
    if (!selectedJobType || selectedJobType === "" || selectedJobType === "none") {
      return profileTypes;
    }
    
    const relevantProfiles = jobTypeToProfileTypes[selectedJobType] || [];
    return relevantProfiles.length > 0 ? relevantProfiles : profileTypes;
  }, [selectedJobType]);

  // Réinitialiser le type de profil si le nouveau type de poste ne contient pas le profil sélectionné
  const selectedProfileType = form.watch("profileType");
  
  useEffect(() => {
    if (selectedJobType && selectedJobType !== "" && selectedJobType !== "none" && selectedProfileType && selectedProfileType !== "" && selectedProfileType !== "none") {
      const relevantProfiles = jobTypeToProfileTypes[selectedJobType] || [];
      if (relevantProfiles.length > 0 && !relevantProfiles.includes(selectedProfileType)) {
        form.setValue("profileType", "none"); // Remettre à "none"
      }
    }
  }, [selectedJobType, selectedProfileType, form]);

  const parseCVMutation = useMutation({
    mutationFn: async ({ objectPath, filename }: { objectPath: string; filename?: string }) => {
      const response = await apiRequest("POST", "/api/cv/parse", { objectPath, filename });
      return response.json();
    },
    onSuccess: (data) => {
      setParsedData(data);
      
      // Ne pas pré-remplir automatiquement les champs, garder tout vide
      // L'utilisateur peut utiliser les données suggérées s'il le souhaite
      toast({
        title: "CV analysé",
        description: `CV traité avec confiance: ${data.confidence}%. Vous pouvez consulter les données suggérées et remplir manuellement les champs.`,
      });
      
      if (data.warnings && data.warnings.length > 0) {
        console.warn("CV parsing warnings:", data.warnings);
      }
    },
    onError: (error) => {
      console.error("CV parsing error:", error);
      toast({
        title: "Erreur d'analyse",
        description: "Impossible d'analyser automatiquement le CV. Veuillez remplir manuellement les champs.",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setIsParsing(false);
    },
  });

  const createBatchCandidatesMutation = useMutation({
    mutationFn: async () => {
      const results = [];
      
      for (const file of uploadedFiles) {
        if (file.status === 'parsed') {
          // Analyser la nomenclature du fichier pour extraire les données
          const nomenclatureData = parseFileNameNomenclature(file.filename);
          
          let candidateData;
          
          if (nomenclatureData.isValid) {
            // Utiliser les données de la nomenclature pour le classement automatique
            const profileType = nomenclatureData.profileType!;
            let jobTypeFound = "";
            
            // Déterminer automatiquement le type de poste basé sur le type de profil
            for (const [jobType, profiles] of Object.entries(jobTypeToProfileTypes)) {
              if (profiles.includes(profileType)) {
                jobTypeFound = jobType;
                break;
              }
            }
            
            candidateData = {
              name: file.filename.replace(/\.[^/.]+$/, ""), // Nom du fichier sans extension
              trigramme: nomenclatureData.trigramme!,
              email: "",
              position: profileType, // Utiliser le type de profil comme position
              experience: nomenclatureData.experience!,
              location: "",
              jobType: jobTypeFound || "",
              profileType: profileType,
              technologies: [],
              cvFilePath: file.path,
            };
          } else {
            // Fallback vers les données parsées si la nomenclature n'est pas valide
            const { suggested } = file.parsedData || {};
            candidateData = {
              name: suggested?.name || file.filename.replace(/\.[^/.]+$/, ""),
              trigramme: "",
              email: suggested?.email || "",
              position: suggested?.position || "",
              experience: suggested?.experience || "Debutant" as any,
              location: suggested?.location || "",
              jobType: suggested?.jobType || "",
              profileType: suggested?.profileType || "",
              technologies: suggested?.technologies || [],
              cvFilePath: file.path,
            };
          }
          
          try {
            const response = await apiRequest("POST", "/api/candidates", candidateData);
            
            if (!response.ok) {
              if (response.status === 409) {
                // Conflit de doublons détecté
                const errorData = await response.json();
                results.push({ 
                  success: false, 
                  file: file.filename, 
                  isDuplicate: true,
                  duplicateInfo: errorData,
                  candidateData: candidateData,
                  error: `Candidat similaire détecté: ${errorData.potentialDuplicates?.[0]?.name || 'Nom similaire'}` 
                });
              } else {
                const errorText = await response.text();
                throw new Error(`HTTP ${response.status}: ${errorText}`);
              }
            } else {
              const result = await response.json();
              results.push({ success: true, file: file.filename, candidate: result });
            }
          } catch (error) {
            results.push({ 
              success: false, 
              file: file.filename, 
              error: error instanceof Error ? error.message : 'Erreur inconnue' 
            });
          }
        }
      }
      
      return results;
    },
    onSuccess: (results) => {
      queryClient.invalidateQueries({ queryKey: ["/api/candidates"] });
      queryClient.invalidateQueries({ queryKey: ["/api/metrics"] });
      
      const successful = results.filter(r => r.success).length;
      const duplicates = results.filter(r => r.isDuplicate).length;
      const errors = results.filter(r => !r.success && !r.isDuplicate).length;
      
      let description = `${successful} candidat(s) créé(s) avec succès`;
      if (duplicates > 0) {
        description += `, ${duplicates} doublon(s) détecté(s)`;
      }
      if (errors > 0) {
        description += `, ${errors} erreur(s)`;
      }
      
      toast({
        title: "Traitement des CVs terminé",
        description,
        variant: duplicates > 0 ? "default" : successful > 0 ? "default" : "destructive",
      });
      
      // Afficher les détails des doublons dans la console pour debug
      const duplicateResults = results.filter(r => r.isDuplicate);
      if (duplicateResults.length > 0) {
        console.log("Doublons détectés:", duplicateResults);
        
        // Afficher une notification détaillée pour les doublons
        const duplicateNames = duplicateResults.map(r => r.file).join(", ");
        toast({
          title: `${duplicates} doublon(s) détecté(s)`,
          description: `Fichiers: ${duplicateNames}. Les candidats similaires existent déjà dans la base.`,
          variant: "destructive",
        });
      }
      
      // Reset après succès (seulement si tous les candidats ont été traités)
      if (successful > 0 || duplicates > 0 || errors > 0) {
        setUploadedFiles([]);
        setUploadedCVPath(null);
        setParsedData(null);
      }
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Erreur lors de la création des candidats",
        variant: "destructive",
      });
    },
  });

  const createCandidateMutation = useMutation({
    mutationFn: async (data: CVUploadForm) => {
      const candidateData = {
        ...data,
        technologies,
        cvFilePath: uploadedCVPath || "",
      };
      delete candidateData.technologiesInput;
      
      const response = await apiRequest("POST", "/api/candidates", candidateData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/candidates"] });
      queryClient.invalidateQueries({ queryKey: ["/api/metrics"] });
      toast({
        title: "CV ajouté",
        description: "Le candidat a été ajouté à EtixSkills",
      });
      form.reset();
      setTechnologies([]);
      setUploadedCVPath(null);
      setParsedData(null);
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible d'ajouter le candidat",
        variant: "destructive",
      });
    },
  });

  const handleGetUploadParameters = async () => {
    const response = await apiRequest("POST", "/api/objects/upload", {});
    const data = await response.json();
    return {
      method: "PUT" as const,
      url: data.uploadURL,
    };
  };

  const processNewFiles = async (newFiles: typeof uploadedFiles) => {
    for (const file of newFiles) {
      // Mettre à jour le statut à 'parsing' pour ce fichier spécifique
      setUploadedFiles(prev => prev.map(f => 
        f.path === file.path ? { ...f, status: 'parsing' } : f
      ));

      try {
        const response = await apiRequest("POST", "/api/cv/parse", { 
          objectPath: file.path, 
          filename: file.filename 
        });
        const parsedData = await response.json();

        // Mettre à jour avec les données parsées
        setUploadedFiles(prev => prev.map(f => 
          f.path === file.path ? { 
            ...f, 
            status: 'parsed', 
            parsedData: parsedData 
          } : f
        ));

      } catch (error) {
        // Mettre à jour avec l'erreur
        setUploadedFiles(prev => prev.map(f => 
          f.path === file.path ? { 
            ...f, 
            status: 'error', 
            error: error instanceof Error ? error.message : 'Erreur de parsing'
          } : f
        ));
      }
    }

    setIsProcessingBatch(false);
    toast({
      title: "Analyse terminée",
      description: `${newFiles.length} nouveau(x) fichier(s) traité(s). Vous pouvez maintenant créer les candidats.`,
    });
  };

  const processAllFiles = async (files: typeof uploadedFiles) => {
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      
      // Mettre à jour le statut à 'parsing'
      setUploadedFiles(prev => prev.map((f, index) => 
        index === i ? { ...f, status: 'parsing' } : f
      ));

      try {
        const response = await apiRequest("POST", "/api/cv/parse", { 
          objectPath: file.path, 
          filename: file.filename 
        });
        const parsedData = await response.json();

        // Mettre à jour avec les données parsées
        setUploadedFiles(prev => prev.map((f, index) => 
          index === i ? { 
            ...f, 
            status: 'parsed', 
            parsedData: parsedData 
          } : f
        ));

      } catch (error) {
        // Mettre à jour avec l'erreur
        setUploadedFiles(prev => prev.map((f, index) => 
          index === i ? { 
            ...f, 
            status: 'error', 
            error: error instanceof Error ? error.message : 'Erreur de parsing'
          } : f
        ));
      }
    }

    setIsProcessingBatch(false);
    toast({
      title: "Analyse terminée",
      description: `${files.length} fichier(s) traité(s). Vous pouvez maintenant créer les candidats.`,
    });
  };

  const handleUploadComplete = (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
    if (result.successful && result.successful.length > 0) {
      const newFiles = result.successful.map(file => ({
        path: file.uploadURL || '',
        filename: file.name || '',
        status: 'uploaded' as const
      })).filter(newFile => 
        // Éviter les doublons basés sur le nom du fichier
        !uploadedFiles.some(existing => existing.filename === newFile.filename)
      );

      // Analyser le premier fichier uploadé pour pré-remplir les champs selon la nomenclature
      if (newFiles.length > 0) {
        const firstFile = newFiles[0];
        const nomenclatureData = parseFileNameNomenclature(firstFile.filename);
        
        if (nomenclatureData.isValid) {
          // Pré-remplir automatiquement les champs selon la nomenclature
          form.setValue("trigramme", nomenclatureData.trigramme!);
          form.setValue("profileType", nomenclatureData.profileType!);
          form.setValue("experience", nomenclatureData.experience!);
          
          // Déterminer automatiquement le type de poste basé sur le type de profil
          const profileType = nomenclatureData.profileType!;
          let jobTypeFound = "";
          
          // Parcourir les associations pour trouver le bon type de poste
          for (const [jobType, profiles] of Object.entries(jobTypeToProfileTypes)) {
            if (profiles.includes(profileType)) {
              jobTypeFound = jobType;
              break;
            }
          }
          
          if (jobTypeFound) {
            form.setValue("jobType", jobTypeFound);
          }
          
          setUploadedCVPath(firstFile.path);
          
          toast({
            title: "Nomenclature détectée",
            description: `CV classé automatiquement: ${nomenclatureData.trigramme} - ${nomenclatureData.profileType} - ${nomenclatureData.experience}`,
          });
        } else {
          toast({
            title: "Nomenclature non reconnue",
            description: "Le nom du fichier ne respecte pas le format CV_EtixWay_Trigramme_TypeDeProfil_Experience. Veuillez remplir manuellement.",
            variant: "destructive",
          });
        }
      }

      // Ajouter les nouveaux fichiers à la liste existante au lieu de remplacer
      setUploadedFiles(prev => [...prev, ...newFiles]);
      setIsProcessingBatch(true);

      // Démarrer l'analyse automatique seulement des nouveaux CVs
      processNewFiles(newFiles);
    }
  };

  const addTechnology = () => {
    if (currentTech.trim() && !technologies.includes(currentTech.trim())) {
      setTechnologies([...technologies, currentTech.trim()]);
      setCurrentTech("");
    }
  };

  const removeTechnology = (index: number) => {
    setTechnologies(technologies.filter((_, i) => i !== index));
  };

  const onSubmit = (data: CVUploadForm) => {
    // Traiter les valeurs "none" comme des champs vides, avec fallback pour experience
    const cleanedData = {
      ...data,
      jobType: data.jobType === "none" ? "" : data.jobType,
      profileType: data.profileType === "none" ? "" : data.profileType,
      experience: (!data.experience || (data.experience as any) === "none") ? "Debutant" as any : data.experience,
    };

    // Générer le nom de fichier selon la nomenclature standardisée
    // Format: CV_EtixWay_"Trigramme"_"TypeDeProfil"_Expérience
    if (cleanedData.trigramme && cleanedData.profileType && cleanedData.experience) {
      const standardizedFileName = `CV_EtixWay_${cleanedData.trigramme.toUpperCase()}_${cleanedData.profileType.replace(/[^a-zA-Z0-9]/g, '')}_${cleanedData.experience}`;
      
      // Ajouter l'extension si nécessaire (.pdf par défaut)
      const finalFileName = standardizedFileName.endsWith('.pdf') ? standardizedFileName : `${standardizedFileName}.pdf`;
      
      // Stocker le nom standardisé pour la nomenclature
      cleanedData.cvFilePath = finalFileName;
    }

    createCandidateMutation.mutate(cleanedData);
  };

  const handleReset = () => {
    // Réinitialiser avec les valeurs par défaut correctes
    form.reset({
      name: "",
      trigramme: "",
      email: "",
      position: "",
      experience: undefined,
      location: "",
      jobType: undefined,
      profileType: undefined,
      technologies: [],
      cvFilePath: "",
    });
    
    // Réinitialiser les états
    setTechnologies([]);
    setCurrentTech("");
    setUploadedCVPath(null);
    setParsedData(null);
    setUploadedFiles([]);
    setIsProcessingBatch(false);
    
    toast({
      title: "Formulaire réinitialisé",
      description: "Tous les champs ont été vidés",
    });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Importer un nouveau CV</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Bouton de réinitialisation en haut */}
              <div className="flex justify-end">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={handleReset}
                  data-testid="button-reset-cv-form"
                >
                  <RotateCcw className="mr-2 h-4 w-4" />
                  Réinitialiser
                </Button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* 1. Nom complet */}
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nom complet</FormLabel>
                      <FormControl>
                        <Input {...field} data-testid="input-candidate-name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* 2. Trigramme */}
                <FormField
                  control={form.control}
                  name="trigramme"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Trigramme (3 lettres)</FormLabel>
                      <FormControl>
                        <Input {...field} maxLength={3} placeholder="Ex: ABC" data-testid="input-candidate-trigramme" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* 3. Email */}
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email (optionnel)</FormLabel>
                      <FormControl>
                        <Input type="email" {...field} value={field.value || ""} data-testid="input-candidate-email" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* 3. Type de poste */}
                <FormField
                  control={form.control}
                  name="jobType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Type de Poste</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value || undefined}>
                        <FormControl>
                          <SelectTrigger data-testid="select-job-type">
                            <SelectValue placeholder="Sélectionner un type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="none">-- Aucun --</SelectItem>
                          {jobTypes.map((type) => (
                            <SelectItem key={type} value={type}>{type}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* 4. Type de profil */}
                <FormField
                  control={form.control}
                  name="profileType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Type de Profil</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value || undefined}>
                        <FormControl>
                          <SelectTrigger data-testid="select-profile-type">
                            <SelectValue placeholder="Sélectionner un profil" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="none">-- Aucun --</SelectItem>
                          {filteredProfileTypes.map((type) => (
                            <SelectItem key={type} value={type}>{type}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* 5. Niveau expérience */}
                <FormField
                  control={form.control}
                  name="experience"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Niveau d'expérience</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value || undefined}>
                        <FormControl>
                          <SelectTrigger data-testid="select-experience-level">
                            <SelectValue placeholder="Sélectionner un niveau" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="none">-- Aucun --</SelectItem>
                          {experienceLevels.map((level) => (
                            <SelectItem key={level} value={level}>{level}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Localisation (gardé pour complétude) */}
                <FormField
                  control={form.control}
                  name="location"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Localisation</FormLabel>
                      <FormControl>
                        <Input {...field} data-testid="input-candidate-location" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="space-y-4">
                <FormLabel>Technologies & Compétences</FormLabel>
                <div className="flex space-x-2">
                  <Input
                    placeholder="Ajouter une technologie..."
                    value={currentTech}
                    onChange={(e) => setCurrentTech(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), addTechnology())}
                    data-testid="input-technology"
                  />
                  <Button type="button" onClick={addTechnology} data-testid="button-add-technology">
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {technologies.map((tech, index) => (
                    <div key={index} className="flex items-center space-x-1 bg-secondary px-2 py-1 rounded-md">
                      <span className="text-sm">{tech}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-4 w-4 p-0"
                        onClick={() => removeTechnology(index)}
                        data-testid={`button-remove-technology-${index}`}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <FormLabel>Fichiers CV</FormLabel>
                <div className="border-2 border-dashed border-border rounded-lg p-6 text-center">
                  {uploadedFiles.length > 0 ? (
                    <div className="space-y-4">
                      <div className="text-left">
                        <h4 className="font-medium mb-3">Fichiers uploadés ({uploadedFiles.length})</h4>
                        <div className="space-y-2 max-h-60 overflow-y-auto">
                          {uploadedFiles.map((file, index) => (
                            <div key={index} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                              <div className="flex items-center space-x-2">
                                <div className="flex items-center space-x-2">
                                  {file.status === 'uploaded' && <div className="w-2 h-2 bg-blue-500 rounded-full"></div>}
                                  {file.status === 'parsing' && <Loader2 className="w-4 h-4 animate-spin text-blue-600" />}
                                  {file.status === 'parsed' && <CheckCircle className="w-4 h-4 text-green-600" />}
                                  {file.status === 'error' && <AlertCircle className="w-4 h-4 text-red-600" />}
                                </div>
                                <div>
                                  <p className="text-sm font-medium">{file.filename}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {file.status === 'uploaded' && 'Uploadé'}
                                    {file.status === 'parsing' && 'Analyse en cours...'}
                                    {file.status === 'parsed' && `Analysé (${file.parsedData?.confidence || 0}% confiance)`}
                                    {file.status === 'error' && `Erreur: ${file.error}`}
                                  </p>
                                </div>
                              </div>
                              {file.status === 'parsed' && file.parsedData?.suggested && (
                                <div className="text-xs text-right">
                                  {file.parsedData.suggested.name && <p>{file.parsedData.suggested.name}</p>}
                                  {file.parsedData.suggested.position && <p className="text-muted-foreground">{file.parsedData.suggested.position}</p>}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                      
                      {/* Bouton pour créer tous les candidats */}
                      {uploadedFiles.some(f => f.status === 'parsed') && !isProcessingBatch && (
                        <Button 
                          onClick={() => createBatchCandidatesMutation.mutate()}
                          disabled={createBatchCandidatesMutation.isPending}
                          className="w-full"
                          data-testid="button-create-all-candidates"
                        >
                          {createBatchCandidatesMutation.isPending 
                            ? "Insertion en cours..." 
                            : `Insérer tous les CV dans la base (${uploadedFiles.filter(f => f.status === 'parsed').length})`
                          }
                        </Button>
                      )}
                      
                      {/* Bouton pour uploader d'autres fichiers */}
                      <ObjectUploader
                        maxNumberOfFiles={20}
                        maxFileSize={10485760} // 10MB
                        onGetUploadParameters={handleGetUploadParameters}
                        onComplete={handleUploadComplete}
                        buttonClassName="bg-secondary text-secondary-foreground hover:bg-secondary/90"
                      >
                        <Plus className="mr-2 h-4 w-4" />
                        Ajouter d'autres fichiers
                      </ObjectUploader>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <Upload className="mx-auto h-12 w-12 text-muted-foreground" />
                      <div>
                        <ObjectUploader
                          maxNumberOfFiles={20}
                          maxFileSize={10485760} // 10MB
                          onGetUploadParameters={handleGetUploadParameters}
                          onComplete={handleUploadComplete}
                          buttonClassName="bg-primary text-primary-foreground hover:bg-primary/90"
                        >
                          <Upload className="mr-2 h-4 w-4" />
                          Télécharger CV (plusieurs fichiers)
                        </ObjectUploader>
                        <p className="text-xs text-muted-foreground mt-2">
                          PDF, DOC, DOCX - Maximum 10MB par fichier - Jusqu'à 20 fichiers
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Section d'état de l'analyse CV */}
              {(isParsing || parsedData) && (
                <div className="border rounded-lg p-4 bg-muted/50">
                  <div className="flex items-center space-x-2 mb-3">
                    {isParsing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                        <span className="text-sm font-medium">Analyse automatique en cours...</span>
                      </>
                    ) : parsedData && parsedData.confidence > 30 ? (
                      <>
                        <CheckCircle className="h-4 w-4 text-green-600" />
                        <span className="text-sm font-medium text-green-600">
                          Champs détectés (confiance: {parsedData.confidence}%)
                        </span>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="h-4 w-4 text-orange-600" />
                        <span className="text-sm font-medium text-orange-600">
                          Analyse de faible confiance ({parsedData?.confidence || 0}%)
                        </span>
                      </>
                    )}
                  </div>

                  {parsedData && parsedData.suggested && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                      {parsedData.suggested.name && (
                        <div className="bg-white p-2 rounded border">
                          <span className="font-medium">Nom:</span> {parsedData.suggested.name}
                        </div>
                      )}
                      {parsedData.suggested.position && (
                        <div className="bg-white p-2 rounded border">
                          <span className="font-medium">Poste:</span> {parsedData.suggested.position}
                        </div>
                      )}
                      {parsedData.suggested.experience !== undefined && (
                        <div className="bg-white p-2 rounded border">
                          <span className="font-medium">Exp:</span> {parsedData.suggested.experience}
                        </div>
                      )}
                      {parsedData.suggested.location && (
                        <div className="bg-white p-2 rounded border">
                          <span className="font-medium">Lieu:</span> {parsedData.suggested.location}
                        </div>
                      )}
                      {parsedData.suggested.technologies && parsedData.suggested.technologies.length > 0 && (
                        <div className="bg-white p-2 rounded border col-span-2 md:col-span-4">
                          <span className="font-medium">Technologies:</span> {parsedData.suggested.technologies.join(", ")}
                        </div>
                      )}
                    </div>
                  )}

                  {parsedData && parsedData.warnings && parsedData.warnings.length > 0 && (
                    <div className="mt-2 text-xs text-orange-600">
                      <span className="font-medium">Avertissements:</span> {parsedData.warnings.join(", ")}
                    </div>
                  )}
                </div>
              )}

              <Button 
                type="submit" 
                className="w-full" 
                disabled={createCandidateMutation.isPending || !uploadedCVPath || isParsing}
                data-testid="button-submit-candidate"
              >
                {createCandidateMutation.isPending 
                  ? "Ajout en cours..." 
                  : isParsing 
                  ? "Analyse en cours..." 
                  : "Ajouter le candidat"
                }
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
