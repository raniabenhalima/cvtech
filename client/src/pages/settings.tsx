import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Trash2, Database, AlertTriangle, Upload } from "lucide-react";
import CVUpload from "@/components/cv/cv-upload";

export default function SettingsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const clearDatabaseMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("DELETE", "/api/candidates/clear-all");
      return response.json();
    },
    onSuccess: () => {
      // Invalider toutes les requêtes pour rafraîchir l'interface
      queryClient.invalidateQueries();
      toast({
        title: "Base de données vidée",
        description: "Toutes les données ont été supprimées avec succès.",
      });
      setIsDialogOpen(false);
    },
    onError: (error) => {
      toast({
        title: "Erreur",
        description: "Impossible de vider la base de données: " + (error instanceof Error ? error.message : 'Erreur inconnue'),
        variant: "destructive",
      });
    },
  });

  const handleClearDatabase = () => {
    clearDatabaseMutation.mutate();
  };

  return (
    <div className="container mx-auto py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Paramètres</h1>
        <p className="text-muted-foreground">
          Gérez les paramètres de l'application et les fonctions d'administration.
        </p>
      </div>

      <div className="grid gap-6">
        {/* Section Importation CV */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              Importation de CV
            </CardTitle>
            <CardDescription>
              Importer et analyser de nouveaux CV dans la base de données.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CVUpload />
          </CardContent>
        </Card>

        {/* Section Base de données */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              Gestion de la base de données
            </CardTitle>
            <CardDescription>
              Actions administratives pour gérer les données de l'application.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="border rounded-lg p-4 bg-destructive/5 border-destructive/20">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-destructive mt-0.5" />
                <div className="space-y-2 flex-1">
                  <p className="text-sm text-muted-foreground">
                    Attention : cette action supprimera de façon définitive l'ensemble des candidats, critères de recherche, actions et historiques. Cette suppression est irréversible.
                  </p>
                  
                  <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <AlertDialogTrigger asChild>
                      <Button 
                        variant="destructive" 
                        size="sm"
                        disabled={clearDatabaseMutation.isPending}
                        data-testid="button-clear-database"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        {clearDatabaseMutation.isPending ? "Suppression..." : "Vider la base de données"}
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle className="flex items-center gap-2 text-destructive">
                          <AlertTriangle className="h-5 w-5" />
                          Confirmer la suppression
                        </AlertDialogTitle>
                        <AlertDialogDescription className="space-y-2">
                          <p className="font-semibold">
                            Êtes-vous sûr de vouloir vider complètement la base de données ?
                          </p>
                          <p>
                            Cette action supprimera définitivement :
                          </p>
                          <ul className="list-disc list-inside space-y-1 text-sm">
                            <li>Tous les candidats et leurs CVs</li>
                            <li>Tous les critères de recherche</li>
                            <li>Tout l'historique des actions</li>
                            <li>Toutes les métriques et statistiques</li>
                          </ul>
                          <p className="text-destructive font-medium">
                            Cette opération est irréversible !
                          </p>
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel data-testid="button-cancel-clear">
                          Annuler
                        </AlertDialogCancel>
                        <AlertDialogAction
                          onClick={handleClearDatabase}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          data-testid="button-confirm-clear"
                          disabled={clearDatabaseMutation.isPending}
                        >
                          {clearDatabaseMutation.isPending ? "Suppression..." : "Oui, vider la base"}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Section future pour d'autres paramètres */}
        <Card>
          <CardHeader>
            <CardTitle>Gestion des utilisateurs</CardTitle>
            <CardDescription>
              Paramètres généraux de l'application (à implémenter).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              D'autres paramètres seront ajoutés ici dans les futures versions.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}