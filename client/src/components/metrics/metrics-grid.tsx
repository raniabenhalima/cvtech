import { Card, CardContent } from "@/components/ui/card";
import { 
  Users, 
  Download, 
  Star, 
  CheckCircle, 
  Percent, 
  FileText 
} from "lucide-react";
import type { DashboardMetrics } from "@shared/schema";

interface MetricsGridProps {
  metrics?: DashboardMetrics;
}

export default function MetricsGrid({ metrics }: MetricsGridProps) {
  if (!metrics) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="space-y-3">
                <div className="h-4 bg-muted rounded w-3/4"></div>
                <div className="h-8 bg-muted rounded w-1/2"></div>
                <div className="h-3 bg-muted rounded w-2/3"></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const metricCards = [
    {
      title: "Profils Proposés",
      value: metrics.profilesProposed,
      icon: Users,
      color: "text-blue-600",
      bgColor: "bg-blue-100",
      change: "+12%",
      testId: "metric-profiles-proposed"
    },
    {
      title: "Profils Téléchargés", 
      value: metrics.profilesDownloaded,
      icon: Download,
      color: "text-green-600",
      bgColor: "bg-green-100",
      change: "+8%",
      testId: "metric-profiles-downloaded"
    },
    {
      title: "Profils Retenus",
      value: metrics.profilesRetained,
      icon: Star,
      color: "text-yellow-600",
      bgColor: "bg-yellow-100",
      change: "+15%",
      testId: "metric-profiles-retained"
    },
    {
      title: "Profils Validés",
      value: metrics.profilesValidated,
      icon: CheckCircle,
      color: "text-green-600",
      bgColor: "bg-green-100",
      change: "+22%",
      testId: "metric-profiles-validated"
    },
    {
      title: "Taux de Matching",
      value: `${metrics.matchingRate}%`,
      icon: Percent,
      color: "text-purple-600",
      bgColor: "bg-purple-100",
      change: "+5.2%",
      testId: "metric-matching-rate"
    },
    {
      title: "CVs Actifs",
      value: metrics.activeCvs,
      icon: FileText,
      color: "text-indigo-600",
      bgColor: "bg-indigo-100",
      change: "+18 nouveaux",
      testId: "metric-active-cvs"
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
      {metricCards.map((metric) => (
        <Card key={metric.title} className="transition-transform hover:scale-105">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  {metric.title}
                </p>
                <p 
                  className="text-3xl font-bold text-foreground" 
                  data-testid={metric.testId}
                >
                  {metric.value}
                </p>
              </div>
              <div className={`w-12 h-12 ${metric.bgColor} rounded-lg flex items-center justify-center`}>
                <metric.icon className={`${metric.color} text-xl h-5 w-5`} />
              </div>
            </div>
            <div className="mt-4 flex items-center">
              <span className="text-green-600 text-sm font-medium">
                {metric.change}
              </span>
              <span className="text-muted-foreground text-sm ml-2">
                vs mois dernier
              </span>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
