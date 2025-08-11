import crypto from 'crypto';
import { auditService } from './auditService';

interface ComplianceRule {
  id: string;
  name: string;
  description: string;
  regulation: 'GDPR' | 'SOX' | 'PCI' | 'HIPAA' | 'CCPA';
  category: 'data_protection' | 'financial' | 'access_control' | 'audit_trail';
  severity: 'low' | 'medium' | 'high' | 'critical';
  checkFunction: string;
  isActive: boolean;
}

interface ComplianceCheck {
  id: string;
  ruleId: string;
  timestamp: string;
  status: 'compliant' | 'non_compliant' | 'warning';
  score: number; // 0-100
  findings: string[];
  recommendations: string[];
  nextCheckDue: string;
}

interface ComplianceMetrics {
  overall: {
    score: number;
    status: 'compliant' | 'non_compliant' | 'warning';
    lastUpdated: string;
  };
  byRegulation: {
    GDPR: { score: number; status: string; criticalIssues: number };
    SOX: { score: number; status: string; criticalIssues: number };
    PCI: { score: number; status: string; criticalIssues: number };
    HIPAA: { score: number; status: string; criticalIssues: number };
    CCPA: { score: number; status: string; criticalIssues: number };
  };
  trends: {
    improvementRate: number; // percentage
    riskTrend: 'increasing' | 'decreasing' | 'stable';
    criticalIssuesCount: number;
  };
}

class ComplianceService {
  private rules: Map<string, ComplianceRule> = new Map();
  private checks: Map<string, ComplianceCheck[]> = new Map();

  constructor() {
    this.initializeComplianceRules();
    this.startComplianceMonitoring();
  }

  private initializeComplianceRules() {
    // GDPR Rules
    const gdprRules: ComplianceRule[] = [
      {
        id: 'gdpr_001',
        name: 'Data Access Logging',
        description: 'All personal data access must be logged',
        regulation: 'GDPR',
        category: 'data_protection',
        severity: 'high',
        checkFunction: 'checkDataAccessLogging',
        isActive: true
      },
      {
        id: 'gdpr_002',
        name: 'Consent Management',
        description: 'User consent must be tracked and manageable',
        regulation: 'GDPR',
        category: 'data_protection',
        severity: 'critical',
        checkFunction: 'checkConsentManagement',
        isActive: true
      },
      {
        id: 'gdpr_003',
        name: 'Data Retention Policy',
        description: 'Personal data must be deleted after retention period',
        regulation: 'GDPR',
        category: 'data_protection',
        severity: 'medium',
        checkFunction: 'checkDataRetention',
        isActive: true
      }
    ];

    // SOX Rules
    const soxRules: ComplianceRule[] = [
      {
        id: 'sox_001',
        name: 'Financial Transaction Logging',
        description: 'All financial transactions must be immutably logged',
        regulation: 'SOX',
        category: 'financial',
        severity: 'critical',
        checkFunction: 'checkFinancialLogging',
        isActive: true
      },
      {
        id: 'sox_002',
        name: 'Segregation of Duties',
        description: 'Financial operations must have proper authorization controls',
        regulation: 'SOX',
        category: 'access_control',
        severity: 'high',
        checkFunction: 'checkSegregationOfDuties',
        isActive: true
      },
      {
        id: 'sox_003',
        name: 'Change Management',
        description: 'System changes affecting financial data must be approved',
        regulation: 'SOX',
        category: 'audit_trail',
        severity: 'high',
        checkFunction: 'checkChangeManagement',
        isActive: true
      }
    ];

    // PCI Rules
    const pciRules: ComplianceRule[] = [
      {
        id: 'pci_001',
        name: 'Payment Data Encryption',
        description: 'Payment card data must be encrypted in transit and at rest',
        regulation: 'PCI',
        category: 'data_protection',
        severity: 'critical',
        checkFunction: 'checkPaymentEncryption',
        isActive: true
      },
      {
        id: 'pci_002',
        name: 'Access Control to Cardholder Data',
        description: 'Access to payment data must be restricted and logged',
        regulation: 'PCI',
        category: 'access_control',
        severity: 'critical',
        checkFunction: 'checkPaymentAccessControl',
        isActive: true
      }
    ];

    // Store all rules
    [...gdprRules, ...soxRules, ...pciRules].forEach(rule => {
      this.rules.set(rule.id, rule);
    });

    console.log(`Initialized ${this.rules.size} compliance rules`);
  }

