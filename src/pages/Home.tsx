import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Textarea } from '@/components/ui/textarea'
import {
  Upload, FileText, CheckCircle, AlertCircle, XCircle,
  ChevronDown, ChevronRight, Download, Send, RefreshCw,
  BarChart, TrendingUp, AlertTriangle, Eye, FileCheck,
  Loader2, Plus, Filter, Search
} from 'lucide-react'
import { callAIAgent, uploadFiles } from '@/utils/aiAgent'
import type { NormalizedAgentResponse } from '@/utils/aiAgent'
import { cn } from '@/lib/utils'

// =============================================================================
// TypeScript Interfaces - From REAL Test Responses
// =============================================================================

// Compliance Engine Manager Response
interface SectionAnalysis {
  section_id: string
  section_header: string
  extracted_content_summary: string
  mapped_provisions: string[]
  compliance_status: string
  findings: string
  risk_level: string
}

interface FlaggedItem {
  item_id: string
  description: string
  reason: string
}

interface ComplianceReport {
  report_id: string
  document_name: string
  framework_used: string
  overall_compliance_status: string
  compliance_score: number
  executive_summary: string
  section_analysis: SectionAnalysis[]
  critical_issues: string[]
  recommendations: string[]
  flagged_items_for_review: FlaggedItem[]
  next_steps: string[]
}

// Document Intelligence Response
interface FinancialFigure {
  label: string
  value: number
  currency: string
}

interface ExtractedSection {
  section_id: string
  header: string
  content: string
  tables: any[]
  hyperlinks: any[]
  financial_figures: FinancialFigure[]
  metadata_tags: string[]
}

interface DocumentIntelligenceResult {
  document_metadata: {
    filename: string
    pages: number
    document_type: string
    processing_timestamp: string
  }
  extracted_sections: ExtractedSection[]
  total_sections: number
  extraction_confidence: number
}

// Regulatory Mapping Response
interface ApplicableProvision {
  provision_id: string
  provision_title: string
  framework: string
  relevance_score: number
  mapping_rationale: string
}

interface RegulatoryMapping {
  section_id: string
  section_header: string
  applicable_provisions: ApplicableProvision[]
  mapping_confidence: number
}

interface RegulatoryMappingResult {
  selected_framework: string
  mappings: RegulatoryMapping[]
  total_mappings: number
  unmapped_sections: any[]
  framework_coverage: number
}

// Compliance Validation Response
interface Citation {
  regulation_reference: string
  requirement_text: string
  document_text: string
  match_status: string
}

interface ValidationResult {
  section_id: string
  section_header: string
  provision_id: string
  provision_title: string
  compliance_status: string
  finding: string
  citations: Citation[]
  risk_level: string
  recommendations: string[]
}

interface ComplianceValidationResult {
  overall_compliance_status: string
  compliance_score: string
  validation_results: ValidationResult[]
  total_validations: number
  compliant_count: number
  non_compliant_count: number
  ambiguous_count: number
  critical_issues: string[]
}

// Review Decision
interface ReviewDecision {
  item_id: string
  decision: 'approve' | 'reject' | 'remediation' | null
  notes: string
}

// =============================================================================
// Agent IDs
// =============================================================================

const COMPLIANCE_ENGINE_MANAGER_ID = '696da782c3a33af8ef060fb7'
const DOCUMENT_INTELLIGENCE_ID = '696da72ae1e4c42b224b0093'
const REGULATORY_MAPPING_ID = '696da748e1e4c42b224b0097'
const COMPLIANCE_VALIDATION_ID = '696da762e1e4c42b224b0098'
const REVIEW_FINALIZATION_ID = '696da7a1e1e4c42b224b00a0'

// =============================================================================
// Mock Data for Dashboard
// =============================================================================

const MOCK_PROJECTS = [
  {
    id: 'proj-001',
    name: 'Q4 2024 Financial Statement',
    framework: 'SEBI LODR',
    date: '2024-12-15',
    status: 'partially-compliant',
    score: 0.83
  },
  {
    id: 'proj-002',
    name: 'Annual Report 2024',
    framework: 'IAS',
    date: '2024-11-28',
    status: 'compliant',
    score: 0.95
  },
  {
    id: 'proj-003',
    name: 'ESG Disclosure Report',
    framework: 'ESG',
    date: '2024-10-10',
    status: 'non-compliant',
    score: 0.62
  }
]

// =============================================================================
// Helper Components
// =============================================================================

