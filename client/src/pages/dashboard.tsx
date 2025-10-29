import { useQuery } from "@tanstack/react-query";
import Header from "@/components/layout/header";
import MetricsGrid from "@/components/metrics/metrics-grid";
import JobTypeDistribution from "@/components/metrics/job-type-distribution";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLocation } from "wouter";
import { Search, Upload, Download, BarChart3 } from "lucide-react";
import { exportMetricsToPDF, exportMetricsToExcel } from "@/lib/export-utils";
import { useToast } from "@/hooks/use-toast";
import type { DashboardMetrics } from "@shared/schema";

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: metrics, isLoading } = useQuery<DashboardMetrics>({
    queryKey: ["/api/metrics"],
  });

  const quickActions = [
    {
      icon: Search,
      label: "Nouvelle Recherche",
      color: "text-primary",
      onClick: () => setLocation("/search"),
    },
    {
      icon: Upload,
      label: "Importer des CVs",
      color: "text-accent",
      onClick: () => setLocation("/cvtheque"),
    },
    {
      icon: Download,
      label: "Exporter Sélection",
      color: "text-green-600",
      onClick: () => {
        if (metrics) {
          exportMetricsToPDF(metrics as DashboardMetrics);
          toast({
            title: "Export PDF réussi",
            description: "Le rapport des métriques a été téléchargé",
          });
        }
      },
    },
    {
      icon: BarChart3,
      label: "Générer Rapport",
      color: "text-purple-600",
      onClick: () => {
        if (metrics) {
          exportMetricsToExcel(metrics as DashboardMetrics);
          toast({
            title: "Export Excel réussi",
            description: "Le fichier Excel a été téléchargé",
          });
        }
      },
    },
  ];

  if (isLoading) {
    return (
      <div className="flex-1">
        <Header
          title="EtixBoard"
          actions={
            <Button onClick={() => setLocation("/cvtheque")} data-testid="button-import-cvs">
              <Upload className="mr-2 h-4 w-4" />
              Importer CVs
            </Button>
          }
        />
        <div className="p-6">
          <div className="animate-pulse space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-32 bg-muted rounded-lg" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1">
      <Header
        title="EtixBoard"
        actions={
          <Button onClick={() => setLocation("/cvtheque")} data-testid="button-import-cvs">
            <Upload className="mr-2 h-4 w-4" />
            Importer CVs
          </Button>
        }
      />

      <div className="p-6 space-y-6">
        <MetricsGrid metrics={metrics} />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <JobTypeDistribution distribution={metrics?.jobTypeDistribution || []} />

          <Card>
            <CardHeader>
              <CardTitle>Actions Rapides</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {quickActions.map((action, index) => (
                <Button
                  key={index}
                  variant="ghost"
                  className="w-full justify-between h-auto p-4"
                  onClick={action.onClick}
                  data-testid={`button-${action.label.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  <div className="flex items-center space-x-3">
                    <action.icon className={`h-5 w-5 ${action.color}`} />
                    <span className="font-medium">{action.label}</span>
                  </div>
                  <div className="h-4 w-4 text-muted-foreground">→</div>
                </Button>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
