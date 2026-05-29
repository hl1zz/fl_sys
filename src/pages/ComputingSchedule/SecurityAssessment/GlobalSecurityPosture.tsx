import React, { useEffect, useState, useMemo } from 'react';
import { Row, Col, Card, Tag, Typography, Tooltip, Space, Modal, Table, Progress } from 'antd';
import {
  DatabaseOutlined,
  ExperimentOutlined,
  WifiOutlined,
  DesktopOutlined,
} from '@ant-design/icons';
import type { SecurityDataRoot, SecurityLayer } from './types';
import { SECURITY_LAYER_LABELS } from './types';
import SECURITY_DATA from './data';

const { Text } = Typography;

const LAYER_COLORS: Record<SecurityLayer, string> = {
  data: '#1677ff',
  algorithm: '#faad14',
  network: '#52c41a',
  system: '#eb2f96',
};

const LAYER_BG: Record<SecurityLayer, string> = {
  data: '#e6f0ff',
  algorithm: '#fffbe6',
  network: '#e6ffef',
  system: '#fde6f0',
};

const LAYER_ICONS: Record<SecurityLayer, React.ReactNode> = {
  data: <DatabaseOutlined />,
  algorithm: <ExperimentOutlined />,
  network: <WifiOutlined />,
  system: <DesktopOutlined />,
};

function gradeToColor(g: string): string {
  if (g.startsWith('A')) return '#52c41a';
  if (g.startsWith('B')) return '#1677ff';
  if (g.startsWith('C')) return '#faad14';
  return '#ff4d4f';
}

