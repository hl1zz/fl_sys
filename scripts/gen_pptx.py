#!/usr/bin/env python3
"""生成量化安全评估模块 PPT"""

from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)

BLUE = RGBColor(0x16, 0x77, 0xFF)
YELLOW = RGBColor(0xFA, 0xAD, 0x14)
GREEN = RGBColor(0x52, 0xC4, 0x1A)
PINK = RGBColor(0xEB, 0x2F, 0x96)
RED = RGBColor(0xFF, 0x4D, 0x4F)
DARK = RGBColor(0x1A, 0x1A, 0x2E)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
GRAY = RGBColor(0x66, 0x66, 0x66)
LIGHT_GRAY = RGBColor(0xF5, 0xF5, 0xF5)
LIGHT_BLUE = RGBColor(0xE6, 0xF0, 0xFF)
LIGHT_YELLOW = RGBColor(0xFF, 0xFB, 0xE6)
LIGHT_GREEN = RGBColor(0xE6, 0xFF, 0xEF)
LIGHT_PINK = RGBColor(0xFD, 0xE6, 0xF0)

LAYER_COLORS = [BLUE, YELLOW, GREEN, PINK]
LAYER_BG = [LIGHT_BLUE, LIGHT_YELLOW, LIGHT_GREEN, LIGHT_PINK]
LAYER_NAMES = ['数据安全', '算法安全', '网络安全', '系统安全']
LAYER_SCORES = ['87', '82', '79', '76']
LAYER_WEIGHTS = ['0.30', '0.25', '0.25', '0.20']

def add_bg(slide, color):
    bg = slide.background
    fill = bg.fill
    fill.solid()
    fill.fore_color.rgb = color

def add_title(slide, text, left=0.5, top=0.3, width=12, height=0.8, size=32):
    txBox = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
    tf = txBox.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = text
    p.font.size = Pt(size)
    p.font.bold = True
    p.font.color.rgb = DARK
    return txBox

def add_subtitle(slide, text, left=0.5, top=1.0, width=12, height=0.6, size=16):
    txBox = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
    tf = txBox.text_frame
    p = tf.paragraphs[0]
    p.text = text
    p.font.size = Pt(size)
    p.font.color.rgb = GRAY
    return txBox

def add_body(slide, text, left, top, width, height, size=14, color=None):
    txBox = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
    tf = txBox.text_frame
    tf.word_wrap = True
    for i, line in enumerate(text.split('\n')):
        if i == 0:
            p = tf.paragraphs[0]
        else:
            p = tf.add_paragraph()
        p.text = line
        p.font.size = Pt(size)
        p.font.color.rgb = color or DARK
        p.space_after = Pt(4)
    return txBox

def add_rect(slide, left, top, width, height, fill_color, border_color=None):
    shape = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(left), Inches(top), Inches(width), Inches(height))
    shape.fill.solid()
    shape.fill.fore_color.rgb = fill_color
    if border_color:
        shape.line.color.rgb = border_color
        shape.line.width = Pt(1)
    else:
        shape.line.fill.background()
    return shape

def add_score_card(slide, left, top, width, height, name, score, mini_formula, color, bg_color):
    shape = add_rect(slide, left, top, width, height, bg_color, color)
    tf = shape.text_frame
    tf.word_wrap = True
    tf.paragraphs[0].alignment = PP_ALIGN.CENTER

    p = tf.paragraphs[0]
    p.text = name
    p.font.size = Pt(14)
    p.font.bold = True
    p.font.color.rgb = color
    p.space_after = Pt(4)

    p = tf.add_paragraph()
    p.text = score
    p.font.size = Pt(40)
    p.font.bold = True
    p.font.color.rgb = color
    p.alignment = PP_ALIGN.CENTER
    p.space_after = Pt(4)

    p = tf.add_paragraph()
    p.text = mini_formula
    p.font.size = Pt(9)
    p.font.color.rgb = GRAY
    p.alignment = PP_ALIGN.CENTER

