"""
安全态势数据服务 —— 后台数据生成器 + 前端查询接口

架构：
  1. 后台异步任务每 30 秒生成一份完整快照（含全局综合评分 + 4 维度 + 子指标）
  2. 快照存储在内存 list（保留最近 60 条 ≈ 30 分钟）
  3. 前端 GET /api/security/timeline 获取全部历史
  4. 降级：无历史时返回空数组

模拟数据逻辑与前端 data-service 保持一致，方便后续切换到真实数据库。
"""
import asyncio
import random
import time
from datetime import datetime
from typing import Any

from fastapi import APIRouter

router = APIRouter()

# ================================================================
# 数据结构
# ================================================================

# 历史快照缓冲区
_history: list[dict[str, Any]] = []
_max_history = 60
_lock = asyncio.Lock()

# ================================================================
# 数据生成配置（与前端 data-service 保持一致的指标树结构）
# ================================================================

MetricTree = dict[str, Any]

_LEAF_CONFIG: dict[str, list[dict]] = {
    "data": [
        {"id": "data.epsilon", "name": "ε合规率", "weight": 40, "base": 89, "vol": 3},
        {"id": "data.correlation", "name": "关联泄露风险", "weight": 35, "base": 86, "vol": 4},
        {"id": "data.compliance", "name": "业务方合规", "weight": 25, "base": 84, "vol": 2},
    ],
    "algorithm": [
        {"id": "algorithm.attack_defense", "name": "攻击防御率", "weight": 25, "base": 83, "vol": 5},
        {"id": "algorithm.malicious_defense", "name": "恶意比防御", "weight": 20, "base": 85, "vol": 3},
        {"id": "algorithm.avg_accuracy", "name": "平均训练精度", "weight": 20, "base": 80, "vol": 2},
        {"id": "algorithm.fairness", "name": "公平性指数", "weight": 20, "base": 82, "vol": 3},
        {"id": "algorithm.distillation", "name": "蒸馏鲁棒性", "weight": 15, "base": 79, "vol": 4},
    ],
    "network": [
        {"id": "network.packet_loss", "name": "丢包率防御", "weight": 35, "base": 78, "vol": 3},
        {"id": "network.link_health", "name": "链路健康度", "weight": 25, "base": 80, "vol": 2},
        {"id": "network.comm_saving", "name": "通信节省率", "weight": 40, "base": 77, "vol": 3},
    ],
    "system": [
        {"id": "system.trust", "name": "节点可信度", "weight": 25, "base": 75, "vol": 3},
        {"id": "system.health", "name": "节点健康度", "weight": 20, "base": 78, "vol": 2},
        {"id": "system.alert", "name": "告警扣分", "weight": 20, "base": 73, "vol": 4},
        {"id": "system.schedule", "name": "调度成功率", "weight": 20, "base": 80, "vol": 1},
        {"id": "system.storage", "name": "存储集群健康", "weight": 15, "base": 76, "vol": 3},
    ],
}

# ================================================================
# 工具函数
# ================================================================


def _jitter(value: float, volatility: int) -> float:
    """在 value 附近随机波动 ±volatility"""
    return max(40, min(100, value + (random.random() - 0.5) * 2 * volatility))


def _build_leaf(leaf_cfg: dict, value: float) -> MetricTree:
    return {
        "id": leaf_cfg["id"],
        "name": leaf_cfg["name"],
        "value": round(value, 1),
        "weight": leaf_cfg["weight"],
    }


def _build_dimension(dim_name: str, leaves: list[dict], values: dict[str, float]) -> MetricTree:
    children = [_build_leaf(l, values[l["id"]]) for l in leaves]
    total_w = sum(c["weight"] for c in children)
    weighted = sum(c["value"] * (c["weight"] / total_w) for c in children) if total_w > 0 else 0
    return {
        "id": dim_name,
        "name": {"data": "数据安全", "algorithm": "算法安全", "network": "网络安全", "system": "系统安全"}.get(dim_name, dim_name),
        "value": round(weighted, 1),
        "children": children,
    }


# ================================================================
# 核心：生成一个完整快照
# ================================================================


def _generate_snapshot(current: dict[str, float]) -> MetricTree:
    """生成一棵完整态势树，并更新 current"""
    dim_names = ["data", "algorithm", "network", "system"]

    # 波动所有叶子
    for dim in dim_names:
        for leaf in _LEAF_CONFIG[dim]:
            curr = current.get(leaf["id"], leaf["base"])
            current[leaf["id"]] = _jitter(curr, leaf["vol"])

    # 构建各维度
    dim_nodes = [_build_dimension(dim, _LEAF_CONFIG[dim], current) for dim in dim_names]

    # 计算综合分
    total_w = sum(d["value"] for d in dim_nodes)  # 简化等权
    overall = sum(d["value"] for d in dim_nodes) / len(dim_nodes) if dim_nodes else 0

    return {
        "id": "global",
        "name": "综合安全评分",
        "value": round(overall, 1),
        "children": dim_nodes,
    }


def _generate_initial_snapshot() -> MetricTree:
    """生成第一条快照（用 base 值）"""
    current: dict[str, float] = {}
    dim_names = ["data", "algorithm", "network", "system"]
    for dim in dim_names:
        for leaf in _LEAF_CONFIG[dim]:
            current[leaf["id"]] = leaf["base"]
    return _generate_snapshot(current)


def _make_timeline_entry(root: MetricTree) -> dict:
    return {
        "time": datetime.now().strftime("%H:%M:%S"),
        "root": root,
    }


# ================================================================
# 后台生成器（异步任务）
# ================================================================


async def _background_generator():
    """每 30 秒生成一条快照，保留最近 _max_history 条"""
    global _history

    # 初始化第一条
    root = _generate_initial_snapshot()
    async with _lock:
        _history = [_make_timeline_entry(root)]

    # 记录当前值以便后续波动
    current: dict[str, float] = {}
    dim_names = ["data", "algorithm", "network", "system"]
    for dim in dim_names:
        for leaf in _LEAF_CONFIG[dim]:
            current[leaf["id"]] = leaf["base"]

    while True:
        await asyncio.sleep(10)  # 生成间隔 10 秒

        root = _generate_snapshot(current)
        entry = _make_timeline_entry(root)

        async with _lock:
            _history.append(entry)
            if len(_history) > _max_history:
                _history = _history[-_max_history:]


# ================================================================
# API 端点
# ================================================================


@router.get("/security/timeline", summary="获取安全态势时序数据")
async def get_timeline():
    """
    返回全部历史快照数组，按时间升序排列。
    每条包含 time + root 指标树（全局 → 维度 → 子指标）。
    """
    async with _lock:
        return _history


@router.get("/security/timeline/latest", summary="获取最新一条快照")
async def get_latest():
    """仅返回最新一条快照，减少传输量"""
    async with _lock:
        if _history:
            return _history[-1]
        return None


# ================================================================
# 启动钩子（由 lifespan 调用）
# ================================================================

_background_task: asyncio.Task | None = None


def start_background_generator():
    """启动后台生成器（由 main.py lifespan 调用）"""
    global _background_task
    _background_task = asyncio.create_task(_background_generator())


def stop_background_generator():
    """停止后台生成器"""
    global _background_task
    if _background_task:
        _background_task.cancel()
        _background_task = None
