/**
 * CMMV Agent 工作流工具集
 *
 * 提供版本号管理、状态文件操作、评审流程控制和 Git 辅助功能。
 * 此文件可由 Agent 在需要时引用或集成到自定义工具中。
 */

import * as fs from 'node:fs';
import * as path from 'node:path';

// ─── 类型定义 ───────────────────────────────────────────

interface CmmvState {
  project: string;
  phase: 'Phase1' | 'Phase2' | 'Phase3' | 'Phase4';
  subphase: string;
  current_milestone: string;
  review_status: 'pending' | 'approved' | 'rejected';
  version: string;
  completed_docs: string[];
  completed_milestones: string[];
  git_commits: string[];
  started_at: string;
  last_updated: string;
}

interface SemVer {
  major: number;
  minor: number;
  patch: number;
}

interface VersionBumpResult {
  oldVersion: string;
  newVersion: string;
  bumpType: 'major' | 'minor' | 'patch';
  fileUpdated: boolean;
}

interface ReviewGate {
  milestone: string;
  status: 'pending' | 'submitted' | 'passed' | 'failed';
  submittedAt: string;
  resolvedAt?: string;
  reviewer?: string;
  comments: string[];
  attempt: number;
}

// ─── 版本号管理 ─────────────────────────────────────────

/**
 * 解析 semver 版本号
 */
export function parseVersion(version: string): SemVer | null {
  const match = version.match(/^(\d+)\.(\d+)\.(\d+)$/);
  if (!match) return null;
  return {
    major: parseInt(match[1], 10),
    minor: parseInt(match[2], 10),
    patch: parseInt(match[3], 10),
  };
}

/**
 * 格式化 semver 版本号
 */
export function formatVersion(v: SemVer): string {
  return `${v.major}.${v.minor}.${v.patch}`;
}

/**
 * 递增版本号
 * @param current - 当前版本号
 * @param bumpType - 递增类型
 *   - 'patch': 拼写/格式修正 (z++)
 *   - 'minor': 新增章节/需求 (y++, z=0)
 *   - 'major': 架构重构 (x++, y=0, z=0)
 */
export function bumpVersion(
  current: string,
  bumpType: 'major' | 'minor' | 'patch' = 'patch'
): string {
  const v = parseVersion(current);
  if (!v) {
    throw new Error(`无效的版本号: "${current}"，期望格式 x.y.z`);
  }

  switch (bumpType) {
    case 'major':
      return formatVersion({ major: v.major + 1, minor: 0, patch: 0 });
    case 'minor':
      return formatVersion({ major: v.major, minor: v.minor + 1, patch: 0 });
    case 'patch':
      return formatVersion({ major: v.major, minor: v.minor, patch: v.patch + 1 });
  }
}

/**
 * 从文档内容中提取当前版本号
 * 寻找模式: `Version: x.y.z` 或 `**Version**: x.y.z`
 */
export function extractVersionFromContent(content: string): string | null {
  const match = content.match(/(?:Version|版本)[：:]\s*(\d+\.\d+\.\d+)/);
  return match ? match[1] : null;
}

/**
 * 自动递增文档中的版本号
 * @param filePath - 文档路径
 * @param bumpType - 递增类型
 * @returns 操作结果
 */
export function bumpDocumentVersion(
  filePath: string,
  bumpType: 'major' | 'minor' | 'patch' = 'patch'
): VersionBumpResult {
  const content = fs.readFileSync(filePath, 'utf-8');
  const oldVersion = extractVersionFromContent(content);

  if (!oldVersion) {
    throw new Error(`在文件 ${filePath} 中未找到版本号`);
  }

  const newVersion = bumpVersion(oldVersion, bumpType);
  const newContent = content.replace(
    /((?:Version|版本)[：:]\s*)\d+\.\d+\.\d+/,
    `$1${newVersion}`
  );

  fs.writeFileSync(filePath, newContent, 'utf-8');

  return {
    oldVersion,
    newVersion,
    bumpType,
    fileUpdated: true,
  };
}

/**
 * 智能判断版本递增类型
 * 用于交互式决策：根据用户描述的变更类型自动选择 bumpType
 */
export function inferBumpType(changeDescription: string): 'major' | 'minor' | 'patch' {
  const lower = changeDescription.toLowerCase();
  if (/架构|重构|breaking|redesign|overhaul/i.test(lower)) return 'major';
  if (/新增|增加|添加|new feature|section/i.test(lower)) return 'minor';
  return 'patch';
}

// ─── 状态文件管理 ───────────────────────────────────────

const STATE_FILE = 'state.json';

/**
 * 读取 CMM 状态文件
 */
export function readState(basePath: string = '.'): CmmvState | null {
  const statePath = path.join(basePath, STATE_FILE);
  if (!fs.existsSync(statePath)) return null;
  const raw = fs.readFileSync(statePath, 'utf-8');
  return JSON.parse(raw) as CmmvState;
}

