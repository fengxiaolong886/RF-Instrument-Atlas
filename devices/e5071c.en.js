const navigationUpDown = 'Moves the highlighted menu item up or down. During numeric entry, changes the value in larger steps.';
const usbHost = 'USB Type-A host port for an ECal module, flash drive, compatible printer, or multiport test set.';

export const englishParts = {
  cover: ['Outer cover', 'Upper cover and side skirts modeled from the outline drawing. Hide this part to inspect the interior.'],
  front: ['Front panel assembly', 'Holds the display, knob, keypad, and openings for four test ports.'],
  lcd: ['LCD assembly', 'Inspect how the display assembly is mounted behind the faceplate.'],
  keys: ['Front keypad board', 'E5070-66552. The PCB shape and component placement are illustrative.'],
  frame: ['Chassis and side frames', 'Chassis E5071-60001 and the front frame support and align the assemblies.'],
  rear: ['Rear panel assembly', 'Rear I/O, AC inlet, and ventilation openings. Outline approximated from the dimensional drawing.'],
  power: ['Power supply assembly', 'The high-frequency configuration places the power supply on one side of the rear chassis.'],
  fans: ['Fan assembly', 'The three fan locations follow the top and front photos. Blade and bracket geometry is illustrative.'],
  digital: ['Digital motherboard', 'E5070-62080. Layout follows the MY463 / SG463 top view. Individual components are illustrative.'],
  dsp: ['PCIe DSP board', 'PCB details are illustrative. Placement is based on the digital section in the service guide.'],
  io: ['Handler I/O board', 'A23, E5070-66625. PCB details are illustrative.'],
  analog: ['Analog motherboard', 'A50, E5070-66650. The on-board components shown are illustrative.'],
  distribution: ['Distributor module', 'A4, E5071-61184. Visible in the service guide’s front view.'],
  imix: ['IMIX module', '5087-7747. Position is based on the front photo of the high-frequency configuration.'],
  doubler: ['Doubler module', 'A86, E5071-62186.'],
  cable1: ['Semi-rigid coax ①', 'E5071-61661. Routing is based on the photograph. Bend radii and terminations are illustrative.'],
  cable2: ['Semi-rigid coax ②', 'E5071-61663. The high-frequency four-port front photo gives a routing reference. The modeled route is approximate.'],

  'front-channel-prev': [null, 'Selects the previous measurement channel. Sweep range and calibration settings follow the active channel.'],
  'front-channel-next': [null, 'Selects the next measurement channel.'],
  'front-trace-prev': [null, 'Selects the previous measurement trace in the active channel.'],
  'front-trace-next': [null, 'Selects the next trace in the active channel. Measurement parameters and display format can be set per trace.'],
  'front-channel-max': [null, 'Toggles the active channel between split-screen and maximized views. Other enabled channels can continue measuring.'],
  'front-trace-max': [null, 'Toggles the maximized view of the active trace within the current channel.'],
  'front-meas': [null, 'Selects the quantity for the active trace, such as S11 reflection or S21 forward transmission.'],
  'front-format': [null, 'Chooses a trace format, such as log magnitude, phase, or Smith chart.'],
  'front-scale': [null, 'Sets scale per division, reference level, electrical delay, and phase offset.'],
  'front-display': [null, 'Manages channel and trace counts, screen layout, and trace math.'],
  'front-avg': [null, 'Sets sweep averaging, smoothing, and IF bandwidth.'],
  'front-cal': [null, 'Opens the calibration menu to run calibration, control error correction, and select a calibration kit.'],
  'front-start': [null, 'Sets the start of the sweep range in the active channel.'],
  'front-stop': [null, 'Sets the end of the sweep range in the active channel.'],
  'front-center': [null, 'Sets the center of the sweep range in the active channel.'],
  'front-span': [null, 'Sets the width of the sweep range in the active channel.'],
  'front-sweep-setup': [null, 'Sets sweep type, source power, sweep time, and number of measurement points.'],
  'front-trigger': [null, 'Selects the trigger source and per-channel trigger mode. Supports the rear external trigger input.'],
  'front-nav-up': ['Up arrow', navigationUpDown],
  'front-nav-down': ['Down arrow', navigationUpDown],
  'front-nav-left': ['Left arrow', 'Moves up one menu level or moves the cursor one character left during numeric entry.'],
  'front-nav-right': ['Right arrow', 'Moves down one menu level or moves the cursor one character right during numeric entry.'],
  'front-enter': [null, 'Executes the selected softkey or confirms the entered value.'],
  'front-g-n': [null, 'Applies G (10⁹) or n (10⁻⁹) and confirms the value. The instrument chooses the prefix for the current parameter.'],
  'front-m-u': [null, 'Applies M (10⁶) or µ (10⁻⁶), as appropriate, and confirms the value.'],
  'front-k-m': [null, 'Applies k (10³) or m (10⁻³), as appropriate, and confirms the value.'],
  'front-sign': ['Sign / Backspace', 'Changes the sign when the entry field is empty. Once a value has been entered, deletes the character before the cursor.'],
  'front-x1': [null, 'Confirms the entered value in the current parameter’s base unit.'],
  'front-entry-off': [null, 'Closes the entry bar or cancels a dialog. When neither is open, toggles the softkey menu.'],
  'front-focus': [null, 'Moves focus among softkey menus, the entry bar, and tables.'],
  'front-help': [null, 'Opens the E5071C on-instrument help.'],
  'front-marker': [null, 'Adds, moves, or disables markers on the active trace. Up to 10 markers can be set on each trace.'],
  'front-marker-search': [null, 'Finds peaks, minima, target values, or bandwidth features.'],
  'front-marker-fctn': [null, 'Sets marker coupling and search range, and displays trace statistics.'],
  'front-analysis': [null, 'Opens analysis functions such as the fixture simulator.'],
  'front-macro-setup': [null, 'Opens VBA macro setup to edit, load, or save a project.'],
  'front-macro-run': [null, 'Runs the Main procedure in Module1 of the current VBA project.'],
  'front-macro-break': [null, 'Stops a running VBA procedure.'],
  'front-save-recall': [null, 'Saves or recalls instrument state, calibration, or trace data.'],
  'front-system': [null, 'Captures the screen to the clipboard and opens the System menu for actions such as exporting or printing it, or setting up limit tests.'],
  'front-preset': [null, 'Opens the Preset menu. Confirming restores the analyzer’s preset measurement state.'],
  'front-knob': ['Navigation knob', 'Turn it to browse softkeys or make fine numeric adjustments. Press it to execute the selection or confirm entry.'],
  'front-standby': ['Standby switch', 'Powers on the instrument or starts a normal shutdown. Use this switch to let the system finish shutting down and enter standby.'],
  'front-touchscreen': ['LCD touchscreen', '10.4-inch TFT touchscreen for S-parameter traces, scales, settings, and touch-selectable softkeys.'],
  'front-hdd': ['Front bay cover', 'Closed upper-right bay cover with the yellow label visible in the reference photo. The bay contents are not visible.'],
  'front-ground': ['Chassis ground terminal', 'A chassis ground connection for a banana plug.'],

  'rear-handler': [null, '36-pin ribbon connector for a production handler. Exchanges test sequence and result signals with external equipment.'],
  'rear-lan': ['LAN port', '8-pin RJ-45 with 10Base-T/100Base-TX auto-negotiation for network access and remote control.'],
  'rear-vga': ['Video (VGA output)', '15-pin female VGA connector. On rear panels up through MY466/SG466, it outputs the analyzer display to an external monitor.'],
  'rear-gpib': ['GPIB interface', 'IEEE 488 instrument bus for controlling the E5071C from an external controller.'],
  'rear-ext-in': [null, 'Female BNC for a TTL trigger signal. Select External as the source in the Trigger menu.'],
  'rear-ext-out': [null, 'Female BNC that outputs a trigger pulse before or after a measurement point. Polarity and timing are set in the Trigger menu.'],
  'rear-line-switch': ['Line power switch', 'Keep this rear AC switch in the I position during normal operation. Use the front Standby switch for normal shutdown.'],
  'rear-ac': ['LINE AC inlet', 'Three-pin grounded inlet for the specified protective-earth power cord.'],
  'rear-oven': ['Ref Oven output', 'Option 1E5 only. Supplies a stable 10 MHz reference. The manufacturer specifies using the supplied BNC cable to connect it to Ref In.'],
  'rear-ref-in': ['Ref In (external reference)', 'Female BNC for locking the analyzer to a 10 MHz external reference. The analyzer locks automatically when a reference is present. ExtRef indicates lock status.'],
  'rear-ref-out': ['Ref Out (internal reference)', 'Female BNC that supplies the internal 10 MHz reference for synchronizing another instrument. Typical impedance is 50 Ω.'],
  'rear-usbtmc': ['USB Remote (USBTMC)', 'Female USB Type-B port with USB 2.0 and USBTMC-USB488 for instrument control from a computer.'],
  'rear-fan': ['Rear exhaust vent', 'Exhausts hot air from the power supply area and chassis. Located near the AC inlet.'],
  'rear-serial': ['Instrument nameplate', 'Shows model, serial number, and factory-installed options. The markings on this model are illustrative.']
};

