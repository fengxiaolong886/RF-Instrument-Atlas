# FSW 与 SMW200A 公开结构证据补充

调研日期 2026-11-25。范围为 R&S FSW26、FSW43 和 SMW200A。中、英、德文检索覆盖厂商手册和配置指南、GitHub、维修服务商、二手设备页面、FCC 公开附件和视频。此次检索未找到能同时验证型号、板卡安装位置和同轴走线的完整拆机资料或内部 STEP。两系列现已找到可单独建模的后部系统盘，SMW200A 另有通过实机查询板件身份的资料。

## FSW26 与 FSW43

| 证据 | 直接支持的内容 | 尚需验证 |
| --- | --- | --- |
| 厂商《Instrument Security Procedures》1173.9986.02 §4–5 | 后面板有可单独取出的 SSD；指南列明板组件 EEPROM、CPU 板 BIOS Flash，并列出 IPC10 / IPC11 两种 CPU 板版本。可依据图做后面板与抽取式存储组件，CPU 板可登记为已知存在。 [厂商文档入口](https://www.rohde-schwarz.com/uk/manual/fsw-instrument-security_78701-616615.html) · [v09 厂商 PDF 公开副本](https://docs.alltest.net/manual/Alltest-Rohde-and-Schwarz-FSW67-InstrumentSecurityProcedures.pdf) | CPU 板、存储背板和线束在机箱内的实际位置、装配方向与尺寸。版本号须按目标实机核对。 |
| 基础用户手册 1173.9411.02 v54，图 4-4 至 4-7；输入设置章节 | 有后面板局部及接口对应关系，能核对 B17 数字基带、B71 模拟基带、B4 OCXO 相关接口以及部分带宽扩展接口。手册明示 YIG 在输入端，超过 8 GHz 才生效，部分应用状态可关闭。 [厂商手册入口](https://www.rohde-schwarz.com/ca/manual/fsw/) · [v54 厂商手册公开副本](https://www.manualzz.com/doc/80062931/rohde-and-schwarz-fsw-user-manual) · [厂商 v17.00 规格书](https://scdn.rohde-schwarz.com/ur/pws/dl_downloads/pdm/cl_brochures_and_datasheets/specifications/5215_6749_22/FSW_specs_en_5215-6749-22_v1700.pdf) | 各选件是否独立成板、RF 输入到 YIG 和混频器的实体走线路径、IF 与数字采集组件的外形。接口及频段规格按准确型号和该机选件呈现。 |
| 原厂 FSW43 校准证书，公开 FCC 认证附件 | 可用于交叉确认是 FSW43 型号及校准对象。 [原始校准证书附件](https://fccid.io/TA8AKRX10110/Test-Report/902073-FSW43-5778726) | 该附件属于 Ericsson 设备认证中的测试仪器记录，不提供 R&S 机内照片。 |

## SMW200A

| 证据 | 直接支持的内容 | 尚需验证 |
| --- | --- | --- |
| 用户手册 1175.6632.02 v39，§3.2.2、系统盘维护部分 | 后面板系统 SSD 可单独取出；系统盘绑定原仪器。可做后面板上的真实可分离节点。手册同时可定位选配 B90 的 LO 输入和输出。 [原厂用户手册 v39，第 50–51、708 页](https://scdn.rohde-schwarz.com/ur/pws/dl_downloads/pdm/cl_manuals/user_manual/1175_6632_01/SMW200A_UserManual_en_39.pdf) | SSD 托架与其相邻内部细节的外形和绝对尺寸。 |
| 用户手册 v39，§2.4、§3.4.1 与 RF Hardware Versions 附录；原厂配置指南 | 一台可配最多两路信号发生路径，基带全数字，可配置一个或两个独立基带发生器。手册给出一条 RF 路径的具体选件示例 B10、B13、B1003，以及宽带双路径示例。厂商用新的选件号标识变更后的 RF 硬件，例如 B1006。配置指南可据此约束单路和双路版本。 [原厂用户手册 v39，第 28、80–81、1398 页](https://scdn.rohde-schwarz.com/ur/pws/dl_downloads/pdm/cl_manuals/user_manual/1175_6632_01/SMW200A_UserManual_en_39.pdf) · [原厂配置指南 v06.00](https://cdn.rohde-schwarz.com.cn/pws/dl_downloads/pdm/cl_brochures_and_datasheets/configuration_guide/3606_8037_92/SMW200A_config-guide_en_3606-8037-92_v0600.pdf) | 基带发生器、RF 路径和衰落选件分别装在哪个槽位或屏蔽腔。功能块的边界不能直接用作物理装配边界。 |
| 厂商早期手册，DIAGnostic 子系统 | 文档给出只读查询 `DIAGnostic1:BGINfo:CATalog?` 检索板件名称，以及 `DIAGnostic1:BGINfo?` 查询板件详细身份。详细条目含模块名称、含变体的货号、修订和模块序列号。手册示例包括 SSYN、RFMB 等，可作型号核对入口。 [原厂手册公开副本，第 810 页](https://www.manualslib.com/manual/1292955/Rohde-And-Schwarz-Smw200a.html?page=810) · [第 811 页](https://www.manualslib.com/manual/1292955/Rohde-And-Schwarz-Smw200a.html?page=811) | 本次未在实机运行。先按手头固件的匹配版本确认是否提供该命令，再把实机返回用于核对装配清单。查询结果不提供坐标、走线和板卡朝向，公开前可去除序列号。 |

## 搜索命中与下一批取证重点

- 英语和德语型号检索的高相关结果主要是操作手册、销售、租赁或维修介绍。中文维修关键词经常命中通用案例或其他型号。B 站抽查中，SMW200A 有仪器控制和相位噪声演示，FSW26 关键词混入 FSWP26。FSW43 的一次 B 站 API 查询返回 HTTP 412，视频公开索引另行检索。 [SMW200A 相位噪声教学](https://www.bilibili.com/video/BV1NT4y1b76K/) · [FSWP26 型号示例](https://www.bilibili.com/video/BV1heXUYbEM1/)
- 同品牌确有可公开查阅的拆机或维修资料。例如 FSL 的原作者拆机展示了 RF 板和 X 光，SMU200A 的厂商维修手册展示了相邻代际的总成资料。这两份资料可作为展示形式参考。 [FSL 原作者拆机视频](https://www.youtube.com/watch?v=60hasxvl5KU) · [SMU200A 原厂维修手册公开副本](https://xdevs.com/doc/R%26S/SMU200A-ServiceManual-en-09-pdf.pdf)
- 设备入库可先收集型号铭牌、前后面板、固件版本与已装选件。SMW200A 可增加实机支持的板件查询结果。要进入物理布置阶段，最有用的是对应配置的维修零件图，或由有权限的维修人员提供同一台设备的俯视、左右视图、模块标签、同轴端点照片和尺度参照。厂商技术支持可按具体型号和配置核对资料可用性。 [R&S 技术支持](https://www.rohde-schwarz.com/support)

当前可交付的 R&S 模型范围是机壳、已确认的面板接口、可拆后部 SSD，再配独立的功能信号视图。射频板卡和同轴线的位置留待同配置证据支持后录入。

