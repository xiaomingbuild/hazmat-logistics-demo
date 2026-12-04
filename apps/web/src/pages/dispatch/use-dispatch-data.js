// Everything the dispatch screen shows, derived once per state change.
import {useMemo} from 'react';
import {agentCounts, agentEvents, stageFigures, tickerItems} from '../../domain/dispatch-view.mjs';
import {alarmTypesToday, alertLevelsToday} from '../../domain/dispatch-charts.mjs';
import {codePanels, districtToday, hourlyToday} from '../../domain/overview.mjs';

const OPEN = new Set(['待处置', '处置中']);

export function useDispatchData(state) {
  return useMemo(() => {
    const open = new Set(state.alarms.filter(a => OPEN.has(a.status)).map(a => a.vehicleId));
    return {
      events: agentEvents(state),
      figures: stageFigures(state),
      counts: agentCounts(state),
      ticker: tickerItems(state),
      levels: alertLevelsToday(state),
      types: alarmTypesToday(state),
      hours: hourlyToday(state),
      districts: districtToday(state),
      codes: codePanels(state),
      // The 3D view shows vehicles on the road and any with an open alarm.
      shown: state.vehicles.filter(v => v.state === '在途' || open.has(v.id)),
    };
  }, [state]);
}