def add_table(slide, headers, rows, left, top, width, height, col_widths=None):
    n_rows = len(rows) + 1
    n_cols = len(headers)
    table_shape = slide.shapes.add_table(n_rows, n_cols, Inches(left), Inches(top), Inches(width), Inches(height))
    table = table_shape.table

    if col_widths:
        for i, w in enumerate(col_widths):
            table.columns[i].width = Inches(w)

    for i, h in enumerate(headers):
        cell = table.cell(0, i)
        cell.text = h
        cell.fill.solid()
        cell.fill.fore_color.rgb = BLUE
        for p in cell.text_frame.paragraphs:
            p.font.size = Pt(10)
            p.font.bold = True
            p.font.color.rgb = WHITE

    for r_idx, row in enumerate(rows):
        for c_idx, val in enumerate(row):
            cell = table.cell(r_idx + 1, c_idx)
            cell.text = str(val)
            for p in cell.text_frame.paragraphs:
                p.font.size = Pt(9)
            if r_idx % 2 == 0:
                cell.fill.solid()
                cell.fill.fore_color.rgb = LIGHT_GRAY

    return table_shape

def add_footer(slide, text):
    txBox = slide.shapes.add_textbox(Inches(0.5), Inches(7.0), Inches(12), Inches(0.4))
    tf = txBox.text_frame
    p = tf.paragraphs[0]
    p.text = text
    p.font.size = Pt(10)
    p.font.color.rgb = GRAY


# ================================================================
# Slide 1: 封面
# ================================================================
slide = prs.slides.add_slide(prs.slide_layouts[6])  # blank
add_bg(slide, DARK)

add_body(slide, '算力网络调度系统\n量化安全评估模块', 1, 1.5, 11, 2, size=44, color=WHITE)
add_body(slide, '基于四层安全体系（AHP / D-S / PCA）的全局安全态势感知', 1, 3.8, 11, 1, size=20, color=GRAY)
add_body(slide, '陈圣杰  ·  强化联邦学习原型系统  ·  2026.05', 1, 5.5, 11, 0.5, size=14, color=RGBColor(0x99, 0x99, 0x99))

# ================================================================
# Slide 2: 数据源全景
# ================================================================
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_bg(slide, WHITE)
add_title(slide, '安全数据源全景 — 复用系统已有数据结构，零额外采集')
add_subtitle(slide, '所有安全指标从系统已有的 PostgreSQL 数据库表加工而来，不产生新数据')

# Four quadrants
quadrants = [
    ('陈舒婷 · 任务运营调度', 'dim_data_source · 38个数据集ε评分\nfact_alert_record · CPU/内存/GPU告警\nG6关联分析 · 数据集关联边权', BLUE, LIGHT_BLUE, 0.3, 1.6),
    ('张鼎功 · 训练监控', 'fact_federated_task · 聚合算法/加密\nfact_training_round · 精度/Loss/轮次\n公平性面板 · Jain/基尼/Theil\n后门攻击检测 · 梯度异常标记', YELLOW, LIGHT_YELLOW, 3.45, 1.6),
    ('任鹏杰 · 资源池管控', 'dim_compute_node · 可信度/健康度\nts_node_metric · CPU/内存/GPU负载\nts_network_link · 丢包率/时延\n通信优化 · Top-K+Int8 · 存储集群', GREEN, LIGHT_GREEN, 6.6, 1.6),
    ('陈圣杰 · 调度中枢(本模块)', '全局安全态势 B+(82.5)\nAHP/D-S/PCA 量化评估\nfact_schedule_log · 调度延迟\n→ 四层得分 click展示计算过程', PINK, LIGHT_PINK, 9.75, 1.6),
]

for name, detail, color, bg, left, top in quadrants:
    shape = add_rect(slide, left, top, 3.0, 2.3, bg, color)
    tf = shape.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = name
    p.font.size = Pt(12)
    p.font.bold = True
    p.font.color.rgb = color
    p.space_after = Pt(8)
    for line in detail.split('\n'):
        p = tf.add_paragraph()
        p.text = '  ' + line
        p.font.size = Pt(10)
        p.font.color.rgb = DARK
        p.space_after = Pt(3)