/**
 * 写入 CMM 状态文件
 */
export function writeState(state: CmmvState, basePath: string = '.'): void {
  const statePath = path.join(basePath, STATE_FILE);
  state.last_updated = new Date().toISOString();
  fs.writeFileSync(statePath, JSON.stringify(state, null, 2), 'utf-8');
}

/**
 * 创建初始状态文件
 */
export function createInitialState(projectName: string, basePath: string = '.'): CmmvState {
  const state: CmmvState = {
    project: projectName,
    phase: 'Phase1',
    subphase: '1.1-requirement-analysis',
    current_milestone: 'N/A',
    review_status: 'pending',
    version: '1.0.0',
    completed_docs: [],
    completed_milestones: [],
    git_commits: [],
    started_at: new Date().toISOString(),
    last_updated: new Date().toISOString(),
  };
  writeState(state, basePath);
  return state;
}

/**
 * 推进到下一个阶段
 */
export function advancePhase(
  state: CmmvState,
  targetPhase: CmmvState['phase'],
  subphase: string,
  basePath: string = '.'
): CmmvState {
  state.phase = targetPhase;
  state.subphase = subphase;
  writeState(state, basePath);
  return state;
}

/**
 * 记录已完成的文档
 */
export function markDocComplete(
  state: CmmvState,
  docPath: string,
  basePath: string = '.'
): CmmvState {
  if (!state.completed_docs.includes(docPath)) {
    state.completed_docs.push(docPath);
  }
  writeState(state, basePath);
  return state;
}

/**
 * 记录已完成的里程碑
 */
export function markMilestoneComplete(
  state: CmmvState,
  milestone: string,
  basePath: string = '.'
): CmmvState {
  if (!state.completed_milestones.includes(milestone)) {
    state.completed_milestones.push(milestone);
  }
  state.current_milestone = milestone;
  writeState(state, basePath);
  return state;
}

// ─── 评审流程控制 ───────────────────────────────────────

const REVIEW_GATES_FILE = '.review-gates.json';

/**
 * 读取评审门状态
 */
export function readReviewGates(basePath: string = '.'): ReviewGate[] {
  const gatesPath = path.join(basePath, REVIEW_GATES_FILE);
  if (!fs.existsSync(gatesPath)) return [];
  const raw = fs.readFileSync(gatesPath, 'utf-8');
  return JSON.parse(raw) as ReviewGate[];
}

/**
 * 写入评审门状态
 */
export function writeReviewGates(gates: ReviewGate[], basePath: string = '.'): void {
  const gatesPath = path.join(basePath, REVIEW_GATES_FILE);
  fs.writeFileSync(gatesPath, JSON.stringify(gates, null, 2), 'utf-8');
}

/**
 * 创建评审门
 */
export function submitForReview(milestone: string, basePath: string = '.'): ReviewGate {
  const gates = readReviewGates(basePath);
  const existing = gates.find((g) => g.milestone === milestone);

  if (existing) {
    existing.status = 'submitted';
    existing.attempt += 1;
    existing.submittedAt = new Date().toISOString();
    existing.comments = [];
    writeReviewGates(gates, basePath);
    return existing;
  }

  const gate: ReviewGate = {
    milestone,
    status: 'submitted',
    submittedAt: new Date().toISOString(),
    comments: [],
    attempt: 1,
  };

  gates.push(gate);
  writeReviewGates(gates, basePath);
  return gate;
}

/**
 * 处理评审结果
 */
export function resolveReview(
  milestone: string,
  resolution: 'passed' | 'failed',
  comments: string[] = [],
  reviewer?: string,
  basePath: string = '.'
): ReviewGate {
  const gates = readReviewGates(basePath);
  const gate = gates.find((g) => g.milestone === milestone);

  if (!gate) {
    throw new Error(`评审门 "${milestone}" 不存在`);
  }

  gate.status = resolution;
  gate.resolvedAt = new Date().toISOString();
  gate.comments = comments;
  if (reviewer) gate.reviewer = reviewer;

  writeReviewGates(gates, basePath);
  return gate;
}

/**
 * 检查是否允许进入下一个里程碑
 */
export function canProceedToNextMilestone(
  currentMilestone: string,
  basePath: string = '.'
): boolean {
  const gates = readReviewGates(basePath);
  const gate = gates.find((g) => g.milestone === currentMilestone);
  if (!gate) return false;
  return gate.status === 'passed';
}

// ─── Git 辅助函数 ───────────────────────────────────────

