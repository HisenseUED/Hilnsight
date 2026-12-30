# hilnsight · CHANGELOG

## v1.0.0 · 2026-12-29
### 新增
- 首次发布到 HisenseUED：海外投放助手前端界面原型 skill，含需求规格化、四层信息模型、Element Plus ← Pangea 主题映射、ECharts 主题、组件体系、质量门禁和 Vue 脚手架。
### 调整
- 对外发布前数据脱敏：管理后台用户列表里的姓名、账号、邮箱改为虚构数据。
- 不再引用其它 skill 和工作区内部文件：交互理念的出处改为《智能体产品交互设计指南 V1.4》，设计 token 的出处改为本 skill 自身文档。
- skill 目录名与 `SKILL.md` 的 `name` 统一为小写 `hilnsight`（原 `hilnsight-prototype`），符合 Kiro 对 skill 名称的要求，可在 `/` 菜单中选用；内部路径引用同步更新。
