export const ecalSource = 'https://www.keysight.com/py/en/assets/9018-03493/reference-guides/9018-03493.pdf';

export const ecalParts = [
  ['ecal', 'Agilent N4691B 电子校准模块', 'Agilent N4691B ECal module', 'ecalBody', [-0.79,1.23,1.94],
    '实拍第三张所示的两端口电子校准件，频率范围为 300 kHz–26.5 GHz。上盖的标贴和外露连接件按实拍重建，外部转接头仅表示照片中的装配。', 'Two-port 300 kHz–26.5 GHz electronic calibration module shown in photo 3. The labels and visible connectors follow the photo. The outer adapters illustrate the photographed assembly.'],
  ['ecal-b', 'ECal Port B（左）', 'ECal Port B (left)', 'ecalB', [-1.07,1.26,2.17],
    '铭牌朝上时，照片左侧为 Port B。通过射频线接到需要校准的一个测试端口。', 'Port B is on the left with the label facing up. Connect it to one of the test ports to calibrate.'],
  ['ecal-a', 'ECal Port A（右）', 'ECal Port A (right)', 'ecalA', [-0.51,1.26,2.17],
    '铭牌朝上时，照片右侧为 Port A，带金色锁紧环。通过射频线接到另一个测试端口。', 'Port A is on the right with the label facing up and has a gold coupling collar. Connect it to the other test port.'],
  ['ecal-usb', 'ECal USB', 'ECal USB', 'ecalUSB', [-0.79,1.26,1.50],
    '模块顶部的 USB 连接，用于供电和通信。连接仪器的 USB 主机口，随后在 Cal → ECal 选择校准。', 'The module’s top USB connection provides power and communication. Connect it to an analyzer USB host port, then select calibration under Cal → ECal.']
].map(([id,name,nameEn,shape,home,detail,detailEn])=>({
  id,name,nameEn,shape,home,detail,detailEn,source:'ecal',ref:'Agilent N469xA/B ECal Reference Guide',
  parent:id === 'ecal' ? undefined : 'ecal',layer:'校准附件',offset:id === 'ecal' ? [-1.15,1.08,0.14] : [0,0,0]
}));