function StatusBadge({ status }: { status: string }) {
  const variants: Record<string, { color: string; label: string }> = {
    'compliant': { color: 'bg-green-100 text-green-800 border-green-300', label: 'Compliant' },
    'partially-compliant': { color: 'bg-amber-100 text-amber-800 border-amber-300', label: 'Partially Compliant' },
    'non-compliant': { color: 'bg-red-100 text-red-800 border-red-300', label: 'Non-Compliant' },
    'success': { color: 'bg-green-100 text-green-800 border-green-300', label: 'Success' }
  }

  const variant = variants[status] || { color: 'bg-gray-100 text-gray-800 border-gray-300', label: status }

  return (
    <Badge variant="outline" className={cn('border', variant.color)}>
      {variant.label}
    </Badge>
  )
}

function RiskBadge({ level }: { level: string }) {
  const variants: Record<string, { color: string; icon: any }> = {
    'high': { color: 'bg-red-100 text-red-800 border-red-300', icon: XCircle },
    'medium': { color: 'bg-amber-100 text-amber-800 border-amber-300', icon: AlertCircle },
    'low': { color: 'bg-green-100 text-green-800 border-green-300', icon: CheckCircle }
  }

  const variant = variants[level] || variants['medium']
  const Icon = variant.icon

  return (
    <Badge variant="outline" className={cn('border', variant.color)}>
      <Icon className="h-3 w-3 mr-1" />
      {level.toUpperCase()}
    </Badge>
  )
}

// =============================================================================
// Main Component
// =============================================================================

