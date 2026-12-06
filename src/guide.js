const viewer = [
  [
    ['部件目录与显隐', '按前后面板、机箱、射频、数字控制、供电散热和线缆查找部件。展开分类后可点选单件，也可以隐藏整层，露出被挡住的结构。'],
    ['Parts catalog and visibility', 'Browse front and rear panels, chassis, RF, digital control, power and cooling, and cables. Expand a group to select a part or hide a layer to reveal what is behind it.']
  ],
  [
    ['三维观察与点选', '拖动模型旋转，用滚轮或双指缩放。直接点击某个零件，会在部件目录中定位它，并在右侧打开说明。'],
    ['3D navigation and picking', 'Drag to rotate. Scroll or pinch to zoom. Select a part in the model to locate it in the catalog and open its details on the right.']
  ],
  [
    ['视角与外罩', '「透视」返回默认角度，「顶视」从上往下查看。「前面板特写」和「后面板特写」会先合拢整机再正对相应面板。「隐藏外罩」可直接露出机内。'],
    ['Camera views and cover', 'Perspective restores the default angle. Top looks down from above. The front and rear close-ups assemble the model and face the selected panel. Hide cover exposes the interior.']
  ],
  [
    ['爆炸控制', '「整机」是安装位置，「总成分离」拉开主要总成，「部件展开」进一步分开子件。用滑条在三档之间连续调整，便于观察遮挡和装配关系。'],
    ['Exploded view controls', 'Assembled returns parts to their mounting positions. Separate assemblies spreads major assemblies. Explode parts separates subcomponents further. Use the slider for positions in between.']
  ],
  [
    ['部件详情和单独查看', '右侧显示当前零件的名称、用途和资料出处。点「单独查看」可聚焦它及所属子件，再点「返回整机视图」回到全局。'],
    ['Part details and isolation', 'The right pane shows the selected part’s name, purpose, and source. Isolate part focuses on that part and its children. Return to assembly restores the full view.']
  ],
  [
    ['中英文切换', '右上角「中文／EN」同时切换操作标签、部件介绍和本说明。模型面板上的原厂按键术语和标记保留实物写法。'],
    ['Chinese and English', 'The top-right language control switches interface labels, part descriptions, and this guide. Markings on the modeled panels follow the instrument.']
  ],
  [
    ['参考配置与尺寸', '本图谱参考 E5071C 4K5 四端口配置，后面板采用 MY463／SG463 样式。内部尺寸、电子元件外形和线缆走向有近似。选配项和零件来源可在详情中核对。'],
    ['Reference configuration and dimensions', 'The atlas uses the E5071C 4K5 four-port configuration and the MY463/SG463 rear panel layout. Internal dimensions, component shapes, and cable routing are approximate. Part details identify options and references.']
  ]
];