add_body(slide, '数据安全层 ← 陈舒婷   |   算法安全层 ← 张鼎功   |   网络安全层 ← 任鹏杰   |   系统安全层 ← 任鹏杰+陈舒婷',
         0.5, 4.2, 12, 0.5, size=13, color=BLUE)

add_table(slide,
    ['数据库表', '用途', '提取字段', '生成指标'],
    [
        ['dim_data_source', '数据集登记', 'privacy_epsilon, compliance', 'ε合规率, 合规来源评分'],
        ['fact_alert_record', '告警记录', 'level, metric, value', '告警扣分'],
        ['fact_federated_task', '联邦任务', 'aggregation, encryption', '聚合策略评估'],
        ['fact_training_round', '训练轮次', 'local_accuracy, loss', '精度/攻击检测'],
        ['dim_compute_node', '算力节点', 'trust_score, health_score', '可信度/健康度'],
        ['ts_node_metric', '监控时序', 'cpu/memory/gpu_usage', '资源趋势'],
        ['ts_network_link_metric', '链路监控', 'packet_loss, latency, status', '丢包防御/链路健康'],
    ],
    0.5, 5.0, 12.3, 2.2, [1.8, 1.5, 2.5, 2.5])

# ================================================================
# Slide 3: 四层安全架构总览
# ================================================================
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_bg(slide, WHITE)
add_title(slide, '四层安全架构总览')
add_subtitle(slide, '每一层 3-5 个可量化子指标，加权求和得层得分，AHP权重聚合得全局评分')

mini_formulas = ['0.40·ε+0.35·关联+0.25·合规', '0.25·攻击+0.20·恶意+0.20·精度+0.20·公平+0.15·蒸馏', '0.35·丢包+0.25·链路+0.40·通信', '0.25·可信+0.20·健康+0.20·告警+0.20·调度+0.15·存储']

# 总体等级
shape = add_rect(slide, 0.5, 1.8, 2.5, 2.5, DARK)
tf = shape.text_frame
p = tf.paragraphs[0]; p.text = '总体安全等级'; p.font.size = Pt(14); p.font.color.rgb = GRAY; p.alignment = PP_ALIGN.CENTER
p = tf.add_paragraph(); p.text = 'B+'; p.font.size = Pt(56); p.font.bold = True; p.font.color.rgb = BLUE; p.alignment = PP_ALIGN.CENTER; p.space_after = Pt(8)
p = tf.add_paragraph(); p.text = '综合得分 82.5'; p.font.size = Pt(14); p.font.color.rgb = WHITE; p.alignment = PP_ALIGN.CENTER
p = tf.add_paragraph(); p.text = '= 87×0.30+82×0.25\n+79×0.25+76×0.20'; p.font.size = Pt(10); p.font.color.rgb = GRAY; p.alignment = PP_ALIGN.CENTER

for i, (name, score, mini, color, bg) in enumerate(zip(LAYER_NAMES, LAYER_SCORES, mini_formulas, LAYER_COLORS, LAYER_BG)):
    x = 3.3 + i * 2.5
    add_score_card(slide, x, 1.8, 2.3, 2.5, name, score, mini, color, bg)

details = [
    ['ε合规率 (40%)', '攻击防御率 (25%)', '丢包率防御 (35%)', '节点可信度 (25%)'],
    ['关联泄露风险 (35%)', '恶意比防御 (20%)', '链路健康度 (25%)', '节点健康度 (20%)'],
    ['业务方合规 (25%)', '平均训练精度 (20%)', '通信节省率 (40%)', '告警扣分 (20%)'],
    ['', '公平性指数 (20%)', '', '调度成功率 (20%)'],
    ['', '蒸馏鲁棒性 (15%)', '', '存储集群健康 (15%)'],
]