  // Run compliance check for specific rule
  async runComplianceCheck(ruleId: string): Promise<ComplianceCheck> {
    const rule = this.rules.get(ruleId);
    if (!rule) {
      throw new Error(`Compliance rule not found: ${ruleId}`);
    }

    const check: ComplianceCheck = {
      id: crypto.randomUUID(),
      ruleId,
      timestamp: new Date().toISOString(),
      status: 'compliant',
      score: 0,
      findings: [],
      recommendations: [],
      nextCheckDue: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24 hours
    };

    try {
      // Execute specific compliance check
      const result = await this.executeComplianceCheck(rule);
      
      check.status = result.status;
      check.score = result.score;
      check.findings = result.findings;
      check.recommendations = result.recommendations;

      // Store check result
      if (!this.checks.has(ruleId)) {
        this.checks.set(ruleId, []);
      }
      this.checks.get(ruleId)!.push(check);

      // Log compliance check
      await auditService.logEvent({
        userId: 'system',
        userRole: 'system',
        action: 'compliance_check',
        resource: 'compliance_rule',
        resourceId: ruleId,
        details: { 
          rule: rule.name, 
          score: check.score, 
          status: check.status,
          findings: check.findings.length
        },
        outcome: 'success',
        severity: rule.severity === 'critical' && check.status === 'non_compliant' ? 'critical' : 'low',
        category: 'security'
      });

      console.log(`Compliance check completed: ${rule.name} - Score: ${check.score}%`);
      return check;
    } catch (error) {
      check.status = 'non_compliant';
      check.findings.push(`Check execution failed: ${error.message}`);
      
      console.error(`Compliance check failed: ${rule.name}`, error);
      return check;
    }
  }

  // Run all compliance checks
  async runAllComplianceChecks(): Promise<ComplianceCheck[]> {
    const results: ComplianceCheck[] = [];
    
    for (const rule of this.rules.values()) {
      if (rule.isActive) {
        try {
          const check = await this.runComplianceCheck(rule.id);
          results.push(check);
        } catch (error) {
          console.error(`Failed to run compliance check for ${rule.name}:`, error);
        }
      }
    }

    return results;
  }

  // Get compliance metrics
  async getComplianceMetrics(): Promise<ComplianceMetrics> {
    const recentChecks = await this.getRecentChecks(7); // Last 7 days
    
    const metrics: ComplianceMetrics = {
      overall: {
        score: 0,
        status: 'compliant',
        lastUpdated: new Date().toISOString()
      },
      byRegulation: {
        GDPR: { score: 0, status: 'compliant', criticalIssues: 0 },
        SOX: { score: 0, status: 'compliant', criticalIssues: 0 },
        PCI: { score: 0, status: 'compliant', criticalIssues: 0 },
        HIPAA: { score: 0, status: 'compliant', criticalIssues: 0 },
        CCPA: { score: 0, status: 'compliant', criticalIssues: 0 }
      },
      trends: {
        improvementRate: 0,
        riskTrend: 'stable',
        criticalIssuesCount: 0
      }
    };

    // Calculate scores by regulation
    for (const regulation of ['GDPR', 'SOX', 'PCI', 'HIPAA', 'CCPA'] as const) {
      const regulationChecks = recentChecks.filter(check => {
        const rule = this.rules.get(check.ruleId);
        return rule?.regulation === regulation;
      });

      if (regulationChecks.length > 0) {
        const avgScore = regulationChecks.reduce((sum, check) => sum + check.score, 0) / regulationChecks.length;
        const criticalIssues = regulationChecks.filter(check => 
          check.status === 'non_compliant' && 
          this.rules.get(check.ruleId)?.severity === 'critical'
        ).length;

        metrics.byRegulation[regulation] = {
          score: Math.round(avgScore),
          status: avgScore >= 80 ? 'compliant' : 'non_compliant',
          criticalIssues
        };
      }
    }

    // Calculate overall score
    const allScores = Object.values(metrics.byRegulation).map(reg => reg.score);
    metrics.overall.score = allScores.length > 0 ? 
      Math.round(allScores.reduce((sum, score) => sum + score, 0) / allScores.length) : 0;
    
    metrics.overall.status = metrics.overall.score >= 80 ? 'compliant' : 'non_compliant';

    // Calculate trends
    metrics.trends.criticalIssuesCount = Object.values(metrics.byRegulation)
      .reduce((sum, reg) => sum + reg.criticalIssues, 0);

    // Mock improvement rate calculation
    metrics.trends.improvementRate = Math.random() * 10 - 5; // -5% to +5%
    metrics.trends.riskTrend = metrics.trends.improvementRate > 2 ? 'decreasing' : 
                               metrics.trends.improvementRate < -2 ? 'increasing' : 'stable';

    return metrics;
  }