const instrument = [
  [
    ['LCD 触摸屏', '查看测量轨迹、刻度、设置和随当前菜单变化的软键。图中的曲线用于说明显示区域。', '查看触摸屏'],
    ['LCD touchscreen', 'Displays traces, scales, settings, and context-sensitive softkeys. The curve in the model illustrates the display area.', 'Inspect the touchscreen'],
    'front', 'front-touchscreen'
  ],
  [
    ['Active Channel/Trace 通道与轨迹', '先选要操作的通道，再选要调整的轨迹。扫频范围和校准按通道设置，S 参数和显示格式可按轨迹设置。', '查看通道键'],
    ['Active Channel/Trace', 'Select the channel first, then the trace you want to adjust. Sweep range and calibration are channel settings. S-parameter and display format can be set per trace.', 'Inspect a channel key'],
    'front', 'front-channel-next'
  ],
  [
    ['Response 测量响应', 'Meas 选择 S 参数，Format 和 Scale 控制查看方式，Avg 设置平均与中频带宽，Cal 打开校准菜单。', '查看校准键'],
    ['Response', 'Meas selects the S-parameter. Format and Scale control its display. Avg sets averaging and IF bandwidth. Cal opens calibration.', 'Inspect the Cal key'],
    'front', 'front-cal'
  ],
  [
    ['Stimulus 激励与触发', 'Start、Stop、Center、Span 定义扫描范围。Sweep Setup 管理功率、测量点数和扫频方式。Trigger 选择何时开始测量。', '查看扫频设置键'],
    ['Stimulus', 'Start, Stop, Center, and Span set the sweep range. Sweep Setup manages power, point count, and sweep type. Trigger sets when measurement starts.', 'Inspect Sweep Setup'],
    'front', 'front-sweep-setup'
  ],
  [
    ['Navigation 导航', '旋钮和方向键用于移动软键选择或修改当前数值。按下旋钮或 Enter 确认当前操作。', '查看导航旋钮'],
    ['Navigation', 'Use the knob and arrow keys to move between softkeys or change the active value. Press the knob or Enter to confirm.', 'Inspect the navigation knob'],
    'front', 'front-knob'
  ],
  [
    ['Entry 数值输入', '数字键和小数点输入参数，G/n、M/µ、k/m 等键用于选择量级，Focus 在菜单、输入栏和表格之间切换焦点。', '查看 Focus 键'],
    ['Entry', 'Enter parameter values with digits and the decimal point. Use G/n, M/µ, and k/m for scaling. Focus lets you work in a menu, entry bar, or table.', 'Inspect Focus'],
    'front', 'front-focus'
  ],
  [
    ['Marker/Analysis 标记与分析', '可在曲线上标注测量值，搜索峰值、目标值或带宽，也能通过 Analysis 进入夹具仿真等功能。', '查看 Marker Search'],
    ['Marker/Analysis', 'Read values on a trace, search for peaks, targets or bandwidth, and use Analysis to access functions such as fixture simulation.', 'Inspect Marker Search'],
    'front', 'front-marker-search'
  ],
  [
    ['Instrument State 仪器状态', '管理测量状态、校准或轨迹的保存与载入，访问系统设置和宏。Preset 用于恢复测量预置。', '查看 Save/Recall'],
    ['Instrument State', 'Save or recall instrument state, calibration, and traces. Access system settings and macros. Use Preset to restore the preset measurement state.', 'Inspect Save/Recall'],
    'front', 'front-save-recall'
  ],
  [
    ['射频测试与前置附件', '四个测试口接被测件或测试线。前置 USB 可接电子校准件或存储设备，Probe Power 给兼容探头供电，接地端子连接机壳。', '查看射频测试口'],
    ['RF testing and front accessories', 'Connect the DUT or test cables to the four test ports. Front USB supports ECal and storage. Probe Power supplies compatible probes. The ground terminal connects to the chassis.', 'Inspect an RF test port'],
    'front', 'front-rf-1'
  ],
  [
    ['后置通信与外接显示', 'LAN、GPIB 和 USB Remote 可连接远控电脑。Handler I/O 接产线设备。该版本的 Video 通过 VGA 输出仪器显示。', '查看后置 LAN'],
    ['Remote interfaces and video', 'LAN, GPIB, and USB Remote connect the analyzer to a remote controller. Handler I/O connects to production equipment. This rear panel uses VGA for video output.', 'Inspect rear LAN'],
    'rear', 'rear-lan'
  ],
  [
    ['外部触发与参考时钟', '触发输入接收外部测量时机，触发输出可通知其他设备。Ref In 和 Ref Out 用于 10 MHz 频率同步。Ref Oven 对应选配 1E5。', '查看 Ref In'],
    ['Trigger and reference clock', 'Trigger In accepts external measurement timing. Trigger Out signals other equipment. Ref In and Ref Out share a 10 MHz frequency reference. Ref Oven is provided by option 1E5.', 'Inspect Ref In'],
    'rear', 'rear-ref-in'
  ],
  [
    ['偏置与辅助输入', 'Bias In 经内部偏置器向对应 RF 测试口提供直流偏置。AUX In 用于读入外部直流信号。偏置保险丝与输入对应。', '查看 Bias In'],
    ['Bias and auxiliary inputs', 'Bias In feeds DC bias to the corresponding RF test port through the built-in bias tee. AUX In measures external DC signals. Each bias input has a corresponding fuse.', 'Inspect Bias In'],
    'rear', 'rear-bias-1'
  ],
  [
    ['供电和散热', '后面板有电源入口、线路开关和排风口。正常关机从前面板的 Standby 开关发起。', '查看待机开关'],
    ['Power and cooling', 'The rear panel has the AC inlet, line switch, and exhaust vent. The front Standby switch initiates normal shutdown.', 'Inspect Standby'],
    'front', 'front-standby'
  ]
];

function textNode(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

export function mountGuide({ dialog, opener, close, content, language, inspect }) {
  function render() {
    const english = language() === 'en';
    const sections = [
      ['viewer-guide', english ? 'Viewer interface' : '图谱界面', viewer],
      ['instrument-guide', english ? 'Instrument controls' : '仪器功能区', instrument]
    ];
    const shortcuts = document.createElement('nav');
    shortcuts.className = 'guide-shortcuts';
    const elements = [shortcuts];
    for (const [id, heading, entries] of sections) {
      const section = document.createElement('section');
      const title = textNode('h3', heading);
      title.id = id;
      section.setAttribute('aria-labelledby', id);
      section.append(title);
      const shortcut = textNode('button', heading);
      shortcut.type = 'button';
      shortcut.onclick = () => title.scrollIntoView({ block: 'start' });
      shortcuts.append(shortcut);
      const list = document.createElement('div');
      list.className = 'guide-cards';
      for (const [zh, en, side, part] of entries) {
        const [name, description, action] = english ? en : zh;
        const article = document.createElement('article');
        article.append(textNode('h4', name), textNode('p', description));
        if (part) {
          const button = textNode('button', action);
          button.type = 'button';
          button.onclick = () => {
            dialog.close();
            inspect(side, part);
          };
          article.append(button);
        }
        list.append(article);
      }
      section.append(list);
      elements.push(section);
    }
    content.replaceChildren(...elements);
  }

  opener.onclick = () => {
    render();
    dialog.showModal();
    content.scrollTop = 0;
  };
  close.onclick = () => dialog.close();
}
