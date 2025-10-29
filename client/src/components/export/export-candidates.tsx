import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Download, FileText, Table } from "lucide-react";
import { exportCandidatesToPDF, exportCandidatesToExcel } from "@/lib/export-utils";
import { useToast } from "@/hooks/use-toast";
import type { CandidateWithActions } from "@shared/schema";

interface ExportCandidatesProps {
  candidates: CandidateWithActions[];
  title?: string;
}

export default function ExportCandidates({ candidates, title = "Exporter les candidats" }: ExportCandidatesProps) {
  const { toast } = useToast();

  const handleExportPDF = () => {
    if (candidates.length === 0) {
      toast({
        title: "Aucun candidat",
        description: "Il n'y a aucun candidat à exporter",
        variant: "destructive",
      });
      return;
    }
    
    exportCandidatesToPDF(candidates);
    toast({
      title: "Export PDF réussi",
      description: `${candidates.length} candidat(s) exporté(s) en PDF`,
    });
  };

  const handleExportExcel = () => {
    if (candidates.length === 0) {
      toast({
        title: "Aucun candidat", 
        description: "Il n'y a aucun candidat à exporter",
        variant: "destructive",
      });
      return;
    }
    
    exportCandidatesToExcel(candidates);
    toast({
      title: "Export Excel réussi",
      description: `${candidates.length} candidat(s) exporté(s) en Excel`,
    });
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Download className="h-5 w-5" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-sm text-muted-foreground mb-4">
          {candidates.length} candidat(s) disponible(s) pour l'export
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Button 
            onClick={handleExportPDF} 
            variant="outline" 
            className="w-full"
            disabled={candidates.length === 0}
            data-testid="button-export-pdf"
          >
            <FileText className="mr-2 h-4 w-4" />
            Export PDF
          </Button>
          
          <Button 
            onClick={handleExportExcel} 
            variant="outline" 
            className="w-full"
            disabled={candidates.length === 0}
            data-testid="button-export-excel"
          >
            <Table className="mr-2 h-4 w-4" />
            Export Excel
          </Button>
        </div>
        
        <div className="text-xs text-muted-foreground mt-4">
          Les exports incluent toutes les informations candidats : nom, poste, expérience, technologies, statut, et historique des actions.
        </div>
      </CardContent>
    </Card>
  );
}