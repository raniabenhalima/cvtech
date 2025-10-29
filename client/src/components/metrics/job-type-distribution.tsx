import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { DashboardMetrics } from "@shared/schema";

interface JobTypeDistributionProps {
  distribution: DashboardMetrics["jobTypeDistribution"];
}

const colors = [
  "bg-blue-500",
  "bg-green-500", 
  "bg-yellow-500",
  "bg-purple-500",
  "bg-red-500",
  "bg-indigo-500",
  "bg-pink-500",
];

export default function JobTypeDistribution({ distribution }: JobTypeDistributionProps) {
  if (!distribution || distribution.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Répartition par type de poste</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-muted-foreground">Aucune donnée disponible</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Répartition par type de poste</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {distribution.map((item, index) => (
            <div key={item.type} className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className={`w-4 h-4 ${colors[index % colors.length]} rounded-full`}></div>
                  <span className="text-sm font-medium text-foreground">
                    {item.type}
                  </span>
                </div>
                <span 
                  className="text-sm text-muted-foreground"
                  data-testid={`distribution-${item.type.toLowerCase()}`}
                >
                  {item.count} ({item.percentage.toFixed(1)}%)
                </span>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div 
                  className={`${colors[index % colors.length]} h-2 rounded-full transition-all duration-500`}
                  style={{ width: `${item.percentage}%` }}
                ></div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
