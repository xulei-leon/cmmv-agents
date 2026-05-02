#!/usr/bin/env bash
# ============================================================
# CMMV Agent - 项目初始化脚本
# 将 CMMV Agent 配置部署到目标项目或全局注册
# ============================================================

set -euo pipefail

# ─── 颜色 ───────────────────────────────────────────
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# ─── 获取脚本所在目录 (模板根目录) ─────────────────
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# ─── 函数 ───────────────────────────────────────────
print_banner() {
  echo -e "${BLUE}"
  echo "╔══════════════════════════════════════════════════╗"
  echo "║     CMM V-Model & Agile Hybrid Agent            ║"
  echo "║     项目初始化工具 v1.0                           ║"
  echo "╚══════════════════════════════════════════════════╝"
  echo -e "${NC}"
}

print_usage() {
  echo "用法:"
  echo "  $0 init [项目目录]       初始化新项目 (将模板复制到目标目录)"
  echo "  $0 global                全局注册 Agent (创建符号链接)"
  echo "  $0 status                检查当前 CMMV Agent 状态"
  echo ""
  echo "示例:"
  echo "  $0 init /path/to/my-proj   # 为 my-proj 初始化 CMMV 流程"
  echo "  $0 init .                  # 在当前目录初始化"
  echo "  $0 global                  # 全局注册，所有项目可用"
}

# ─── 初始化项目 ────────────────────────────────────
cmd_init() {
  local target="${1:-.}"
  target="$(realpath "$target")"

  # 检查目标目录是否存在
  if [ ! -d "$target" ]; then
    echo -e "${YELLOW}目录不存在，正在创建: $target${NC}"
    mkdir -p "$target"
  fi

  echo -e "${BLUE}→ 初始化 CMMV 项目: $target${NC}"

  # 创建目录结构
  local dirs=(
    "$target/.opencode/prompts"
    "$target/.opencode/agents"
    "$target/docs/01-Concept"
    "$target/docs/02-Requirement/User-Story"
    "$target/docs/03-Design"
    "$target/docs/04-Develop"
    "$target/docs/05-Test"
    "$target/test/st"
    "$target/test/ut"
    "$target/test/results"
    "$target/src"
  )
  for dir in "${dirs[@]}"; do
    mkdir -p "$dir"
    echo "  ✓ 创建: ${dir#$target/}"
  done

  # 复制核心 Agent prompt
  cp "$SCRIPT_DIR/.opencode/prompts/cmmv-agent.md" "$target/.opencode/prompts/"
  echo "  ✓ 复制: .opencode/prompts/cmmv-agent.md"

  # 复制 Agent 定义 (markdown)
  cp "$SCRIPT_DIR/.opencode/agents/cmmv-dev.md" "$target/.opencode/agents/"
  echo "  ✓ 复制: .opencode/agents/cmmv-dev.md"

  # 复制 opencode.json (如果目标不存在)
  if [ ! -f "$target/opencode.json" ]; then
    cp "$SCRIPT_DIR/opencode.json" "$target/"
    echo "  ✓ 复制: opencode.json"
  else
    echo -e "  ${YELLOW}⚠ opencode.json 已存在，跳过 (请手动合并 agent 配置)${NC}"
  fi

  # 复制 state.json 模板
  if [ ! -f "$target/state.json" ]; then
    cp "$SCRIPT_DIR/state.json" "$target/"
    echo "  ✓ 复制: state.json (模板)"
  fi

  # 复制 docs 生命周期模板
  if [ ! -f "$target/docs/01-Concept/Charter.md" ]; then
    cp "$SCRIPT_DIR/docs/01-Concept/Charter.md" "$target/docs/01-Concept/"
  fi
  if [ ! -f "$target/docs/01-Concept/Market_Research.md" ]; then
    cp "$SCRIPT_DIR/docs/01-Concept/Market_Research.md" "$target/docs/01-Concept/"
  fi
  if [ ! -f "$target/docs/02-Requirement/SRS.md" ]; then
    cp "$SCRIPT_DIR/docs/02-Requirement/SRS.md" "$target/docs/02-Requirement/"
  fi
  if [ ! -f "$target/docs/02-Requirement/user-stories.md" ]; then
    cp "$SCRIPT_DIR/docs/02-Requirement/user-stories.md" "$target/docs/02-Requirement/"
  fi
  if [ ! -f "$target/docs/03-Design/SAD.md" ]; then
    cp "$SCRIPT_DIR/docs/03-Design/SAD.md" "$target/docs/03-Design/"
  fi
  if [ ! -f "$target/docs/03-Design/RTM.md" ]; then
    cp "$SCRIPT_DIR/docs/03-Design/RTM.md" "$target/docs/03-Design/"
  fi
  if [ ! -f "$target/docs/05-Test/test-strategy.md" ]; then
    cp "$SCRIPT_DIR/docs/05-Test/test-strategy.md" "$target/docs/05-Test/"
  fi
  if [ ! -f "$target/docs/05-Test/test-design.md" ]; then
    cp "$SCRIPT_DIR/docs/05-Test/test-design.md" "$target/docs/05-Test/"
  fi
  echo "  ✓ 复制: docs/ 生命周期文档模板"
  echo "  ✓ 创建: test/results/"

  # 复制 workflow-tools.ts (可选)
  if [ ! -f "$target/workflow-tools.ts" ]; then
    cp "$SCRIPT_DIR/workflow-tools.ts" "$target/"
    echo "  ✓ 复制: workflow-tools.ts"
  fi

  echo ""
  echo -e "${GREEN}════════════════════════════════════════════════════${NC}"
  echo -e "${GREEN}  初始化完成!${NC}"
  echo ""
  echo "  使用方式:"
  echo "    cd $target"
  echo "    opencode                    # 启动 OpenCode"
  echo "    然后输入:"
  echo "      @cmmv-dev 启动新项目: 开发一个 xxx 系统"
  echo ""
  echo "  或者指定默认 Agent:"
  echo "    opencode run --agent cmmv-dev \"启动新项目: 开发一个 xxx 系统\""
  echo -e "${GREEN}════════════════════════════════════════════════════${NC}"
}