  // Get compliance dashboard data
  async getComplianceDashboard(): Promise<any> {
    const metrics = await this.getComplianceMetrics();
    const recentChecks = await this.getRecentChecks(30);
    const activeRules = Array.from(this.rules.values()).filter(rule => rule.isActive);

    return {
      summary: {
        overallScore: metrics.overall.score,
        overallStatus: metrics.overall.status,
        totalRules: activeRules.length,
        criticalIssues: metrics.trends.criticalIssuesCount,
        lastUpdated: metrics.overall.lastUpdated
      },
      regulations: metrics.byRegulation,
      recentActivity: recentChecks.slice(0, 10).map(check => ({
        id: check.id,
        ruleName: this.rules.get(check.ruleId)?.name,
        regulation: this.rules.get(check.ruleId)?.regulation,
        score: check.score,
        status: check.status,
        timestamp: check.timestamp
      })),
      upcomingChecks: await this.getUpcomingChecks(),
      riskAreas: this.identifyRiskAreas(recentChecks),
      trends: {
        scoreHistory: await this.getScoreHistory(30),
        complianceRate: this.calculateComplianceRate(recentChecks),
        improvementAreas: this.getImprovementAreas(metrics)
      }
    };
  }

  // Private helper methods
  private async executeComplianceCheck(rule: ComplianceRule): Promise<{
    status: 'compliant' | 'non_compliant' | 'warning';
    score: number;
    findings: string[];
    recommendations: string[];
  }> {
    // Execute specific compliance checks based on rule type
    switch (rule.checkFunction) {
      case 'checkDataAccessLogging':
        return await this.checkDataAccessLogging();
      case 'checkConsentManagement':
        return await this.checkConsentManagement();
      case 'checkDataRetention':
        return await this.checkDataRetention();
      case 'checkFinancialLogging':
        return await this.checkFinancialLogging();
      case 'checkSegregationOfDuties':
        return await this.checkSegregationOfDuties();
      case 'checkChangeManagement':
        return await this.checkChangeManagement();
      case 'checkPaymentEncryption':
        return await this.checkPaymentEncryption();
      case 'checkPaymentAccessControl':
        return await this.checkPaymentAccessControl();
      default:
        return {
          status: 'warning',
          score: 50,
          findings: [`Check function not implemented: ${rule.checkFunction}`],
          recommendations: ['Implement automated compliance check']
        };
    }
  }

  // Specific compliance check implementations
  private async checkDataAccessLogging(): Promise<any> {
    const auditLogs = await auditService.searchLogs({ category: 'data_access', limit: 100 });
    
    const score = auditLogs.length > 50 ? 95 : Math.max(50, auditLogs.length * 2);
    const status = score >= 80 ? 'compliant' : score >= 60 ? 'warning' : 'non_compliant';
    
    return {
      status,
      score,
      findings: auditLogs.length < 50 ? ['Insufficient data access logging detected'] : [],
      recommendations: score < 80 ? ['Implement comprehensive data access logging'] : []
    };
  }

  private async checkConsentManagement(): Promise<any> {
    // Mock consent management check
    return {
      status: 'warning' as const,
      score: 75,
      findings: ['Consent management system not fully implemented'],
      recommendations: ['Implement user consent tracking and management system']
    };
  }

  private async checkDataRetention(): Promise<any> {
    // Mock data retention check
    return {
      status: 'compliant' as const,
      score: 90,
      findings: [],
      recommendations: ['Regularly review and update data retention policies']
    };
  }

  private async checkFinancialLogging(): Promise<any> {
    const financialLogs = await auditService.searchLogs({ category: 'financial', limit: 100 });
    
    const score = financialLogs.length > 20 ? 95 : Math.max(60, financialLogs.length * 4);
    const status = score >= 85 ? 'compliant' : score >= 70 ? 'warning' : 'non_compliant';
    
    return {
      status,
      score,
      findings: score < 85 ? ['Financial transaction logging needs improvement'] : [],
      recommendations: score < 85 ? ['Enhance financial transaction audit trail'] : []
    };
  }

  private async checkSegregationOfDuties(): Promise<any> {
    // Mock segregation of duties check
    return {
      status: 'compliant' as const,
      score: 85,
      findings: [],
      recommendations: ['Continue monitoring role-based access controls']
    };
  }

  private async checkChangeManagement(): Promise<any> {
    const configLogs = await auditService.searchLogs({ category: 'system_configuration', limit: 50 });
    
    const score = configLogs.length > 10 ? 90 : Math.max(60, configLogs.length * 8);
    const status = score >= 80 ? 'compliant' : 'warning';
    
    return {
      status,
      score,
      findings: score < 80 ? ['System change management needs improvement'] : [],
      recommendations: score < 80 ? ['Implement formal change approval process'] : []
    };
  }

