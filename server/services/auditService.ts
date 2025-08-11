import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';

interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userRole: string;
  action: string;
  resource: string;
  resourceId?: string;
  details: any;
  ipAddress?: string;
  userAgent?: string;
  outcome: 'success' | 'failure' | 'pending';
  severity: 'low' | 'medium' | 'high' | 'critical';
  category: 'authentication' | 'authorization' | 'data_access' | 'data_modification' | 'system_configuration' | 'financial' | 'security';
}

interface ComplianceReport {
  id: string;
  period: { start: string; end: string };
  generatedAt: string;
  totalEvents: number;
  categories: {
    authentication: number;
    authorization: number;
    dataAccess: number;
    dataModification: number;
    systemConfiguration: number;
    financial: number;
    security: number;
  };
  risks: {
    level: 'low' | 'medium' | 'high' | 'critical';
    count: number;
    description: string;
  }[];
  compliance: {
    gdpr: { compliant: boolean; score: number; issues: string[] };
    sox: { compliant: boolean; score: number; issues: string[] };
    pci: { compliant: boolean; score: number; issues: string[] };
  };
}

class AuditService {
  private auditLogs: AuditLog[] = [];
  private logsDirectory = './audit-logs';
  private retentionPeriodDays = 2555; // 7 years for compliance
  private maxInMemoryLogs = 10000;

  constructor() {
    this.ensureLogsDirectory();
    this.startLogRotation();
    this.startComplianceMonitoring();
  }

  private async ensureLogsDirectory() {
    try {
      await fs.access(this.logsDirectory);
    } catch (error) {
      await fs.mkdir(this.logsDirectory, { recursive: true });
      console.log(`Created audit logs directory: ${this.logsDirectory}`);
    }
  }

  // Log audit event
  async logEvent(event: Omit<AuditLog, 'id' | 'timestamp'>): Promise<void> {
    const auditLog: AuditLog = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      ...event
    };

    // Add to in-memory logs
    this.auditLogs.push(auditLog);

    // Maintain memory limit
    if (this.auditLogs.length > this.maxInMemoryLogs) {
      await this.archiveOldLogs();
    }

    // Write to persistent storage immediately for critical events
    if (auditLog.severity === 'critical' || auditLog.category === 'security') {
      await this.persistLog(auditLog);
    }

    // Trigger real-time alerts for security events
    if (auditLog.category === 'security' && auditLog.severity !== 'low') {
      await this.triggerSecurityAlert(auditLog);
    }

