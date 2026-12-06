# 原厂资料与模型对照

按当前离线站点库存逐项核对，覆盖设备的实体部件、附件、爆炸节点、帮助入口、模拟菜单与选项。每台设备的清单保留代码 ID、原厂出处及证据范围。套件、版本、修订及实机内部结构无法由资料确认的条目保留明确标记。

- [E5071C 与 N4691B 逐项对照](audit-e5071c.md)覆盖 124 个部件与附件节点、83 个模拟菜单或按状态显示的子菜单、20 个说明条目。
- [FSW13 逐项对照](audit-fsw13.md)覆盖 103 个前后部件与爆炸图节点和所有现有模拟软键。
- [SMW200A 逐项对照](audit-smw200a.md)覆盖 121 个前后部件、爆炸节点和固件资料项及 18 类模拟窗口。
- [站点与双机练习逐项对照](audit-site-lab.md)覆盖导航、语言、虚拟连线与观察条件。

| 设备 | 操作和接口示例 | 内部证据与模型边界 |
| --- | --- | --- |
| E5071C | Meas 选择每条迹线的 S 参数，Scale 配置刻度、电延迟及相位偏移，Cal 管理误差校准。N4691B 的双端口 ECal 依据原厂帮助流程。 | 原厂维修指南图 5-3 列出 MY463／SG463 的数字母板、DSP、Handler 板和供电散热总成。图 5-17、5-22 和表 5-44 标明高频前部模块、半刚性线缆及四路接收板和功分／偏置模块。当前模型据此重建代表性总成，PCB 细节、完整线缆清单、走线几何和实拍设备的内部修订仍需核对。 |
| FSW13 | 第 57 版第 44–64 页核对面板，第 41–42 页核对自校准，第 153–207 页核对信道功率及 ACLR，第 512 页起核对触发。第 64 页说明 2 GHz／5 GHz IF OUT 不适用于 FSW13，实拍位置为盲盖。 | 第 368 页支持常规混频、低频 Direct Path 和 YIG 预选说明。《I/Q Analyzer》图 5-1 支持 IF 到 ADC 和数字下变频的原理。模型中的板卡位置、数量、形状、风道和线束缺少同台机器的内部装配资料。 |
| SMW200A | 第 43 版第 39–53 页核对面板，第 55–76 页核对连续波、调制、触发、路由等典型流程，第 519–556 页核对扫频和列表。AWGN 需要 K62。实拍帮助标注 FW 5.30.047.xx，手册适用 FW 5.50.042.75 及以后。 | 第 81–83 页的 Baseband、I/Q Stream Mapper、I/Q Mod、RF A/B 是有出处的功能块。第 48、51–52 页的板卡图和接口表可核对后部 CODER 和数字 I/Q 接口。当前爆炸图的 A/B 卡位、映射模块外形及线束属于功能示意。 |

E5071C 校准误差、FSW13 谱线与邻道功率、SMW200A I/Q 星座采用教学模型。核对范围为当前图谱的功能清单。选件、测量指标、电气时序与同台机器的内部装配需要对应资料或实机验证。

## 原厂资料

- E5071C [前面板帮助](https://helpfiles.keysight.com/csg/e5071c/overview/front_panel_names_and_functions_of_parts.htm)、[后面板帮助](https://helpfiles.keysight.com/csg/e5071c/overview/rear_panel_names_and_functions_of_parts.htm)、[两端口 ECal](https://helpfiles.keysight.com/csg/e5071c/measurement/calibration/calibration_with_ecal_%28electronic_calibration%29/full_2-port_calibration_using_the_2-port_ecal_module.htm)、[本地维修指南](manuals/Keysight-E5071C-Service-Guide.pdf)。
- FSW [本地用户手册第 57 版](manuals/Rohde-Schwarz-FSW-User-Manual-v57.pdf) 和 [I/Q Analyzer 用户手册图 5-1](https://scdn.rohde-schwarz.com/ur/pws/dl_downloads/pdm/cl_manuals/user_manual/1175_6449_01/FSW_IQAnalyzer_UserManual_en_45.pdf#page=23)。
- SMW200A [本地用户手册第 43 版](manuals/Rohde-Schwarz-SMW200A-User-Manual-v43.pdf)。
