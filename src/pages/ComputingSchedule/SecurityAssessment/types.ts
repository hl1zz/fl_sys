export type SecurityLayer = 'data' | 'algorithm' | 'network' | 'system';

export const SECURITY_LAYER_LABELS: Record<SecurityLayer, string> = {
  data: '数据安全',
  algorithm: '算法安全',
  network: '网络安全',
  system: '系统安全',
};

/** 四层安全评分维度 */
export interface SecurityDimension {
  layer: SecurityLayer;
  label: string;
  score: number;
  weight: number;
}

/** AHP 层次分析法权重矩阵 */
export interface AHPWeight {
  data: number;
  algorithm: number;
  network: number;
  system: number;
}

/** D-S 证据理论合成 */
export interface DSEvidence {
  combined_score: number;
  description: string;
}

/** PCA 主成分 */
export interface PCAComponent {
  pct: number;
  driver: string;
}

export interface PCADecomposition {
  pc1: PCAComponent;
  pc2: PCAComponent;
}

/** 钻取链接 */
export interface DrillTarget {
  label: string;
  path: string | null;
  person?: string;
}

export interface DrillMap {
  data: DrillTarget;
  algorithm: DrillTarget;
  network: DrillTarget;
  system: DrillTarget;
}

/** 全局安全态势 —— 页面核心数据 */
export interface GlobalSecurityPosture {
  snapshot_time: string;
  overall_grade: string;
  overall_score: number;
  dimensions: Record<SecurityLayer, SecurityDimension>;
  ahp_weights: AHPWeight;
  ds_evidence: DSEvidence;
  pca: PCADecomposition;
  drill_targets: DrillMap;
}

/* ================================================================
 * 五维下钻数据
 * ================================================================ */

/** by_node: 节点安全（系统安全层） */
export interface NodeSecurity {
  node_id: string;
  node_name: string;
  trust_score: number;
  health_score: number;
  warning_level: 'normal' | 'warning' | 'critical';
  task_success_rate: number;
  gradient_anomaly_count: number;
  status: string;
}

/** 资源告警（来源：任务运营调度 算力任务运营调度 → fact_alert_record） */
export interface SecurityAlert {
  id: string;
  node_id: string;
  node_name: string;
  metric: string;
  value: number;
  threshold: number;
  level: 'critical' | 'warning';
  message: string;
  timestamp: number;
}

export interface MetricAlertBreakdown {
  critical: number;
  warning: number;
}

/** 告警汇总（系统安全层量化指标） */
export interface AlertSummary {
  total_alerts: number;
  critical_count: number;
  warning_count: number;
  affected_nodes: number;
  total_nodes: number;
  breakdown: {
    cpu: MetricAlertBreakdown;
    mem: MetricAlertBreakdown;
    gpu: MetricAlertBreakdown;
  };
}

/** by_task: 任务安全（算法安全层） */

/** per-task 安全事件日志 */
export interface TaskLogItem {
  time: string;
  round: number;
  event: string;
  severity: 'info' | 'warning' | 'critical';
}

export interface TaskSecurity {
  task_id: string;
  task_name: string;
  model_type: string;
  aggregation: string;
  encryption_type: string;
  privacy_epsilon: number;
  noniid_alpha: number;
  current_round: number;
  total_rounds: number;
  current_accuracy: number;
  current_loss: number;
  client_count: number;
  detected_malicious_ratio: number;
  attack_detected: boolean;
  attack_type: string;
  task_log: TaskLogItem[];
  status: string;
}

/** by_dataset: 数据集安全（数据安全层） */
export interface DatasetSecurity {
  source_id: string;
  source_name: string;
  modality: string;
  business_tag: string;
  size: string;
  privacy_epsilon: number;
  compliance_level: 'high' | 'medium' | 'low';
  relation_count: number;
}

/** by_network: 链路安全（网络安全层） */
export interface NetworkLinkSecurity {
  link_id: string;
  source_vertex_id: string;
  target_vertex_id: string;
  bandwidth_usage_gbps: number;
  latency_ms: number;
  packet_loss_pct: number;
  status: 'normal' | 'busy' | 'degraded';
}

