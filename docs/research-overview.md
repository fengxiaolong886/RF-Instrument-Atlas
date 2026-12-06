# 射频测试设备爆炸图调研

2026-11-25 · 项目目录 `D:\ProjectCenter\RF-Instrument-Atlas`

本项目拟把层知 Anatolume 的交互式三维图谱用于射频测试设备。首批关注 R&S FSW、R&S SMW200A 和矢量网络分析仪，后续按具体型号与硬件配置扩充。公开 GitHub 检索暂未找到这些商业仪器带真实内部件的可直接复用装配。能复用的是交互代码、爆炸图编辑和 CAD 检视工具。公开硬件中，LibreVNA 有 PCB 工程和屏蔽罩 STEP，适合验证细节资产流程。

## 1. GitHub 有哪些现成成果

用 FSW26、FSW43、SMW200A、ZNA26、ZNB8、E5071C 检索仓库名称、描述和 README，并结合 exploded view、teardown、STEP、GLB 做定向查询，抽查高相关命中的仓库内容。检索范围为可访问的公开结果。

| 项目 | 找到的内容 | 对本项目的价值 |
| --- | --- | --- |
| FSW43、SMW200A、E5071C 的型号命中 | 抽查样本分别是 SCPI 仿真、波形传输和 Python 仪器驱动。 | 可查命令与功能，未找到内部 CAD、可拆板卡网格或走线数据。[FSW43 仿真](https://github.com/javahama-web/pyvisa_SCPI_FSW43_SIM) · [SMW200A 波形传输](https://github.com/ddhemecourt/SMW_ADW_Streaming) · [E5071C 驱动](https://github.com/mathieu-couillard/keysight_E5071C) |
| explo.js | 基于 Three.js 的交互爆炸图、标注和可视编辑器，仓库标示 MIT。 | 可参考如何配置零件运动和标注。适合比较编辑体验。[源码和演示入口](https://github.com/MaximilianKellner/exploded-view-web-package) |
| CAD 3D Viewer | 支持导入 STEP、IGES、BREP，含装配树、面选取、爆炸滑条和距离测量。基于 Babylon.js 与 Open CASCADE。 | 用于收到 STEP 后检查装配层级。仓库代码、CAD 内核和示例资产各有许可说明。[示例与许可](https://github.com/tegos/cad-3d-viewer) |
| FreeCAD ExplodedAssembly | FreeCAD 工作台，可创建装配爆炸过程和动画。 | 可参考离线装配编排与动画制作。[工作台源码](https://github.com/JMG1/ExplodedAssembly) |
| LibreVNA | 开源 USB 矢网，仓库含 KiCad 工程、上下屏蔽罩 STEP 和板卡图。仓库标示 GPL-3.0。 | 可做一个有源文件支撑的板级样本，验证 PCB、器件和屏蔽罩的独立点选与装配。采用资产前按文件核查许可和第三方模型归属。[项目源码](https://github.com/jankae/LibreVNA) · [硬件目录文件清单](https://api.github.com/repos/jankae/LibreVNA/contents/Hardware) |

## 2. 哪些仪器可以做到多细

| 设备 | 公开资料能支撑的内容 | 深入到真实物理结构所需资料 |
| --- | --- | --- |
| **R&S FSW26 / FSW43** | 用户手册可核对面板、连接器与配置。规格书可确认对应频段的 YIG 预选器状态、RF 衰减及 B24 前置放大器测试条件。可据此做频谱分析的功能视图。 | 同型号、同硬件配置的机内俯视及侧视，RF/IF 模块标签、屏蔽壳接口和同轴两端照片。现有资料不足以定位 YIG、混频、采集板的真实位置与分件关系。[FSW 用户手册](https://www.rohde-schwarz.com/ca/manual/fsw/) · [FSW 规格书 v17.00](https://scdn.rohde-schwarz.com/ur/pws/dl_downloads/pdm/cl_brochures_and_datasheets/specifications/5215_6749_22/FSW_specs_en_5215-6749-22_v1700.pdf) |
| **R&S SMW200A** | 官方手册可核对内置基带、I/Q 矢量调制、信号路由和 RF 配置。按所选配置表现 RF A/B、基带路径和参考时钟。厂商曾发布改版的 SMW200A，建模时需记录 RF 硬件版本与选件。 | 需要同版本整机内部图、板卡槽位、RF 模块标识、线束端点和尺寸。先用对应选件的功能资料解释两条路径，待机内资料到位再放到物理模型中。[官方用户手册](https://www.rohde-schwarz.com/ca/manual/rs-smw200a-user-manual_78701-61762.html) · [厂商改版说明](https://www.rohde-schwarz.com/cz/about-us/news-press/all-news/new-rs-smw200a-and-rs-smm100a-vector-signal-generators-feature-significantly-improved-evm-performance_229356-1539521.html) |
| **R&S ZNA26 四端口** | 厂商手册有四端口工作原理，适合做源、LO、耦合取样、参考和测量接收路径。四端口机型标准两路 RF 源，第三、第四源需要对应选件。 | 需要同配置内部参考，才能把端口模块与板卡一一对应，并核对半刚性同轴的路径与固定方式。[ZNA 厂商手册，四端口工作原理](https://assets-us-01.kc-usercontent.com/ecb176a6-5a2e-0000-8943-84491e5fc8d1/e6bc088e-97a1-4023-a1db-99659ab3fa2e/Rohde%20and%20Schwarz%20ZNA%20Vector%20Network%20Analyzer%20Product%20Brochure.pdf) · [ZNA 机型和选件](https://www.rohde-schwarz.com/ca/products/test-and-measurement/vnas/rs-zna-vector-network-analyzers_63493-551810.html) |
| **Keysight E5071C 四端口** | 维修指南有按序列号前缀区分的顶视图、射频总成、半刚性同轴、主板、风扇和显示总成的零件图与物料表。可核对零件相对位置、数量、编号和装配关系，并从图重建可点选几何。 | 细化壳体尺寸、线缆三维弯折和 PCB 芯片分布仍需尺度参照、实物细节照片或原始 CAD。可先核对 4K5 四端口配置，顶视图按目标实机序列号前缀挑选。 [Keysight 维修指南公开副本，第 5、6 章](https://device.report/m/4df0f29fa0ca5d3772629e1bdfee141448c50de255030d134758a9a5d059bc33.pdf) · [Keysight 选件表](https://helpfiles.keysight.com/csg/e5071c/product_information/options.htm) |
| **Keysight N5242A PNA-X** | 官方维修指南涵盖同系列二、四端口配置，可作为另一台商用矢网的总成级资料来源。 | 结合选件和序列号确认具体版本，实物照片或 CAD 用来补足尺寸与板级细节。[Keysight 官方维修指南](https://www.keysight.com/qa/en/assets/9018-01874/service-manuals/9018-01874.pdf) |

### E5071C 首件建模索引

以下图号对应上表链接的维修指南副本。不同版次的图号可能变化。

- **图 5-1 至 5-3** 按序列号前缀选用整机俯视图，定位电源、数字部分、硬盘和散热总成。
- **图 5-17、5-18、5-22** 核对高频配置的前部模拟单元、支架、四端口半刚性同轴。图 5-22 表中的 `E5071-61661` 是一个可据图追踪的线缆零件号。适用项随具体配置核对。
- **图 5-47 至 5-50** 核对模拟母板、机架、键盘板和 LCD 的装配关系。模拟母板条目标为 A50、零件号 `E5070-66650`。
- **第 6 章** 补充拆装顺序和相邻部件关系。模型的爆炸方向可以根据该顺序设计，并用便于观察的偏移留出视线。[Keysight 维修指南公开副本](https://device.report/m/4df0f29fa0ca5d3772629e1bdfee141448c50de255030d134758a9a5d059bc33.pdf)

## 3. 把 Anatolume 的交互迁移到设备

已对照本地 `D:\ProjectCenter\Anatolume` 的 README 和源码。它具备整装、系统分离和零件总览三档，以及显隐、点选、单独观察、回到上下文。Three.js 场景和 React/Vite 项目适合沿用。现有 `app/core/explosion-layout.ts` 的系统排布面向人体，仪器的顶盖、板卡、模块与接头需要按装配关系和各自方向设置偏移。[Anatolume 仓库](https://github.com/isunky/Anatolume)

| 视图 | 能看见的内容 | 交互 |
| --- | --- | --- |
| 整机 | 前后面板、接口、外壳、铭牌 | 点击端口查看用途及它所连的子系统 |
| 总成分离 | 机箱、面板、机架、电源、风扇、射频和数字总成 | 顶盖向上、前后面板向外，内部各总成沿相应方向拉开 |
| 模块展开 | 屏蔽盖、RF 模块、板卡、支架、接头和线缆 | 只展开当前总成，保留相邻件作位置参照 |
| 板级细查 | 有照片或 EDA 文件支撑的连接器、散热件、主要芯片及屏蔽腔 | 点选零件查看编号、用途、适用配置和出处 |
| 信号路径 | RF、IF、LO、参考时钟、基带、电源和控制的逻辑连接 | 高亮角色及端点。在已知走线的地方可附着于模型，在其余位置显示原理连线 |

**物理结构和原理路径可相互定位。** 点选 VNA 端口，可以看到参考与测量接收支路。有接头照片或连线图时，半刚性同轴单独建成可选择的零件，两端各连到一个接头。仅能确认功能的支路以虚线表示，细节面板显示“原理示意”。未核实的机内安装位置留待有对应证据再补齐。

## 4. 后续增加设备的方式

建议每台设备作为一个独立的数据目录。共享浏览器端的装配树、拾取、爆炸控制、详情面板和信号路径交互。

```text
D:\ProjectCenter\RF-Instrument-Atlas\
  README.md
  devices\
    keysight-e5071c\
      device.json        型号、选件、序列号前缀、资产版本
      assemblies.json    装配父子关系、节点、展开方向和距离
      connections.json   物理接线、原理连接及各自的端点
      sources.json       手册、图号、照片、许可、适用配置
      model.glb          带部件节点名的三维模型
```

以上是拟议目录。当前项目内已保存调研。设备条目应做到以下三点。

1. **按配置定位。** 机型、端口数、选件、硬件修订、序列号前缀与来源一起保存。模型尺度和坐标约定统一，部件 ID 随资产版本保持稳定。
2. **逐项记录证据。** 部件存在、安装位置、精确几何和线缆端点可分别关联资料。一张俯视图可以确认相对布局但未必支持尺寸，厂商功能框图可以确认连通关系但很少能定位同轴走线。
3. **保留装配结构。** 有 STEP 时保留源装配，浏览端用 GLB。自建零件保留原始安装变换、独立网格和连接点，便于展开后恢复原位。KiCad 工程可作为板卡与元件定位参考。

## 5. 第一台样机怎么选

**建议先用 E5071C 四端口做完整爆炸图，随后做 FSW26 和 SMW200A。** E5071C 能用同一份维修资料同时练习总成分离、板卡选中、线缆识别和证据回查。用一条已标号的半刚性同轴、一个可独立展开的射频模块，以及风扇和电源总成，检验第一版是否真的能看清内部。LibreVNA 可作为额外的板级试件。若已有确切 FSW 或 SMW 配置的清晰内部影像或 CAD，可以将对应设备提前。

首件完成标准是从整机进入总成，再进入单模块，能选中一个真实零件、看见装回的位置与相连端点，并回查图号。后续用第二台设备检查新增型号是否仅需提交设备资料与模型。FSW26、FSW43、ZNA26 和 E5071C 是本次选取的调研样本，矢网目标实机型号尚未指定。

