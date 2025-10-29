import React, { useState, useMemo, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { searchSchema, experienceLevels } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Search, RotateCcw, Plus, Trash2 } from "lucide-react";
import type { SearchQuery } from "@shared/schema";

interface AdvancedSearchFormProps {
  onSearch: (query: SearchQuery) => void;
  onReset: () => void;
  isLoading?: boolean;
}

const jobTypes = [
  { value: "all", label: "Tous les postes" },
  { value: "Infrastructure & Systèmes", label: "Infrastructure & Systèmes" },
  { value: "Développement & Ingénierie Logicielle", label: "Développement & Ingénierie Logicielle" },
  { value: "Data & Intelligence Artificielle", label: "Data & Intelligence Artificielle" },
  { value: "Gestion de Projet & Méthodes", label: "Gestion de Projet & Méthodes" },
  { value: "Support & Exploitation", label: "Support & Exploitation" },
  { value: "Fonctionnel & Conseil", label: "Fonctionnel & Conseil" },
  { value: "Cybersécurité", label: "Cybersécurité" },
];

const profileTypes = [
  { value: "all", label: "Tous les profils" },
  // Profils du fichier Excel
  { value: "Administrateur Systèmes", label: "Administrateur Systèmes" },
  { value: "Administrateur Réseaux", label: "Administrateur Réseaux" },
  { value: "Réseaux", label: "Réseaux" },
  { value: "Sécurité", label: "Sécurité" },
  { value: "Architecte Systèmes & Réseaux", label: "Architecte Systèmes & Réseaux" },
  { value: "DBA", label: "DBA" },
  { value: "Cloud", label: "Cloud" },
  { value: "VMware", label: "VMware" },
  { value: "Ingénieur Stockage & Sauvegarde", label: "Ingénieur Stockage & Sauvegarde" },
  { value: "DevOps", label: "DevOps" },
  { value: "Cybersécurité", label: "Cybersécurité" },
  { value: "Développeur Front-End", label: "Développeur Front-End" },
  { value: "Développeur Back-End", label: "Développeur Back-End" },
  { value: "Développeur Full Stack", label: "Développeur Full Stack" },
  { value: "QA", label: "QA" },
  { value: "Tech Lead", label: "Tech Lead" },
  { value: "Architecte Applicatif", label: "Architecte Applicatif" },
  { value: "Data Engineer", label: "Data Engineer" },
  { value: "Data Analyst", label: "Data Analyst" },
  { value: "Data Scientist", label: "Data Scientist" },
  { value: "Machine Learning Engineer", label: "Machine Learning Engineer" },
  { value: "Architecte Data", label: "Architecte Data" },
  { value: "Ingénieur BI", label: "Ingénieur BI" },
  { value: "Big Data", label: "Big Data" },
  { value: "Chef de Projet IT", label: "Chef de Projet IT" },
  { value: "Scrum Master", label: "Scrum Master" },
  { value: "Product Owner", label: "Product Owner" },
  { value: "PMO", label: "PMO" },
  { value: "Delivery Manager", label: "Delivery Manager" },
  { value: "Ingénieur Exploitation", label: "Ingénieur Exploitation" },
  { value: "Business Analyst", label: "Business Analyst" },
  { value: "Consultant AMOA", label: "Consultant AMOA" },
  { value: "ITSM", label: "ITSM" },
  { value: "Analyste SOC", label: "Analyste SOC" },
  { value: "RSSI", label: "RSSI" },
  // Anciens profils existants dans la DB (pour compatibilité)
  { value: "Architecte fonctionnel", label: "Architecte fonctionnel" },
  { value: "Administrateur Systèmes (Linux / Windows)", label: "Administrateur Systèmes (Linux / Windows)" },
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


export default function AdvancedSearchForm({ onSearch, onReset, isLoading = false }: AdvancedSearchFormProps) {
  const [technologies, setTechnologies] = useState<string[]>([]);
  const [currentTech, setCurrentTech] = useState("");

  const form = useForm<SearchQuery>({
    resolver: zodResolver(searchSchema),
    defaultValues: {
      jobType: undefined,
      profileType: undefined,
      experience: undefined,
      technologies: [],
      additionalCriteria: "",
    },
  });

  // Surveiller le type de poste sélectionné
  const selectedJobType = form.watch("jobType");

  // Filtrer les types de profils selon le type de poste
  const filteredProfileTypes = useMemo(() => {
    if (!selectedJobType) {
      return profileTypes;
    }
    
    const relevantProfiles = jobTypeToProfileTypes[selectedJobType] || [];
    return relevantProfiles.length > 0 ? relevantProfiles.map(profile => ({ value: profile, label: profile })) : profileTypes;
  }, [selectedJobType]);

  // Réinitialiser le type de profil si le nouveau type de poste ne contient pas le profil sélectionné
  const selectedProfileType = form.watch("profileType");
  
  // Effet pour réinitialiser le type de profil quand le type de poste change
  useEffect(() => {
    if (selectedJobType && selectedProfileType) {
      const relevantProfiles = jobTypeToProfileTypes[selectedJobType] || [];
      if (relevantProfiles.length > 0 && !relevantProfiles.includes(selectedProfileType)) {
        form.setValue("profileType", undefined);
      }
    }
  }, [selectedJobType, selectedProfileType, form]);

  const addTechnology = () => {
    if (currentTech.trim() && !technologies.includes(currentTech.trim())) {
      const newTechnologies = [...technologies, currentTech.trim()];
      setTechnologies(newTechnologies);
      setCurrentTech("");
    }
  };

  const removeTechnology = (index: number) => {
    const newTechnologies = technologies.filter((_, i) => i !== index);
    setTechnologies(newTechnologies);
  };

  const onSubmit = (data: SearchQuery) => {
    const searchQuery: Partial<SearchQuery> = {
      technologies,
    };
    
    // Only include selected values
    if (data.jobType) {
      searchQuery.jobType = data.jobType;
    }
    if (data.profileType) {
      searchQuery.profileType = data.profileType;
    }
    if (data.experience) {
      searchQuery.experience = data.experience;
    }
    if (data.additionalCriteria && data.additionalCriteria.trim()) {
      searchQuery.additionalCriteria = data.additionalCriteria.trim();
    }
    
    // Only include technologies if there are any
    if (technologies.length > 0) {
      searchQuery.technologies = technologies;
    } else {
      delete searchQuery.technologies;
    }
    
    onSearch(searchQuery as SearchQuery);
  };

  const handleReset = () => {
    form.reset({
      jobType: undefined,
      profileType: undefined,
      experience: undefined,
      technologies: [],
      additionalCriteria: "",
    });
    setTechnologies([]);
    setCurrentTech("");
    onReset();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <FormField
            control={form.control}
            name="jobType"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Type de Poste</FormLabel>
                <Select onValueChange={field.onChange} value={field.value || ""}>
                  <FormControl>
                    <SelectTrigger data-testid="select-search-job-type">
                      <SelectValue placeholder="Sélectionner un type de poste" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {jobTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="profileType"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Type de Profil</FormLabel>
                <Select onValueChange={field.onChange} value={field.value || ""}>
                  <FormControl>
                    <SelectTrigger data-testid="select-search-profile-type">
                      <SelectValue placeholder="Sélectionner un type de profil" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {filteredProfileTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="experience"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Niveau d'expérience</FormLabel>
                <Select onValueChange={field.onChange} value={field.value || ""}>
                  <FormControl>
                    <SelectTrigger data-testid="select-search-experience">
                      <SelectValue placeholder="Sélectionnez un niveau" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {experienceLevels.map((level) => (
                      <SelectItem key={level} value={level}>
                        {level}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormItem>
            )}
          />

        </div>

        <div className="space-y-4">
          <FormLabel>Technologies</FormLabel>
          <div className="flex space-x-2">
            <Input
              placeholder="ex: React, Python, AWS"
              value={currentTech}
              onChange={(e) => setCurrentTech(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), addTechnology())}
              data-testid="input-search-technology"
            />
            <Button type="button" onClick={addTechnology} data-testid="button-add-search-technology">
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
                  data-testid={`button-remove-search-technology-${index}`}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            ))}
          </div>
        </div>

        <FormField
          control={form.control}
          name="additionalCriteria"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Critères Supplémentaires</FormLabel>
              <FormControl>
                <Textarea 
                  placeholder="Ajoutez vos critères spécifiques..."
                  className="resize-none"
                  rows={3}
                  {...field}
                  data-testid="textarea-additional-criteria"
                />
              </FormControl>
            </FormItem>
          )}
        />

        <div className="flex space-x-3">
          <Button 
            type="submit" 
            disabled={isLoading}
            data-testid="button-search"
          >
            <Search className="mr-2 h-4 w-4" />
            {isLoading ? "Recherche..." : "Rechercher"}
          </Button>
          <Button 
            type="button" 
            variant="outline" 
            onClick={handleReset}
            data-testid="button-reset-search"
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            Réinitialiser
          </Button>
        </div>
      </form>
    </Form>
  );
}