  private async checkPaymentEncryption(): Promise<any> {
    // Mock payment encryption check
    return {
      status: 'compliant' as const,
      score: 95,
      findings: [],
      recommendations: ['Maintain current encryption standards']
    };
  }

  private async checkPaymentAccessControl(): Promise<any> {
    // Mock payment access control check
    return {
      status: 'compliant' as const,
      score: 88,
      findings: [],
      recommendations: ['Regular review of payment data access permissions']
    };
  }

  private async getRecentChecks(days: number): Promise<ComplianceCheck[]> {
    const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const recentChecks: ComplianceCheck[] = [];
    
    for (const checks of this.checks.values()) {
      recentChecks.push(...checks.filter(check => new Date(check.timestamp) > cutoffDate));
    }
    
    return recentChecks.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  private async getUpcomingChecks(): Promise<any[]> {
    const upcoming: any[] = [];
    const now = new Date();
    
    for (const rule of this.rules.values()) {
      if (rule.isActive) {
        const ruleChecks = this.checks.get(rule.id) || [];
        const lastCheck = ruleChecks[ruleChecks.length - 1];
        
        const nextDue = lastCheck ? new Date(lastCheck.nextCheckDue) : new Date(now.getTime() + 24 * 60 * 60 * 1000);
        
        upcoming.push({
          ruleId: rule.id,
          ruleName: rule.name,
          regulation: rule.regulation,
          severity: rule.severity,
          dueDate: nextDue.toISOString(),
          overdue: nextDue < now
        });
      }
    }
    
    return upcoming.sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
  }

  private identifyRiskAreas(checks: ComplianceCheck[]): any[] {
    const riskAreas: { [key: string]: { count: number; avgScore: number; regulation: string } } = {};
    
    for (const check of checks) {
      const rule = this.rules.get(check.ruleId);
      if (rule && check.status === 'non_compliant') {
        const key = rule.category;
        if (!riskAreas[key]) {
          riskAreas[key] = { count: 0, avgScore: 0, regulation: rule.regulation };
        }
        riskAreas[key].count++;
        riskAreas[key].avgScore = (riskAreas[key].avgScore + check.score) / 2;
      }
    }
    
    return Object.entries(riskAreas).map(([category, data]) => ({
      category,
      issueCount: data.count,
      averageScore: Math.round(data.avgScore),
      regulation: data.regulation,
      riskLevel: data.avgScore < 50 ? 'high' : data.avgScore < 70 ? 'medium' : 'low'
    }));
  }

  private async getScoreHistory(days: number): Promise<any[]> {
    // Mock score history - in production this would come from historical data
    const history: any[] = [];
    const now = Date.now();
    
    for (let i = days; i >= 0; i--) {
      const date = new Date(now - i * 24 * 60 * 60 * 1000);
      history.push({
        date: date.toISOString().split('T')[0],
        overallScore: Math.round(75 + Math.random() * 20), // Mock score between 75-95
        gdprScore: Math.round(70 + Math.random() * 25),
        soxScore: Math.round(80 + Math.random() * 15),
        pciScore: Math.round(85 + Math.random() * 10)
      });
    }
    
    return history;
  }

  private calculateComplianceRate(checks: ComplianceCheck[]): number {
    if (checks.length === 0) return 0;
    const compliantChecks = checks.filter(check => check.status === 'compliant').length;
    return Math.round((compliantChecks / checks.length) * 100);
  }

  private getImprovementAreas(metrics: ComplianceMetrics): string[] {
    const improvements: string[] = [];
    
    Object.entries(metrics.byRegulation).forEach(([regulation, data]) => {
      if (data.score < 80) {
        improvements.push(`Improve ${regulation} compliance (currently ${data.score}%)`);
      }
      if (data.criticalIssues > 0) {
        improvements.push(`Address ${data.criticalIssues} critical ${regulation} issues`);
      }
    });
    
    return improvements;
  }

  // Start automated compliance monitoring
  private startComplianceMonitoring(): void {
    // Run compliance checks daily
    setInterval(async () => {
      try {
        console.log('Running scheduled compliance checks...');
        const results = await this.runAllComplianceChecks();
        console.log(`Completed ${results.length} compliance checks`);
        
        // Alert on critical non-compliance
        const criticalIssues = results.filter(check => 
          check.status === 'non_compliant' && 
          this.rules.get(check.ruleId)?.severity === 'critical'
        );
        
        if (criticalIssues.length > 0) {
          console.warn(`COMPLIANCE ALERT: ${criticalIssues.length} critical compliance issues detected`);
        }
      } catch (error) {
        console.error('Scheduled compliance check failed:', error);
      }
    }, 24 * 60 * 60 * 1000); // Daily

    console.log('Compliance monitoring started - daily checks enabled');
  }
}

export const complianceService = new ComplianceService();