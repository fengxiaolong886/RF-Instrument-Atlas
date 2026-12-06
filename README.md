# 射频仪器图谱

[在线体验](https://fengxiaolong886.github.io/RF-Instrument-Atlas/)

打开 [统一站点](dist/index.html)，离线浏览 E5071C、FSW13、SMW200A 和双机联动练习。[系统架构](dist/index.html#architecture) 从主信号链出发，连接功能说明、模型部件和模拟器。当前站点由 `npm run build` 生成。

[验证场景](dist/index.html#verification) 提供杂散判定、VNA 校准排障和双机联动三类任务。学员自行搭接、测量、取证和提交结论。

项目说明、调研、原厂资料和练习步骤集中在 [文档目录](docs/README.md)。新增设备时，在 `devices/catalog.js` 登记并参照 [站点维护](docs/site-catalog.md)。设备模型和照片放在 `devices`，按键、界面和模拟操作的代码放在 `src`。

## 常用命令

```text
npm test
npm run build
```

当前版本的离线页面在 `dist`。早期交付且内容不同的页面保存在 `archive/offline-exports`。

