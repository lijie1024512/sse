# 📊 SSE Timeline Viewer

一个功能强大的浏览器扩展，用于可视化和分析 Server-Sent Events (SSE) 数据流。

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![React](https://img.shields.io/badge/React-18-61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-5.2-3178c6)

## ✨ 特性

- 🎯 **新标签页全屏展示** - 点击即可在新标签页打开完整的时间轴视图
- 📋 **粘贴即用** - 直接粘贴 SSE 事件字符串，自动解析并可视化
- 🎨 **美观的 Timeline** - 渐变色彩、流畅动画、响应式设计
- 🔍 **事件详情** - 点击任意事件查看完整的 JSON 数据
- 🌐 **全局浮动面板** - 在任何网页上都可使用
- 💾 **数据管理** - 支持复制、下载原始 SSE 数据
- 📁 **多种输入方式** - 粘贴文本、上传文件、实时连接 SSE 服务器
- 🎭 **多事件类型** - 智能识别不同事件类型并用颜色区分

## 🚀 快速开始

### 安装

```bash
# 1. 克隆项目
git clone https://github.com/your-username/sse-timeline-extension.git

# 2. 安装依赖
npm install

# 3. 构建项目
npm run build
```

### 加载到浏览器

1. 打开 Chrome/Edge，进入扩展管理页面：
   - Chrome: `chrome://extensions/`
   - Edge: `edge://extensions/`
2. 开启 **"开发者模式"**
3. 点击 **"加载已解压的扩展程序"**
4. 选择项目根目录
5. ✅ 完成！

## 📖 使用方法

### 方式一：浮动面板（推荐）

1. 打开任意网页
2. 点击右下角的 **"📊 SSE Timeline"** 按钮
3. 粘贴 SSE 数据到文本框
4. 点击 **"解析并展示"**
5. 🎉 自动在新标签页打开完整视图！

### 方式二：弹出窗口

1. 点击浏览器工具栏的扩展图标
2. 使用弹出窗口的功能

### 方式三：直接访问 Viewer

- 访问：`chrome-extension://[扩展ID]/viewer.html`

## 📝 SSE 数据格式

```
data: {"event": "on_chain_start", "data": {"name": "节点名称", "metadata": {...}}}
data: {"event": "on_chain_end", "data": {"output": "结果", "metadata": {...}}}
```

## 🎨 支持的事件类型

| 事件类型 | 颜色 | 说明 |
|---------|------|------|
| `on_chain_start` | 🟢 绿色 | 链开始 |
| `on_chain_end` | 🔵 蓝色 | 链结束 |
| `on_chain_error` | 🔴 红色 | 链错误 |
| `start` | 🟣 紫色 | 开始事件 |
| 其他 | ⚪ 灰色 | 自定义事件 |

## 🛠️ Viewer 页面功能

- **📋 复制原始数据** - 一键复制到剪贴板
- **💾 下载原始数据** - 导出为 .txt 文件
- **🗑️ 清空事件** - 清除所有显示的事件
- **🔍 查看详情** - 点击事件查看完整 JSON
- **🎨 美观界面** - 渐变色彩、现代设计

## 📁 项目结构

```
sse-timeline-extension/
├── src/
│   ├── components/         # React 组件
│   │   ├── Timeline.tsx    # 时间轴组件
│   │   └── EventDetail.tsx # 事件详情组件
│   ├── App.tsx            # Popup 主应用
│   ├── content.tsx        # 内容脚本（浮动面板）
│   ├── viewer.tsx         # Viewer 页面
│   ├── background.ts      # 后台服务
│   ├── sseParser.ts       # SSE 解析器
│   ├── types.ts           # TypeScript 类型定义
│   └── *.css              # 样式文件
├── dist/                  # 构建输出
├── manifest.json          # 扩展配置
├── popup.html            # Popup HTML
├── viewer.html           # Viewer HTML
└── webpack.config.js     # Webpack 配置
```

## 🧪 测试数据

项目包含 `test-example.txt` 测试文件，可直接使用。

## 🔧 开发

```bash
# 开发模式（自动监听文件变化）
npm run dev

# 生产构建
npm run build
```

## 🌟 核心技术

- **React 18** - UI 框架
- **TypeScript** - 类型安全
- **Webpack 5** - 模块打包
- **Chrome Extension Manifest V3** - 扩展标准
- **CSS3** - 现代样式

## 📦 依赖

```json
{
  "react": "^18.2.0",
  "react-dom": "^18.2.0",
  "typescript": "^5.2.0",
  "webpack": "^5.89.0"
}
```

## 🎯 使用场景

- ✅ 调试 SSE 数据流
- ✅ 可视化 LangChain/LangGraph 执行流程
- ✅ 分析工作流执行轨迹
- ✅ 监控实时事件流
- ✅ 数据流程分析

## 🔐 权限说明

- `storage` - 保存 SSE 数据
- `activeTab` - 访问当前标签页
- `tabs` - 创建新标签页
- `<all_urls>` - 在所有页面注入浮动面板

## 📸 截图

### Viewer 页面
- 全屏时间轴展示
- 渐变紫色主题
- 事件统计信息

### 浮动面板
- 页面右下角入口
- 可拖动、最小化
- 不影响网页浏览

### 事件详情
- 完整 JSON 展示
- 格式化显示
- 模态窗口

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

MIT License

## 👨‍💻 作者

Your Name

## 🔗 相关链接

- [Chrome Extensions 文档](https://developer.chrome.com/docs/extensions/)
- [React 文档](https://react.dev/)
- [TypeScript 文档](https://www.typescriptlang.org/)

---

**如果觉得有用，请给个 ⭐ Star！**
