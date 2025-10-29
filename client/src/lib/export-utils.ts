import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import type { CandidateWithActions, DashboardMetrics } from '@shared/schema';

// Export candidates to PDF
export function exportCandidatesToPDF(candidates: CandidateWithActions[]) {
  const doc = new jsPDF();
  
  // Title
  doc.setFontSize(20);
  doc.text('Rapport des Candidats Sélectionnés', 20, 20);
  
  // Date
  doc.setFontSize(12);
  doc.text(`Date d'export: ${new Date().toLocaleDateString('fr-FR')}`, 20, 35);
  
  // Table data
  const tableData = candidates.map(candidate => [
    candidate.name,
    candidate.position,
    candidate.jobType,
    candidate.profileType,
    candidate.experience.toString(),
    candidate.location,
    candidate.technologies.join(', '),
    candidate.isRetained ? 'Retenu' : candidate.isValidated ? 'Validé' : 'Proposé',
    candidate.downloadCount.toString()
  ]);
  
  // Table headers
  const headers = [
    'Nom',
    'Poste',
    'Type Emploi',
    'Profil',
    'Exp. (ans)',
    'Localisation',
    'Technologies',
    'Statut',
    'Téléchargements'
  ];
  
  autoTable(doc, {
    head: [headers],
    body: tableData,
    startY: 50,
    styles: {
      fontSize: 9,
      cellPadding: 3
    },
    headStyles: {
      fillColor: [66, 139, 202],
      textColor: 255
    },
    alternateRowStyles: {
      fillColor: [245, 245, 245]
    }
  });
  
  // Save
  doc.save(`candidats-${new Date().toISOString().split('T')[0]}.pdf`);
}

// Export candidates to Excel
export function exportCandidatesToExcel(candidates: CandidateWithActions[]) {
  const workbook = XLSX.utils.book_new();
  
  // Prepare data
  const data = candidates.map(candidate => ({
    'Nom': candidate.name,
    'Email': candidate.email || '',
    'Poste': candidate.position,
    'Type d\'emploi': candidate.jobType,
    'Type de profil': candidate.profileType,
    'Expérience (années)': candidate.experience,
    'Localisation': candidate.location,
    'Technologies': candidate.technologies.join(', '),
    'Statut': candidate.isRetained ? 'Retenu' : candidate.isValidated ? 'Validé' : 'Proposé',
    'Retenu': candidate.isRetained ? 'Oui' : 'Non',
    'Validé': candidate.isValidated ? 'Oui' : 'Non',
    'Nombre de téléchargements': candidate.downloadCount,
    'Date de création': candidate.createdAt ? new Date(candidate.createdAt).toLocaleDateString('fr-FR') : '',
    'Dernière modification': candidate.updatedAt ? new Date(candidate.updatedAt).toLocaleDateString('fr-FR') : ''
  }));
  
  // Create worksheet
  const worksheet = XLSX.utils.json_to_sheet(data);
  
  // Auto-size columns
  const columnWidths = Object.keys(data[0] || {}).map(key => ({
    wch: Math.max(key.length, 15)
  }));
  worksheet['!cols'] = columnWidths;
  
  // Add worksheet to workbook
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Candidats');
  
  // Save
  const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  saveAs(blob, `candidats-${new Date().toISOString().split('T')[0]}.xlsx`);
}

// Export metrics to PDF
export function exportMetricsToPDF(metrics: DashboardMetrics) {
  const doc = new jsPDF();
  
  // Title
  doc.setFontSize(20);
  doc.text('Rapport de Métriques EtixSkills', 20, 20);
  
  // Date
  doc.setFontSize(12);
  doc.text(`Date d'export: ${new Date().toLocaleDateString('fr-FR')}`, 20, 35);
  
  // Summary metrics
  let yPosition = 55;
  doc.setFontSize(14);
  doc.text('Résumé Exécutif:', 20, yPosition);
  
  yPosition += 15;
  doc.setFontSize(12);
  const summaryData = [
    ['CVs Actifs', metrics.activeCvs.toString()],
    ['Profils Proposés', metrics.profilesProposed.toString()],
    ['Profils Téléchargés', metrics.profilesDownloaded.toString()],
    ['Profils Retenus', metrics.profilesRetained.toString()],
    ['Profils Validés', metrics.profilesValidated.toString()],
    ['Taux de Matching', `${metrics.matchingRate}%`]
  ];
  
  autoTable(doc, {
    body: summaryData,
    startY: yPosition,
    theme: 'plain',
    styles: {
      fontSize: 12,
      cellPadding: 5
    }
  });
  
  // Job type distribution
  yPosition = (doc as any).lastAutoTable.finalY + 20;
  doc.setFontSize(14);
  doc.text('Répartition par Type d\'Emploi:', 20, yPosition);
  
  const jobTypeData = metrics.jobTypeDistribution.map(item => [
    item.type,
    item.count.toString(),
    `${item.percentage.toFixed(1)}%`
  ]);
  
  autoTable(doc, {
    head: [['Type d\'Emploi', 'Nombre', 'Pourcentage']],
    body: jobTypeData,
    startY: yPosition + 10,
    headStyles: {
      fillColor: [66, 139, 202],
      textColor: 255
    },
    alternateRowStyles: {
      fillColor: [245, 245, 245]
    }
  });
  
  // Save
  doc.save(`metriques-${new Date().toISOString().split('T')[0]}.pdf`);
}

// Export metrics to Excel
export function exportMetricsToExcel(metrics: DashboardMetrics) {
  const workbook = XLSX.utils.book_new();
  
  // Summary sheet
  const summaryData = [
    ['Métrique', 'Valeur'],
    ['CVs Actifs', metrics.activeCvs],
    ['Profils Proposés', metrics.profilesProposed],
    ['Profils Téléchargés', metrics.profilesDownloaded],
    ['Profils Retenus', metrics.profilesRetained],
    ['Profils Validés', metrics.profilesValidated],
    ['Taux de Matching (%)', metrics.matchingRate]
  ];
  
  const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
  summarySheet['!cols'] = [{ wch: 20 }, { wch: 15 }];
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Résumé');
  
  // Job type distribution sheet
  const jobTypeData = [
    ['Type d\'Emploi', 'Nombre', 'Pourcentage (%)'],
    ...metrics.jobTypeDistribution.map(item => [
      item.type,
      item.count,
      item.percentage.toFixed(1)
    ])
  ];
  
  const jobTypeSheet = XLSX.utils.aoa_to_sheet(jobTypeData);
  jobTypeSheet['!cols'] = [{ wch: 20 }, { wch: 10 }, { wch: 15 }];
  XLSX.utils.book_append_sheet(workbook, jobTypeSheet, 'Types d\'Emploi');
  
  // Save
  const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  saveAs(blob, `metriques-${new Date().toISOString().split('T')[0]}.xlsx`);
}