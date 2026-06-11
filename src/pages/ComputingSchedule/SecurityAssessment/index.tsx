import React, { useMemo, useState } from 'react';
import { Row, Col, Card, Table, Tag, Tabs, Typography, Progress, Radio, Timeline, Statistic, Tooltip, Descriptions, Drawer, Avatar, Badge, Slider, Divider, Alert } from 'antd';
import {
  DatabaseOutlined,
  ExperimentOutlined,
  WifiOutlined,
  DesktopOutlined,
  RocketOutlined,
  WarningOutlined,
  AlertOutlined,
  SwapOutlined,
  SafetyOutlined,
  RobotOutlined,
  ThunderboltOutlined,
  BugOutlined,
  CheckCircleOutlined,
  StopOutlined,
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import GlobalSecurityPosture from './GlobalSecurityPosture';
import SECURITY_DATA from './data';
import ChatAssistant from '@/components/Chat/ChatAssistant';
import type { NodeSecurity, TaskSecurity, DatasetSecurity, NetworkLinkSecurity, ConvergencePoint, StorageClusterHealth, DatasetCorrelationRisk, ComplianceSource, SupercomputingNodeSecurity } from './types';
import { SECURITY_LAYER_LABELS } from './types';
import AttackDetectionPanel from './AttackDetectionPanel';
import LayerTimeline from './LayerTimeline';

const { Text } = Typography;

const securityColor = (score: number) =>
  score >= 90 ? '#52c41a' : score >= 70 ? '#1677ff' : score >= 50 ? '#faad14' : '#ff4d4f';

const trustTag = (score: number) =>
  score >= 90 ? <Tag color="green">●{score} 可信</Tag>
  : score >= 70 ? <Tag color="orange">⚠{score} 观察</Tag>
  : <Tag color="red">●{score} 异常</Tag>;

const epsilonTag = (epsilon: number) =>
  epsilon < 2 ? <Tag color="green">ε={epsilon} 安全</Tag>
  : epsilon < 3 ? <Tag color="gold">ε={epsilon} 中等</Tag>
  : <Tag color="red">ε={epsilon} 高风险</Tag>;

const complianceTag = (level: string) =>
  level === 'high' ? <Tag color="green">高合规</Tag>
  : level === 'medium' ? <Tag color="gold">中合规</Tag>
  : <Tag color="red">低合规</Tag>;

const linkStatusTag = (status: string) =>
  status === 'normal' ? <Tag color="green">正常</Tag>
  : status === 'busy' ? <Tag color="orange">繁忙</Tag>
  : <Tag color="red">降级</Tag>;

/** 🆕 非IID数据偏斜热力图面板 */
const NoniidHeatmapPanel: React.FC<{ data: import('./types').NonIIDDistribution }> = ({ data }) => {
  const [alpha, setAlpha] = useState(data.default_alpha);
  const alphaKey = String(alpha);
  const current = data.heatmap_data_by_alpha[alphaKey] || data.heatmap_data_by_alpha[String(data.default_alpha)];
  const riskColor = current.risk_level === 'high' ? '#ff4d4f' : current.risk_level === 'medium' ? '#faad14' : '#52c41a';
  return (
    <div>
      <Row gutter={[16, 16]} align="middle" style={{ marginBottom: 12 }}>
        <Col span={8}>
          <Text>Dirichlet α 分布参数：</Text>
          <Slider
            min={0}
            max={100}
            value={data.alpha_options.indexOf(alpha) >= 0 ? data.alpha_options.indexOf(alpha) * 50 : 50}
            onChange={(v: number) => setAlpha(data.alpha_options[Math.round(v / 50)])}
            marks={{ 0: '0.1', 50: '0.5', 100: '1.0' }}
            step={50}
          />
        </Col>
        <Col span={8}>
          <Tag color={riskColor} style={{ fontSize: 13 }}>{current.label} — {current.risk_level === 'high' ? '高风险' : current.risk_level === 'medium' ? '中风险' : '低风险'}</Tag>
        </Col>
        <Col span={8}>
          <Text type="secondary" style={{ fontSize: 11 }}>{current.description}</Text>
        </Col>
      </Row>
      <ReactECharts
        option={{
          tooltip: { formatter: (params: any) => `${data.client_names[params.data[1]]}<br/>Class ${params.data[0]}: ${params.data[2]}‰` },
          grid: { top: 10, right: 30, bottom: 40, left: 100 },
          xAxis: { type: 'category', data: Array.from({ length: data.class_count }, (_, i) => `C${i}`), axisLabel: { fontSize: 10 } },
          yAxis: { type: 'category', data: data.client_names, axisLabel: { fontSize: 10 } },
          visualMap: {
            min: 0, max: Math.max(...current.data.map((r: number[]) => Math.max(...r)), 100),
            calculable: true, orient: 'horizontal', left: 'center', bottom: 0,
            inRange: { color: ['#f0f5ff', '#adc6ff', '#597ef7', '#2f54eb', '#10239e'] },
          },
          series: [{
            type: 'heatmap',
            data: current.data.flatMap((row: number[], ri: number) => row.map((val: number, ci: number) => [ci, ri, val])),
            emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0, 0, 0, 0.5)' } },
          }],
        }}
        style={{ height: 300 }}
      />
    </div>
  );
};

