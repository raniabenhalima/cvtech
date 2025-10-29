import { useQuery } from "@tanstack/react-query";
import Header from "@/components/layout/header";
import CVCard from "@/components/cv/cv-card";
import ExportCandidates from "@/components/export/export-candidates";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import type { CandidateWithActions } from "@shared/schema";

export default function RetainedProfiles() {
  const { data: retainedCandidates = [], isLoading: isLoadingRetained } = useQuery({
    queryKey: ["/api/candidates/by-action/retained"],
  });

  const { data: validatedCandidates = [], isLoading: isLoadingValidated } = useQuery({
    queryKey: ["/api/candidates/by-action/validated"],
  });

  return (
    <div className="flex-1">
      <Header
        title="Profils Retenus"
        subtitle="Candidats sélectionnés et validés"
      />

      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Profils Retenus</p>
                  <p className="text-2xl font-bold" data-testid="text-retained-count">
                    {retainedCandidates.length}
                  </p>
                </div>
                <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
                  En attente
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Profils Validés</p>
                  <p className="text-2xl font-bold" data-testid="text-validated-count">
                    {validatedCandidates.length}
                  </p>
                </div>
                <Badge variant="secondary" className="bg-green-100 text-green-800">
                  Validés
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Taux de Validation</p>
                  <p className="text-2xl font-bold" data-testid="text-validation-rate">
                    {retainedCandidates.length > 0 
                      ? Math.round((validatedCandidates.length / retainedCandidates.length) * 100)
                      : 0}%
                  </p>
                </div>
                <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                  Performance
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ExportCandidates 
            candidates={retainedCandidates} 
            title="Exporter les Profils Retenus"
          />
          <ExportCandidates 
            candidates={validatedCandidates} 
            title="Exporter les Profils Validés"
          />
        </div>

        <Tabs defaultValue="retained" className="space-y-6">
          <TabsList>
            <TabsTrigger value="retained" data-testid="tab-retained">
              Profils Retenus ({retainedCandidates.length})
            </TabsTrigger>
            <TabsTrigger value="validated" data-testid="tab-validated">
              Profils Validés ({validatedCandidates.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="retained">
            <Card>
              <CardHeader>
                <CardTitle>Profils Retenus</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoadingRetained ? (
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
                ) : retainedCandidates.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-muted-foreground">Aucun profil retenu pour le moment</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {retainedCandidates.map((candidate: CandidateWithActions) => (
                      <CVCard key={candidate.id} candidate={candidate} showValidateAction />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="validated">
            <Card>
              <CardHeader>
                <CardTitle>Profils Validés</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoadingValidated ? (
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
                ) : validatedCandidates.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-muted-foreground">Aucun profil validé pour le moment</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {validatedCandidates.map((candidate: CandidateWithActions) => (
                      <CVCard key={candidate.id} candidate={candidate} />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
