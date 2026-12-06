export const panelSources = {
  frontHelp: 'https://helpfiles.keysight.com/csg/e5071c/overview/front_panel_names_and_functions_of_parts.htm',
  rearHelp: 'https://helpfiles.keysight.com/csg/e5071c/overview/rear_panel_names_and_functions_of_parts.htm'
};

// Coordinates measured from the annotated views then mapped onto the faceplates.
export const frontXY = (x, y) => [(x - 707.5) * 4.26 / 1369, (439.5 - y) * 2.22 / 713];
export const rearXY = (x, y) => [(419 - x) * 4.18 / 732, (266 - y) * 2.10 / 368];

function panelPart(face, id, name, label, kind, x, y, detail, options = {}) {
  const front = face === 'front';
  const [px, py] = front ? frontXY(x, y) : rearXY(x, y);
  return {
    id: face + '-' + id, name, label, kind, panel: true, shape: 'panelPart', parent: face,
    layer: front ? '前面板' : '后面板', group: options.group ?? '接口与其他部件',
    home: [px, py, front ? 2.224 : -2.109], offset: [0, 0, 0],
    source: options.source ?? (front ? 'frontHelp' : 'rearHelp'),
    ref: options.ref ?? (front ? 'Keysight 前面板说明' : 'Keysight 后面板说明'),
    detail, ...options
  };
}

export const frontGroups = [
  ['Active Channel/Trace', 855, 125, 1001, 231],
  ['Response', 855, 239, 1001, 469],
  ['Stimulus', 855, 477, 1001, 644],
  ['Navigation', 1006, 239, 1139, 516],
  ['Entry', 1144, 239, 1350, 516],
  ['Marker/Analysis', 1006, 529, 1139, 644],
  ['Instrument State', 1144, 529, 1350, 644]
];

function key(id, title, label, x, y, group, detail, options = {}) {
  return panelPart('front', id, title, label, 'key', x, y, detail,
    { group, width: 0.132, height: 0.085, ref: '前面板 · ' + group, ...options });
}

function keyRows(group, xs, ys, rows, options) {
  return rows.flatMap((row, r) => row.map(([id, label, detail], c) =>
    key(id, label.replaceAll('\n', ' '), label, xs[c], ys[r], group, detail, options)));
}

const horizontal = '菜单焦点下切换菜单层级。数值编辑时按字符移动光标。';
const vertical = '菜单焦点下移动高亮选项。数值编辑时按较大步长改变当前值。';
const entry = '把该字符输入当前数值栏的光标位置。';
const usb = 'USB Type-A 主机口。用于电子校准模块 ECal、U 盘、兼容打印机或多端口测试集。';

