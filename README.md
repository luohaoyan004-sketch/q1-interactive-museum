# Q1 Computational Methods Interactive Museum

这是拆分后的完整静态网页版本。

## 目录结构

- `index.html`：首页 Learning Map
- `pages/`：每个知识点一个独立页面
- `css/style.css`：公共样式
- `js/common.js`：公共工具函数
- `js/*.js`：每个展厅的独立交互逻辑

## 如何运行

直接双击 `index.html`，或用本地服务器打开：

```bash
python3 -m http.server 8080
```

然后访问：

```text
http://localhost:8080
```

## 维护方式

例如你要修改 Floating Point：

- 页面结构：`pages/floating.html`
- 交互逻辑：`js/floating.js`
- 样式：`css/style.css`
