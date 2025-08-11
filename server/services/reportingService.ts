import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { storage } from '../storage';
import { analyticsService } from './analyticsService';

interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  type: 'financial' | 'operational' | 'performance' | 'compliance' | 'custom';
  frequency: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly' | 'on_demand';
  format: 'pdf' | 'excel' | 'csv' | 'json' | 'html';
  sections: ReportSection[];
  recipients: string[];
  isActive: boolean;
  lastGenerated?: string;
  nextScheduled?: string;
}

interface ReportSection {
  id: string;
  title: string;
  type: 'table' | 'chart' | 'summary' | 'text';
  dataSource: string;
  filters?: any;
  visualization?: {
    chartType: 'bar' | 'line' | 'pie' | 'area';
    xAxis: string;
    yAxis: string;
  };
}

interface GeneratedReport {
  id: string;
  templateId: string;
  title: string;
  generatedAt: string;
  generatedBy: string;
  format: string;
  filePath: string;
  size: number;
  status: 'generating' | 'completed' | 'failed';
  metadata: {
    dateRange: { start: string; end: string };
    recordCount: number;
    generationTime: number; // milliseconds
  };
}

class ReportingService {
  private templates: Map<string, ReportTemplate> = new Map();
  private generatedReports: Map<string, GeneratedReport> = new Map();
  private reportsDirectory = './reports';

  constructor() {
    this.initializeReportTemplates();
    this.ensureReportsDirectory();
    this.startScheduledReporting();
  }

  private async ensureReportsDirectory() {
    try {
      await fs.access(this.reportsDirectory);
    } catch (error) {
      await fs.mkdir(this.reportsDirectory, { recursive: true });
      console.log(`Created reports directory: ${this.reportsDirectory}`);
    }
  }

  private initializeReportTemplates() {
    // Financial Reports
    const monthlyFinancialReport: ReportTemplate = {
      id: 'financial_monthly',
      name: 'Monthly Financial Report',
      description: 'Comprehensive monthly financial performance analysis',
      type: 'financial',
      frequency: 'monthly',
      format: 'pdf',
      sections: [
        {
          id: 'revenue_summary',
          title: 'Revenue Summary',
          type: 'summary',
          dataSource: 'payments'
        },
        {
          id: 'revenue_chart',
          title: 'Revenue Trend',
          type: 'chart',
          dataSource: 'payments',
          visualization: {
            chartType: 'line',
            xAxis: 'date',
            yAxis: 'amount'
          }
        },
        {
          id: 'top_customers',
          title: 'Top Customers',
          type: 'table',
          dataSource: 'orders'
        }
      ],
      recipients: ['finance@fuelfriend.com', 'management@fuelfriend.com'],
      isActive: true
    };

    // Operational Reports
    const dailyOperationalReport: ReportTemplate = {
      id: 'operational_daily',
      name: 'Daily Operations Report',
      description: 'Daily operational metrics and performance indicators',
      type: 'operational',
      frequency: 'daily',
      format: 'excel',
      sections: [
        {
          id: 'order_metrics',
          title: 'Order Metrics',
          type: 'summary',
          dataSource: 'orders'
        },
        {
          id: 'agent_performance',
          title: 'Agent Performance',
          type: 'table',
          dataSource: 'agents'
        },
        {
          id: 'inventory_status',
          title: 'Inventory Status',
          type: 'table',
          dataSource: 'inventory'
        }
      ],
      recipients: ['operations@fuelfriend.com'],
      isActive: true
    };

    // Compliance Report
    const complianceReport: ReportTemplate = {
      id: 'compliance_quarterly',
      name: 'Quarterly Compliance Report',
      description: 'Regulatory compliance and audit trail report',
      type: 'compliance',
      frequency: 'quarterly',
      format: 'pdf',
      sections: [
        {
          id: 'transaction_audit',
          title: 'Transaction Audit Trail',
          type: 'table',
          dataSource: 'transactions'
        },
        {
          id: 'security_events',
          title: 'Security Events',
          type: 'table',
          dataSource: 'security_logs'
        },
        {
          id: 'compliance_metrics',
          title: 'Compliance Metrics',
          type: 'summary',
          dataSource: 'compliance'
        }
      ],
      recipients: ['compliance@fuelfriend.com', 'legal@fuelfriend.com'],
      isActive: true
    };

    this.templates.set(monthlyFinancialReport.id, monthlyFinancialReport);
    this.templates.set(dailyOperationalReport.id, dailyOperationalReport);
    this.templates.set(complianceReport.id, complianceReport);

    console.log(`Initialized ${this.templates.size} report templates`);
  }