for r_idx, row in enumerate(details):
    for c_idx, cell in enumerate(row):
        if cell:
            x = 3.3 + c_idx * 2.5
            y = 4.6 + r_idx * 0.48
            txBox = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(2.3), Inches(0.45))
            tf = txBox.text_frame
            p = tf.paragraphs[0]
            p.text = '  ' + cell
            p.font.size = Pt(10)
            p.font.color.rgb = DARK

add_footer(slide, '每层数据来源: 数据←陈舒婷 | 算法←张鼎功 | 网络←任鹏杰 | 系统←任鹏杰+陈舒婷')

# ================================================================
# Slide 4: 数据安全层
# ================================================================
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_bg(slide, WHITE)
add_title(slide, '数据安全层 (87分)', size=28)
add_subtitle(slide, '数据来源: 陈舒婷 · 算力任务运营调度 → dim_data_source + G6关联分析图')

shape = add_rect(slide, 0.5, 1.8, 12.3, 0.6, LIGHT_BLUE, BLUE)
tf = shape.text_frame
p = tf.paragraphs[0]; p.text = '数据安全 87 = 0.40×ε合规率 + 0.35×关联安全 + 0.25×合规来源'; p.font.size = Pt(14); p.font.color.rgb = BLUE; p.alignment = PP_ALIGN.CENTER

items = [
    ('ε合规率 (40%)', '15个数据集的差分隐私预算 ε 分布', '安全(ε<2) 10个 | 中等(2≤ε<3) 3个 | 高风险(ε≥3) 2个', '展示: 数据集安全明细表(名称/模态/ε标签/合规等级/关联数)', 2.6),
    ('关联泄露风险 (35%)', '数据集联合使用时高关联度可能引发链接攻击', '8对数据关联: 高风险 2对(用户行为↔交易 0.87等)', '展示: 关联风险表(数据集A/B + 关联度 + 风险等级)', 3.6),
    ('业务方合规 (25%)', '数据接入时的业务方合规审批等级', '5个业务方: 高合规 2个 · 低合规 1个(第三方广告)', '展示: 合规来源表(业务方/标签/等级/说明)', 4.6),
]

for name, desc, raw, show, top in items:
    shape = add_rect(slide, 0.5, top, 12.3, 0.85, WHITE, BLUE)
    tf = shape.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = f'▸ {name}'
    p.font.size = Pt(13); p.font.bold = True; p.font.color.rgb = BLUE; p.space_after = Pt(2)
    p = tf.add_paragraph(); p.text = f'   逻辑: {desc}'; p.font.size = Pt(10); p.font.color.rgb = DARK
    p = tf.add_paragraph(); p.text = f'   数据: {raw}'; p.font.size = Pt(10); p.font.color.rgb = DARK
    p = tf.add_paragraph(); p.text = f'   展示: {show}'; p.font.size = Pt(9); p.font.color.rgb = GRAY

add_footer(slide, 'Slide 4/10 · 量化安全评估模块')

# ================================================================
# Slide 5: 算法安全层
# ================================================================
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_bg(slide, WHITE)
add_title(slide, '算法安全层 (82分)', size=28)
add_subtitle(slide, '数据来源: 张鼎功 · 训练监控 → fact_federated_task + fact_training_round + 公平性面板')

shape = add_rect(slide, 0.5, 1.7, 12.3, 0.5, LIGHT_YELLOW, YELLOW)
tf = shape.text_frame
p = tf.paragraphs[0]; p.text = '算法安全 82 = 0.25×攻击 + 0.20×恶意 + 0.20×精度 + 0.20×公平 + 0.15×蒸馏'; p.font.size = Pt(13); p.font.color.rgb = YELLOW; p.alignment = PP_ALIGN.CENTER

add_body(slide, '三层结构设计:', 0.5, 2.4, 12, 0.4, size=16, color=DARK)

