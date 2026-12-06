# E5071C 交互爆炸图首版

项目目录为 `D:\ProjectCenter\RF-Instrument-Atlas`。双击 `dist\E5071C.html` 可离线打开。模型采用 E5071C 4K5 四端口作为参考配置，数字区按维修指南图 5-3 的 MY463 / SG463 俯视图定位，高频射频区参考图 5-17 和 5-22。

左侧目录可按系统隐藏或点选零件。拖动画面旋转，滚轮缩放。底部三档对应整机、总成分离和部件展开。点选模块可单独查看并核对零件号和引用图号。显示屏曲线、PCB 元件布置、内部尺寸与线缆弯折为示意，实机照片与机械尺寸可用于后续校核。

设备定义位于 `devices\e5071c.js`，装配位姿和选中范围的逻辑位于 `src\model.js`。新增设备可沿用这套结构，分别登记部件、父子装配关系、爆炸偏移和来源。

```powershell
npm ci
npm test
npm run build
```

FSW 与 SMW200A 的新增证据见 [R&S 公开结构证据补充](rs-evidence.md)。

## 面板特写

前面板按 4K5 外形图与 Keysight 面板说明排布，有 52 个实体功能键、导航旋钮、待机开关、触摸屏和各个接口。射频口带中心针和输出指示灯。后面板采用与首版内部布局对应的 MY463 / SG463 样式，视频端口为 VGA。前置硬盘 017 与 Ref Oven 1E5 在部件详情中标为选配。

选择「前面板特写」或「后面板特写」即合拢机箱并正对面板。可直接点击实体控制件，也可从部件目录的按键分组进入。右侧显示用途、接口类型或选件条件及原厂资料链接。

- [Keysight 前面板说明](https://helpfiles.keysight.com/csg/e5071c/overview/front_panel_names_and_functions_of_parts.htm)
- [Keysight 后面板说明](https://helpfiles.keysight.com/csg/e5071c/overview/rear_panel_names_and_functions_of_parts.htm)
- [Keysight 维修指南 图 5-27](https://www.jays.co.kr/12_Files/E5071C_SG.pdf)

## 界面语言

右上角「中文 / EN」可切换工具、目录及部件说明的语言。仪器上的实物丝印按面板原样显示。允许本地存储的浏览器会记住上次选择。

## 功能说明

右上角「功能说明」包含图谱界面与仪器功能区。仪器说明中的查看按钮会合拢模型、定位到相应面板并选中示例部件。直接关闭说明则保留原观察状态。

## 模拟操作

右上角「模拟操作」打开可交互的整机前面板。点击实体键可打开 LCD 软键菜单，点击软键可修改设置。数值可按面板数字键与单位键输入，也可用键盘。鼠标在旋钮上滚动会步进，点击旋钮可确认。窄屏下 LCD 与高频使用的快捷键位于面板下方。

练习可从 Meas → S21、Format → Log Mag 开始。在 Center 和 Span 输入频率，在 Sweep Setup 调整 Points、Power，再从 Marker Search 查找峰值。Trigger 可选择 Internal、Manual、External 或 Bus，其中 External 与 Bus 的练习触发来自「模拟触发输入」。Cal → Calibrate → 2-Port Cal 可按虚拟 Open、Short、Load、Thru 完成校准流程。

屏幕显示的是虚拟带通滤波器响应。支持范围以可操作的软键为准，校准采用演示状态，采集、NVRAM 和固件功能仅做有限行为模拟。状态保存只持续到当前页面关闭。Real-time、VBA 宏和专用测量选件暂未实现。

参考 [Keysight 带通滤波器测量示例](https://helpfiles.keysight.com/csg/e5071c/quick_start_guide/measurement_example_of_a_bandpass_filter.htm) 和 [触发与扫频说明](https://helpfiles.keysight.com/csg/e5071c/measurement/making_measurements/setting_up_the_trigger_and_making_measurements.htm)。

## 实拍外观与 N4691B

外部模型按用户给出的 E5071C 前、后实拍及 Agilent N4691B 铭牌照片重建。前板采用照片中的闭合舱盖、双色键帽和外露测试转接头。后板的四个 Bias In 从观察者左至右为 Port 4、3、2、1。几何由照片和手册综合近似，机内仍按维修资料重建，资产条码和序列号没有纳入模型。

「校准附件」目录可分别查看 N4691B 模块、左侧 Port B、右侧 Port A 和 USB。在「模拟操作」里展开 LCD 下方的「N4691B 电子校准件接线」，选择模拟接线端点。接通 USB 并将 A、B 接至不同测试口后，按实体 Cal 键，选择 ECal → 2-Port ECal → 已接的端口对。模拟中省略硬件预热和实际系数采集，机械校准练习仍在 Calibrate 下。

- [N4691B 原厂参考指南](https://www.keysight.com/py/en/assets/9018-03493/reference-guides/9018-03493.pdf)
- [E5071C 两端口 ECal 手册](https://helpfiles.keysight.com/csg/e5071c/measurement/calibration/calibration_with_ecal_%28electronic_calibration%29/full_2-port_calibration_using_the_2-port_ecal_module.htm)

## 原厂帮助对照

模拟器新增独立的出厂 Preset 和 Keysight 带通示例。模拟界面的「练习设备与原厂帮助」可切换虚拟被测件、载入官方练习配置和打开当前菜单的帮助。功能、参数范围与未覆盖项见[原厂帮助对照](ena-help-coverage.md)。