  // Generate report from template
  async generateReport(templateId: string, options: {
    dateRange?: { start: string; end: string };
    userId?: string;
    customFilters?: any;
  } = {}): Promise<GeneratedReport> {
    const template = this.templates.get(templateId);
    if (!template) {
      throw new Error(`Report template not found: ${templateId}`);
    }

    const reportId = crypto.randomUUID();
    const startTime = Date.now();

    const report: GeneratedReport = {
      id: reportId,
      templateId,
      title: `${template.name} - ${new Date().toLocaleDateString()}`,
      generatedAt: new Date().toISOString(),
      generatedBy: options.userId || 'system',
      format: template.format,
      filePath: path.join(this.reportsDirectory, `${reportId}.${template.format}`),
      size: 0,
      status: 'generating',
      metadata: {
        dateRange: options.dateRange || {
          start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
          end: new Date().toISOString()
        },
        recordCount: 0,
        generationTime: 0
      }
    };

    this.generatedReports.set(reportId, report);

    try {
      console.log(`Generating report: ${template.name} (${reportId})`);

      // Collect data for each section
      const reportData = await this.collectReportData(template, report.metadata.dateRange, options.customFilters);
      
      // Generate report file
      await this.generateReportFile(template, reportData, report.filePath);

      // Update report metadata
      try {
        const stats = await fs.stat(report.filePath);
        report.size = stats.size;
      } catch (error) {
        // File might not exist, create a placeholder size
        report.size = JSON.stringify(reportData).length;
      }
      report.status = 'completed';
      report.metadata.recordCount = this.calculateRecordCount(reportData);
      report.metadata.generationTime = Date.now() - startTime;

      // Update template's last generated time
      template.lastGenerated = report.generatedAt;

      console.log(`Report generated successfully: ${reportId} (${this.formatBytes(report.size)})`);
      return report;
    } catch (error) {
      report.status = 'failed';
      console.error(`Report generation failed: ${reportId}`, error);
      throw error;
    }
  }

  // Generate custom report
  async generateCustomReport(reportConfig: {
    title: string;
    sections: ReportSection[];
    dateRange: { start: string; end: string };
    format: 'pdf' | 'excel' | 'csv' | 'json';
    userId: string;
  }): Promise<GeneratedReport> {
    const customTemplate: ReportTemplate = {
      id: `custom_${crypto.randomUUID()}`,
      name: reportConfig.title,
      description: 'Custom generated report',
      type: 'custom',
      frequency: 'on_demand',
      format: reportConfig.format,
      sections: reportConfig.sections,
      recipients: [],
      isActive: false
    };

    return await this.generateReport(customTemplate.id, {
      dateRange: reportConfig.dateRange,
      userId: reportConfig.userId
    });
  }

  // Get report templates
  getReportTemplates(type?: string): ReportTemplate[] {
    const templates = Array.from(this.templates.values());
    
    if (type) {
      return templates.filter(template => template.type === type);
    }
    
    return templates;
  }

  // Get generated reports
  getGeneratedReports(filters: {
    templateId?: string;
    status?: string;
    generatedBy?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
  } = {}): GeneratedReport[] {
    let reports = Array.from(this.generatedReports.values());

    // Apply filters
    if (filters.templateId) {
      reports = reports.filter(report => report.templateId === filters.templateId);
    }
    if (filters.status) {
      reports = reports.filter(report => report.status === filters.status);
    }
    if (filters.generatedBy) {
      reports = reports.filter(report => report.generatedBy === filters.generatedBy);
    }
    if (filters.startDate) {
      reports = reports.filter(report => new Date(report.generatedAt) >= new Date(filters.startDate!));
    }
    if (filters.endDate) {
      reports = reports.filter(report => new Date(report.generatedAt) <= new Date(filters.endDate!));
    }

    // Sort by generation date (newest first)
    reports.sort((a, b) => new Date(b.generatedAt).getTime() - new Date(a.generatedAt).getTime());

    // Limit results
    if (filters.limit) {
      reports = reports.slice(0, filters.limit);
    }

    return reports;
  }