const SecurityAssessment: React.FC = () => {
  const data = SECURITY_DATA;
  const [selectedAlgo, setSelectedAlgo] = React.useState('Bulyan');
  const { algorithm_strategy: algo } = data;
  const summary = data.alert_summary;
  const [chatOpen, setChatOpen] = useState(false);

  const currentCurves = useMemo(() => {
    return algo.convergence_curves.map((c) => ({
      ...c,
      selected: c.method === selectedAlgo,
    }));
  }, [algo.convergence_curves, selectedAlgo]);

  const convergenceOption = useMemo(() => {
    const rounds = currentCurves[0]?.data.map((d: ConvergencePoint) => `R${d.round}`) || [];
    return {
      tooltip: { trigger: 'axis' },
      legend: { bottom: 0, data: currentCurves.map((c) => c.label) },
      xAxis: { type: 'category', data: rounds, name: '训练轮次' },
      yAxis: { type: 'value', name: '准确率', min: 0, max: 100 },
      series: currentCurves.map((c) => ({
        name: c.label,
        type: 'line',
        data: c.data.map((d: ConvergencePoint) => +(d.accuracy * 100).toFixed(1)),
        lineStyle: { color: c.color, width: c.selected ? 3 : 1.5 },
        symbol: c.selected ? 'circle' : 'none',
        symbolSize: 6,
      })),
    };
  }, [currentCurves]);

  const masterNodeChartOption = useMemo(() => {
    const sorted = [...data.master_node_links].sort((a, b) => a.latency_ms - b.latency_ms);
    const names = sorted.map(l => l.node_name.replace('边缘节点', '').replace('边缘', ''));
    return {
      tooltip: { trigger: 'axis' as const, axisPointer: { type: 'shadow' as const } },
      legend: { data: ['时延(ms)', '带宽(Gbps)'] },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: { type: 'value' as const },
      yAxis: { type: 'category' as const, data: names },
      series: [
        { name: '时延(ms)', type: 'bar' as const, data: sorted.map(l => l.latency_ms), itemStyle: { color: '#1677ff' }, label: { show: true, position: 'right', formatter: '{c}ms' } },
        { name: '带宽(Gbps)', type: 'bar' as const, data: sorted.map(l => l.bandwidth_gbps), itemStyle: { color: '#52c41a' }, label: { show: true, position: 'right', formatter: '{c}' } },
      ],
    };
  }, [data.master_node_links]);

  const nodeColumns = [
    { title: '节点名称', dataIndex: 'node_name', key: 'node_name' },
    { title: '可信度', dataIndex: 'trust_score', key: 'trust_score', sorter: (a: NodeSecurity, b: NodeSecurity) => a.trust_score - b.trust_score, render: trustTag },
    { title: '健康评分', dataIndex: 'health_score', key: 'health_score', render: (v: number) => <Progress percent={v} size="small" strokeColor={securityColor(v)} /> },
    { title: '告警等级', dataIndex: 'warning_level', key: 'warning_level',
      render: (l: string) => l === 'critical' ? <Tag color="red">严重</Tag> : l === 'warning' ? <Tag color="orange">告警</Tag> : <Tag color="green">正常</Tag> },
    { title: '任务成功率', dataIndex: 'task_success_rate', key: 'task_success_rate', render: (v: number) => `${(v * 100).toFixed(0)}%` },
    { title: '梯度异常次数', dataIndex: 'gradient_anomaly_count', key: 'gradient_anomaly_count', render: (v: number) => v > 0 ? <Tag color="red">{v}次</Tag> : <Tag color="green">0</Tag> },
  ];

  const taskColumns = [
    { title: '任务ID', dataIndex: 'task_id', key: 'task_id', width: 180, ellipsis: true },
    { title: '任务名称', dataIndex: 'task_name', key: 'task_name', width: 170 },
    { title: '模型', dataIndex: 'model_type', key: 'model_type', render: (v: string) => <Tag>{v}</Tag> },
    { title: 'ε', dataIndex: 'privacy_epsilon', key: 'privacy_epsilon', sorter: (a: TaskSecurity, b: TaskSecurity) => a.privacy_epsilon - b.privacy_epsilon, render: epsilonTag },
    { title: 'α', dataIndex: 'noniid_alpha', key: 'noniid_alpha',
      render: (v: number) => <Tag color={v <= 0.3 ? 'green' : v <= 0.6 ? 'gold' : 'red'}>{v}</Tag> },
    { title: '精度', dataIndex: 'current_accuracy', key: 'current_accuracy', render: (v: number) => `${(v * 100).toFixed(0)}%` },
    { title: '检测恶意节点比例', dataIndex: 'detected_malicious_ratio', key: 'detected_malicious_ratio',
      render: (v: number) => <Tooltip title="训练监控自动检测"><Progress percent={+(v * 100).toFixed(0)} size="small" strokeColor={v > 0.3 ? '#ff4d4f' : v > 0.15 ? '#faad14' : '#52c41a'} /></Tooltip> },
    { title: '攻击检测', dataIndex: 'attack_detected', key: 'attack_detected', render: (v: boolean, r: TaskSecurity) => v ? <Tag color="red">{r.attack_type}</Tag> : <Tag color="green">-</Tag> },
  ];

  const systemAgg = useMemo(() => {
    const tasks = data.task_security.filter(t => t.status === 'running');
    if (tasks.length === 0) return null;
    const distinctAttacks = [...new Set(tasks.filter(t => t.attack_detected).map(t => t.attack_type))];
    return {
      task_count: tasks.length,
      avg_accuracy: tasks.reduce((s, t) => s + t.current_accuracy, 0) / tasks.length,
      avg_loss: +(tasks.reduce((s, t) => s + t.current_loss, 0) / tasks.length).toFixed(3),
      max_malicious_ratio: Math.max(...tasks.map(t => t.detected_malicious_ratio)),
      max_round: Math.max(...tasks.map(t => t.current_round)),
      total_clients: tasks.reduce((s, t) => s + t.client_count, 0),
      attacked_count: tasks.filter(t => t.attack_detected).length,
      epsilon_high_count: tasks.filter(t => t.privacy_epsilon >= 3).length,
      distinct_attacks: distinctAttacks,
    };
  }, [data.task_security]);

  const datasetColumns = [
    { title: '数据集', dataIndex: 'source_name', key: 'source_name' },
    { title: '模态', dataIndex: 'modality', key: 'modality' },
    { title: '业务标签', dataIndex: 'business_tag', key: 'business_tag', render: (v: string) => <Tag>{v}</Tag> },
    { title: '大小', dataIndex: 'size', key: 'size' },
    { title: '隐私评分 ε', dataIndex: 'privacy_epsilon', key: 'privacy_epsilon', sorter: (a: DatasetSecurity, b: DatasetSecurity) => a.privacy_epsilon - b.privacy_epsilon, render: epsilonTag },
    { title: '合规等级', dataIndex: 'compliance_level', key: 'compliance_level', render: complianceTag },
    { title: '关联数', dataIndex: 'relation_count', key: 'relation_count' },
  ];

  const networkColumns = [
    { title: '链路', dataIndex: 'link_id', key: 'link_id' },
    { title: '源节点', dataIndex: 'source_vertex_id', key: 'source_vertex_id' },
    { title: '目标节点', dataIndex: 'target_vertex_id', key: 'target_vertex_id' },
    { title: '带宽(Gbps)', dataIndex: 'bandwidth_usage_gbps', key: 'bandwidth_usage_gbps' },
    { title: '时延(ms)', dataIndex: 'latency_ms', key: 'latency_ms', sorter: (a: NetworkLinkSecurity, b: NetworkLinkSecurity) => a.latency_ms - b.latency_ms },
    { title: '丢包率(%)', dataIndex: 'packet_loss_pct', key: 'packet_loss_pct', sorter: (a: NetworkLinkSecurity, b: NetworkLinkSecurity) => a.packet_loss_pct - b.packet_loss_pct,
      render: (v: number) => <Tag color={v > 1 ? 'red' : v > 0.5 ? 'orange' : 'green'}>{v}%</Tag> },
    { title: '状态', dataIndex: 'status', key: 'status', render: linkStatusTag },
  ];

  const correlationRiskColumns = [
    { title: '数据集A', dataIndex: 'source_name', key: 'source_name' },
    { title: '数据集B', dataIndex: 'target_name', key: 'target_name' },
    { title: '关联度', dataIndex: 'correlation', key: 'correlation', sorter: (a: DatasetCorrelationRisk, b: DatasetCorrelationRisk) => b.correlation - a.correlation,
      render: (v: number) => <Progress percent={+(v * 100).toFixed(0)} size="small" strokeColor={v >= 0.8 ? '#ff4d4f' : v >= 0.7 ? '#faad14' : '#1677ff'} format={() => v.toFixed(2)} /> },
    { title: '泄露风险', dataIndex: 'risk_level', key: 'risk_level',
      render: (l: string) => l === 'high' ? <Tag color="red">高风险</Tag> : l === 'medium' ? <Tag color="orange">中风险</Tag> : <Tag color="green">低风险</Tag> },
  ];

  const complianceSourceColumns = [
    { title: '业务方', dataIndex: 'source_name', key: 'source_name' },
    { title: '标签', dataIndex: 'business_tag', key: 'business_tag', render: (v: string) => <Tag>{v}</Tag> },
    { title: '合规等级', dataIndex: 'compliance_level', key: 'compliance_level', render: complianceTag },
    { title: '说明', dataIndex: 'description', key: 'description', ellipsis: true },
  ];

  const storageColumns = [
    { title: '集群名称', dataIndex: 'cluster_name', key: 'cluster_name' },
    { title: '容量', key: 'capacity', render: (_: unknown, r: StorageClusterHealth) => `${r.capacity_tb} TB` },
    { title: '已用', dataIndex: 'used_pct', key: 'used_pct', sorter: (a: StorageClusterHealth, b: StorageClusterHealth) => b.used_pct - a.used_pct,
      render: (v: number, r: StorageClusterHealth) => <Progress percent={v} size="small" strokeColor={v >= 90 ? '#ff4d4f' : v >= 80 ? '#faad14' : '#52c41a'} format={() => `${r.used_tb}/${r.capacity_tb}TB`} /> },
    { title: 'IO性能', dataIndex: 'io_performance', key: 'io_performance' },
    { title: '状态', dataIndex: 'status', key: 'status',
      render: (s: string) => s === 'warning' ? <Tag color="orange">告警</Tag> : <Tag color="green">在线</Tag> },
  ];

  return (
    <>
    <div>
      <GlobalSecurityPosture />

      <Tabs
        defaultActiveKey="system"
        size="large"
        style={{ marginTop: 16 }}
        items={[
          {
            key: 'system',
            label: <span><DesktopOutlined />{SECURITY_LAYER_LABELS.system} (By Node)</span>,
            children: (
              <>
                <Card
                  title={<span><ThunderboltOutlined /> 超算节点安全明细<Text type="secondary" style={{ fontSize: 12, marginLeft: 8 }}>来源: rpj·资源池管控 → 超算节点总览 · 6个国家级超算中心</Text></span>}
                  style={{ marginBottom: 16 }}
                >
                  <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
                    <Col span={6}><Statistic title="总算力" value="2,168 PFLOPS" prefix={<ThunderboltOutlined />} valueStyle={{ color: '#1677ff', fontSize: 20 }} /></Col>
                    <Col span={6}><Statistic title="GPU 总量" value={424} suffix="张" prefix={<DesktopOutlined />} valueStyle={{ color: '#52c41a', fontSize: 20 }} /></Col>
                    <Col span={6}><Statistic title="平均能力评分" value={81.7} prefix={<RocketOutlined />} valueStyle={{ color: '#faad14', fontSize: 20 }} /></Col>
                    <Col span={6}><Statistic title="平均可信度" value={86.5} prefix={<SafetyOutlined />} valueStyle={{ color: '#722ed1', fontSize: 20 }} /></Col>
                  </Row>
                  <Table
                    dataSource={data.supercomputing_security}
                    rowKey="node_id"
                    pagination={false}
                    size="small"
                    columns={[
                      { title: '节点名称', dataIndex: 'node_name', key: 'node_name', render: (v: string) => <Text strong>{v}</Text> },
                      { title: '算力规模', dataIndex: 'compute_power', key: 'compute_power', render: (v: string) => <Tag color="blue">{v}</Tag> },
                      { title: 'CPU 核', dataIndex: 'cpu_cores', key: 'cpu_cores' },
                      { title: 'GPU 配置', key: 'gpu', render: (_: unknown, r: SupercomputingNodeSecurity) => <Text style={{ fontSize: 11 }}>{r.gpu_count}×{r.gpu_type}</Text> },
                      { title: '网络', dataIndex: 'network_bw', key: 'network_bw' },
                      { title: '能力评分', dataIndex: 'capability_score', key: 'capability_score', sorter: (a: SupercomputingNodeSecurity, b: SupercomputingNodeSecurity) => b.capability_score - a.capability_score, render: (v: number) => <Tag color={v >= 90 ? 'green' : v >= 70 ? 'orange' : 'red'}>{v}</Tag> },
                      { title: '可信度', dataIndex: 'trust_score', key: 'trust_score', render: trustTag },
                      { title: '健康', dataIndex: 'health_score', key: 'health_score', render: (v: number) => <Progress percent={v} size="small" strokeColor={securityColor(v)} /> },
                      { title: '告警', dataIndex: 'warning_level', key: 'warning_level', render: (l: string) => l === 'critical' ? <Tag color="red">严重</Tag> : l === 'warning' ? <Tag color="orange">告警</Tag> : <Tag color="green">正常</Tag> },
                    ]}
                  />
                </Card>

                <LayerTimeline layer="system" />

                <Card
                  title={<span><AlertOutlined style={{ color: summary.critical_count > 0 ? '#cf1322' : '#d46b08' }} /> 资源告警汇总</span>}
                  extra={<Text type="secondary">来源: 算力任务运营调度 → fact_alert_record · 告警阈值 CPU/内存/GPU ≥ 60 warning, ≥ 80 critical</Text>}
                  style={{ marginBottom: 16 }}
                >
                  <Row gutter={[16, 16]}>
                    <Col span={6}>
                      <Statistic title="总告警数" value={summary.total_alerts} suffix="条" />
                    </Col>
                    <Col span={6}>
                      <Statistic title="严重告警" value={summary.critical_count} valueStyle={{ color: '#cf1322' }} prefix={<WarningOutlined />} suffix="条" />
                    </Col>
                    <Col span={6}>
                      <Statistic title="警告" value={summary.warning_count} valueStyle={{ color: '#d46b08' }} suffix="条" />
                    </Col>
                    <Col span={6}>
                      <Statistic title="受影响节点" value={summary.affected_nodes} suffix={`/ ${summary.total_nodes}`} valueStyle={{ color: summary.affected_nodes > 0 ? '#faad14' : '#52c41a' }} />
                    </Col>
                  </Row>
                  <Row gutter={[16, 8]} style={{ marginTop: 12, padding: '12px 16px', background: '#fafafa', borderRadius: 8 }}>
                    {(['cpu', 'mem', 'gpu'] as const).map((metric) => {
                      const m = summary.breakdown[metric];
                      const label = { cpu: 'CPU', mem: '内存', gpu: 'GPU' }[metric];
                      return (
                        <Col span={8} key={metric}>
                          <Text strong>{label}</Text>
                          <div style={{ fontSize: 12, marginTop: 4 }}>
                            <Tag color="red">严重 {m.critical}</Tag>
                            <Tag color="orange">警告 {m.warning}</Tag>
                          </div>
                        </Col>
                      );
                    })}
                  </Row>
                </Card>

                <Card
                  title={<span>📈 节点资源趋势<Text type="secondary" style={{ fontSize: 12, marginLeft: 8 }}>CPU / 内存 / GPU 实时负载变化</Text></span>}
                  extra={<Text type="secondary">来源: ts_node_metric · Prometheus风格时序采集</Text>}
                  style={{ marginBottom: 16 }}
                >
                  <ReactECharts option={{
                    tooltip: { trigger: 'axis' },
                    legend: { data: ['CPU均值', '内存均值', 'GPU均值'] },
                    xAxis: { type: 'category', data: Array.from({ length: 20 }, (_, i) => `${(16 - 20 + i + 1) + ''}:${String((i * 3) % 60).padStart(2, '0')}`), name: '时间' },
                    yAxis: { type: 'value', name: '%', min: 0, max: 100 },
                    series: [
                      { name: 'CPU均值', type: 'line', smooth: true, data: [62, 65, 68, 70, 67, 72, 75, 71, 68, 74, 78, 72, 69, 73, 76, 71, 68, 72, 70, 67], areaStyle: { opacity: 0.1, color: '#1677ff' }, lineStyle: { color: '#1677ff' }, itemStyle: { color: '#1677ff' } },
                      { name: '内存均值', type: 'line', smooth: true, data: [58, 56, 60, 62, 64, 61, 59, 63, 65, 62, 60, 63, 67, 64, 61, 63, 66, 64, 62, 60], areaStyle: { opacity: 0.1, color: '#52c41a' }, lineStyle: { color: '#52c41a' }, itemStyle: { color: '#52c41a' } },
                      { name: 'GPU均值', type: 'line', smooth: true, data: [48, 52, 55, 50, 53, 58, 55, 51, 56, 60, 57, 53, 55, 59, 56, 52, 54, 58, 55, 52], areaStyle: { opacity: 0.1, color: '#faad14' }, lineStyle: { color: '#faad14' }, itemStyle: { color: '#faad14' } },
                    ],
                  }} style={{ height: 220 }} />
                </Card>

                <Card title="节点安全评估明细" extra={<Text type="secondary">来源: dim_compute_node → 点击行展开完整指标</Text>} style={{ marginBottom: 16 }}>
                  <Table
                    dataSource={data.node_security}
                    columns={nodeColumns}
                    rowKey="node_id"
                    pagination={false}
                    size="small"
                    expandable={{
                      expandedRowRender: (r: NodeSecurity) => (
                        <Row gutter={[24, 16]} style={{ padding: '12px 20px', background: '#fafafa' }}>
                          <Descriptions size="small" column={3}
                            items={[
                              { label: '节点ID', children: <Text code>{r.node_id}</Text> },
                              { label: '可信度评分', children: trustTag(r.trust_score) },
                              { label: '健康评分', children: <Progress percent={r.health_score} size="small" strokeColor={securityColor(r.health_score)} style={{ width: 120 }} /> },
                              { label: '告警等级', children: r.warning_level === 'critical' ? <Tag color="red">严重</Tag> : r.warning_level === 'warning' ? <Tag color="orange">告警</Tag> : <Tag color="green">正常</Tag> },
                              { label: '任务成功率', children: `${(r.task_success_rate * 100).toFixed(0)}%` },
                              { label: '梯度异常累计', children: r.gradient_anomaly_count > 0 ? <Tag color="red">{r.gradient_anomaly_count}次</Tag> : <Tag color="green">0</Tag> },
                              { label: '运行状态', children: <Tag color={r.status === 'online' ? 'green' : 'red'}>{r.status === 'online' ? '在线' : '离线'}</Tag> },
                              { label: '安全综合等级', children: r.trust_score >= 90 ? <Tag color="green">A-可信</Tag> : r.trust_score >= 70 ? <Tag color="orange">B-观察</Tag> : <Tag color="red">C-异常</Tag> },
                              { label: '所属安全层', children: <Tag color="#eb2f96">系统安全</Tag> },
                            ]}
                          />
                        </Row>
                      ),
                      rowExpandable: () => true,
                    }}
                  />
                </Card>

                <Card
                  title={<span>⚡ 调度器性能<Text type="secondary" style={{ fontSize: 12, marginLeft: 8 }}>任务分发延迟 · 调度速度异常=系统风险</Text></span>}
                  extra={<Text type="secondary">来源: 调度中枢 → fact_schedule_log</Text>}
                  style={{ marginBottom: 16 }}
                >
                  <Row gutter={[16, 16]}>
                    <Col span={8}>
                      <Statistic title="平均调度延迟" value="42" suffix="ms" valueStyle={{ color: '#52c41a' }} />
                    </Col>
                    <Col span={8}>
                      <Statistic title="P99 延迟" value="128" suffix="ms" valueStyle={{ color: '#faad14' }} />
                    </Col>
                    <Col span={8}>
                      <Statistic title="调度成功率" value="99.2" suffix="%" valueStyle={{ color: '#52c41a' }} />
                    </Col>
                  </Row>
                  <ReactECharts option={{
                    tooltip: { trigger: 'axis' },
                    xAxis: { type: 'category', data: Array.from({ length: 15 }, (_, i) => `${String(15 + i)}:${String((i * 4) % 60).padStart(2, '0')}`), name: '时间' },
                    yAxis: { type: 'value', name: '调度延迟 (ms)' },
                    series: [
                      { name: '调度延迟', type: 'line', smooth: true, data: [38, 42, 35, 55, 40, 38, 45, 52, 41, 39, 44, 48, 40, 42, 38], areaStyle: { opacity: 0.15, color: '#eb2f96' }, lineStyle: { color: '#eb2f96' }, itemStyle: { color: '#eb2f96' },
                        markLine: { silent: true, data: [{ yAxis: 100, label: { formatter: '告警阈值 100ms' }, lineStyle: { type: 'dashed', color: '#ff4d4f' } }] } },
                    ],
                  }} style={{ height: 160, marginTop: 12 }} />
                </Card>

                <Card
                  title={<span>💾 存储集群趋势<Text type="secondary" style={{ fontSize: 12, marginLeft: 8 }}>容量使用率变化</Text></span>}
                  extra={<Text type="secondary">来源: 资源池管控 → 存储集群监控</Text>}
                  style={{ marginBottom: 16 }}
                >
                  <Row gutter={[16, 12]} style={{ marginBottom: 12 }}>
                    <Col span={6}><Statistic title="集群总数" value={data.storage_clusters.length} suffix="个" /></Col>
                    <Col span={6}><Statistic title="总容量" value={data.storage_clusters.reduce((s, c) => s + c.capacity_tb, 0)} suffix="TB" /></Col>
                    <Col span={6}><Statistic title="已用" value={data.storage_clusters.reduce((s, c) => s + c.used_tb, 0)} suffix="TB" /></Col>
                    <Col span={6}><Statistic title="平均使用率" value={+(data.storage_clusters.reduce((s, c) => s + c.used_pct, 0) / data.storage_clusters.length).toFixed(0)} suffix="%" /></Col>
                  </Row>
                  <ReactECharts option={{
                    tooltip: { trigger: 'axis' },
                    legend: { data: ['深圳', '上海', '北京', '西安'] },
                    xAxis: { type: 'category', data: Array.from({ length: 12 }, (_, i) => `${String(i + 6)}:00`), name: '时间' },
                    yAxis: { type: 'value', name: '%', min: 40, max: 100 },
                    series: [
                      { name: '深圳', type: 'line', smooth: true, data: [78, 80, 81, 82, 80, 81, 83, 82, 81, 83, 84, 82], lineStyle: { color: '#1677ff' }, itemStyle: { color: '#1677ff' } },
                      { name: '上海', type: 'line', smooth: true, data: [65, 66, 67, 68, 67, 68, 69, 67, 66, 68, 69, 68], lineStyle: { color: '#52c41a' }, itemStyle: { color: '#52c41a' } },
                      { name: '北京', type: 'line', smooth: true, data: [71, 72, 73, 74, 73, 74, 75, 73, 72, 74, 75, 74], lineStyle: { color: '#faad14' }, itemStyle: { color: '#faad14' } },
                      { name: '西安', type: 'line', smooth: true, data: [88, 90, 91, 92, 93, 94, 95, 94, 93, 94, 95, 94], lineStyle: { color: '#ff4d4f' }, itemStyle: { color: '#ff4d4f' },
                        markLine: { silent: true, data: [{ yAxis: 90, label: { formatter: '告警阈值' }, lineStyle: { type: 'dashed', color: '#ff4d4f' } }] } },
                    ],
                  }} style={{ height: 200, marginBottom: 12 }} />
                  <Table dataSource={data.storage_clusters} columns={storageColumns} rowKey="cluster_id" pagination={false} size="small" />
                </Card>
              </>
            ),
          },
          {
            key: 'algorithm',
            label: <span><ExperimentOutlined />{SECURITY_LAYER_LABELS.algorithm} (By Task)</span>,
            children: (
              <>
                <AttackDetectionPanel data={data.rational_trust} backdoor={data.backdoor_attack} />

                <LayerTimeline layer="algorithm" />

                {/* 🆕 联邦训练 Loss/Accuracy 曲线（来源：zdg·EdgeControl） */}
                <Card
                  title={<span><ExperimentOutlined /> 联邦训练监控曲线<Text type="secondary" style={{ fontSize: 12, marginLeft: 8 }}>来源: zdg·EdgeControl → task-fedtrain-99943 · 50轮训练</Text></span>}
                  extra={<Text type="secondary">攻击检测标记: R12 异常 → R15 检测攻击 → R18 切换 Bulyan</Text>}
                  style={{ marginBottom: 16 }}
                >
                  <ReactECharts
                    option={{
                      tooltip: { trigger: 'axis' },
                      legend: { data: ['Global Acc', 'Global Loss'], bottom: 0 },
                      grid: { top: 20, right: 60, bottom: 50, left: 50 },
                      xAxis: { type: 'category', data: Array.from({ length: 50 }, (_, i) => `${i + 1}`), name: '训练轮次' },
                      yAxis: [
                        { type: 'value', name: 'Accuracy', min: 0, max: 1, position: 'left', axisLabel: { formatter: (v: number) => `${(v * 100).toFixed(0)}%` } },
                        { type: 'value', name: 'Loss', min: 0, max: 3, position: 'right' },
                      ],
                      series: [
                        {
                          name: 'Global Acc', type: 'line', smooth: true, yAxisIndex: 0,
                          data: Array.from({ length: 50 }, (_, i) => parseFloat((0.35 + 0.55 * (1 - Math.exp(-0.08 * (i + 1)))).toFixed(3))),
                          lineStyle: { width: 2.5, color: '#1677ff' }, itemStyle: { color: '#1677ff' },
                          markLine: {
                            silent: true, symbol: 'none',
                            data: [
                              { xAxis: 12, label: { formatter: 'R12 ⚠️异常', fontSize: 10 }, lineStyle: { type: 'dashed', color: '#faad14' } },
                              { xAxis: 15, label: { formatter: 'R15 🔴攻击', fontSize: 10 }, lineStyle: { type: 'dashed', color: '#ff4d4f' } },
                              { xAxis: 18, label: { formatter: 'R18 🛡️切换Bulyan', fontSize: 10 }, lineStyle: { type: 'dashed', color: '#52c41a' } },
                            ],
                          },
                        },
                        {
                          name: 'Global Loss', type: 'line', smooth: true, yAxisIndex: 1,
                          data: Array.from({ length: 50 }, (_, i) => parseFloat((2.5 * Math.exp(-0.065 * (i + 1)) + 0.15).toFixed(3))),
                          lineStyle: { width: 2, color: '#ff4d4f', type: 'dashed' }, itemStyle: { color: '#ff4d4f' },
                        },
                      ],
                    }}
                    style={{ height: 280 }}
                  />
                </Card>

                <Card
                  title={<span>per-task · 运行中任务安全评估<Text type="secondary" style={{ fontSize: 12, marginLeft: 8 }}>每个任务独立配置 (模型, 算法, 加密, ε, α) + 各自训练指标</Text></span>}
                  extra={<Text type="secondary">来源: 训练监控 训练监控(训练指标) + 任务运营调度 任务录入(ε/α配置)</Text>}
                  style={{ marginBottom: 16 }}
                >
                  <Table
                    dataSource={data.task_security.filter(t => t.status === 'running')}
                    columns={taskColumns}
                    rowKey="task_id"
                    pagination={false}
                    size="small"
                    scroll={{ x: 1100 }}
                    expandable={{
                      expandedRowRender: (record: TaskSecurity) => (
                        <Row gutter={[24, 16]} style={{ padding: '12px 24px', background: '#fafafa' }}>
                          <Col span={8}>
                            <Text strong style={{ fontSize: 13, color: '#ff4d4f' }}>🔒 安全评估</Text>
                            <Descriptions size="small" column={1} style={{ marginTop: 8 }}
                              items={[
                                { label: '攻击检测', children: record.attack_detected ? <Tag color="red">{record.attack_type}</Tag> : <Tag color="green">无攻击</Tag> },
                                { label: '检测恶意比', children: <Progress percent={+(record.detected_malicious_ratio * 100).toFixed(0)} size="small" strokeColor={record.detected_malicious_ratio > 0.3 ? '#ff4d4f' : record.detected_malicious_ratio > 0.15 ? '#faad14' : '#52c41a'} format={() => `${(record.detected_malicious_ratio * 100).toFixed(0)}%`} style={{ width: 120 }} /> },
                                { label: '聚合算法', children: <Tag color="blue">{record.aggregation}</Tag> },
                                { label: '加密', children: record.encryption_type },
                                { label: 'ε', children: epsilonTag(record.privacy_epsilon) },
                                { label: 'α', children: <Tag color={record.noniid_alpha <= 0.3 ? 'green' : record.noniid_alpha <= 0.6 ? 'gold' : 'red'}>{record.noniid_alpha}</Tag> },
                              ]}
                            />
                          </Col>
                          <Col span={8}>
                            <Text strong style={{ fontSize: 13, color: '#1677ff' }}>📊 训练指标</Text>
                            <Descriptions size="small" column={1} style={{ marginTop: 8 }}
                              items={[
                                { label: '模型', children: <Tag>{record.model_type}</Tag> },
                                { label: '轮次', children: `${record.current_round} / ${record.total_rounds}` },
                                { label: '客户端', children: `${record.client_count} 个` },
                                { label: '准确率', children: <Text strong style={{ color: record.current_accuracy >= 0.85 ? '#52c41a' : record.current_accuracy >= 0.7 ? '#faad14' : '#ff4d4f' }}>{(record.current_accuracy * 100).toFixed(0)}%</Text> },
                                { label: 'Loss', children: record.current_loss.toFixed(3) },
                                { label: '状态', children: <Tag color={record.status === 'running' ? 'green' : 'blue'}>{record.status === 'running' ? '运行中' : record.status}</Tag> },
                              ]}
                            />
                          </Col>
                          <Col span={8}>
                            <Text strong style={{ fontSize: 13, color: '#faad14' }}>📋 安全事件日志</Text>
                            <div style={{ marginTop: 8, maxHeight: 200, overflowY: 'auto', fontSize: 11 }}>
                              <Timeline
                                items={record.task_log.map((log) => ({
                                  color: log.severity === 'critical' ? 'red' : log.severity === 'warning' ? '#faad14' : '#1677ff',
                                  children: <span style={{ fontSize: 11, lineHeight: 1.6 }}><Text type="secondary">R{log.round} {log.time}</Text><br />{log.event}</span>,
                                }))}
                              />
                            </div>
                          </Col>
                        </Row>
                      ),
                      rowExpandable: () => true,
                    }}
                  />
                </Card>

                <Card
                  title={<span><Text strong>系统级 · 聚合指标</Text><Text type="secondary" style={{ fontSize: 12, marginLeft: 8 }}>基于 {systemAgg?.task_count || 0} 个运行中任务拟合</Text></span>}
                  extra={<Tooltip title="avg(Acc) = ΣAcc / N · max(恶意比) = MAX(各任务detected_malicious_ratio) · 受攻击数 = COUNT(attack_detected=true)"><Text type="secondary">来源: 训练监控 训练监控 · 跨任务聚合计算</Text></Tooltip>}
                  style={{ marginBottom: 16 }}
                >
                  <Row gutter={[16, 16]}>
                    <Col span={3}>
                      <Statistic title="运行任务" value={`${systemAgg?.task_count || 0}个`} />
                    </Col>
                    <Col span={3}>
                      <Statistic title="平均精度" value={`${systemAgg ? (systemAgg.avg_accuracy * 100).toFixed(0) : '-'}%`} valueStyle={{ color: systemAgg && systemAgg.avg_accuracy >= 0.85 ? '#52c41a' : '#faad14' }} />
                    </Col>
                    <Col span={3}>
                      <Statistic title="平均Loss" value={systemAgg?.avg_loss || '-'} />
                    </Col>
                    <Col span={3}>
                      <Statistic title="最大恶意比" value={systemAgg ? `${(systemAgg.max_malicious_ratio * 100).toFixed(0)}%` : '-'} valueStyle={{ color: systemAgg && systemAgg.max_malicious_ratio > 0.3 ? '#ff4d4f' : '#faad14' }} />
                    </Col>
                    <Col span={3}>
                      <Statistic title="受攻击任务" value={`${systemAgg?.attacked_count || 0}/${systemAgg?.task_count || 0}`} valueStyle={{ color: systemAgg && systemAgg.attacked_count > 0 ? '#ff4d4f' : '#52c41a' }} />
                    </Col>
                    <Col span={3}>
                      <Statistic title="高ε(≥3)任务" value={`${systemAgg?.epsilon_high_count || 0}/${systemAgg?.task_count || 0}`} valueStyle={{ color: systemAgg && systemAgg.epsilon_high_count > 0 ? '#faad14' : '#52c41a' }} />
                    </Col>
                    <Col span={3}>
                      <Statistic title="总客户端" value={`${systemAgg?.total_clients || 0}个`} />
                    </Col>
                    <Col span={3}>
                      <Statistic title="最大轮次" value={`${systemAgg?.max_round || '-'}`} />
                    </Col>
                  </Row>
                </Card>

                <Card
                  title={<span><Text strong>系统级 · 公平性与鲁棒性</Text><Text type="secondary" style={{ fontSize: 12, marginLeft: 8 }}>跨任务公平性 + 知识蒸馏效果</Text></span>}
                  extra={<Text type="secondary">来源: 训练监控 训练监控</Text>}
                  style={{ marginBottom: 16 }}
                >
                  <Row gutter={[16, 16]}>
                    <Col span={12}>
                      <Card size="small" title={<Tooltip title={data.fairness.description}>公平性指标</Tooltip>} styles={{ body: { padding: '8px 16px' } }}>
                        <Row gutter={8}>
                          <Col span={8} style={{ textAlign: 'center' }}>
                            <Text type="secondary">Jain指数</Text>
                            <div style={{ fontSize: 32, fontWeight: 700, color: data.fairness.jain_index >= 0.7 ? '#52c41a' : '#faad14' }}>{data.fairness.jain_index.toFixed(2)}</div>
                            <Text type="secondary" style={{ fontSize: 10 }}>{data.fairness.jain_index >= 0.7 ? '✓ 公平' : '⚠ 不均'}</Text>
                          </Col>
                          <Col span={8} style={{ textAlign: 'center' }}>
                            <Text type="secondary">基尼系数</Text>
                            <div style={{ fontSize: 32, fontWeight: 700, color: data.fairness.gini_coefficient <= 0.3 ? '#52c41a' : '#faad14' }}>{data.fairness.gini_coefficient.toFixed(2)}</div>
                            <Text type="secondary" style={{ fontSize: 10 }}>{data.fairness.gini_coefficient <= 0.3 ? '✓ 均衡' : '⚠ 分化'}</Text>
                          </Col>
                          <Col span={8} style={{ textAlign: 'center' }}>
                            <Text type="secondary">Theil指数</Text>
                            <div style={{ fontSize: 32, fontWeight: 700, color: '#1677ff' }}>{data.fairness.theil_index.toFixed(2)}</div>
                            <Text type="secondary" style={{ fontSize: 10 }}>越低越公平</Text>
                          </Col>
                        </Row>
                      </Card>
                    </Col>
                    <Col span={12}>
                      <Card size="small" title={<Tooltip title={data.distillation.description}>知识蒸馏鲁棒性</Tooltip>} styles={{ body: { padding: '8px 16px' } }}>
                        <Row gutter={8}>
                          <Col span={12} style={{ textAlign: 'center' }}>
                            <Text type="secondary">蒸馏前 σ</Text>
                            <div style={{ fontSize: 32, fontWeight: 700, color: '#ff4d4f' }}>{data.distillation.sigma_before.toFixed(2)}</div>
                            <Text type="secondary" style={{ fontSize: 10 }}>高度不均</Text>
                          </Col>
                          <Col span={12} style={{ textAlign: 'center' }}>
                            <Text type="secondary">蒸馏后 σ</Text>
                            <div style={{ fontSize: 32, fontWeight: 700, color: '#52c41a' }}>{data.distillation.sigma_after.toFixed(2)}</div>
                            <Text type="secondary" style={{ fontSize: 10 }}>改善 {data.distillation.improvement_pct}%</Text>
                          </Col>
                        </Row>
                        <Progress percent={data.distillation.improvement_pct} size="small" strokeColor="#52c41a" format={() => `σ改善 ${data.distillation.improvement_pct}%`} style={{ marginTop: 8 }} />
                      </Card>
                    </Col>
                  </Row>
                </Card>

                <Card
                  title={<span><RocketOutlined /> 系统级 · 算法策略决策中心<Text type="secondary" style={{ fontSize: 12, marginLeft: 8 }}>RL监控所有运行中任务，跨任务检测攻击，推荐最优聚合策略</Text></span>}
                  extra={<Text type="secondary">来源: 训练监控攻击检测 + RL引擎 · 调度中枢</Text>}
                >
                  <Row gutter={[24, 16]}>
                    <Col span={6}>
                      <Card size="small">
                        <Text type="secondary">RL推荐聚合策略</Text>
                        <div style={{ fontSize: 28, fontWeight: 700, color: '#1677ff' }}>Bulyan</div>
                        <Tooltip title={`${systemAgg?.attacked_count || 0}个任务受攻击 · RL综合评估后推荐Bulyan(对抗鲁棒最优)`}>
                          <Text type="secondary" style={{ fontSize: 11 }}>自动选择 · 收敛曲线评估</Text>
                        </Tooltip>
                      </Card>
                      <div style={{ marginTop: 12 }}>
                        <Text type="secondary" style={{ fontSize: 11 }}>对比演示:</Text>
                        <Radio.Group value={selectedAlgo} onChange={(e) => setSelectedAlgo(e.target.value)} size="small">
                          {algo.aggregation_options.map((opt) => (
                            <Radio.Button key={opt} value={opt} style={{ marginBottom: 4 }}>{opt}</Radio.Button>
                          ))}
                        </Radio.Group>
                      </div>
                    </Col>

                    <Col span={6}>
                      <Card size="small" styles={{ body: { padding: '12px 16px' } }}>
                        <Tooltip title="训练监控自动检测 · MAX(各任务detected_malicious_ratio)">
                          <Text type="secondary">系统检测 · 全局恶意节点比例</Text>
                          <div style={{ fontSize: 28, fontWeight: 700, color: '#ff4d4f' }}>
                            {systemAgg ? `${(systemAgg.max_malicious_ratio * 100).toFixed(0)}%` : '-'}
                          </div>
                          <Text type="secondary" style={{ fontSize: 11 }}>MAX(各per-task恶意比)</Text>
                        </Tooltip>
                      </Card>
                      <div style={{ marginTop: 12 }}>
                        <Card size="small" styles={{ body: { padding: '12px 16px' } }}>
                          <Text type="secondary">系统检测 · 攻击类型</Text>
                          <div style={{ marginTop: 4 }}>
                            {systemAgg && systemAgg.distinct_attacks.length > 0
                              ? systemAgg.distinct_attacks.map((at) => <Tag color="red" key={at} style={{ fontSize: 14, padding: '4px 10px', margin: '2px' }}>{at}</Tag>)
                              : <Tag color="green">无攻击</Tag>}
                          </div>
                          <Text type="secondary" style={{ fontSize: 11 }}>
                            跨 {systemAgg?.task_count || 0} 个任务聚合检测
                          </Text>
                        </Card>
                      </div>
                    </Col>

                    <Col span={12}>
                      <Card size="small" title="4 算法收敛曲线对比（投毒后）">
                        <ReactECharts option={convergenceOption} style={{ height: 280 }} />
                      </Card>
                    </Col>
                  </Row>

                  <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
                    <Col span={24}>
                      <Card size="small" title={<span><RocketOutlined /> RL跨任务决策日志<Text type="secondary" style={{ fontSize: 11, marginLeft: 8 }}>系统级 · 跨所有任务的安全事件汇总</Text></span>}>
                        <Timeline
                          items={algo.decision_logs.map((log) => ({
                            children: <span>{log.time} {log.event}</span>,
                          }))}
                        />
                      </Card>
                    </Col>
                  </Row>
                </Card>
              </>
            ),
          },
          {
            key: 'data',
            label: <span><DatabaseOutlined />{SECURITY_LAYER_LABELS.data} (By Dataset)</span>,
            children: (
              <>
                <LayerTimeline layer="data" />

                {/* 🆕 非IID数据偏斜安全评估（来源：zdg·EdgeControl） */}
                <Card
                  title={<span><DatabaseOutlined /> 非IID数据偏斜安全评估<Text type="secondary" style={{ fontSize: 12, marginLeft: 8 }}>来源: zdg·EdgeControl → 数据分布热力图</Text></span>}
                  extra={<Text type="secondary">Dirichlet α 分布参数 · 越低越偏斜 → 安全风险越大</Text>}
                  style={{ marginBottom: 16 }}
                >
                  <NoniidHeatmapPanel data={data.noniid_distribution} />
                </Card>

                <Card title="数据集关联风险评估" extra={<Text type="secondary">来源: 算力任务运营调度 → 关联分析图 · 关联度≥0.7即存在联合泄露风险</Text>} style={{ marginBottom: 16 }}>
                  <Table dataSource={data.correlation_risks} columns={correlationRiskColumns} rowKey={(r) => `${r.source_id}-${r.target_id}`} pagination={false} size="small" />
                </Card>

                <Card title="业务方合规来源" extra={<Text type="secondary">来源: 算力任务运营调度 → 数据接入时的业务方合规审批等级</Text>} style={{ marginBottom: 16 }}>
                  <Table dataSource={data.compliance_sources} columns={complianceSourceColumns} rowKey="source_id" pagination={false} size="small" />
                </Card>

                <Card title="数据集安全评估明细" extra={<Text type="secondary">数据来源: dim_data_source → 隐私预算ε + 合规等级</Text>}>
                  <Table dataSource={data.dataset_security} columns={datasetColumns} rowKey="source_id" pagination={{ pageSize: 10 }} size="small" />
                </Card>
              </>
            ),
          },
          {
            key: 'network',
            label: <span><WifiOutlined />{SECURITY_LAYER_LABELS.network} (By Network)</span>,
            children: (
              <>
                <LayerTimeline layer="network" />

                <Card
                  title={<span><SwapOutlined /> 通信性能优化</span>}
                  extra={<Text type="secondary">来源: 资源池管控 → 异构算力模型下的联邦性能优化</Text>}
                  style={{ marginBottom: 16 }}
                >
                  <Row gutter={[16, 16]}>
                    <Col span={6}>
                      <Statistic title="当前策略" value={data.communication_opt.strategy} valueStyle={{ fontSize: 14 }} />
                    </Col>
                    <Col span={3}>
                      <Statistic title="单轮基线" value={`${data.communication_opt.baseline_gb_per_round} GB/轮`} valueStyle={{ fontSize: 14 }} />
                    </Col>
                    <Col span={3}>
                      <Statistic title="优化后" value={`${data.communication_opt.optimized_gb_per_round} GB/轮`} valueStyle={{ fontSize: 14, color: '#52c41a' }} />
                    </Col>
                    <Col span={3}>
                      <Statistic title="单轮节省" value={`${data.communication_opt.saving_pct}%`} valueStyle={{ fontSize: 14, color: '#1677ff' }} />
                    </Col>
                    <Col span={3}>
                      <Statistic title="月总开销" value={`${data.communication_opt.monthly_total_tb} TB`} valueStyle={{ fontSize: 14 }} />
                    </Col>
                    <Col span={6}>
                      <Statistic
                        title="月节省"
                        value={`${data.communication_opt.monthly_saving_pct}%`}
                        suffix={`(基线 ${data.communication_opt.monthly_baseline_tb} TB)`}
                        valueStyle={{ color: '#52c41a' }}
                      />
                    </Col>
                  </Row>
                </Card>

                <Card title="通信开销时序对比" extra={<Text type="secondary">来源: 资源池管控 → 梯度压缩 · 展示优化前后每轮通信量</Text>} style={{ marginBottom: 16 }}>
                  <ReactECharts option={{
                    tooltip: { trigger: 'axis' },
                    legend: { data: ['原始基线(无优化)', '优化后(Top-K+Int8)'] },
                    xAxis: { type: 'category', data: data.comm_timeline.map(p => `第${p.round}轮`), name: '训练轮次' },
                    yAxis: { type: 'value', name: '通信开销 (GB/轮)', min: 0, max: 10 },
                    series: [
                      { name: '原始基线(无优化)', type: 'line', data: data.comm_timeline.map(p => p.baseline_gb), lineStyle: { color: '#ff4d4f', type: 'dashed' }, itemStyle: { color: '#ff4d4f' } },
                      { name: '优化后(Top-K+Int8)', type: 'line', data: data.comm_timeline.map(p => p.optimized_gb), areaStyle: { opacity: 0.15, color: '#52c41a' }, lineStyle: { color: '#52c41a' }, itemStyle: { color: '#52c41a' } },
                    ],
                  }} style={{ height: 280 }} />
                </Card>

                {/* 🆕 精度 vs 通信节省（来源：rpj·资源池管控） */}
                <Card
                  title={<span><RocketOutlined /> 精度 vs 通信节省策略评估<Text type="secondary" style={{ fontSize: 12, marginLeft: 8 }}>来源: rpj·资源池管控 → 对比4种优化策略</Text></span>}
                  style={{ marginBottom: 16 }}
                >
                  <ReactECharts option={{
                    tooltip: { formatter: (params: any) => `${params.data[2]}<br/>精度: ${params.data[1]}%<br/>通信节省: ${params.data[0]}%` },
                    grid: { top: 20, right: 20, bottom: 30, left: 60 },
                    xAxis: { type: 'value', name: '通信节省%', min: 0, max: 100 },
                    yAxis: { type: 'value', name: '精度%', min: 75, max: 95 },
                    series: [{
                      type: 'scatter', symbolSize: (val: number[]) => val[3] ? 22 : 15,
                      data: data.accuracy_vs_comm.map(d => [d.communication_saving_pct, d.accuracy, d.label, d.is_best]),
                      itemStyle: { color: (ps: any) => ['#1677ff', '#52c41a', '#faad14', '#722ed1'][ps.dataIndex] || '#1677ff' },
                      label: { show: true, formatter: (ps: any) => ps.data[2], position: 'right', fontSize: 11 },
                    }],
                  }} style={{ height: 280 }} />
                  <Row gutter={[16, 8]} style={{ marginTop: 8 }}>
                    {data.accuracy_vs_comm.map(d => (
                      <Col span={6} key={d.label}>
                        <Tag color={d.is_best ? '#722ed1' : 'default'} style={{ fontSize: 11 }}>
                          {d.label} {d.is_best ? '★' : ''}: 精度{d.accuracy}% / 节省{d.communication_saving_pct}%
                        </Tag>
                      </Col>
                    ))}
                  </Row>
                </Card>

                <Card
                  title={<span>📡 中心↔节点通信链路<Text type="secondary" style={{ fontSize: 12, marginLeft: 8 }}>Master调度中枢 → 各边缘节点 · 时延 + 带宽 + 丢包</Text></span>}
                  extra={<Text type="secondary">来源: 资源池管控 → ts_network_link_metric</Text>}
                  style={{ marginBottom: 16 }}
                >
                  <Row gutter={[16, 16]}>
                    <Col span={5}>
                      <Statistic title="平均时延" value={Math.round(data.master_node_links.reduce((s, l) => s + l.latency_ms, 0) / data.master_node_links.length)} suffix="ms" />
                      <Tag color="blue" style={{ marginTop: 4 }}>广州 5ms 最快</Tag>
                    </Col>
                    <Col span={5}>
                      <Statistic title="总带宽" value={data.master_node_links.reduce((s, l) => s + l.bandwidth_gbps, 0).toFixed(0)} suffix="Gbps" />
                      <Tag color="green" style={{ marginTop: 4 }}>广州 10.0 最大</Tag>
                    </Col>
                    <Col span={5}>
                      <Statistic title="丢包率均值" value={data.master_node_links.reduce((s, l) => s + l.packet_loss_pct, 0) / data.master_node_links.length} suffix="%" precision={2} />
                      <Tag color="orange" style={{ marginTop: 4 }}>深圳 0.05% 最低</Tag>
                    </Col>
                    <Col span={9}>
                      <Statistic title="正常链路" value={`${data.master_node_links.filter(l => l.status === 'normal').length}/${data.master_node_links.length}`} />
                      <Text type="secondary" style={{ display: 'block', fontSize: 11, marginTop: 4 }}>
                        西安-成都链路异常 需关注
                      </Text>
                    </Col>
                  </Row>
                  <ReactECharts option={masterNodeChartOption} style={{ height: 320, marginTop: 8 }} />
                </Card>

                <Card title="链路安全评估明细" extra={<Text type="secondary">数据来源: ts_network_link_metric → 丢包率 + 时延</Text>}>
                  <Table dataSource={data.network_security} columns={networkColumns} rowKey="link_id" pagination={false} size="small" />
                </Card>
              </>
            ),
          },
        ]}
      />
    </div>

    {/* 漂浮智能球 */}
    <div
      onClick={() => setChatOpen(true)}
      style={{
        position: 'fixed',
        bottom: 32,
        right: 32,
        width: 56,
        height: 56,
        borderRadius: '50%',
        background: 'linear-gradient(135deg, #1677ff, #4096ff)',
        boxShadow: '0 4px 20px rgba(22,119,255,0.45)',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        transition: 'transform 0.3s, box-shadow 0.3s',
      }}
      onMouseEnter={(e) => { (e.currentTarget.style.transform = 'scale(1.1)'); (e.currentTarget.style.boxShadow = '0 6px 28px rgba(22,119,255,0.55)'); }}
      onMouseLeave={(e) => { (e.currentTarget.style.transform = 'scale(1)'); (e.currentTarget.style.boxShadow = '0 4px 20px rgba(22,119,255,0.45)'); }}
    >
      <Badge dot status="processing" offset={[-6, 6]}>
        <Avatar size={40} icon={<RobotOutlined style={{ fontSize: 22 }} />} style={{ backgroundColor: 'transparent', border: '2px solid rgba(255,255,255,0.6)' }} />
      </Badge>
    </div>

    <Drawer
      title="大模型安全分析问答助手"
      placement="right"
      width={420}
      open={chatOpen}
      onClose={() => setChatOpen(false)}
      destroyOnClose={false}
      rootClassName="security-chat-drawer"
      styles={{ body: { padding: 0, height: 'calc(100% - 55px)' } }}
    >
      <style>{`.security-chat-drawer .ant-drawer-content-wrapper { height: 80vh !important; top: 10vh !important; border-radius: 12px 0 0 12px; overflow: hidden; }`}</style>
      <ChatAssistant
        title="安全分析助手"
        placeholder="输入安全相关问题，如：当前全局安全态势如何？"
        height={450}
      />
    </Drawer>
  </>
  );
};

export default SecurityAssessment;