export default function Home() {
  // Screen State
  const [currentScreen, setCurrentScreen] = useState<'dashboard' | 'analysis' | 'review'>('dashboard')

  // Upload State
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [selectedFramework, setSelectedFramework] = useState<string>('SEBI')
  const [uploading, setUploading] = useState(false)

  // Analysis State
  const [analyzing, setAnalyzing] = useState(false)
  const [analysisError, setAnalysisError] = useState<string | null>(null)
  const [complianceReport, setComplianceReport] = useState<ComplianceReport | null>(null)
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set())

  // Review State
  const [reviewDecisions, setReviewDecisions] = useState<Record<string, ReviewDecision>>({})
  const [submittingReview, setSubmittingReview] = useState(false)

  // =============================================================================
  // Handlers
  // =============================================================================

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setSelectedFile(file)
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const file = e.dataTransfer.files?.[0]
    if (file) {
      setSelectedFile(file)
    }
  }

  const handleAnalyze = async () => {
    if (!selectedFile) {
      setAnalysisError('Please select a file to analyze')
      return
    }

    setAnalyzing(true)
    setAnalysisError(null)

    try {
      // Upload file first
      const uploadResult = await uploadFiles(selectedFile)

      if (!uploadResult.success) {
        setAnalysisError(uploadResult.error || 'File upload failed')
        setAnalyzing(false)
        return
      }

      // Call Compliance Engine Manager
      const message = `Analyze this document for ${selectedFramework} compliance. The document is a financial statement. Please extract all sections, map them to regulatory provisions, and validate compliance status.`

      const result = await callAIAgent(message, COMPLIANCE_ENGINE_MANAGER_ID, {
        assets: uploadResult.asset_ids
      })

      if (result.success && result.response.status === 'success') {
        setComplianceReport(result.response.result as ComplianceReport)
        setCurrentScreen('analysis')
      } else {
        setAnalysisError(result.response.message || 'Analysis failed')
      }
    } catch (error) {
      setAnalysisError(error instanceof Error ? error.message : 'Unknown error')
    } finally {
      setAnalyzing(false)
    }
  }

  const toggleSection = (sectionId: string) => {
    const newExpanded = new Set(expandedSections)
    if (newExpanded.has(sectionId)) {
      newExpanded.delete(sectionId)
    } else {
      newExpanded.add(sectionId)
    }
    setExpandedSections(newExpanded)
  }

  const handleReviewDecision = (itemId: string, decision: 'approve' | 'reject' | 'remediation', notes: string = '') => {
    setReviewDecisions(prev => ({
      ...prev,
      [itemId]: { item_id: itemId, decision, notes }
    }))
  }

  const handleSubmitReview = async () => {
    setSubmittingReview(true)

    try {
      const reviewData = Object.values(reviewDecisions).filter(d => d.decision !== null)

      const message = `Process these review decisions: ${JSON.stringify(reviewData)}. Generate a final compliance certificate.`

      const result = await callAIAgent(message, REVIEW_FINALIZATION_ID)

      if (result.success) {
        // Show success and reset
        alert('Review submitted successfully! Compliance certificate generated.')
        setCurrentScreen('dashboard')
        setComplianceReport(null)
        setReviewDecisions({})
      } else {
        alert('Failed to submit review: ' + result.response.message)
      }
    } catch (error) {
      alert('Error submitting review: ' + (error instanceof Error ? error.message : 'Unknown error'))
    } finally {
      setSubmittingReview(false)
    }
  }

  const navigateToReview = () => {
    setCurrentScreen('review')
    // Initialize review decisions
    const initialDecisions: Record<string, ReviewDecision> = {}
    complianceReport?.flagged_items_for_review.forEach(item => {
      initialDecisions[item.item_id] = {
        item_id: item.item_id,
        decision: null,
        notes: ''
      }
    })
    setReviewDecisions(initialDecisions)
  }

  // =============================================================================
  // Screen: Dashboard
  // =============================================================================

  if (currentScreen === 'dashboard') {
    return (
      <div className="min-h-screen bg-slate-50">
        {/* Header */}
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Regulatory Compliance Validation Engine</h1>
                <p className="text-sm text-slate-600 mt-1">Automated document compliance analysis and validation</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm">
                  <Filter className="h-4 w-4 mr-2" />
                  Filter
                </Button>
                <Button variant="outline" size="sm">
                  <Search className="h-4 w-4 mr-2" />
                  Search
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-6 py-6">
          {/* Metrics Row */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-slate-600">Total Projects</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-slate-900">12</div>
                <p className="text-xs text-slate-500 mt-1">+2 this month</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-slate-600">Pending Reviews</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-amber-600">3</div>
                <p className="text-xs text-slate-500 mt-1">Requires attention</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-slate-600">Avg Compliance Rate</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-green-600">87%</div>
                <p className="text-xs text-slate-500 mt-1">
                  <TrendingUp className="h-3 w-3 inline mr-1" />
                  +5% from last quarter
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-slate-600">Critical Issues</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-red-600">2</div>
                <p className="text-xs text-slate-500 mt-1">High priority items</p>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Upload Zone */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Upload className="h-5 w-5 text-blue-600" />
                    New Compliance Analysis
                  </CardTitle>
                  <CardDescription>Upload a document and select regulatory framework for analysis</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* File Upload */}
                  <div
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                    className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors cursor-pointer"
                    onClick={() => document.getElementById('file-input')?.click()}
                  >
                    <Upload className="h-12 w-12 text-slate-400 mx-auto mb-3" />
                    <p className="text-sm font-medium text-slate-700 mb-1">
                      {selectedFile ? selectedFile.name : 'Drop your document here or click to browse'}
                    </p>
                    <p className="text-xs text-slate-500">
                      Supports PDF, DOCX, TXT (Max 10MB)
                    </p>
                    <input
                      id="file-input"
                      type="file"
                      accept=".pdf,.docx,.txt"
                      onChange={handleFileSelect}
                      className="hidden"
                    />
                  </div>

                  {/* Framework Selection */}
                  <div className="space-y-2">
                    <Label htmlFor="framework">Regulatory Framework</Label>
                    <Select value={selectedFramework} onValueChange={setSelectedFramework}>
                      <SelectTrigger id="framework">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="SEBI">SEBI (Securities Exchange Board of India)</SelectItem>
                        <SelectItem value="IAS">IAS (International Accounting Standards)</SelectItem>
                        <SelectItem value="RBI">RBI (Reserve Bank of India)</SelectItem>
                        <SelectItem value="ESG">ESG (Environmental, Social, Governance)</SelectItem>
                        <SelectItem value="Custom">Custom Framework</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Error Display */}
                  {analysisError && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2">
                      <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-red-900">Analysis Failed</p>
                        <p className="text-xs text-red-700 mt-1">{analysisError}</p>
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex gap-3">
                    <Button
                      onClick={handleAnalyze}
                      disabled={!selectedFile || analyzing}
                      className="flex-1 bg-blue-600 hover:bg-blue-700"
                    >
                      {analyzing ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Analyzing...
                        </>
                      ) : (
                        <>
                          <BarChart className="h-4 w-4 mr-2" />
                          Analyze Compliance
                        </>
                      )}
                    </Button>
                    <Button variant="outline">
                      View All Projects
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Recent Projects Table */}
              <Card>
                <CardHeader>
                  <CardTitle>Recent Analyses</CardTitle>
                  <CardDescription>Latest compliance validation projects</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Document</TableHead>
                        <TableHead>Framework</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Score</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {MOCK_PROJECTS.map(project => (
                        <TableRow key={project.id} className="cursor-pointer hover:bg-slate-50">
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <FileText className="h-4 w-4 text-slate-400" />
                              <span className="font-medium text-slate-900">{project.name}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-slate-600">{project.framework}</TableCell>
                          <TableCell className="text-slate-600">{project.date}</TableCell>
                          <TableCell>
                            <StatusBadge status={project.status} />
                          </TableCell>
                          <TableCell className="text-right">
                            <span className={cn(
                              'font-semibold',
                              project.score >= 0.9 ? 'text-green-600' :
                              project.score >= 0.7 ? 'text-amber-600' :
                              'text-red-600'
                            )}>
                              {Math.round(project.score * 100)}%
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Quick Stats */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Framework Coverage</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-600">SEBI LODR</span>
                      <span className="font-medium text-slate-900">95%</span>
                    </div>
                    <Progress value={95} className="h-2" />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-600">IAS</span>
                      <span className="font-medium text-slate-900">88%</span>
                    </div>
                    <Progress value={88} className="h-2" />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-600">RBI</span>
                      <span className="font-medium text-slate-900">92%</span>
                    </div>
                    <Progress value={92} className="h-2" />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-600">ESG</span>
                      <span className="font-medium text-slate-900">76%</span>
                    </div>
                    <Progress value={76} className="h-2" />
                  </div>
                </CardContent>
              </Card>

              {/* Quick Actions */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button variant="outline" className="w-full justify-start" size="sm">
                    <Plus className="h-4 w-4 mr-2" />
                    Upload Document
                  </Button>
                  <Button variant="outline" className="w-full justify-start" size="sm">
                    <Eye className="h-4 w-4 mr-2" />
                    Review Queue
                  </Button>
                  <Button variant="outline" className="w-full justify-start" size="sm">
                    <Download className="h-4 w-4 mr-2" />
                    Export Reports
                  </Button>
                  <Button variant="outline" className="w-full justify-start" size="sm">
                    <FileCheck className="h-4 w-4 mr-2" />
                    View Certificates
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // =============================================================================
  // Screen: Analysis Workspace
  // =============================================================================

  if (currentScreen === 'analysis' && complianceReport) {
    return (
      <div className="min-h-screen bg-slate-50">
        {/* Header */}
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-3">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setCurrentScreen('dashboard')}
                  >
                    <ChevronRight className="h-4 w-4 rotate-180" />
                  </Button>
                  <div>
                    <h1 className="text-xl font-bold text-slate-900">{complianceReport.document_name}</h1>
                    <p className="text-sm text-slate-600 mt-0.5">Report ID: {complianceReport.report_id}</p>
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm">
                  <Download className="h-4 w-4 mr-2" />
                  Export Report
                </Button>
                <Button
                  size="sm"
                  onClick={navigateToReview}
                  className="bg-blue-600 hover:bg-blue-700"
                  disabled={complianceReport.flagged_items_for_review.length === 0}
                >
                  <Send className="h-4 w-4 mr-2" />
                  Send to Review ({complianceReport.flagged_items_for_review.length})
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Overview Card */}
              <Card>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle>Compliance Overview</CardTitle>
                      <CardDescription className="mt-1">{complianceReport.framework_used}</CardDescription>
                    </div>
                    <StatusBadge status={complianceReport.overall_compliance_status} />
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Score Meter */}
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-medium text-slate-700">Compliance Score</span>
                      <span className="text-2xl font-bold text-blue-600">
                        {Math.round(complianceReport.compliance_score * 100)}%
                      </span>
                    </div>
                    <Progress
                      value={complianceReport.compliance_score * 100}
                      className="h-3"
                    />
                  </div>

                  {/* Executive Summary */}
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 mb-2">Executive Summary</h3>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {complianceReport.executive_summary}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Section Analysis */}
              <Card>
                <CardHeader>
                  <CardTitle>Section Analysis</CardTitle>
                  <CardDescription>Detailed compliance findings for each document section</CardDescription>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[600px] pr-4">
                    <div className="space-y-4">
                      {complianceReport.section_analysis.map((section) => (
                        <div
                          key={section.section_id}
                          className="border border-slate-200 rounded-lg overflow-hidden"
                        >
                          {/* Section Header */}
                          <button
                            onClick={() => toggleSection(section.section_id)}
                            className="w-full px-4 py-3 bg-slate-50 hover:bg-slate-100 flex items-center justify-between transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <ChevronRight
                                className={cn(
                                  'h-4 w-4 text-slate-600 transition-transform',
                                  expandedSections.has(section.section_id) && 'rotate-90'
                                )}
                              />
                              <div className="text-left">
                                <div className="font-semibold text-slate-900">{section.section_header}</div>
                                <div className="text-xs text-slate-600 mt-0.5">{section.section_id}</div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <StatusBadge status={section.compliance_status} />
                              <RiskBadge level={section.risk_level} />
                            </div>
                          </button>

                          {/* Expanded Content */}
                          {expandedSections.has(section.section_id) && (
                            <div className="p-4 space-y-4 bg-white">
                              {/* Extracted Content */}
                              <div>
                                <h4 className="text-sm font-semibold text-slate-900 mb-2">Extracted Content</h4>
                                <p className="text-sm text-slate-700 bg-slate-50 p-3 rounded border border-slate-200">
                                  {section.extracted_content_summary}
                                </p>
                              </div>

                              {/* Mapped Provisions */}
                              <div>
                                <h4 className="text-sm font-semibold text-slate-900 mb-2">Mapped Provisions</h4>
                                <div className="flex flex-wrap gap-2">
                                  {section.mapped_provisions.map((provision, idx) => (
                                    <Badge key={idx} variant="outline" className="text-xs">
                                      {provision}
                                    </Badge>
                                  ))}
                                </div>
                              </div>

                              {/* Findings */}
                              <div>
                                <h4 className="text-sm font-semibold text-slate-900 mb-2">Findings</h4>
                                <p className="text-sm text-slate-700">{section.findings}</p>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>

              {/* Recommendations */}
              <Card>
                <CardHeader>
                  <CardTitle>Recommendations</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {complianceReport.recommendations.map((rec, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm">
                        <CheckCircle className="h-4 w-4 text-blue-600 flex-shrink-0 mt-0.5" />
                        <span className="text-slate-700">{rec}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Critical Issues */}
              <Card className="border-red-200">
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2 text-red-900">
                    <AlertTriangle className="h-4 w-4" />
                    Critical Issues ({complianceReport.critical_issues.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3">
                    {complianceReport.critical_issues.map((issue, idx) => (
                      <li key={idx} className="text-xs text-slate-700 pl-3 border-l-2 border-red-300">
                        {issue}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              {/* Flagged Items */}
              <Card className="border-amber-200">
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2 text-amber-900">
                    <AlertCircle className="h-4 w-4" />
                    Flagged for Review ({complianceReport.flagged_items_for_review.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {complianceReport.flagged_items_for_review.map((item) => (
                      <div key={item.item_id} className="border border-amber-200 rounded p-3 bg-amber-50">
                        <div className="font-medium text-sm text-slate-900 mb-1">{item.description}</div>
                        <div className="text-xs text-slate-600">{item.reason}</div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Next Steps */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Next Steps</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {complianceReport.next_steps.map((step, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs">
                        <span className="flex-shrink-0 w-5 h-5 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-semibold">
                          {idx + 1}
                        </span>
                        <span className="text-slate-700">{step}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // =============================================================================
  // Screen: Review Queue
  // =============================================================================

  if (currentScreen === 'review' && complianceReport) {
    const flaggedItems = complianceReport.flagged_items_for_review
    const allDecided = flaggedItems.every(item => reviewDecisions[item.item_id]?.decision !== null)

    return (
      <div className="min-h-screen bg-slate-50">
        {/* Header */}
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-3">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setCurrentScreen('analysis')}
                  >
                    <ChevronRight className="h-4 w-4 rotate-180" />
                  </Button>
                  <div>
                    <h1 className="text-xl font-bold text-slate-900">Review Queue</h1>
                    <p className="text-sm text-slate-600 mt-0.5">
                      {Object.values(reviewDecisions).filter(d => d.decision !== null).length} of {flaggedItems.length} items reviewed
                    </p>
                  </div>
                </div>
              </div>
              <Button
                onClick={handleSubmitReview}
                disabled={!allDecided || submittingReview}
                className="bg-green-600 hover:bg-green-700"
              >
                {submittingReview ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    Submit Final Determination
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Flagged Items List */}
            <div className="lg:col-span-1">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Flagged Items</CardTitle>
                  <CardDescription>Items requiring human review</CardDescription>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[700px]">
                    <div className="space-y-2">
                      {flaggedItems.map((item) => {
                        const decision = reviewDecisions[item.item_id]
                        const hasDecision = decision?.decision !== null

                        return (
                          <div
                            key={item.item_id}
                            className={cn(
                              'p-3 rounded-lg border cursor-pointer transition-colors',
                              hasDecision
                                ? 'border-green-300 bg-green-50'
                                : 'border-slate-200 hover:border-blue-300 hover:bg-blue-50'
                            )}
                          >
                            <div className="flex items-start justify-between mb-2">
                              <span className="text-xs font-mono text-slate-500">{item.item_id}</span>
                              {hasDecision && (
                                <CheckCircle className="h-4 w-4 text-green-600" />
                              )}
                            </div>
                            <div className="font-medium text-sm text-slate-900 mb-1">{item.description}</div>
                            {hasDecision && (
                              <Badge variant="outline" className="mt-1 text-xs">
                                {decision.decision === 'approve' && 'Approved'}
                                {decision.decision === 'reject' && 'Rejected'}
                                {decision.decision === 'remediation' && 'Needs Remediation'}
                              </Badge>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>

            {/* Review Detail Panel */}
            <div className="lg:col-span-2 space-y-6">
              {flaggedItems.map((item) => {
                const decision = reviewDecisions[item.item_id]

                return (
                  <Card key={item.item_id}>
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="text-base">{item.description}</CardTitle>
                          <CardDescription className="mt-1">Item ID: {item.item_id}</CardDescription>
                        </div>
                        {decision?.decision && (
                          <StatusBadge status="success" />
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Context */}
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900 mb-2">Reason for Review</h3>
                        <p className="text-sm text-slate-700 bg-slate-50 p-3 rounded border border-slate-200">
                          {item.reason}
                        </p>
                      </div>

                      {/* Decision Controls */}
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900 mb-3">Your Decision</h3>
                        <RadioGroup
                          value={decision?.decision || ''}
                          onValueChange={(value) => handleReviewDecision(item.item_id, value as any, decision?.notes || '')}
                        >
                          <div className="space-y-2">
                            <div className="flex items-center space-x-2 p-3 rounded-lg border border-slate-200 hover:border-green-300 hover:bg-green-50 transition-colors">
                              <RadioGroupItem value="approve" id={`approve-${item.item_id}`} />
                              <Label htmlFor={`approve-${item.item_id}`} className="flex-1 cursor-pointer">
                                <div className="font-medium text-sm text-slate-900">Approve</div>
                                <div className="text-xs text-slate-600">Accept as compliant</div>
                              </Label>
                            </div>

                            <div className="flex items-center space-x-2 p-3 rounded-lg border border-slate-200 hover:border-red-300 hover:bg-red-50 transition-colors">
                              <RadioGroupItem value="reject" id={`reject-${item.item_id}`} />
                              <Label htmlFor={`reject-${item.item_id}`} className="flex-1 cursor-pointer">
                                <div className="font-medium text-sm text-slate-900">Reject</div>
                                <div className="text-xs text-slate-600">Mark as non-compliant</div>
                              </Label>
                            </div>

                            <div className="flex items-center space-x-2 p-3 rounded-lg border border-slate-200 hover:border-amber-300 hover:bg-amber-50 transition-colors">
                              <RadioGroupItem value="remediation" id={`remediation-${item.item_id}`} />
                              <Label htmlFor={`remediation-${item.item_id}`} className="flex-1 cursor-pointer">
                                <div className="font-medium text-sm text-slate-900">Requires Remediation</div>
                                <div className="text-xs text-slate-600">Needs correction before approval</div>
                              </Label>
                            </div>
                          </div>
                        </RadioGroup>
                      </div>

                      {/* Notes */}
                      <div>
                        <Label htmlFor={`notes-${item.item_id}`} className="text-sm font-semibold">
                          Reviewer Notes (Optional)
                        </Label>
                        <Textarea
                          id={`notes-${item.item_id}`}
                          placeholder="Add any additional comments or justification for your decision..."
                          value={decision?.notes || ''}
                          onChange={(e) => {
                            const value = e.target.value
                            setReviewDecisions(prev => ({
                              ...prev,
                              [item.item_id]: {
                                ...prev[item.item_id],
                                notes: value
                              }
                            }))
                          }}
                          className="mt-2"
                          rows={3}
                        />
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return null
}