const front = [
  ...keyRows('Active Channel/Trace', [899, 957], [157, 208], [
    [['channel-prev','Channel\nPrev','将编号较小的上一个测量通道设为活动通道。扫频范围和校准等设置跟随活动通道。'],['channel-next','Channel\nNext','将编号较大的下一个通道设为活动通道。']],
    [['trace-prev','Trace\nPrev','在活动通道内选中上一条测量轨迹。'],['trace-next','Trace\nNext','在活动通道内选中下一条测量轨迹。测量参数和显示格式可按轨迹设置。']]
  ]),
  ...keyRows('Response', [899, 957], [281, 334, 388, 442], [
    [['channel-max','Channel\nMax','在分屏布局与活动通道最大化之间切换。其他已启用通道仍可继续测量。'],['trace-max','Trace\nMax','在当前通道内切换活动轨迹的最大化显示。']],
    [['meas','Meas','为活动轨迹选择测量参数，例如 S11 反射或 S21 正向传输。'],['format','Format','选择轨迹显示格式，例如对数幅度、相位或史密斯圆图。']],
    [['scale','Scale','设置每格刻度、参考电平、电延迟和相位偏移。'],['display','Display','管理通道和轨迹数量、画面布局以及数据运算。']],
    [['avg','Avg','设置扫频平均、平滑和中频带宽。'],['cal','Cal','打开校准菜单，可执行校准、启停误差修正及选择校准件。']]
  ]),
  ...keyRows('Stimulus', [899, 957], [509, 562, 614], [
    [['start','Start','设置当前通道扫频的起始值。'],['stop','Stop','设置当前通道扫频的终止值。']],
    [['center','Center','设置当前通道扫频范围的中心值。'],['span','Span','设置当前通道扫频范围的跨度。']],
    [['sweep-setup','Sweep\nSetup','设置扫频类型、源功率、扫频时间和测量点数。'],['trigger','Trigger','选择触发源和各通道触发模式。可配合后面板外部触发接口。']]
  ]),
  key('nav-up','向上键','▲',1073,405,'Navigation',vertical,{ width:0.20 }),
  key('nav-down','向下键','▼',1073,491,'Navigation',vertical,{ width:0.20 }),
  key('nav-left','向左键','◀',1030,449,'Navigation',horizontal,{ width:0.079, height:0.145 }),
  key('nav-right','向右键','▶',1116,449,'Navigation',horizontal,{ width:0.079, height:0.145 }),
  key('enter','Enter','Enter',1073,449,'Navigation','执行当前选中的软键，或确认输入的数值。',{ width:0.105, height:0.105 }),
  ...keyRows('Entry',[1179,1224,1270,1315],[282,335,388,441],[
    [['7','7',entry],['8','8',entry],['9','9',entry],['g-n','G/n','用 G（10⁹）或 n（10⁻⁹）作为前缀，并确认输入。仪器按参数选择前缀。']],
    [['4','4',entry],['5','5',entry],['6','6',entry],['m-u','M/µ','用 M（10⁶）或 µ（10⁻⁶）作为前缀，并确认输入。']],
    [['1','1',entry],['2','2',entry],['3','3',entry],['k-m','k/m','用 k（10³）或 m（10⁻³）作为前缀，并确认输入。']],
    [['0','0',entry],['decimal','.',entry],['sign','+/−\n⌫','空白输入时切换正负号。已有数字时删除光标前的字符。'],['x1','×1','直接确认输入值，使用当前参数的基本单位。']]
  ],{width:0.089, height:0.086}),
  ...keyRows('Entry',[1188,1247,1305],[493],[
    [['entry-off','Entry\nOff','关闭输入栏或取消对话框。若两者未打开，则切换软键菜单的显示。'],['focus','Focus','在软键菜单、输入栏和表格之间转移操作焦点。'],['help','Help','打开 E5071C 的机内帮助。']]
  ]),
  ...keyRows('Marker/Analysis',[1044,1102],[562,614],[
    [['marker','Marker','添加、移动或关闭活动轨迹上的标记。可在每条轨迹上设置最多 10 个。'],['marker-search','Marker\nSearch','搜索峰值、最小值、目标值或带宽等特征。']],
    [['marker-fctn','Marker\nFctn','设置标记耦合、搜索范围与轨迹统计。'],['analysis','Analysis','访问夹具仿真等测量结果分析功能。']]
  ]),
  ...keyRows('Instrument State',[1188,1247,1305],[562,614],[
    [['macro-setup','Macro\nSetup','打开 VBA 宏设置，可编辑、加载或保存工程。'],['macro-run','Macro\nRun','运行当前 VBA 工程中 Module1 的 Main 过程。'],['macro-break','Macro\nBreak','停止正在运行的 VBA 程序。']],
    [['save-recall','Save/\nRecall','把状态、校准或轨迹保存到存储设备，也可重新载入。'],['system','System','先捕获屏幕到剪贴板，再打开系统菜单，可保存屏幕图、打印或访问限值测试设置。'],['preset','Preset','打开预置菜单，确认后恢复仪器预置测量状态。']]
  ]),
  panelPart('front','knob','导航旋钮','', 'knob',1073,308,'旋转可在软键菜单移动选项或细调数值。按下执行当前选项或确认输入。',{ group:'Navigation' }),
  panelPart('front','standby','Standby 待机开关','⏻','switch',122,738,'开机或发起正常关机。关机应先按此前面板开关，让系统完成关机并进入待机。',{ group:'显示与电源' }),
  panelPart('front','touchscreen','LCD 触摸屏','', 'screen',451,424,'10.4 英寸 TFT 触摸屏，显示 S 参数轨迹、刻度、测量设置和软键菜单。可通过触摸选择软键。',{ group:'显示与电源' }),
  panelPart('front','hdd','前置舱盖','instrument measure4u','hdd',1183,174,'实拍右上方的闭合舱盖，上有黄色标贴。照片未显示舱内装配。',{ group:'接口与其他部件' }),
  panelPart('front','ground','机壳接地端子','⏚','ground',64,738,'贯通到机壳的接地点，可接香蕉插头作为机壳接地。'),
  ...[379,467].map((x,i) => panelPart('front','usb-' + (i+1),'前置 USB ' + (i+1),'USB','usbA',x,727,usb)),
  ...[653,718].map((x,i) => panelPart('front','probe-' + (i+1),'Probe Power ' + (i+1),i === 0 ? 'Probe Power' : '', 'probe',x,734,'外部有源探头的供电接口。使用前核对探头兼容性以及手册所列的引脚和电源规格。')),
  ...[881,1013,1143,1274].map((x,i) => panelPart('front','rf-' + (i+1),'Port ' + (i+1) + ' 射频测试口','Port ' + (i+1),'rf',x,715,'4K5 的 50 Ω、3.5 mm 公头，300 kHz 至 20 GHz。接被测件或经校准的测试线缆。端口既可作为激励源，也可接收反射或传输响应。上方黄色指示灯表示该端口正在输出。'))
];

