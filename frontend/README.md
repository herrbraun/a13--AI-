# 职业规划智能体前端

基于 `fuchuang.md` 从零搭建的 Vue 3 + Vite + TypeScript 前端工程，默认使用 mock 服务完成核心业务流演示。

## 已实现内容

- 认证页：注册、登录、退出
- 工作台布局：顶部状态栏、侧边导航、响应式抽屉导航
- 核心页面：
  - `/dashboard`
  - `/resume/upload`
  - `/profile`
  - `/jobs`
  - `/jobs/:jobId/roadmap`
  - `/match`
  - `/report`
  - `/agent`
- 服务层切换：
  - `src/services/mock` 提供本地 mock 数据与任务流转
  - `src/services/http` 预留真实接口对接
  - `VITE_API_MODE=mock|real` 控制使用哪一套实现
- 状态管理：`auth`、`resumeTask`、`profile`、`jobs`、`match`、`report`、`agent`
- 图表与可视化：
  - 人岗匹配雷达图
  - 能力差距柱状图
  - 岗位路径时间线

## 本地启动

先安装 Node.js LTS，再在 `frontend` 目录执行：

```bash
npm install
npm run dev -- --host 127.0.0.1
```

默认使用 mock 数据。若后续切换真实接口：

1. 复制 `.env.example` 为 `.env`
2. 设置 `VITE_API_MODE=real`
3. 配置 `VITE_API_BASE_URL`

## 测试

已补充 `vitest` 测试骨架，覆盖：

- 适配器深拷贝行为
- 认证 store 的 token 持久化
- 简历任务状态轮询切换
- 报告草稿的脏状态与持久化

运行方式：

```bash
npm run test
```

## 目录结构

```text
src/
  components/
  layouts/
  modules/
  router/
  services/
  stores/
  styles/
  types/
tests/
```