for (const digit of '0123456789.') {
  const id = digit === '.' ? 'decimal' : digit;
  englishParts['front-' + id] = [null, 'Enters this character at the cursor in the active numeric entry field.'];
}

for (const number of [1, 2, 3, 4]) {
  englishParts['rx' + number] = ['Port ' + number + ' receiver assembly', 'Receiver module for the four-port configuration. The front connector is shown with the module.'];
  englishParts['line' + (number - 1)] = ['Port ' + number + ' semi-rigid coax', 'E5071-61643, listed in quantity four. Relative position is based on the photo. Inspect the actual instrument to verify the terminations.'];
  englishParts['front-rf-' + number] = ['Port ' + number + ' RF test port', '50 Ω, 3.5 mm male connector on the 4K5, covering 300 kHz to 20 GHz. Connect the DUT or calibrated test cable here. The port can source stimulus and receive reflection or transmission signals. The yellow LED indicates active output.'];
  englishParts['rear-usb-' + number] = ['Rear USB ' + number, usbHost];
  englishParts['rear-bias-' + number] = ['Bias In ' + number, 'Supplies DC bias to the corresponding 4K5 test port through the built-in bias tee. Check the instrument specifications for wiring and ratings.'];
  englishParts['rear-fuse-' + number] = ['Bias Fuse ' + number, 'Fuse holder for the corresponding bias input. The service guide lists 0.5 A / 125 V, part number 2110-0046.'];
}

for (const number of [1, 2]) {
  englishParts['synth' + (number - 1)] = ['Synthesizer board ' + number, 'A1, E5071-62091. The front view of the high-frequency configuration lists two.'];
  englishParts['front-usb-' + number] = ['Front USB ' + number, usbHost];
  englishParts['front-probe-' + number] = ['Probe Power ' + number, 'Supplies an external active probe. Check probe compatibility and the pinout and supply ratings in the manual.'];
  englishParts['rear-aux-' + number] = ['Aux In ' + number, 'Auxiliary input for measuring an external DC signal.'];
}