/** 标准提交消息模板 */
export const COMMIT_TEMPLATES = {
  /** 文档变更 */
  docs: (fileName: string, version: string) =>
    `docs: 更新 ${fileName} v${version}`,

  /** 里程碑完成 */
  milestone: (milestone: string, name: string, usStart: number, usEnd: number, utPassed: number, utTotal: number, stPassed: number, stTotal: number) =>
    `feat(${milestone}): 完成 ${name}\n\n完成 User Stories: US-${milestone}-${String(usStart).padStart(2, '0')} ~ US-${milestone}-${String(usEnd).padStart(2, '0')}\n通过 UT: ${utPassed}/${utTotal}, ST: ${stPassed}/${stTotal}`,

  /** 发布标签 */
  release: (version: string) => `Release v${version}`,
};

// ─── 测试报告生成 ───────────────────────────────────────

interface TestReport {
  milestone: string;
  date: string;
  utTotal: number;
  utPassed: number;
  utFailed: number;
  stTotal: number;
  stPassed: number;
  stFailed: number;
  coverage?: number;
  knownIssues: string[];
}

/**
 * 生成里程碑测试报告 Markdown
 */
export function generateTestReport(report: TestReport): string {
  const utRate = report.utTotal > 0
    ? ((report.utPassed / report.utTotal) * 100).toFixed(1)
    : '0.0';
  const stRate = report.stTotal > 0
    ? ((report.stPassed / report.stTotal) * 100).toFixed(1)
    : '0.0';

  return [
    `# ${report.milestone} 测试报告`,
    '',
    `- **日期**: ${report.date}`,
    `- **UT 总数**: ${report.utTotal}, 通过: ${report.utPassed}, 失败: ${report.utFailed} (通过率: ${utRate}%)`,
    `- **ST 总数**: ${report.stTotal}, 通过: ${report.stPassed}, 失败: ${report.stFailed} (通过率: ${stRate}%)`,
    report.coverage != null ? `- **覆盖率**: ${report.coverage}%` : '',
    `- **已知问题**: ${report.knownIssues.length > 0 ? report.knownIssues.join(', ') : '无'}`,
    '',
  ].filter(Boolean).join('\n');
}

// ─── 需求追踪矩阵构建 ───────────────────────────────────

interface TraceItem {
  frId: string;
  description: string;
  userStories: string[];
  stCases: string[];
  status: 'pending' | 'in_progress' | 'completed';
}

/**
 * 生成追踪矩阵 Markdown 表格
 */
export function generateTraceabilityMatrix(items: TraceItem[]): string {
  const header = '| FR ID | 需求描述 | 涉及 US | 涉及 ST | 状态 |';
  const separator = '|-------|---------|---------|---------|------|';
  const rows = items.map((item) => {
    const us = item.userStories.join(', ') || '-';
    const st = item.stCases.join(', ') || '-';
    return `| ${item.frId} | ${item.description} | ${us} | ${st} | ${item.status} |`;
  });

  return [header, separator, ...rows].join('\n');
}

// ─── 验证函数 ───────────────────────────────────────────

/**
 * 验证目录结构完整性
 */
export function validateProjectStructure(basePath: string = '.'): {
  valid: boolean;
  missing: string[];
  existing: string[];
} {
  const requiredDirs = [
    'docs/requirment',
    'docs/design',
    'docs/spec',
    'docs/reports',
    'test/st',
    'test/ut',
    'src',
    '.opencode/prompts',
  ];

  const existing: string[] = [];
  const missing: string[] = [];

  for (const dir of requiredDirs) {
    const fullPath = path.join(basePath, dir);
    if (fs.existsSync(fullPath) && fs.statSync(fullPath).isDirectory()) {
      existing.push(dir);
    } else {
      missing.push(dir);
    }
  }

  return {
    valid: missing.length === 0,
    missing,
    existing,
  };
}

/**
 * 获取当前项目状态摘要
 */
export function getProjectStatus(basePath: string = '.'): {
  state: CmmvState | null;
  structure: ReturnType<typeof validateProjectStructure>;
  reviewGates: ReviewGate[];
} {
  return {
    state: readState(basePath),
    structure: validateProjectStructure(basePath),
    reviewGates: readReviewGates(basePath),
  };
}

// ─── 模块导出汇总 ───────────────────────────────────────

export default {
  // 版本管理
  parseVersion,
  formatVersion,
  bumpVersion,
  extractVersionFromContent,
  bumpDocumentVersion,
  inferBumpType,
  // 状态管理
  readState,
  writeState,
  createInitialState,
  advancePhase,
  markDocComplete,
  markMilestoneComplete,
  // 评审控制
  readReviewGates,
  writeReviewGates,
  submitForReview,
  resolveReview,
  canProceedToNextMilestone,
  // Git
  COMMIT_TEMPLATES,
  // 报告
  generateTestReport,
  generateTraceabilityMatrix,
  // 验证
  validateProjectStructure,
  getProjectStatus,
};