    console.log(`Audit logged: ${auditLog.action} by ${auditLog.userId} - ${auditLog.outcome}`);
  }

  // User authentication events
  async logAuthentication(userId: string, action: 'login' | 'logout' | 'login_failed' | 'password_change', 
                         outcome: AuditLog['outcome'], details: any, ipAddress?: string): Promise<void> {
    await this.logEvent({
      userId,
      userRole: details.userRole || 'unknown',
      action,
      resource: 'user_authentication',
      resourceId: userId,
      details,
      ipAddress,
      outcome,
      severity: action === 'login_failed' ? 'medium' : 'low',
      category: 'authentication'
    });
  }

  // Data access events
  async logDataAccess(userId: string, userRole: string, resource: string, resourceId: string, 
                     action: string, details: any): Promise<void> {
    await this.logEvent({
      userId,
      userRole,
      action: `data_access_${action}`,
      resource,
      resourceId,
      details,
      outcome: 'success',
      severity: this.calculateDataAccessSeverity(resource, action),
      category: 'data_access'
    });
  }

  // Data modification events
  async logDataModification(userId: string, userRole: string, resource: string, resourceId: string,
                           action: 'create' | 'update' | 'delete', oldData: any, newData: any): Promise<void> {
    await this.logEvent({
      userId,
      userRole,
      action: `data_${action}`,
      resource,
      resourceId,
      details: { oldData, newData, changes: this.calculateDataChanges(oldData, newData) },
      outcome: 'success',
      severity: action === 'delete' ? 'high' : 'medium',
      category: 'data_modification'
    });
  }

  // Financial transaction events
  async logFinancialTransaction(userId: string, userRole: string, transactionType: string,
                               amount: number, currency: string, details: any): Promise<void> {
    await this.logEvent({
      userId,
      userRole,
      action: `financial_${transactionType}`,
      resource: 'financial_transaction',
      resourceId: details.transactionId,
      details: { ...details, amount, currency },
      outcome: details.status === 'completed' ? 'success' : 'pending',
      severity: amount > 1000 ? 'high' : 'medium',
      category: 'financial'
    });
  }

  // System configuration events
  async logSystemConfiguration(userId: string, userRole: string, configType: string,
                              oldConfig: any, newConfig: any): Promise<void> {
    await this.logEvent({
      userId,
      userRole,
      action: `config_change_${configType}`,
      resource: 'system_configuration',
      resourceId: configType,
      details: { oldConfig, newConfig, changes: this.calculateDataChanges(oldConfig, newConfig) },
      outcome: 'success',
      severity: 'high',
      category: 'system_configuration'
    });
  }

  // Security events
  async logSecurityEvent(userId: string, userRole: string, eventType: string, 
                        severity: AuditLog['severity'], details: any, ipAddress?: string): Promise<void> {
    await this.logEvent({
      userId,
      userRole,
      action: `security_${eventType}`,
      resource: 'security_event',
      details,
      ipAddress,
      outcome: details.blocked ? 'failure' : 'success',
      severity,
      category: 'security'
    });
  }

  // Search audit logs
  async searchLogs(filters: {
    userId?: string;
    action?: string;
    resource?: string;
    category?: string;
    severity?: string;
    outcome?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
  }): Promise<AuditLog[]> {
    let logs = [...this.auditLogs];

    // Apply filters
    if (filters.userId) {
      logs = logs.filter(log => log.userId === filters.userId);
    }
    if (filters.action) {
      logs = logs.filter(log => log.action.includes(filters.action));
    }
    if (filters.resource) {
      logs = logs.filter(log => log.resource === filters.resource);
    }
    if (filters.category) {
      logs = logs.filter(log => log.category === filters.category);
    }
    if (filters.severity) {
      logs = logs.filter(log => log.severity === filters.severity);
    }
    if (filters.outcome) {
      logs = logs.filter(log => log.outcome === filters.outcome);
    }
    if (filters.startDate) {
      logs = logs.filter(log => new Date(log.timestamp) >= new Date(filters.startDate!));
    }
    if (filters.endDate) {
      logs = logs.filter(log => new Date(log.timestamp) <= new Date(filters.endDate!));
    }

    // Sort by timestamp (newest first)
    logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    // Limit results
    if (filters.limit) {
      logs = logs.slice(0, filters.limit);
    }

    return logs;
  }

  // Generate compliance report
  async generateComplianceReport(startDate: string, endDate: string): Promise<ComplianceReport> {
    const logs = await this.searchLogs({ startDate, endDate });
    
    const report: ComplianceReport = {
      id: crypto.randomUUID(),
      period: { start: startDate, end: endDate },
      generatedAt: new Date().toISOString(),
      totalEvents: logs.length,
      categories: {
        authentication: logs.filter(l => l.category === 'authentication').length,
        authorization: logs.filter(l => l.category === 'authorization').length,
        dataAccess: logs.filter(l => l.category === 'data_access').length,
        dataModification: logs.filter(l => l.category === 'data_modification').length,
        systemConfiguration: logs.filter(l => l.category === 'system_configuration').length,
        financial: logs.filter(l => l.category === 'financial').length,
        security: logs.filter(l => l.category === 'security').length
      },
      risks: this.analyzeRisks(logs),
      compliance: await this.assessCompliance(logs)
    };

    console.log(`Compliance report generated: ${report.id} (${logs.length} events)`);
    return report;
  }

  // Get audit statistics
  async getAuditStatistics(timeRange: 'day' | 'week' | 'month' = 'week'): Promise<any> {
    const now = Date.now();
    const timeRangeMs = {
      day: 24 * 60 * 60 * 1000,
      week: 7 * 24 * 60 * 60 * 1000,
      month: 30 * 24 * 60 * 60 * 1000
    };

    const since = new Date(now - timeRangeMs[timeRange]);
    const recentLogs = this.auditLogs.filter(log => new Date(log.timestamp) > since);

    const statistics = {
      totalEvents: recentLogs.length,
      eventsByCategory: this.groupByCategory(recentLogs),
      eventsBySeverity: this.groupBySeverity(recentLogs),
      eventsByOutcome: this.groupByOutcome(recentLogs),
      topUsers: this.getTopUsers(recentLogs),
      topActions: this.getTopActions(recentLogs),
      riskScore: this.calculateRiskScore(recentLogs),
      anomalies: await this.detectAnomalies(recentLogs),
      trends: {
        authenticationFailures: this.getTrend(recentLogs, 'authentication', 'failure'),
        dataModifications: this.getTrend(recentLogs, 'data_modification'),
        securityEvents: this.getTrend(recentLogs, 'security')
      }
    };

    return statistics;
  }

  // Export audit logs
  async exportLogs(filters: any, format: 'json' | 'csv' | 'xml' = 'json'): Promise<string> {
    const logs = await this.searchLogs(filters);
    
    switch (format) {
      case 'csv':
        return this.exportToCsv(logs);
      case 'xml':
        return this.exportToXml(logs);
      default:
        return JSON.stringify(logs, null, 2);
    }
  }

  // Audit trail verification
  async verifyIntegrity(logId?: string): Promise<{
    verified: boolean;
    issues: string[];
    totalLogs: number;
    verifiedLogs: number;
  }> {
    const logsToVerify = logId 
      ? this.auditLogs.filter(log => log.id === logId)
      : this.auditLogs.slice(-1000); // Verify last 1000 logs

    const issues: string[] = [];
    let verifiedCount = 0;

    for (const log of logsToVerify) {
      const isValid = await this.verifyLogIntegrity(log);
      if (isValid) {
        verifiedCount++;
      } else {
        issues.push(`Log ${log.id} failed integrity check`);
      }
    }

    return {
      verified: issues.length === 0,
      issues,
      totalLogs: logsToVerify.length,
      verifiedLogs: verifiedCount
    };
  }

  // Private helper methods
  private calculateDataAccessSeverity(resource: string, action: string): AuditLog['severity'] {
    if (resource.includes('payment') || resource.includes('financial')) return 'high';
    if (resource.includes('user') && action.includes('sensitive')) return 'medium';
    return 'low';
  }

  private calculateDataChanges(oldData: any, newData: any): any {
    if (!oldData || !newData) return { type: oldData ? 'delete' : 'create' };
    
    const changes: any = {};
    const allKeys = new Set([...Object.keys(oldData), ...Object.keys(newData)]);
    
    for (const key of allKeys) {
      if (oldData[key] !== newData[key]) {
        changes[key] = { old: oldData[key], new: newData[key] };
      }
    }
    
    return changes;
  }

  private async triggerSecurityAlert(auditLog: AuditLog): Promise<void> {
    console.log(`SECURITY ALERT: ${auditLog.action} - ${auditLog.details?.description || 'No description'}`);
    
    // In production, this would trigger various security response mechanisms
    // - Send alerts to security team
    // - Update SIEM systems
    // - Trigger automated incident response
  }

  private analyzeRisks(logs: AuditLog[]): ComplianceReport['risks'] {
    const risks: ComplianceReport['risks'] = [
      {
        level: 'low',
        count: logs.filter(l => l.severity === 'low').length,
        description: 'Low-risk events with minimal impact'
      },
      {
        level: 'medium',
        count: logs.filter(l => l.severity === 'medium').length,
        description: 'Medium-risk events requiring attention'
      },
      {
        level: 'high',
        count: logs.filter(l => l.severity === 'high').length,
        description: 'High-risk events requiring immediate review'
      },
      {
        level: 'critical',
        count: logs.filter(l => l.severity === 'critical').length,
        description: 'Critical events requiring emergency response'
      }
    ];

    return risks;
  }

  private async assessCompliance(logs: AuditLog[]): Promise<ComplianceReport['compliance']> {
    // Mock compliance assessment - in production this would be more sophisticated
    const gdprScore = this.calculateGDPRCompliance(logs);
    const soxScore = this.calculateSOXCompliance(logs);
    const pciScore = this.calculatePCICompliance(logs);

    return {
      gdpr: {
        compliant: gdprScore >= 80,
        score: gdprScore,
        issues: gdprScore < 80 ? ['Insufficient data access logging', 'Missing consent tracking'] : []
      },
      sox: {
        compliant: soxScore >= 85,
        score: soxScore,
        issues: soxScore < 85 ? ['Inadequate financial transaction logging'] : []
      },
      pci: {
        compliant: pciScore >= 90,
        score: pciScore,
        issues: pciScore < 90 ? ['Card data access not properly logged'] : []
      }
    };
  }

  private calculateGDPRCompliance(logs: AuditLog[]): number {
    const dataAccessLogs = logs.filter(l => l.category === 'data_access');
    const personalDataLogs = dataAccessLogs.filter(l => l.resource.includes('user') || l.resource.includes('customer'));
    
    // Basic scoring based on logging coverage
    if (dataAccessLogs.length === 0) return 50;
    const coverage = personalDataLogs.length / dataAccessLogs.length;
    return Math.min(95, 60 + (coverage * 35));
  }

  private calculateSOXCompliance(logs: AuditLog[]): number {
    const financialLogs = logs.filter(l => l.category === 'financial');
    const configLogs = logs.filter(l => l.category === 'system_configuration');
    
    // Basic scoring based on financial and system logging
    const totalCriticalEvents = financialLogs.length + configLogs.length;
    if (totalCriticalEvents === 0) return 70;
    
    return Math.min(95, 70 + Math.min(25, totalCriticalEvents * 2));
  }

  private calculatePCICompliance(logs: AuditLog[]): number {
    const paymentLogs = logs.filter(l => l.resource.includes('payment'));
    const securityLogs = logs.filter(l => l.category === 'security');
    
    // Basic scoring based on payment and security logging
    const score = 80 + Math.min(15, paymentLogs.length) + Math.min(5, securityLogs.length / 10);
    return Math.min(98, score);
  }

  private groupByCategory(logs: AuditLog[]): { [key: string]: number } {
    return logs.reduce((acc, log) => {
      acc[log.category] = (acc[log.category] || 0) + 1;
      return acc;
    }, {} as { [key: string]: number });
  }

  private groupBySeverity(logs: AuditLog[]): { [key: string]: number } {
    return logs.reduce((acc, log) => {
      acc[log.severity] = (acc[log.severity] || 0) + 1;
      return acc;
    }, {} as { [key: string]: number });
  }

  private groupByOutcome(logs: AuditLog[]): { [key: string]: number } {
    return logs.reduce((acc, log) => {
      acc[log.outcome] = (acc[log.outcome] || 0) + 1;
      return acc;
    }, {} as { [key: string]: number });
  }

  private getTopUsers(logs: AuditLog[]): { userId: string; count: number }[] {
    const userCounts = logs.reduce((acc, log) => {
      acc[log.userId] = (acc[log.userId] || 0) + 1;
      return acc;
    }, {} as { [key: string]: number });

    return Object.entries(userCounts)
      .map(([userId, count]) => ({ userId, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }

  private getTopActions(logs: AuditLog[]): { action: string; count: number }[] {
    const actionCounts = logs.reduce((acc, log) => {
      acc[log.action] = (acc[log.action] || 0) + 1;
      return acc;
    }, {} as { [key: string]: number });

    return Object.entries(actionCounts)
      .map(([action, count]) => ({ action, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }

  private calculateRiskScore(logs: AuditLog[]): number {
    if (logs.length === 0) return 0;
    
    const severityWeights = { low: 1, medium: 3, high: 7, critical: 15 };
    const totalWeight = logs.reduce((sum, log) => sum + severityWeights[log.severity], 0);
    
    return Math.min(100, (totalWeight / logs.length) * 5);
  }

  private async detectAnomalies(logs: AuditLog[]): Promise<any[]> {
    const anomalies: any[] = [];
    
    // Detect unusual login patterns
    const loginLogs = logs.filter(l => l.action.includes('login'));
    const userLoginCounts = this.getTopUsers(loginLogs);
    
    for (const user of userLoginCounts) {
      if (user.count > 50) { // More than 50 logins in timeframe
        anomalies.push({
          type: 'excessive_logins',
          userId: user.userId,
          count: user.count,
          severity: 'medium'
        });
      }
    }
    
    // Detect failed authentication patterns
    const failedLogins = logs.filter(l => l.action === 'login_failed');
    if (failedLogins.length > 20) {
      anomalies.push({
        type: 'excessive_failed_logins',
        count: failedLogins.length,
        severity: 'high'
      });
    }
    
    return anomalies;
  }

  private getTrend(logs: AuditLog[], category?: string, outcome?: string): { count: number; trend: 'increasing' | 'decreasing' | 'stable' } {
    let filteredLogs = logs;
    if (category) filteredLogs = filteredLogs.filter(l => l.category === category);
    if (outcome) filteredLogs = filteredLogs.filter(l => l.outcome === outcome);
    
    // Simple trend analysis based on time distribution
    const midpoint = Date.now() - (7 * 24 * 60 * 60 * 1000) / 2;
    const firstHalf = filteredLogs.filter(l => new Date(l.timestamp).getTime() < midpoint).length;
    const secondHalf = filteredLogs.filter(l => new Date(l.timestamp).getTime() >= midpoint).length;
    
    const trend = secondHalf > firstHalf * 1.2 ? 'increasing' : 
                  secondHalf < firstHalf * 0.8 ? 'decreasing' : 'stable';
    
    return { count: filteredLogs.length, trend };
  }

  private exportToCsv(logs: AuditLog[]): string {
    if (logs.length === 0) return 'No logs to export';
    
    const headers = ['ID', 'Timestamp', 'User ID', 'User Role', 'Action', 'Resource', 'Outcome', 'Severity', 'Category'];
    const csvLines = [headers.join(',')];
    
    for (const log of logs) {
      const row = [
        log.id,
        log.timestamp,
        log.userId,
        log.userRole,
        log.action,
        log.resource,
        log.outcome,
        log.severity,
        log.category
      ];
      csvLines.push(row.map(field => `"${String(field).replace(/"/g, '""')}"`).join(','));
    }
    
    return csvLines.join('\n');
  }

  private exportToXml(logs: AuditLog[]): string {
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n<audit_logs>\n';
    
    for (const log of logs) {
      xml += '  <log>\n';
      xml += `    <id>${log.id}</id>\n`;
      xml += `    <timestamp>${log.timestamp}</timestamp>\n`;
      xml += `    <user_id>${log.userId}</user_id>\n`;
      xml += `    <user_role>${log.userRole}</user_role>\n`;
      xml += `    <action>${log.action}</action>\n`;
      xml += `    <resource>${log.resource}</resource>\n`;
      xml += `    <outcome>${log.outcome}</outcome>\n`;
      xml += `    <severity>${log.severity}</severity>\n`;
      xml += `    <category>${log.category}</category>\n`;
      xml += '  </log>\n';
    }
    
    xml += '</audit_logs>';
    return xml;
  }

  private async verifyLogIntegrity(log: AuditLog): Promise<boolean> {
    // In production, this would verify cryptographic signatures or checksums
    // For now, just basic validation
    return !!(log.id && log.timestamp && log.userId && log.action);
  }

  private async persistLog(log: AuditLog): Promise<void> {
    const logFile = path.join(this.logsDirectory, `${new Date().toISOString().split('T')[0]}.log`);
    const logLine = JSON.stringify(log) + '\n';
    
    try {
      await fs.appendFile(logFile, logLine);
    } catch (error) {
      console.error('Failed to persist audit log:', error);
    }
  }

  private async archiveOldLogs(): Promise<void> {
    // Move oldest logs from memory to persistent storage
    const logsToArchive = this.auditLogs.slice(0, 1000);
    const archiveFile = path.join(this.logsDirectory, `archive_${Date.now()}.json`);
    
    try {
      await fs.writeFile(archiveFile, JSON.stringify(logsToArchive, null, 2));
      this.auditLogs = this.auditLogs.slice(1000);
      console.log(`Archived ${logsToArchive.length} audit logs`);
    } catch (error) {
      console.error('Failed to archive audit logs:', error);
    }
  }

  private startLogRotation(): void {
    // Rotate logs daily
    setInterval(async () => {
      await this.archiveOldLogs();
    }, 24 * 60 * 60 * 1000);

    console.log('Audit log rotation started');
  }

  private startComplianceMonitoring(): void {
    // Generate weekly compliance reports
    setInterval(async () => {
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const now = new Date().toISOString();
      
      try {
        const report = await this.generateComplianceReport(weekAgo, now);
        console.log(`Weekly compliance report generated: ${report.compliance.gdpr.score}% GDPR, ${report.compliance.sox.score}% SOX, ${report.compliance.pci.score}% PCI`);
      } catch (error) {
        console.error('Failed to generate compliance report:', error);
      }
    }, 7 * 24 * 60 * 60 * 1000);

    console.log('Compliance monitoring started');
  }
}

export const auditService = new AuditService();