import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import Header from "@/components/layout/header";
import AdvancedSearchForm from "@/components/search/advanced-search-form";
import CVCard from "@/components/cv/cv-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { SearchQuery, CandidateWithActions } from "@shared/schema";
import { Filter, RotateCcw } from "lucide-react";

export default function Search() {
  const { toast } = useToast();
  const [searchResults, setSearchResults] = useState<CandidateWithActions[]>([]);
  const [isSearched, setIsSearched] = useState(false);
  const [sortBy, setSortBy] = useState("relevance");

  const searchMutation = useMutation({
    mutationFn: async (query: SearchQuery) => {
      const response = await apiRequest("POST", "/api/search", query);
      return response.json();
    },
    onSuccess: (data) => {
      setSearchResults(data);
      setIsSearched(true);
      toast({
        title: "Recherche effectuée",
        description: `${data.length} profils trouvés`,
      });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Erreur lors de la recherche",
        variant: "destructive",
      });
    },
  });

  const handleSearch = (query: SearchQuery) => {
    searchMutation.mutate(query);
  };

  const handleReset = () => {
    setSearchResults([]);
    setIsSearched(false);
    setSortBy("relevance");
  };

  const experienceOrder = ['Débutant', 'Junior', 'Junior+', 'Confirmé', 'Senior', 'Expert'];
  
  const sortedResults = [...searchResults].sort((a, b) => {
    switch (sortBy) {
      case "experience":
        const indexA = experienceOrder.indexOf(a.experience);
        const indexB = experienceOrder.indexOf(b.experience);
        return indexB - indexA; // Higher experience first
      case "date":
        return new Date(b.updatedAt!).getTime() - new Date(a.updatedAt!).getTime();
      case "relevance":
      default:
        const scoreA = a.lastAction?.matchScore || 0;
        const scoreB = b.lastAction?.matchScore || 0;
        return scoreB - scoreA;
    }
  });

  return (
    <div className="flex-1">
      <Header
        title="Recherche Avancée"
        subtitle="Trouvez les profils qui correspondent à vos critères"
        actions={
          <Button variant="outline" onClick={handleReset} data-testid="button-reset-search">
            <RotateCcw className="mr-2 h-4 w-4" />
            Réinitialiser
          </Button>
        }
      />

      <div className="p-6 space-y-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recherche Avancée</CardTitle>
            <Button variant="secondary" data-testid="button-advanced-filters">
              <Filter className="mr-2 h-4 w-4" />
              Filtres Avancés
            </Button>
          </CardHeader>
          <CardContent>
            <AdvancedSearchForm 
              onSearch={handleSearch} 
              onReset={handleReset}
              isLoading={searchMutation.isPending}
            />
          </CardContent>
        </Card>

        {isSearched && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Résultats de Recherche</CardTitle>
              <div className="flex items-center space-x-4">
                <span className="text-sm text-muted-foreground" data-testid="text-results-count">
                  {searchResults.length} profils trouvés
                </span>
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-48" data-testid="select-sort-by">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="relevance">Trier par pertinence</SelectItem>
                    <SelectItem value="experience">Trier par expérience</SelectItem>
                    <SelectItem value="date">Trier par date</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent>
              {searchMutation.isPending ? (
                <div className="space-y-4">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="animate-pulse p-6 border rounded-lg">
                      <div className="space-y-3">
                        <div className="h-4 bg-muted rounded w-1/4"></div>
                        <div className="h-3 bg-muted rounded w-1/2"></div>
                        <div className="h-3 bg-muted rounded w-3/4"></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : sortedResults.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-muted-foreground">Aucun profil ne correspond à vos critères</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {sortedResults.map((candidate) => (
                    <CVCard key={candidate.id} candidate={candidate} />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

      </div>
    </div>
  );
}