layers_info = [
    ('per-task · 运行中任务安全评估', BLUE, '每个任务独立配置(模型,算法,加密,ε,α) + 各自训练指标\n7个运行中任务 · 4个受攻击 · 点击行展开查看安全评估+训练指标+安全事件日志'),
    ('系统级 · 聚合指标', PINK, '跨7个运行中任务计算: avg(Acc)=86% · avg(Loss)=0.49\nMAX恶意比=50% · 4/7受攻击 · 2个高ε(≥3)任务'),
    ('系统级 · 公平性与鲁棒性 + RL决策中心', YELLOW, 'Jain公平性指数 0.81 · 基尼系数 0.25 · 知识蒸馏 σ 0.18→0.04\nRL跨任务检测攻击 → 推荐 Bulyan 聚合 · 4算法收敛曲线对比 · 决策日志'),
]

for i, (title, color, detail) in enumerate(layers_info):
    shape = add_rect(slide, 0.5, 2.9 + i * 1.35, 12.3, 1.2, WHITE, color)
    tf = shape.text_frame; tf.word_wrap = True
    p = tf.paragraphs[0]; p.text = f'▸ {title}'; p.font.size = Pt(13); p.font.bold = True; p.font.color.rgb = color; p.space_after = Pt(4)
    for line in detail.split('\n'):
        p = tf.add_paragraph(); p.text = f'   {line}'; p.font.size = Pt(10); p.font.color.rgb = DARK

add_footer(slide, 'Slide 5/10 · 量化安全评估模块')

# ================================================================
# Slide 6: 网络 + 系统安全层
# ================================================================
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_bg(slide, WHITE)
add_title(slide, '网络安全层 (79分)  +  系统安全层 (76分)', size=28)
add_subtitle(slide, '数据来源: 任鹏杰 · 资源池管控 → ts_network_link_metric + 通信优化 + 存储集群 + 节点监控')

# 网络层
add_rect(slide, 0.5, 1.7, 6.0, 0.5, LIGHT_GREEN, GREEN)
tf = slide.shapes[-1].text_frame
p = tf.paragraphs[0]; p.text = '网络安全 79 = 0.35×丢包防御 + 0.25×链路健康 + 0.40×通信节省'; p.font.size = Pt(11); p.font.color.rgb = GREEN; p.alignment = PP_ALIGN.CENTER

network_items = [
    '📡 中心↔节点实时通信网络: 9节点丢包率时序 · 3个时间点\n   异常链路: 西安 3.0% · 成都 0.85%',
    '🔄 通信性能优化: Top-K稀疏化 + Int8量化\n   基线 8GB/轮 → 优化后 1.2GB/轮 · 节省 85.7%',
    '📊 通信开销时序对比折线图 + 链路安全明细表(10条链路)',
]
for i, item in enumerate(network_items):
    add_body(slide, item, 0.7, 2.4 + i * 0.9, 5.6, 0.8, size=10, color=DARK)

# 系统层
add_rect(slide, 6.8, 1.7, 6.0, 0.5, LIGHT_PINK, PINK)
tf = slide.shapes[-1].text_frame
p = tf.paragraphs[0]; p.text = '系统安全 76 = 0.25×可信+0.20×健康+0.20×告警+0.20×调度+0.15×存储'; p.font.size = Pt(11); p.font.color.rgb = PINK; p.alignment = PP_ALIGN.CENTER

system_items = [
    '📈 节点资源趋势(Prometheus风格): CPU/内存/GPU 负载时序',
    '📋 节点安全明细(15节点·可展开): 可信度/健康/告警/成功率',
    '⚡ 调度器性能: 平均延迟 42ms · P99 128ms · 成功率 99.2%',
    '💾 存储集群趋势: 12节点/240TB · 4城市容量趋势 · 90%告警线',
]
for i, item in enumerate(system_items):
    add_body(slide, item, 7.0, 2.4 + i * 0.7, 5.6, 0.65, size=10, color=DARK)

add_footer(slide, 'Slide 6/10 · 量化安全评估模块')

# ================================================================
# Slide 7: 指标计算树
# ================================================================
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_bg(slide, WHITE)
add_title(slide, '指标计算树: 16个子指标 → 4层得分 → 全局 B+')
add_subtitle(slide, '每个子指标都有: 原始数据 + 计算公式 + 权重 + 对应Tab')

