import { useQuery } from "@tanstack/react-query";
import Header from "@/components/layout/header";
import CVCard from "@/components/cv/cv-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, Filter } from "lucide-react";
import { useState } from "react";
import type { CandidateWithActions } from "@shared/schema";

export default function CVtheque() {
  const [searchTerm, setSearchTerm] = useState("");

  const { data: candidates = [], isLoading } = useQuery<CandidateWithActions[]>({
    queryKey: ["/api/candidates"],
  });

  const filteredCandidates = candidates.filter((candidate: CandidateWithActions) =>
    candidate.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    candidate.position.toLowerCase().includes(searchTerm.toLowerCase()) ||
    candidate.technologies.some(tech => 
      tech.toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  return (
    <div className="flex-1">
      <Header
        title="EtixSkills"
      />

      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">CVs Disponibles ({filteredCandidates.length})</h2>
          <div className="flex items-center space-x-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Rechercher dans EtixSkills..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 w-64"
                data-testid="input-search-cvs"
              />
            </div>
            <Button variant="outline" data-testid="button-filter-cvs">
              <Filter className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <Card>
          <CardContent className="pt-6">
            {isLoading ? (
              <div className="space-y-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="animate-pulse p-6 border rounded-lg">
                    <div className="space-y-3">
                      <div className="h-4 bg-muted rounded w-1/4"></div>
                      <div className="h-3 bg-muted rounded w-1/2"></div>
                      <div className="h-3 bg-muted rounded w-3/4"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredCandidates.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">
                  {searchTerm ? "Aucun CV ne correspond à votre recherche" : "Aucun CV dans la base de données"}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredCandidates.map((candidate: CandidateWithActions) => (
                  <CVCard key={candidate.id} candidate={candidate} />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