/** 算法层: 收敛曲线 + 决策日志 */
export interface ConvergencePoint {
  round: number;
  accuracy: number;
}

export interface AlgorithmConvergence {
  method: string;
  label: string;
  data: ConvergencePoint[];
  final_accuracy: number;
  color: string;
}

export interface DecisionLogItem {
  time: string;
  event: string;
}

export interface AlgorithmStrategyData {
  aggregation_options: string[];
  convergence_curves: AlgorithmConvergence[];
  decision_logs: DecisionLogItem[];
}

/* ================================================================
 * 算法安全层：系统级聚合指标（基于所有运行中任务拟合）
 * ================================================================ */

/** 系统级聚合：跨所有运行中任务计算 */
export interface SystemAggregation {
  task_count: number;
  avg_accuracy: number;
  avg_loss: number;
  max_malicious_ratio: number;
  max_round: number;
  total_clients: number;
  attacked_task_count: number;
  epsilon_high_count: number;
  description: string;
}

/** 公平性指标 */
export interface FairnessMetrics {
  jain_index: number;
  gini_coefficient: number;
  theil_index: number;
  description: string;
}

/** 知识蒸馏鲁棒性 */
export interface DistillationRobustness {
  sigma_before: number;
  sigma_after: number;
  improvement_pct: number;
  description: string;
}

/* ================================================================
 * 网络安全层丰富指标（来源：资源池管控 资源池管控）
 * ================================================================ */

/** 通信性能优化 */
export interface CommunicationOptimization {
  strategy: string;
  baseline_gb_per_round: number;
  optimized_gb_per_round: number;
  saving_pct: number;
  monthly_total_tb: number;
  monthly_baseline_tb: number;
  monthly_saving_pct: number;
}

/** 精度 vs 通信节省散点 */
export interface AccuracyVsCommunicationPoint {
  label: string;
  accuracy: number;
  communication_saving_pct: number;
  is_best: boolean;
}

/** 通信开销时序 */
export interface CommTimelinePoint {
  round: number;
  baseline_gb: number;
  optimized_gb: number;
}

/** 中心↔节点通信链路（Master → 各边缘节点的时延/带宽/丢包） */
export interface MasterToNodeLink {
  node_id: string;
  node_name: string;
  latency_ms: number;
  bandwidth_gbps: number;
  packet_loss_pct: number;
  status: 'normal' | 'busy' | 'degraded';
}

/* ================================================================
 * 数据安全层丰富指标（来源：任务运营调度 任务运营调度）
 * ================================================================ */

/** 数据集关联风险 */
export interface DatasetCorrelationRisk {
  source_id: string;
  source_name: string;
  target_id: string;
  target_name: string;
  correlation: number;
  risk_level: 'high' | 'medium' | 'low';
}

/** 业务方合规来源 */
export interface ComplianceSource {
  source_id: string;
  source_name: string;
  business_tag: string;
  compliance_level: 'high' | 'medium' | 'low';
  description: string;
}

/* ================================================================
 * 系统安全层丰富指标（来源：资源池管控 数据存储集群）
 * ================================================================ */

/** 存储集群健康度 */
export interface StorageClusterHealth {
  cluster_id: string;
  cluster_name: string;
  capacity_tb: number;
  used_tb: number;
  used_pct: number;
  io_performance: string;
  status: 'online' | 'warning' | 'offline';
}

/** 安全评估完整数据集（JSON 根对象） */
export interface SecurityDataRoot {
  global_posture: GlobalSecurityPosture;
  node_security: NodeSecurity[];
  task_security: TaskSecurity[];
  dataset_security: DatasetSecurity[];
  network_security: NetworkLinkSecurity[];
  algorithm_strategy: AlgorithmStrategyData;
  system_alerts: SecurityAlert[];
  alert_summary: AlertSummary;
  fairness: FairnessMetrics;
  distillation: DistillationRobustness;
  communication_opt: CommunicationOptimization;
  accuracy_vs_comm: AccuracyVsCommunicationPoint[];
  comm_timeline: CommTimelinePoint[];
  master_node_links: MasterToNodeLink[];
  correlation_risks: DatasetCorrelationRisk[];
  compliance_sources: ComplianceSource[];
  storage_clusters: StorageClusterHealth[];
}