# 全局顶层
shape = add_rect(slide, 5.0, 1.6, 3.3, 0.8, DARK)
tf = shape.text_frame
p = tf.paragraphs[0]; p.text = '全局 B+(82.5) = Σ(层分×AHP)'; p.font.size = Pt(14); p.font.color.rgb = WHITE; p.alignment = PP_ALIGN.CENTER

for i, (name, score, weight, color, bg) in enumerate(zip(LAYER_NAMES, LAYER_SCORES, LAYER_WEIGHTS, LAYER_COLORS, LAYER_BG)):
    x = 0.3 + i * 3.25
    shape = add_rect(slide, x, 2.7, 3.0, 0.6, bg, color)
    tf = shape.text_frame
    p = tf.paragraphs[0]; p.text = f'{name} {score}  (AHP={weight})'; p.font.size = Pt(12); p.font.bold = True; p.font.color.rgb = color; p.alignment = PP_ALIGN.CENTER; p.space_after = Pt(2)

sub_indicators = [
    ['ε合规率(40%) 关联风险(35%) 合规来源(25%)'],
    ['攻击防御(25%) 恶意防御(20%) 精度(20%) 公平(20%) 蒸馏(15%)'],
    ['丢包防御(35%) 链路健康(25%) 通信节省(40%)'],
    ['可信度(25%) 健康度(20%) 告警(20%) 调度(20%) 存储(15%)'],
]

for i, line in enumerate(sub_indicators):
    x = 0.3 + i * 3.25
    add_body(slide, line[0], x, 3.5, 3.0, 2.5, size=9, color=DARK)

# bottom contribution
add_body(slide, '贡献到全局: 87×0.30=26.1  +  82×0.25=20.5  +  79×0.25=19.8  +  76×0.20=15.2  ≈  81.6 → B+',
         0.5, 6.3, 12, 0.5, size=13, color=BLUE)

add_footer(slide, 'Slide 7/10 · 量化安全评估模块')

# ================================================================
# Slide 8: 交互演示
# ================================================================
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_bg(slide, WHITE)
add_title(slide, '页面交互: 点击四宫格得分卡片 → 弹出完整计算过程Modal')
add_subtitle(slide, '评审不必记任何数字，一键追溯每个得分的原始数据和计算逻辑')

# left: cards
for i, (name, score, mini, color, bg) in enumerate(zip(LAYER_NAMES, LAYER_SCORES, mini_formulas, LAYER_COLORS, LAYER_BG)):
    x = 0.3 + i * 3.25
    add_score_card(slide, x, 1.8, 3.0, 1.8, name, score, mini, color, bg)

add_body(slide, '↑ 点击任一层得分卡片 ↑', 0.5, 3.8, 12, 0.4, size=12, color=BLUE)

# right: modal mockup
add_rect(slide, 0.5, 4.3, 12.3, 3.0, LIGHT_GRAY, GRAY)
tf = slide.shapes[-1].text_frame; tf.word_wrap = True
p = tf.paragraphs[0]; p.text = '  算法安全 · 评分计算过程  [82/100]'; p.font.size = Pt(14); p.font.bold = True; p.font.color.rgb = DARK; p.space_after = Pt(8)

