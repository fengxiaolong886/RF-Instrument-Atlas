const base='https://helpfiles.keysight.com/csg/e5071c/';
const setup='measurement/setting_measurement_conditions/';
const analyze='measurement/data_analysis/';
const command='programming/command_reference/command_finder/';
const urls={
  'Meas':setup+'selecting_measurement_parameters.htm',
  'Format':setup+'selecting_a_data_format.htm',
  'Stimulus':setup+'setting_stimulus_conditions.htm',
  'Sweep Setup':setup+'setting_stimulus_conditions.htm',
  'Sweep Type':setup+'setting_stimulus_conditions.htm',
  'Segment Display':'measurement/optimizing_measurements/performing_a_segment_by_segment_sweep_segment_sweep.htm',
  'Trigger':'measurement/making_measurements/setting_up_the_trigger_and_making_measurements.htm',
  'Average':command+'average.htm',
  'Scale':command+'scale.htm',
  'Display':setup+'setting_channels_and_traces.htm',
  'Marker':analyze+'analyzing_data_on_the_trace_using_the_marker.htm',
  'Marker Search':command+'marker_search.htm',
  'Marker Fctn':command+'page.htm',
  'Cal':'measurement/calibration/calibration.htm',
  'ECal Assistant':'measurement/calibration/calibration_with_ecal_%28electronic_calibration%29/full_3_port_and_full_4_port_calibration_using_2_port_ecal.htm',
  'ECal':'measurement/calibration/calibration_with_ecal_%28electronic_calibration%29/connecting_ecal_to_e5071c.htm',
  'Port Extensions':'measurement/optimizing_measurements/improving_phase_measurement_accuracy.htm',
  'Fixture Simulator':'programming/remote_control/analyzing_data/analysis_using_the_fixture_simulator.htm',
  'Gating':'measurement_with_options/time_domain_analysis/deleting_unnecessary_data_in_time_domain_gating.htm',
  'Transform':'measurement_with_options/time_domain_analysis/transformation_to_time_domain.htm',
  'Conversion':analyze+'performing_parameter_conversion_of_measurement_results.htm',
  'Limit Test':analyze+'limit_test.htm',
  'Save/Recall':'measurement/data_output/saving_and_recalling_instrument_state.htm',
  'Preset':'setting_control_functions/setting_the_preset_function.htm',
  'System':'overview/front_panel_names_and_functions_of_parts.htm'
};

export function helpUrl(menu, parents = []) {
  const path=[menu,...parents.toReversed()].map(name=>urls[name]).find(Boolean);
  return base+(path??'home.htm');
}