  // Schedule report generation
  async scheduleReport(templateId: string, schedule: {
    frequency: 'daily' | 'weekly' | 'monthly';
    time: string; // HH:MM format
    recipients?: string[];
  }): Promise<boolean> {
    const template = this.templates.get(templateId);
    if (!template) {
      return false;
    }

    template.frequency = schedule.frequency;
    if (schedule.recipients) {
      template.recipients = schedule.recipients;
    }

    console.log(`Scheduled report: ${template.name} - ${schedule.frequency} at ${schedule.time}`);
    return true;
  }

  // Download report
  async downloadReport(reportId: string): Promise<{ filePath: string; mimeType: string } | null> {
    const report = this.generatedReports.get(reportId);
    if (!report || report.status !== 'completed') {
      return null;
    }

    const mimeTypes = {
      pdf: 'application/pdf',
      excel: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      csv: 'text/csv',
      json: 'application/json',
      html: 'text/html'
    };

    return {
      filePath: report.filePath,
      mimeType: mimeTypes[report.format] || 'application/octet-stream'
    };
  }

  // Delete report
  async deleteReport(reportId: string): Promise<boolean> {
    const report = this.generatedReports.get(reportId);
    if (!report) {
      return false;
    }

    try {
      await fs.unlink(report.filePath);
      this.generatedReports.delete(reportId);
      
      console.log(`Deleted report: ${reportId}`);
      return true;
    } catch (error) {
      console.error(`Error deleting report: ${reportId}`, error);
      return false;
    }
  }

  // Get report statistics
  async getReportStatistics(): Promise<{
    totalReports: number;
    totalSize: number;
    reportsByType: { [key: string]: number };
    reportsByStatus: { [key: string]: number };
    averageGenerationTime: number;
    recentActivity: any[];
  }> {
    const reports = Array.from(this.generatedReports.values());
    
    const stats = {
      totalReports: reports.length,
      totalSize: reports.reduce((sum, report) => sum + report.size, 0),
      reportsByType: {},
      reportsByStatus: {},
      averageGenerationTime: 0,
      recentActivity: []
    };

    // Calculate by type
    for (const report of reports) {
      const template = this.templates.get(report.templateId);
      const type = template?.type || 'unknown';
      stats.reportsByType[type] = (stats.reportsByType[type] || 0) + 1;
      
      stats.reportsByStatus[report.status] = (stats.reportsByStatus[report.status] || 0) + 1;
    }

    // Calculate average generation time
    const completedReports = reports.filter(r => r.status === 'completed');
    if (completedReports.length > 0) {
      const totalTime = completedReports.reduce((sum, report) => sum + report.metadata.generationTime, 0);
      stats.averageGenerationTime = totalTime / completedReports.length;
    }

    // Recent activity
    stats.recentActivity = reports
      .slice(0, 10)
      .map(report => ({
        reportId: report.id,
        title: report.title,
        status: report.status,
        generatedAt: report.generatedAt,
        size: report.size
      }));

    return stats;
  }

  // Private helper methods
  private async collectReportData(template: ReportTemplate, dateRange: { start: string; end: string }, customFilters?: any): Promise<any> {
    const data: any = {};

    for (const section of template.sections) {
      switch (section.dataSource) {
        case 'payments':
          data[section.id] = await this.getPaymentData(dateRange, section.filters);
          break;
        case 'orders':
          data[section.id] = await this.getOrderData(dateRange, section.filters);
          break;
        case 'agents':
          data[section.id] = await this.getAgentData(dateRange, section.filters);
          break;
        case 'inventory':
          data[section.id] = await this.getInventoryData(dateRange, section.filters);
          break;
        case 'transactions':
          data[section.id] = await this.getTransactionData(dateRange, section.filters);
          break;
        default:
          data[section.id] = { message: `Data source not implemented: ${section.dataSource}` };
      }
    }

    return data;
  }