function rear(id, name, label, kind, x, y, detail, options) {
  return panelPart('rear', id, name, label, kind, x, y, detail, options);
}

const rearParts = [
  rear('handler','Handler I/O','HANDLER I/O','handler',503,127,'36 针带状接口，用于连接产线分选机，与外部设备交换测量序列和结果信号。'),
  rear('lan','LAN 网口','LAN','rj45',530,263,'8 针 RJ-45，10Base-T/100Base-TX 自适应，用于局域网访问和远程仪器控制。'),
  rear('vga','Video 模拟显示输出','VIDEO','vga',393,264,'15 针 VGA 母座。MY466/SG466 及更早的后面板版本通过它把仪器画面输出到外接显示器。'),
  rear('gpib','GPIB 接口','GPIB','gpib',670,180,'IEEE 488 仪器总线。外部控制器可经此端口控制 E5071C。'),
  rear('ext-in','External Trigger In','EXT TRIG IN','bnc',706,144,'BNC 母座，接外部 TTL 触发信号。在 Trigger 菜单选择外部触发源后使用。'),
  rear('ext-out','External Trigger Out','EXT TRIG OUT','bnc',706,205,'BNC 母座，在测量点之前或之后输出触发脉冲。使用 Trigger 菜单设置极性和时序。'),
  rear('line-switch','Line Switch 电源开关','I / O','switch',282,136,'后面板交流电源开关。原厂要求正常使用时保持在 I，关机先用前面板 Standby 开关。'),
  rear('ac','LINE 电源输入','LINE','iec',282,202,'带保护地的三针交流电源入口，接原厂规定的接地电源线。'),
  rear('oven','Ref Oven 恒温参考输出','REF OVEN','bnc',152,344,'仅 Option 1E5。输出 10 MHz 稳定参考。使用该选件时，原厂要求用随附 BNC 线接到 Ref In。',{group:'型号选件',optional:true}),
  rear('ref-in','Ref In 外部参考输入','REF IN','bnc',152,264,'BNC 母座。用于让分析仪锁定到 10 MHz 外部参考。参考存在时自动锁定，状态栏 ExtRef 指示锁定情况。'),
  rear('ref-out','Ref Out 内部参考输出','REF OUT','bnc',196,264,'BNC 母座，输出内部 10 MHz 参考，可供另一台仪器同步。典型输出阻抗 50 Ω。'),
  ...[238,282].map((x,i) => rear('aux-' + (2-i),'Aux In ' + (2-i) + ' 辅助输入','AUX IN ' + (2-i),'bnc',x,264,'辅助直流测量输入，将外部直流信号接到测量通道进行读数。')),
  ...[[448,253],[486,253],[448,271],[486,271]].map(([x,y],i) => rear('usb-' + (i+1),'后置 USB ' + (i+1),'','usbA',x,y,usb)),
  rear('usbtmc','USB Remote（USBTMC）','USB','usbB',577,265,'USB Type-B 母座，USB 2.0 / USBTMC-USB488。连外部电脑作为远控接口。'),
  ...[369,413,456,500].flatMap((x,i) => [
    rear('bias-' + (4-i),'Bias In ' + (4-i) + ' 偏置输入','BIAS ' + (4-i),'bnc',x,411,'向 4K5 的对应射频测试口送入直流偏置，经内置 bias tee 与射频路径合路。接线及额定值请核对目标配置规格。',{source:'service',ref:'维修指南 · 图 5-27 / 表 5-29'}),
    rear('fuse-' + (4-i),'Bias Fuse ' + (4-i),'FUSE ' + (4-i),'fuse',x,354,'对应偏置输入的保险丝座。图 5-27 对应表列出 0.5 A / 125 V，零件号 2110-0046。',{source:'service',ref:'维修指南 · 图 5-27 / 表 5-29'})
  ]),
  rear('fan','后面板排风口','', 'vent',168,166,'排出电源区与机箱内的热空气。后面板图中的排风口位于电源输入附近。',{group:'散热与铭牌'}),
  rear('serial','仪器铭牌','Model / Serial','idplate',687,253,'用于核对仪器型号、序列号和出厂安装的选件。模型铭牌内容为示意。',{group:'散热与铭牌'})
];

export const panelParts = [...front, ...rearParts];


