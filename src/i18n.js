import { englishParts } from '../devices/e5071c.en.js';

const english = {
  '练习设备与原厂帮助': 'Training DUT and Keysight help',
  '模拟被测件': 'Simulated DUT',
  '载入原厂带通练习设置': 'Load Keysight band-pass example settings',
  '当前菜单的原厂帮助': 'Keysight help for this menu',
  'N4691B 电子校准件接线': 'N4691B ECal connections',
  '连接 USB 和两个不同的射频测试口，然后按 Cal → ECal → 2-Port ECal。': 'Connect USB and two different RF test ports, then choose Cal → ECal → 2-Port ECal.',
  '校准附件': 'Calibration accessories',
  '模拟操作': 'Operate simulator',
  '模拟测量': 'Simulated measurement',
  '返回结构图谱': 'Return to atlas',
  '发送下降沿': 'Send falling edge',
  '发送上升沿': 'Send rising edge',
  '模拟触发输入': 'Simulated trigger inputs',
  '功能说明': 'Feature guide',
  '关闭': 'Close',
  '射频仪器图谱': 'RF Instrument Atlas',
  'E5071C · 射频仪器图谱': 'E5071C · RF Instrument Atlas',
  'Keysight ENA 矢量网络分析仪': 'Keysight ENA Vector Network Analyzer',
  '4K5 · 四端口 · 300 kHz–20 GHz': '4K5 · Four ports · 300 kHz–20 GHz',
  '界面语言': 'Interface language',
  '部件目录': 'Parts catalog',
  '部件详情': 'Part details',
  '仪器三维模型': '3D instrument model',
  '旋转查看仪器模型': 'Rotate to inspect the instrument',
  '浏览器未能开启 WebGL。请在启用硬件加速的浏览器中打开。': 'WebGL is unavailable. Open this file in a browser with hardware acceleration enabled.',
  '爆炸控制': 'Exploded view controls',
  '透视': 'Perspective',
  '顶视': 'Top',
  '前面板特写': 'Front panel close-up',
  '后面板特写': 'Rear panel close-up',
  '隐藏外罩': 'Hide cover',
  '显示外罩': 'Show cover',
  '维修图重建 · 内部尺寸与走线近似': 'Reconstructed from service drawings · Internal dimensions and routing are approximate',
  '整机': 'Assembled',
  '总成分离': 'Separate assemblies',
  '部件展开': 'Explode parts',
  '展开程度': 'Explode amount',
  '单独查看': 'Isolate part',
  '返回整机视图': 'Return to assembly',
  '隐藏该层': 'Hide layer',
  '显示该层': 'Show layer',
  '前面板': 'Front panel',
  '后面板': 'Rear panel',
  '机箱': 'Chassis',
  '射频组件': 'RF assemblies',
  '数字控制': 'Digital control',
  '供电与散热': 'Power and cooling',
  '线缆': 'Cables',
  '显示与电源': 'Display and power',
  '型号选件': 'Hardware options',
  '接口与其他部件': 'Connectors and other parts',
  '散热与铭牌': 'Ventilation and nameplate',
  '选配': 'Optional'
};

export function translate(text, language) {
  return language === 'en' ? (english[text] ?? text) : text;
}

export function partText(part, language) {
  if (language !== 'en') return part;
  const [name, detail] = englishParts[part.id] ?? [];
  const ref = part.ref
    .replace('Keysight 前面板说明', 'Keysight front panel reference')
    .replace('Keysight 后面板说明', 'Keysight rear panel reference')
    .replace('前面板', 'Front panel')
    .replace('维修指南', 'Service Guide')
    .replace('规格书', 'Data Sheet')
    .replace(/第\s*(\d+)\s*章/g, 'Chapter $1')
    .replace(/图\s*/g, 'Fig. ')
    .replace(/表\s*/g, 'Table ')
    .replace(/项\s*/g, 'Item ')
    .replace(/\s*至\s*/g, ' to ')
    .replace(/、/g, ', ');
  return { name: part.nameEn ?? name ?? part.name, detail: part.detailEn ?? detail ?? part.detail, ref };
}