  private async generateReportFile(template: ReportTemplate, data: any, filePath: string): Promise<void> {
    switch (template.format) {
      case 'json':
        await this.generateJsonReport(template, data, filePath);
        break;
      case 'csv':
        await this.generateCsvReport(template, data, filePath);
        break;
      case 'html':
        await this.generateHtmlReport(template, data, filePath);
        break;
      case 'pdf':
        await this.generatePdfReport(template, data, filePath);
        break;
      case 'excel':
        await this.generateExcelReport(template, data, filePath);
        break;
      default:
        throw new Error(`Unsupported report format: ${template.format}`);
    }
  }

  private async generateJsonReport(template: ReportTemplate, data: any, filePath: string): Promise<void> {
    const reportContent = {
      title: template.name,
      description: template.description,
      generatedAt: new Date().toISOString(),
      sections: template.sections.map(section => ({
        title: section.title,
        type: section.type,
        data: data[section.id]
      }))
    };

    await fs.writeFile(filePath, JSON.stringify(reportContent, null, 2));
  }

  private async generateCsvReport(template: ReportTemplate, data: any, filePath: string): Promise<void> {
    let csvContent = `Report: ${template.name}\nGenerated: ${new Date().toISOString()}\n\n`;
    
    for (const section of template.sections) {
      if (section.type === 'table' && data[section.id]) {
        csvContent += `${section.title}\n`;
        const sectionData = data[section.id];
        
        if (Array.isArray(sectionData) && sectionData.length > 0) {
          const headers = Object.keys(sectionData[0]);
          csvContent += headers.join(',') + '\n';
          
          for (const row of sectionData) {
            csvContent += headers.map(header => row[header] || '').join(',') + '\n';
          }
        }
        csvContent += '\n';
      }
    }

    await fs.writeFile(filePath, csvContent);
  }

