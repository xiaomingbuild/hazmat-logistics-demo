// The mainline order: 马某军 drives 示C·模0101 with methanol from the park to
// the East district by the ring road. Shared by the mainline and the scenarios.
export const MAINLINE_VEHICLE = 'V001';
export const MAINLINE_DRIVER = 'D001';

export const MAINLINE_INPUT = {
  shipper: '汀岚化工有限公司',
  consignee: '澜峡精细化工有限公司',
  unloadPlace: '东区',
  mediumId: 'methanol',
  quantity: 28,
  vehicleId: MAINLINE_VEHICLE,
  driverId: MAINLINE_DRIVER,
  escortMode: '电子押运',
  routeId: 'R-E-S',
  type: '一装一卸',
};
