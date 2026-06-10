[README.md](https://github.com/user-attachments/files/28797581/README.md)
# Logic Code - AI代码逻辑化工具 v2.0

![Logic Code](https://img.shields.io/badge/Python-3.11+-blue.svg)
![Logic Code](https://img.shields.io/badge/Node.js-18+-green.svg)
![Logic Code](https://img.shields.io/badge/License-MIT-yellow.svg)

## 项目简介

Logic Code是一个基于大语言模型的代码逻辑化工具，可以将代码转换为易于理解的逻辑化文本，支持代码与逻辑的双向同步。帮助开发者更好地理解、维护和重构代码。

## 核心功能

### 1. 大模型记忆模块

系统会自动记录和存储项目的上下文信息，包括：

- **对话历史**：记录用户与大模型的每次交互
- **项目摘要**：自动生成的项目概述
- **关键洞察**：代码分析过程中发现的重要信息
- **文件关系**：源文件与逻辑文件的映射关系

存储位置：`.logic_code/memory.json`, `.logic_code/context.json`, `.logic_code/conversations.json`

### 2. 完整性检查与自动修复

每次启动项目时，系统会自动检查`.logic_code`文件夹的完整性：

- 检查必需文件是否存在
- 验证文件内容是否完整
- 自动修复缺失或损坏的文件
- 支持手动检查和修复（`/api/project/integrity`, `/api/project/repair`）

### 3. SKILL系统

支持动态加载自定义技能，扩展工具能力：

**内置技能：**
- `code_analyzer`：代码复杂度分析
- `dependency_checker`：依赖检查
- `documentation_generator`：文档生成
- `code_to_logic`：代码转逻辑

**加载位置：** `.logic_code/skills/`

### 4. MCP (Model Context Protocol) 支持

提供标准化的工具调用接口：

**内置工具：**
- `read_file`：安全读取文件
- `search_code`：项目内代码搜索
- `list_files`：文件列表查询

**安全机制：** 所有工具仅允许操作项目目录内文件

### 5. 多语言支持

支持多种语言的逻辑化转写：
- 🇨🇳 中文 (zh) - 默认
- 🇺🇸 英文 (en)
- 🇯🇵 日文 (ja)
- 🇰🇷 韩文 (ko)

### 6. 多界面模式

- **IDE模式**：完整的代码编辑器界面
- **TUI模式**：终端用户界面
- **CLI模式**：命令行工具

## 技术架构

### 后端 (Python + FastAPI)

```
backend/
├── app/
│   └── main.py          # API主应用
├── config/
│   ├── settings.py      # 配置管理
│   └── models.json      # 模型配置
├── middleware/
│   ├── security.py      # 安全中间件
│   ├── rate_limiter.py  # 限流中间件
│   └── input_validator.py # 输入验证
├── utils/
│   ├── file_utils.py    # 文件处理工具
│   ├── model_manager.py # 模型管理
│   ├── memory_module.py # 记忆模块
│   ├── skill_loader.py  # 技能加载器
│   └── mcp_manager.py   # MCP管理器
├── tests/               # 测试文件
└── requirements.txt     # 依赖列表
```

### 前端 (React + TypeScript + Vite)

```
frontend/
├── src/
│   ├── components/      # UI组件
│   │   ├── ChatPanel.tsx
│   │   ├── LogViewer.tsx
│   │   ├── Terminal.tsx
│   │   └── VirtualFileTree.tsx
│   ├── pages/
│   │   ├── HomePage.tsx    # 首页
│   │   ├── IDEPage.tsx     # IDE模式
│   │   ├── TUIPage.tsx     # TUI模式
│   │   └── SettingsPage.tsx # 设置页面
│   ├── services/         # API服务
│   ├── store/            # 状态管理
│   ├── hooks/            # 自定义Hooks
│   └── utils/            # 工具函数
└── package.json
```

### 桌面应用 (Electron)

```
electron/
├── main.js              # 主进程
└── preload.js           # 预加载脚本
```

## 快速开始

### 环境要求

- Python 3.11+
- Node.js 18+
- npm 或 yarn

### 一键启动（推荐）

```bash
# Windows
start.bat

# 或直接运行
python start.py
```

启动脚本会自动完成：
1. 环境检查
2. 依赖安装
3. 端口清理
4. 启动后端和前端服务

### 手动安装和运行

**1. 安装后端依赖**

```bash
cd backend
pip install -r requirements.txt
```

**2. 安装前端依赖**

```bash
cd frontend
npm install
```

**3. 启动后端服务**

```bash
cd backend
python -m uvicorn app.main:app --reload --port 8000
```

**4. 启动前端应用**

```bash
cd frontend
npm run dev
```

**5. 访问应用**

打开浏览器访问：`http://localhost:5173`

### CLI工具

```bash
# 显示帮助
python cli.py --help

# 分析代码文件
python cli.py analyze app.py

# 生成逻辑化文本
python cli.py logicize main.py

# 进入交互模式
python cli.py run

# 启动TUI模式
python cli.py tui
```

### 桌面应用 (Electron)

如需打包为桌面应用：

```bash
npm install electron electron-builder concurrently
npm run build
```

## API接口

### 健康检查

- `GET /api/health` - 检查服务状态

### 项目管理

- `POST /api/project/select` - 选择项目
- `GET /api/project/integrity` - 检查完整性
- `POST /api/project/repair` - 修复项目
- `GET /api/project/files` - 获取文件列表
- `POST /api/project/generate-all` - 批量生成逻辑化文本

### 文件操作

- `GET /api/file/content` - 读取文件
- `POST /api/file/save` - 保存文件

### 逻辑化

- `GET /api/logic/content` - 获取逻辑文本
- `POST /api/logic/save` - 保存逻辑文本

### 记忆模块

- `GET /api/memory/context` - 获取记忆上下文
- `POST /api/memory/insight` - 添加洞察
- `POST /api/memory/clear` - 清除记忆

### 技能和工具

- `GET /api/skills/list` - 列出技能
- `POST /api/skills/execute` - 执行技能
- `GET /api/mcp/tools` - 列出MCP工具
- `POST /api/mcp/execute` - 执行MCP工具

### 模型管理

- `POST /api/model/add` - 添加模型配置
- `GET /api/model/list` - 列出模型
- `POST /api/chat` - 与模型对话

## 安全特性

1. **路径验证**：防止路径遍历攻击
2. **文件大小限制**：防止处理过大文件（默认10MB）
3. **白名单机制**：仅允许操作项目目录
4. **操作日志**：记录所有操作便于审计
5. **输入验证**：严格验证用户输入
6. **限流保护**：防止API滥用

## 项目结构

```
Logic-code/                    # 项目根目录
├── .logic_code/               # 逻辑代码目录
│   ├── memory.json           # 记忆数据
│   ├── context.json          # 项目上下文
│   ├── conversations.json    # 对话历史
│   ├── skills/               # 技能目录
│   │   ├── code_analyzer/
│   │   ├── dependency_checker/
│   │   ├── documentation_generator/
│   │   └── code_to_logic/
│   └── mcp/                  # MCP配置
│       └── config.json
├── backend/                   # 后端代码
├── frontend/                  # 前端代码
├── electron/                  # Electron配置
├── docs/                      # 文档
├── logs/                      # 日志文件
├── release/                   # 发布包
├── cli.py                     # CLI入口
├── start.py                   # 启动脚本
├── start.bat                  # Windows启动脚本
└── README.md                  # 项目说明
```

## 配置文件

### 模型配置

文件位置：`backend/config/models.json`

```json
{
  "default": {
    "api_key": "your-api-key",
    "base_url": "https://api.openai.com/v1",
    "model_name": "gpt-4o-mini",
    "max_tokens": 4096,
    "temperature": 0.7,
    "timeout": 60
  }
}
```

### 环境变量

复制 `.env.example` 为 `.env`：

```bash
cp backend/.env.example backend/.env
```

```env
API_KEY=your-api-key
MODEL_NAME=gpt-4o-mini
MAX_TOKENS=4096
TEMPERATURE=0.7
```

## 测试

### 后端测试

```bash
cd backend
python -m pytest tests/ -v
```

### 前端测试

```bash
cd frontend
npm test
```

### 代码覆盖率

```bash
# 前端覆盖率
cd frontend
npm run test:coverage
```

## 开发指南

### 创建自定义技能

在 `.logic_code/skills/` 目录下创建新文件夹，包含以下文件：

```
custom_skill/
├── __init__.py    # 技能实现
└── skill.json     # 技能配置
```

`skill.json` 示例：

```json
{
  "name": "custom_skill",
  "description": "自定义技能描述",
  "version": "1.0.0",
  "author": "Your Name",
  "entry_point": "custom_skill"
}
```

## 常见问题

### Q: 如何添加新的模型配置？

编辑 `backend/config/models.json` 文件，添加新的模型配置。

### Q: 如何创建自定义技能？

在 `.logic_code/skills/` 目录下创建新文件夹，添加 `skill.json` 和 `__init__.py` 文件。

### Q: 记忆数据存储在哪里？

所有记忆数据存储在项目的 `.logic_code/` 目录下，采用JSON格式。

### Q: 如何清除所有记忆？

调用 `/api/memory/clear` 接口或删除 `.logic_code/` 目录下的记忆文件。

### Q: 服务启动失败怎么办？

检查端口 8000 和 5173 是否被占用，或查看 `logs/` 目录下的日志文件。

## 更新日志

### v2.0.0 (2024-xx-xx)
- ✨ 新增大模型记忆模块
- ✨ 新增SKILL系统
- ✨ 新增MCP支持
- ✨ 新增完整性检查和自动修复
- ✨ 新增CLI工具
- 🔒 增强安全机制
- 🐛 修复多个bug

### v1.0.0
- 初始版本
- 基础代码逻辑化功能
- IDE和TUI界面

## License

MIT License

## 联系方式

如有问题或建议，请提交Issue或Pull Request。