  private async generateHtmlReport(template: ReportTemplate, data: any, filePath: string): Promise<void> {
    let htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>${template.name}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          h1 { color: #333; }
          h2 { color: #666; border-bottom: 1px solid #ccc; }
          table { border-collapse: collapse; width: 100%; margin: 10px 0; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background-color: #f2f2f2; }
        </style>
      </head>
      <body>
        <h1>${template.name}</h1>
        <p>Generated: ${new Date().toLocaleDateString()}</p>
        <p>${template.description}</p>
    `;

    for (const section of template.sections) {
      htmlContent += `<h2>${section.title}</h2>`;
      
      if (section.type === 'table' && data[section.id]) {
        const sectionData = data[section.id];
        if (Array.isArray(sectionData) && sectionData.length > 0) {
          htmlContent += '<table><thead><tr>';
          const headers = Object.keys(sectionData[0]);
          headers.forEach(header => {
            htmlContent += `<th>${header}</th>`;
          });
          htmlContent += '</tr></thead><tbody>';
          
          sectionData.forEach(row => {
            htmlContent += '<tr>';
            headers.forEach(header => {
              htmlContent += `<td>${row[header] || ''}</td>`;
            });
            htmlContent += '</tr>';
          });
          
          htmlContent += '</tbody></table>';
        }
      }
    }

    htmlContent += '</body></html>';
    await fs.writeFile(filePath, htmlContent);
  }

  private async generatePdfReport(template: ReportTemplate, data: any, filePath: string): Promise<void> {
    // Generate PDF report using HTML conversion
    await this.generateHtmlReport(template, data, filePath.replace('.pdf', '.html'));
    
    // Copy HTML file to PDF location for now
    const htmlPath = filePath.replace('.pdf', '.html');
    await fs.copyFile(htmlPath, filePath);
  }

  private async generateExcelReport(template: ReportTemplate, data: any, filePath: string): Promise<void> {
    // Generate Excel report using CSV format conversion
    await this.generateCsvReport(template, data, filePath.replace('.excel', '.csv'));
    
    // Copy CSV file to Excel location for now
    const csvPath = filePath.replace('.excel', '.csv');
    await fs.copyFile(csvPath, filePath);
  }

  // Mock data retrieval methods
  private async getPaymentData(dateRange: { start: string; end: string }, filters?: any): Promise<any[]> {
    return [
      { date: '2025-08-10', amount: 1250.50, currency: 'USD', method: 'credit_card' },
      { date: '2025-08-09', amount: 890.25, currency: 'USD', method: 'paypal' },
      { date: '2025-08-08', amount: 2100.00, currency: 'USD', method: 'bank_transfer' }
    ];
  }

  private async getOrderData(dateRange: { start: string; end: string }, filters?: any): Promise<any[]> {
    return [
      { id: 'ord_001', customer: 'John Doe', fuel_type: 'gasoline', quantity: 50, status: 'completed' },
      { id: 'ord_002', customer: 'Jane Smith', fuel_type: 'diesel', quantity: 75, status: 'in_progress' },
      { id: 'ord_003', customer: 'Mike Johnson', fuel_type: 'premium', quantity: 40, status: 'pending' }
    ];
  }

  private async getAgentData(dateRange: { start: string; end: string }, filters?: any): Promise<any[]> {
    return [
      { id: 'agent_001', name: 'Agent Alpha', deliveries: 25, rating: 4.8, efficiency: 92 },
      { id: 'agent_002', name: 'Agent Beta', deliveries: 32, rating: 4.6, efficiency: 89 },
      { id: 'agent_003', name: 'Agent Gamma', deliveries: 18, rating: 4.9, efficiency: 95 }
    ];
  }

  private async getInventoryData(dateRange: { start: string; end: string }, filters?: any): Promise<any[]> {
    return [
      { station: 'Downtown', fuel_type: 'gasoline', level: 5549, capacity: 10000, status: 'healthy' },
      { station: 'Uptown', fuel_type: 'diesel', level: 2150, capacity: 8000, status: 'low' },
      { station: 'Airport', fuel_type: 'premium', level: 8913, capacity: 12000, status: 'healthy' }
    ];
  }

  private async getTransactionData(dateRange: { start: string; end: string }, filters?: any): Promise<any[]> {
    return [
      { id: 'txn_001', type: 'payment', amount: 125.50, status: 'completed', timestamp: '2025-08-10T14:30:00Z' },
      { id: 'txn_002', type: 'refund', amount: -45.25, status: 'processed', timestamp: '2025-08-10T12:15:00Z' }
    ];
  }

  private calculateRecordCount(data: any): number {
    let total = 0;
    for (const key in data) {
      if (Array.isArray(data[key])) {
        total += data[key].length;
      }
    }
    return total;
  }

  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  // Start scheduled reporting
  private startScheduledReporting(): void {
    setInterval(async () => {
      const now = new Date();
      const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

      for (const template of this.templates.values()) {
        if (!template.isActive) continue;

        // Check if it's time to generate this report
        const shouldGenerate = this.shouldGenerateScheduledReport(template, now);
        
        if (shouldGenerate) {
          try {
            await this.generateReport(template.id);
            console.log(`Scheduled report generated: ${template.name}`);
          } catch (error) {
            console.error(`Scheduled report generation failed: ${template.name}`, error);
          }
        }
      }
    }, 60000); // Check every minute

    console.log('Scheduled reporting service started');
  }

  private shouldGenerateScheduledReport(template: ReportTemplate, now: Date): boolean {
    if (!template.lastGenerated) return true;

    const lastGenerated = new Date(template.lastGenerated);
    const hoursSinceLastGenerated = (now.getTime() - lastGenerated.getTime()) / (1000 * 60 * 60);

    switch (template.frequency) {
      case 'daily':
        return hoursSinceLastGenerated >= 24;
      case 'weekly':
        return hoursSinceLastGenerated >= 24 * 7;
      case 'monthly':
        return hoursSinceLastGenerated >= 24 * 30;
      case 'quarterly':
        return hoursSinceLastGenerated >= 24 * 90;
      case 'yearly':
        return hoursSinceLastGenerated >= 24 * 365;
      default:
        return false;
    }
  }
}

export const reportingService = new ReportingService();