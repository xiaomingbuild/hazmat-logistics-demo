// The closed loop on the command centre: where the mainline waybill is, and how
// often credit codes have stopped a waybill or a vehicle (the feedback edge).
import {currentStep, mainlineWaybill, STEPS} from './mainline.mjs';
import {feedbackStats} from './credit-view.mjs';

export function loopView(state) {
  const wb = mainlineWaybill(state);
  return {
    waybillNo: wb?.no || null,
    plate: wb?.plate || '示C·模0101',
    step: currentStep(state),
    steps: STEPS.map(s => s.name),
    feedback: feedbackStats(state),
  };
}
