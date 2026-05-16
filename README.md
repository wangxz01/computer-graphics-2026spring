# 计算机图形学 2026 春

本仓库收录计算机图形学课程（2026 年春季学期）的作业代码与成果。

## 目录结构

```
.
├── homework1/      # 作业一：二维几何变换计算题
└── rubiks-cube/    # 作业二：基于 Three.js + Vue 3 的三维魔方程序题
```

## 作业一：二维几何变换 ([homework1/](homework1/))

**类型**：计算题（使用 SymPy 进行符号化求解）

题目涉及二维齐次坐标下的复合几何变换，包括：

1. **反射变换**：求点关于直线 AB 的反射坐标
2. **旋转 + 反射复合变换**：先绕指定点旋转 45°，再关于直线 x = 2 反射
3. **风筝形状的复合变换**：平移 + 旋转 + 缩放的组合

实现思路是先用 SymPy 构造平移矩阵 `T`、旋转矩阵 `R`、缩放矩阵 `S` 的辅助函数，再将各题目分解为基本变换矩阵的乘积，最终得到精确的符号解。

### 文件说明

- [homework1/te.ipynb](homework1/te.ipynb)：Jupyter Notebook 源代码与求解输出
- [homework1/te2.html](homework1/te2.html)：Notebook 导出的 HTML 版本

### 运行方式

```bash
cd homework1
jupyter notebook te.ipynb
```

需要安装 `sympy`：

```bash
pip install sympy jupyter
```

---

## 作业二：三维魔方 ([rubiks-cube/](rubiks-cube/))

**类型**：程序题（交互式三维图形程序）

基于 **Three.js** 渲染、**Vue 3 + Vite** 构建的三维魔方应用，演示了计算机图形学中常见的三维场景搭建、变换组合、相机控制与用户交互。

### 技术栈

- **Three.js** `^0.184.0`：WebGL 三维渲染
- **Vue 3** `^3.5.32`：组件化前端框架
- **Vite** `^8.0.4`：构建工具

### 项目结构

```
rubiks-cube/
├── index.html
├── package.json
├── vite.config.js
├── public/                 # 静态资源
└── src/
    ├── main.js             # Vue 入口
    ├── App.vue             # 根组件
    ├── assets/
    ├── components/         # 魔方组件
    └── composables/        # 组合式逻辑
```

### 运行方式

```bash
cd rubiks-cube
npm install
npm run dev
```

打开浏览器访问 Vite 提示的本地地址（默认 `http://localhost:5173`）即可与魔方交互。

构建生产版本：

```bash
npm run build
```

---

## 课程信息

- **课程名称**：计算机图形学
- **学期**：2026 年春季学期
