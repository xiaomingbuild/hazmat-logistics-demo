// Route key → page component. Every page in the registry has its own component;
// a key without one is a programming error caught by the page test.
import React from 'react';
import {ArchivesPage} from './archives/ArchivesPage.jsx';
import {WaybillsPage} from './waybills/WaybillsPage.jsx';
import {ParkPage} from './park/ParkPage.jsx';
import {DriverPage} from './driver/DriverPage.jsx';
import {MonitorPage} from './monitor/MonitorPage.jsx';
import {AlertsPage} from './alerts/AlertsPage.jsx';
import {CockpitPage} from './cockpit/CockpitPage.jsx';
import {DispatchPage} from './dispatch/DispatchPage.jsx';
import {CostsPage} from './costs/CostsPage.jsx';
import {PanoramaPage} from './panorama/PanoramaPage.jsx';
import {EscortPage} from './escort/EscortPage.jsx';
import {CatalogPage} from './catalog/CatalogPage.jsx';
import {PlannedPage} from './planned/PlannedPage.jsx';
import {ContactGate} from '../shell/ContactGate.jsx';
import {ProfilePage} from './profile/ProfilePage.jsx';

// Public edition: gated pages show the contact page instead (public-edition.mjs).
const Gated = ({page}) => <ContactGate code={page.key} name={page.title} />;

export const PAGE_COMPONENTS = {
  dispatch: DispatchPage,
  cockpit: CockpitPage,
  costs: CostsPage,
  reports: Gated,
  evaluation: Gated,
  panorama: PanoramaPage,
  profile: ProfilePage,
  archives: ArchivesPage,
  waybills: WaybillsPage,
  park: ParkPage,
  monitor: MonitorPage,
  alerts: AlertsPage,
  escort: EscortPage,
  credit: Gated,
  joint: Gated,
  rules: Gated,
  ai: Gated,
  catalog: CatalogPage,
  driver: DriverPage,
  'plan-freight': PlannedPage,
  'plan-passenger': PlannedPage,
  'plan-coldchain': PlannedPage,
  'plan-info': PlannedPage,
  'plan-service': PlannedPage,
  'plan-eco': PlannedPage,
};

export function componentFor(key) {
  return PAGE_COMPONENTS[key];
}

export const isBuilt = key => Boolean(PAGE_COMPONENTS[key]);
