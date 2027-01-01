// Placement may be pending after a song change, or tracking may have been lost.
// The measured athlete still owns the clock, but supplies no scoring evidence.
export function webcamPlayInput(input, model, equipmentReady, webcamEquipmentConfigIdentity) {
  if (!model?.calibrationId) return input;
  if (equipmentReady && input.latestEvidence?.provenance === 'measured' &&
      !input.tracking.anchorsFrozen && !input.tracking.gameplayPaused &&
      !input.tracking.freshCalibrationRequired && !input.countdownFrozen &&
      ['countdown', 'ready'].includes(input.calibration.readiness)) return input;
  return {
    webcamTrackingAbsent: true, webcamEquipmentConfigIdentity, sourceIdentity: input.sourceIdentity,
    calibration: {calibrationId: input.calibration.calibrationId ?? model.calibrationId, readiness: 'ready'},
    tracking: {gameplayPaused: false, freshCalibrationRequired: false}, countdownFrozen: false,
    latestEvidence: null, straightQualifications: []
  };
}
