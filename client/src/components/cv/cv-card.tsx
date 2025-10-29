import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Eye, CheckCircle, Briefcase, Calendar } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import type { CandidateWithActions } from "@shared/schema";

interface CVCardProps {
  candidate: CandidateWithActions;
  showValidateAction?: boolean;
}

export default function CVCard({ candidate, showValidateAction = false }: CVCardProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const actionMutation = useMutation({
    mutationFn: async ({ action, matchScore }: { action: string; matchScore?: number }) => {
      const response = await apiRequest("POST", `/api/candidates/${candidate.id}/actions`, {
        action,
        matchScore,
      });
      return response.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/candidates"] });
      queryClient.invalidateQueries({ queryKey: ["/api/candidates/by-action/retained"] });
      queryClient.invalidateQueries({ queryKey: ["/api/candidates/by-action/validated"] });
      queryClient.invalidateQueries({ queryKey: ["/api/metrics"] });
      
      const actionLabels = {
        downloaded: "téléchargé",
        retained: "retenu",
        validated: "validé",
      };
      
      toast({
        title: "Action enregistrée",
        description: `Le profil a été ${actionLabels[variables.action as keyof typeof actionLabels]}`,
      });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible d'enregistrer l'action",
        variant: "destructive",
      });
    },
  });

  const handleAction = (action: string, matchScore?: number) => {
    actionMutation.mutate({ action, matchScore });
  };

  const handleViewCV = () => {
    if (candidate.cvFilePath) {
      // First mark as downloaded  
      handleAction("downloaded");
      
      // Use dedicated CV endpoint that handles URL conversion
      const viewUrl = `/api/cv/${candidate.id}`;
      
      // Show feedback to user
      toast({
        title: "Ouverture du CV",
        description: "Le CV s'ouvre dans un nouvel onglet",
      });
      
      // Open the CV using our dedicated endpoint
      window.open(viewUrl, '_blank');
    } else {
      toast({
        title: "CV non disponible",
        description: "Aucun fichier CV n'est associé à ce profil",
        variant: "destructive",
      });
    }
  };


  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map(n => n[0])
      .join("")
      .toUpperCase()
      .substring(0, 2);
  };

  const getMatchScore = () => {
    return candidate.lastAction?.matchScore || 85;
  };

  const getMatchScoreColor = (score: number) => {
    if (score >= 90) return "bg-green-100 text-green-800";
    if (score >= 80) return "bg-yellow-100 text-yellow-800";
    return "bg-orange-100 text-orange-800";
  };

  const getGradientClass = (name: string) => {
    const gradients = [
      "from-blue-400 to-blue-600",
      "from-green-400 to-green-600",
      "from-purple-400 to-purple-600",
      "from-orange-400 to-orange-600",
      "from-pink-400 to-pink-600",
      "from-indigo-400 to-indigo-600",
    ];
    const index = name.charCodeAt(0) % gradients.length;
    return gradients[index];
  };

  const matchScore = getMatchScore();

  return (
    <Card className="transition-all duration-300 hover:shadow-lg cursor-pointer group">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center space-x-4 mb-3">
              <Avatar className={`h-12 w-12 bg-gradient-to-br ${getGradientClass(candidate.name)}`}>
                <AvatarFallback className="text-white font-semibold bg-transparent">
                  {getInitials(candidate.name)}
                </AvatarFallback>
              </Avatar>
            </div>
            
            <div className="grid grid-cols-1 gap-4 mb-4">
              <div className="flex items-center space-x-2">
                <Briefcase className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-foreground font-medium">
                  {candidate.experience}
                </span>
              </div>
            </div>
            
            <div className="mb-3">
              <Badge variant="outline" className="text-xs font-medium bg-blue-50 text-blue-700 border-blue-200">
                {candidate.profileType}
              </Badge>
            </div>
            
            <div className="flex flex-wrap gap-2 mb-4">
              {candidate.technologies.slice(0, 4).map((tech, index) => (
                <Badge key={index} variant="secondary" className="text-xs">
                  {tech}
                </Badge>
              ))}
              {candidate.technologies.length > 4 && (
                <Badge variant="secondary" className="text-xs bg-gray-100 text-gray-800">
                  +{candidate.technologies.length - 4}
                </Badge>
              )}
            </div>

            {(candidate.isRetained || candidate.isValidated) && (
              <div className="flex space-x-2 mb-2">
                {candidate.isRetained && (
                  <Badge className="bg-yellow-100 text-yellow-800">Retenu</Badge>
                )}
                {candidate.isValidated && (
                  <Badge className="bg-green-100 text-green-800">Validé</Badge>
                )}
              </div>
            )}
          </div>
          
          <div className="flex flex-col space-y-2 ml-4">
            <Button 
              size="sm" 
              onClick={handleViewCV}
              disabled={actionMutation.isPending}
              data-testid={`button-view-${candidate.id}`}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              <Eye className="mr-1 h-3 w-3" />
              {actionMutation.isPending ? "..." : "Voir"}
            </Button>
            {showValidateAction && candidate.isRetained && !candidate.isValidated && (
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => handleAction("validated", matchScore)}
                disabled={actionMutation.isPending}
                className="bg-green-50 border-green-200 text-green-700 hover:bg-green-100"
                data-testid={`button-validate-${candidate.id}`}
              >
                <CheckCircle className="mr-1 h-3 w-3" />
                Valider
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