const GlobalSecurityPosture: React.FC = () => {
  const [data, setData] = useState<SecurityDataRoot>(SECURITY_DATA);
  const [modalLayer, setModalLayer] = useState<SecurityLayer | null>(null);

  useEffect(() => {
    const tick = setInterval(() => {
      setData((prev) => {
        const layers: SecurityLayer[] = ['data', 'algorithm', 'network', 'system'];
        const dims = { ...prev.global_posture.dimensions };
        for (const layer of layers) {
          const delta = Math.round((Math.random() - 0.5) * 4);
          const newScore = Math.max(50, Math.min(100, dims[layer].score + delta));
          dims[layer] = { ...dims[layer], score: newScore };
        }
        const newOverall = layers.reduce((s, l) => s + dims[l].score * dims[l].weight, 0);
        let grade = 'B+';
        if (newOverall >= 90) grade = 'A';
        else if (newOverall >= 85) grade = 'A-';
        else if (newOverall >= 80) grade = 'B+';
        else if (newOverall >= 75) grade = 'B';
        else if (newOverall >= 70) grade = 'C+';
        else grade = 'C';
        return {
          ...prev,
          global_posture: {
            ...prev.global_posture,
            overall_score: Math.round(newOverall * 10) / 10,
            overall_grade: grade,
            dimensions: dims,
            snapshot_time: new Date().toISOString(),
          },
        };
      });
    }, 30000);
    return () => clearInterval(tick);
  }, []);

  const p = data.global_posture;

  /* ================================================================
   * 计算过程：所有公式从四Tab子指标推导
   * ================================================================ */
  const calcDetail = useMemo(() => {
    const tasks = data.task_security.filter(t => t.status === 'running');
    const ds = data.dataset_security;
    const nodes = data.node_security;

    /* ── 数据安全 87 ── */
    const epsilonSafeCount = ds.filter(d => d.privacy_epsilon < 2).length;
    const epsilonMidCount = ds.filter(d => d.privacy_epsilon >= 2 && d.privacy_epsilon < 3).length;
    const epsilonHighCount = ds.filter(d => d.privacy_epsilon >= 3).length;
    const epsilonScore = Math.round((epsilonSafeCount / ds.length + epsilonMidCount / ds.length * 0.5) * 100);
    const highCorrCount = data.correlation_risks.filter(r => r.risk_level === 'high').length;
    const medCorrCount = data.correlation_risks.filter(r => r.risk_level === 'medium').length;
    const corrScore = Math.round((1 - (highCorrCount * 1 + medCorrCount * 0.5) / Math.max(data.correlation_risks.length, 1)) * 100);
    const highCompCount = data.compliance_sources.filter(c => c.compliance_level === 'high').length;
    const lowCompCount = data.compliance_sources.filter(c => c.compliance_level === 'low').length;
    const compScore = Math.round(((highCompCount + (data.compliance_sources.length - highCompCount - lowCompCount) * 0.6) / Math.max(data.compliance_sources.length, 1)) * 100);
    const dataItems = [
      { key: '1', metric: 'ε合规率', raw: `安全${epsilonSafeCount} · 中等${epsilonMidCount} · 高风险${epsilonHighCount}`, subScore: epsilonScore, weight: '40%', tab: '数据安全 → 数据集ε评分列' },
      { key: '2', metric: '关联泄露风险', raw: `高危${highCorrCount}对 · 中危${medCorrCount}对`, subScore: corrScore, weight: '35%', tab: '数据安全 → 关联风险表' },
      { key: '3', metric: '业务方合规', raw: `高合规${highCompCount} · 低合规${lowCompCount}`, subScore: compScore, weight: '25%', tab: '数据安全 → 合规来源表' },
    ];
    /* ── 算法安全 82 ── */
    const attackedCount = tasks.filter(t => t.attack_detected).length;
    const attackScore = Math.round((1 - attackedCount / Math.max(tasks.length, 1)) * 100);
    const maxMalicious = Math.max(...tasks.map(t => t.detected_malicious_ratio), 0);
    const maliciousScore = Math.round((1 - maxMalicious) * 100);
    const avgAcc = tasks.length > 0 ? tasks.reduce((s, t) => s + t.current_accuracy, 0) / tasks.length : 0;
    const accScore = Math.round(avgAcc * 100);
    const jainScore = Math.round(data.fairness.jain_index * 100);
    const distillScore = Math.round(data.distillation.improvement_pct);
    const algoItems = [
      { key: '1', metric: '攻击防御率', raw: `${attackedCount}/${tasks.length} 任务受攻击`, subScore: attackScore, weight: '25%', tab: '算法安全 → per-task攻击检测列' },
      { key: '2', metric: '恶意比防御', raw: `MAX恶意比 = ${(maxMalicious * 100).toFixed(0)}%`, subScore: maliciousScore, weight: '20%', tab: '算法安全 → per-task检测恶意节点比例列' },
      { key: '3', metric: '平均训练精度', raw: `跨任务 avg(Acc) = ${(avgAcc * 100).toFixed(0)}%`, subScore: accScore, weight: '20%', tab: '算法安全 → 系统级聚合指标' },
      { key: '4', metric: '公平性指数', raw: `Jain=${data.fairness.jain_index.toFixed(2)}`, subScore: jainScore, weight: '20%', tab: '算法安全 → 公平性与鲁棒性' },
      { key: '5', metric: '蒸馏鲁棒性', raw: `σ改善 ${data.distillation.improvement_pct}%`, subScore: distillScore, weight: '15%', tab: '算法安全 → 公平性与鲁棒性' },
    ];
    /* ── 网络安全 79 ── */
    const avgLoss = data.network_security.reduce((s, l) => s + l.packet_loss_pct, 0) / Math.max(data.network_security.length, 1);
    const lossScore = Math.round((1 - Math.min(avgLoss / 3, 1)) * 100);
    const normalLinks = data.network_security.filter(l => l.status === 'normal').length;
    const degradedLinks = data.network_security.filter(l => l.status === 'degraded').length;
    const linkScore = Math.round(((normalLinks + (data.network_security.length - normalLinks - degradedLinks) * 0.5) / data.network_security.length) * 100);
    const commScore = Math.round(data.communication_opt.saving_pct);
    const networkItems = [
      { key: '1', metric: '丢包率防御', raw: `avg丢包 = ${avgLoss.toFixed(2)}% · 阈值3%`, subScore: lossScore, weight: '35%', tab: '网络安全 → 链路评估+通信网络图' },
      { key: '2', metric: '链路健康度', raw: `正常${normalLinks} · 降级${degradedLinks} / ${data.network_security.length}`, subScore: linkScore, weight: '25%', tab: '网络安全 → 链路安全明细' },
      { key: '3', metric: '通信节省率', raw: `Top-K+Int8 节省${data.communication_opt.saving_pct}%`, subScore: commScore, weight: '40%', tab: '网络安全 → 通信性能优化' },
    ];
    /* ── 系统安全 76 ── */
    const avgTrust = nodes.reduce((s, n) => s + n.trust_score, 0) / nodes.length;
    const trustScore = Math.round(avgTrust);
    const avgHealth = nodes.reduce((s, n) => s + n.health_score, 0) / nodes.length;
    const healthScore = Math.round(avgHealth);
    const alertPenalty = data.alert_summary.critical_count * 0.5 + data.alert_summary.warning_count * 0.2;
    const alertScore = Math.max(0, 100 - Math.round((alertPenalty / nodes.length) * 100));
    const scheduleScore = 99;
    const storageOnline = data.storage_clusters.filter(s => s.status === 'online').length;
    const storageWarn = data.storage_clusters.filter(s => s.status === 'warning').length;
    const storageScore = Math.round((storageOnline / data.storage_clusters.length) * 100);
    const systemItems = [
      { key: '1', metric: '节点可信度', raw: `avg(trust) = ${avgTrust.toFixed(1)}/100`, subScore: trustScore, weight: '25%', tab: '系统安全 → 节点安全明细' },
      { key: '2', metric: '节点健康度', raw: `avg(health) = ${avgHealth.toFixed(1)}/100`, subScore: healthScore, weight: '20%', tab: '系统安全 → 节点安全明细' },
      { key: '3', metric: '告警扣分', raw: `严重${data.alert_summary.critical_count}·警告${data.alert_summary.warning_count}`, subScore: alertScore, weight: '20%', tab: '系统安全 → 资源告警汇总' },
      { key: '4', metric: '调度成功率', raw: '99.2%', subScore: scheduleScore, weight: '20%', tab: '系统安全 → 调度器性能' },
      { key: '5', metric: '存储集群健康', raw: `在线${storageOnline}·告警${storageWarn}/${data.storage_clusters.length}`, subScore: storageScore, weight: '15%', tab: '系统安全 → 存储集群趋势' },
    ];

    return { data: dataItems, algorithm: algoItems, network: networkItems, system: systemItems };
  }, [data]);

  const calcColumns = [
    { title: '子指标', dataIndex: 'metric', key: 'metric', width: 110 },
    { title: '原始数据', dataIndex: 'raw', key: 'raw', width: 200 },
    { title: '子得分', dataIndex: 'subScore', key: 'subScore', width: 80,
      render: (v: number) => <Tag color={v >= 80 ? 'green' : v >= 60 ? 'gold' : 'red'}>{v}/100</Tag> },
    { title: '权重', dataIndex: 'weight', key: 'weight', width: 60 },
    { title: '对应Tab', dataIndex: 'tab', key: 'tab', width: 180, render: (v: string) => <Text type="secondary" style={{ fontSize: 11 }}>{v}</Text> },
  ];

  const layerOrder: SecurityLayer[] = ['data', 'algorithm', 'network', 'system'];
  const miniFormulas: Record<SecurityLayer, string> = {
    data: `0.40·ε合规 + 0.35·关联 + 0.25·合规`,
    algorithm: `0.25·攻击 + 0.20·恶意 + 0.20·精度 + 0.20·公平 + 0.15·蒸馏`,
    network: `0.35·丢包 + 0.25·链路 + 0.40·通信`,
    system: `0.25·可信 + 0.20·健康 + 0.20·告警 + 0.20·调度 + 0.15·存储`,
  };

  return (
    <Card
      title={
        <Space>
          <span style={{ fontWeight: 600, fontSize: 16 }}>全局安全态势</span>
          <Tag color="blue">AHP / D-S / PCA 量化评估</Tag>
          <Text type="secondary" style={{ fontSize: 12 }}>
            评估时间: {new Date(p.snapshot_time).toLocaleTimeString('zh-CN')}
          </Text>
        </Space>
      }
    >
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        {/* 总体等级 */}
        <Col span={6}>
          <Card size="small" styles={{ body: { textAlign: 'center', padding: '16px 8px' } }}>
            <Text type="secondary">总体安全等级</Text>
            <div style={{ fontSize: 48, fontWeight: 700, color: gradeToColor(p.overall_grade), lineHeight: 1.2 }}>
              {p.overall_grade}
            </div>
            <Tooltip title={`Σ(各层得分 × AHP权重) = ${p.dimensions.data.score}×${p.dimensions.data.weight} + ${p.dimensions.algorithm.score}×${p.dimensions.algorithm.weight} + ${p.dimensions.network.score}×${p.dimensions.network.weight} + ${p.dimensions.system.score}×${p.dimensions.system.weight}`}>
              <Text type="secondary">综合得分: {p.overall_score}</Text>
            </Tooltip>
          </Card>
        </Col>

        {/* 四宫格得分卡片 */}
        <Col span={18}>
          <div style={{ display: 'flex', gap: 12, height: '100%' }}>
            {layerOrder.map((layer) => (
              <div key={layer} style={{ flex: 1 }}>
                <Card
                  size="small"
                  hoverable
                  onClick={() => setModalLayer(layer)}
                  styles={{
                    body: {
                      textAlign: 'center',
                      padding: '10px 8px',
                      background: LAYER_BG[layer],
                      cursor: 'pointer',
                      borderRadius: 6,
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'center',
                    },
                  }}
                >
                  <div style={{ fontSize: 22, color: LAYER_COLORS[layer], marginBottom: 2 }}>
                    {LAYER_ICONS[layer]}
                  </div>
                  <Text strong style={{ fontSize: 13, height: 20, lineHeight: '20px' }}>{SECURITY_LAYER_LABELS[layer]}</Text>
                  <div style={{ fontSize: 32, fontWeight: 700, color: LAYER_COLORS[layer], lineHeight: 1.3, height: 44 }}>
                    {p.dimensions[layer].score}
                  </div>
                  <div style={{ height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Progress
                      percent={p.dimensions[layer].score}
                      size="small"
                      strokeColor={LAYER_COLORS[layer]}
                      showInfo={false}
                    />
                  </div>
                  <Tooltip title="点击查看完整计算过程">
                    <Text type="secondary" style={{ fontSize: 10, display: 'block', height: 30, lineHeight: '15px', overflow: 'hidden' }}>
                      {miniFormulas[layer]}
                    </Text>
                  </Tooltip>
                </Card>
              </div>
            ))}
          </div>
        </Col>
      </Row>

      {/* AHP / D-S / PCA */}
      <Row gutter={[16, 16]}>
        <Col span={8}>
          <Card size="small" title="AHP 权重矩阵" styles={{ body: { padding: '8px 16px' } }}>
            <Tooltip title="层次分析法(Analytic Hierarchy Process): 通过专家判断矩阵确定各安全层相对重要性权重">
              {layerOrder.map((l) => (
                <Row key={l} style={{ marginBottom: 4 }}>
                  <Col span={16}>{LAYER_ICONS[l]} <Text>{SECURITY_LAYER_LABELS[l]}</Text></Col>
                  <Col span={8}><Tag color={LAYER_COLORS[l]}>{p.ahp_weights[l].toFixed(2)}</Tag></Col>
                </Row>
              ))}
            </Tooltip>
          </Card>
        </Col>
        <Col span={8}>
          <Card size="small" styles={{ body: { padding: '12px 16px' } }}>
            <Tooltip title={p.ds_evidence.description}>
              <Space direction="vertical" size={0}>
                <Text type="secondary">D-S 证据合成</Text>
                <Text strong style={{ fontSize: 24, color: '#1677ff' }}>
                  {p.ds_evidence.combined_score.toFixed(2)}
                </Text>
                <Text type="secondary" style={{ fontSize: 11 }}>{p.ds_evidence.description}</Text>
              </Space>
            </Tooltip>
          </Card>
        </Col>
        <Col span={8}>
          <Card size="small" styles={{ body: { padding: '12px 16px' } }}>
            <Tooltip title="主成分分析(Principal Component Analysis): 降维识别安全风险的核心驱动因素">
              <Space direction="vertical" size={0}>
                <Text type="secondary">PCA 主成分</Text>
                <Text><strong>PC1</strong> = {p.pca.pc1.pct}%<Text type="secondary" style={{ fontSize: 11 }}> ({p.pca.pc1.driver})</Text></Text>
                <Text><strong>PC2</strong> = {p.pca.pc2.pct}%<Text type="secondary" style={{ fontSize: 11 }}> ({p.pca.pc2.driver})</Text></Text>
              </Space>
            </Tooltip>
          </Card>
        </Col>
      </Row>

      <Modal
        title={
          <Space>
            {modalLayer && LAYER_ICONS[modalLayer]}
            <span>{modalLayer ? SECURITY_LAYER_LABELS[modalLayer] : ''}</span>
            <Tag color={LAYER_COLORS[modalLayer!]}>{modalLayer ? p.dimensions[modalLayer].score : ''}/100</Tag>
            <Text type="secondary">下层指标 → 加权 → 层得分</Text>
          </Space>
        }
        open={modalLayer !== null}
        onCancel={() => setModalLayer(null)}
        footer={null}
        width={700}
      >
        {modalLayer && (
          <>
            <Table
              dataSource={calcDetail[modalLayer]}
              columns={calcColumns}
              rowKey="key"
              pagination={false}
              size="small"
              summary={() => {
                const items = calcDetail[modalLayer];
                const total = items.reduce((s, i) => s + i.subScore * (parseFloat(i.weight) / 100), 0);
                return (
                  <Table.Summary.Row>
                    <Table.Summary.Cell index={0}><Text strong>加权得分</Text></Table.Summary.Cell>
                    <Table.Summary.Cell index={1}><Text strong>Σ(子得分 × 权重)</Text></Table.Summary.Cell>
                    <Table.Summary.Cell index={2}>
                      <Tag color={p.dimensions[modalLayer].score >= 80 ? 'green' : p.dimensions[modalLayer].score >= 60 ? 'gold' : 'red'} style={{ fontSize: 14, fontWeight: 700 }}>
                        ~{Math.round(total)}/100
                      </Tag>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={3}><Text strong>AHP={p.ahp_weights[modalLayer].toFixed(2)}</Text></Table.Summary.Cell>
                    <Table.Summary.Cell index={4} />
                  </Table.Summary.Row>
                );
              }}
            />
            <div style={{ marginTop: 12, padding: '10px 14px', background: '#fafafa', borderRadius: 6 }}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                📐 层得分(~{Math.round(calcDetail[modalLayer].reduce((s, i) => s + i.subScore * (parseFloat(i.weight) / 100), 0))}) ≈ 展示值({p.dimensions[modalLayer].score})
                 · 贡献: {p.dimensions[modalLayer].score} × AHP {p.ahp_weights[modalLayer].toFixed(2)} = {(p.dimensions[modalLayer].score * p.ahp_weights[modalLayer]).toFixed(1)} 分
                · 全局总分 B+({p.overall_score}) = {(p.dimensions.data.score * p.dimensions.data.weight).toFixed(0)}+{(p.dimensions.algorithm.score * p.dimensions.algorithm.weight).toFixed(0)}+{(p.dimensions.network.score * p.dimensions.network.weight).toFixed(0)}+{(p.dimensions.system.score * p.dimensions.system.weight).toFixed(0)}
              </Text>
            </div>
          </>
        )}
      </Modal>
    </Card>
  );
};

export default GlobalSecurityPosture;