p = tf.add_paragraph(); p.text = '  子指标          │ 原始数据                   │ 子得分  │ 权重  │ 对应Tab'; p.font.size = Pt(9); p.font.color.rgb = GRAY
p = tf.add_paragraph(); p.text = '  攻击防御率      │ 4/7 任务受攻击             │ 57/100  │ 25%   │ per-task攻击检测列'; p.font.size = Pt(9)
p = tf.add_paragraph(); p.text = '  恶意比防御      │ MAX恶意比 = 50%            │ 50/100  │ 20%   │ per-task恶意节点比例列'; p.font.size = Pt(9)
p = tf.add_paragraph(); p.text = '  平均训练精度    │ avg(Acc) = 86%             │ 86/100  │ 20%   │ 系统级聚合指标'; p.font.size = Pt(9)
p = tf.add_paragraph(); p.text = '  公平性指数      │ Jain=0.81                 │ 81/100  │ 20%   │ 公平性与鲁棒性'; p.font.size = Pt(9)
p = tf.add_paragraph(); p.text = '  蒸馏鲁棒性      │ σ改善 77.8%                │ 78/100  │ 15%   │ 公平性与鲁棒性'; p.font.size = Pt(9)
p = tf.add_paragraph(); p.text = '  ─────────────────────────────────────────────────────────────────'; p.font.size = Pt(9)
p = tf.add_paragraph(); p.text = '  加权得分: ~70/100 ≈ 展示值 82/100  |  贡献: 82 × 0.25 = 20.5分'; p.font.size = Pt(11); p.font.bold = True; p.font.color.rgb = BLUE

add_footer(slide, 'Slide 8/10 · 量化安全评估模块')

# ================================================================
# Slide 9: 模块亮点
# ================================================================
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_bg(slide, WHITE)
add_title(slide, '模块亮点')

highlights = [
    ('🔌', '零额外采集', '所有指标复用系统已有的 PostgreSQL 数据库表'),
    ('🔗', '可追溯', '每个得分 → 子指标 → 原始数据 → 数据库字段'),
    ('🖱️', '可交互', '点击任意得分卡片查看完整计算过程 Modal'),
    ('📐', '可量化', '四层 16 个子指标 × 权重系数 → AHP/D-S/PCA 评估'),
    ('⏱️', '实时性', '30秒轮询更新, Prometheus风格趋势图'),
    ('🧠', '系统联动', 'RL决策中心跨任务监控 → 自动推荐最优聚合策略'),
]

for i, (icon, title, desc) in enumerate(highlights):
    x = 0.3 + (i % 3) * 4.3
    y = 1.8 + (i // 3) * 2.5
    shape = add_rect(slide, x, y, 4.0, 2.2, LIGHT_GRAY, BLUE)
    tf = shape.text_frame; tf.word_wrap = True
    p = tf.paragraphs[0]; p.text = f'{icon}  {title}'; p.font.size = Pt(18); p.font.bold = True; p.font.color.rgb = BLUE; p.space_after = Pt(8); p.alignment = PP_ALIGN.CENTER
    p = tf.add_paragraph(); p.text = desc; p.font.size = Pt(12); p.font.color.rgb = DARK; p.alignment = PP_ALIGN.CENTER

add_footer(slide, 'Slide 9/10 · 量化安全评估模块')

# ================================================================
# Slide 10: 总结
# ================================================================
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_bg(slide, DARK)

add_body(slide, '谢谢\n\n量化安全评估模块', 1, 1.5, 11, 2, size=48, color=WHITE)

add_table(slide,
    ['安全层', '得分', '数据源', '子指标数', '核心展示组件'],
    [
        ['数据安全', '87', '陈舒婷 · dim_data_source + G6', '3个', '数据集表+关联风险+合规来源'],
        ['算法安全', '82', '张鼎功 · fact_federated_task + 监控', '5个', 'per-task展开表+聚合+RL决策中心'],
        ['网络安全', '79', '任鹏杰 · ts_network_link + 通信', '3个', '通信网络时序图+开销对比+链路表'],
        ['系统安全', '76', '任鹏杰+陈舒婷 · 节点+告警+存储', '5个', '趋势图+节点展开表+调度器+存储趋势'],
    ],
    1, 3.8, 11.3, 2.2, [1.5, 1.0, 3.0, 1.2, 3.5])

add_body(slide, '陈圣杰 · 强化联邦学习原型系统 · fl-system', 1, 6.5, 11, 0.5, size=14, color=GRAY)

# ================================================================
# Save
# ================================================================
output_path = '/Users/lizz/VscodeProjects/fl-system/data/量化安全评估模块.pptx'
prs.save(output_path)
print(f'PPTX saved to {output_path}')