# ─── 全局注册 ──────────────────────────────────────
cmd_global() {
  local GLOBAL_AGENTS_DIR="${HOME}/.config/opencode/agents"
  local SOURCE_AGENT="$SCRIPT_DIR/.opencode/agents/cmmv-dev.md"
  local TARGET_AGENT="$GLOBAL_AGENTS_DIR/cmmv-dev.md"

  echo -e "${BLUE}→ 全局注册 CMMV Agent${NC}"

  # 创建全局 agents 目录
  mkdir -p "$GLOBAL_AGENTS_DIR"
  echo "  ✓ 目录: $GLOBAL_AGENTS_DIR"

  # 检查源文件是否存在
  if [ ! -f "$SOURCE_AGENT" ]; then
    echo -e "${RED}✗ 错误: 找不到 $SOURCE_AGENT${NC}"
    exit 1
  fi

  # 创建符号链接
  if [ -L "$TARGET_AGENT" ] || [ -f "$TARGET_AGENT" ]; then
    echo -e "  ${YELLOW}⚠ $TARGET_AGENT 已存在，正在覆盖...${NC}"
    rm -f "$TARGET_AGENT"
  fi

  ln -s "$SOURCE_AGENT" "$TARGET_AGENT"
  echo "  ✓ 符号链接: $TARGET_AGENT → $SOURCE_AGENT"

  echo ""
  echo -e "${GREEN}════════════════════════════════════════════════════${NC}"
  echo -e "${GREEN}  全局注册成功!${NC}"
  echo ""
  echo "  现在任何项目目录中都可以使用:"
  echo "    opencode"
  echo "    然后 @cmmv-dev 启动新项目: 开发一个 xxx 系统"
  echo -e "${GREEN}════════════════════════════════════════════════════${NC}"

  # 同时提示可以复制 prompt 模板
  echo ""
  echo -e "${YELLOW}  提示: 全局 agent 只注册了 agent 定义。${NC}"
  echo -e "${YELLOW}        完整的模板 (SRS/SAD/ST/Spec) 可通过以下命令复制:${NC}"
  echo    "        $0 init /你的项目路径"
}

# ─── 状态检查 ──────────────────────────────────────
cmd_status() {
  echo -e "${BLUE}→ CMMV Agent 状态检查${NC}"
  echo ""

  # 检查模板目录
  echo "模板目录: $SCRIPT_DIR"
  echo ""

  local files=(
    "opencode.json"
    ".opencode/prompts/cmmv-agent.md"
    ".opencode/agents/cmmv-dev.md"
    ".opencode/prompts/srs-template.md"
    ".opencode/prompts/sad-template.md"
    ".opencode/prompts/st-template.md"
    ".opencode/prompts/spec-template.md"
    "docs/01-Concept/Charter.md"
    "docs/01-Concept/Market_Research.md"
    "docs/02-Requirement/SRS.md"
    "docs/02-Requirement/user-stories.md"
    "docs/02-Requirement/User-Story/M0-architecture.md"
    "docs/03-Design/SAD.md"
    "docs/03-Design/RTM.md"
    "docs/05-Test/test-strategy.md"
    "docs/05-Test/test-design.md"
    "state.json"
    "workflow-tools.ts"
  )

  for f in "${files[@]}"; do
    if [ -f "$SCRIPT_DIR/$f" ]; then
      echo -e "  ${GREEN}✓${NC} $f"
    else
      echo -e "  ${RED}✗${NC} $f (缺失)"
    fi
  done

  echo ""

  # 检查全局注册
  local GLOBAL_AGENT="${HOME}/.config/opencode/agents/cmmv-dev.md"
  if [ -L "$GLOBAL_AGENT" ] || [ -f "$GLOBAL_AGENT" ]; then
    echo -e "${GREEN}全局 Agent 已注册${NC}"
    if [ -L "$GLOBAL_AGENT" ]; then
      echo "  链接: $GLOBAL_AGENT → $(readlink "$GLOBAL_AGENT")"
    fi
  else
    echo -e "${YELLOW}全局 Agent 未注册 (运行 '$0 global' 注册)${NC}"
  fi

  # 检查 opencode 是否可用
  if command -v opencode &>/dev/null; then
    echo -e "${GREEN}OpenCode CLI 已安装${NC}"
    opencode --version 2>/dev/null || true
  else
    echo -e "${YELLOW}OpenCode CLI 未安装${NC}"
    echo "  安装: curl -fsSL https://opencode.ai/install | bash"
  fi
}

# ─── 主入口 ─────────────────────────────────────────
main() {
  print_banner

  case "${1:-}" in
    init)
      cmd_init "${2:-.}"
      ;;
    global)
      cmd_global
      ;;
    status)
      cmd_status
      ;;
    *)
      print_usage
      exit 1
      ;;
  esac
}

main "$@"
