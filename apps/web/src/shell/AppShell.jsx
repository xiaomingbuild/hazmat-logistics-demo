// Application shell: sidebar, top bar and the routed page. Full-screen pages (the
// command centre) render without the shell but keep the same role and tools.
import React, {useEffect, useState} from 'react';
import {Drawer, Layout} from 'antd';
import {tokens} from '../../design-system/theme.jsx';
import {pageAllowed, pageByKey} from '../domain/pages.mjs';
import {roleById} from '../domain/roles.mjs';
import {componentFor, isBuilt} from '../pages/registry.jsx';
import {useStore} from './StoreProvider.jsx';
import {navigate, useRoute} from './router.js';
import {SideNav} from './SideNav.jsx';
import {TopBar} from './TopBar.jsx';
import {FunctionSearch} from './FunctionSearch.jsx';
import {DemoTools} from './DemoTools.jsx';
import {DemoScenarios} from './DemoScenarios.jsx';
import {DemoMainline} from './DemoMainline.jsx';
import {NarrationPanel} from './NarrationPanel.jsx';
import {useNarration} from './useNarration.js';
import {ErrorBoundary, Forbidden} from './ErrorPages.jsx';
import {ContactGate} from './ContactGate.jsx';

export function AppShell() {
  const {state, role, setRole, reset} = useStore();
  const route = useRoute();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [narration, setNarration] = useNarration();
  const page = pageByKey(route.page);
  const allowed = pageAllowed(page, role.id);
  const goHome = () => navigate(role.home);

  // An empty hash opens the role's home page without adding a history entry.
  useEffect(() => {
    if (route.page) return;
    history.replaceState(null, '', `#/${role.home}`);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  }, [route.page, role.home]);

  const openPage = key => {
    setMenuOpen(false);
    navigate(key);
  };
  const changeRole = id => {
    setRole(id);
    navigate(roleById(id).home);
  };
  // A presenter step: switch to the step's role and open its page (and, for the
  // driver phone, sign it in as the scenario's driver).
  const goStep = step => {
    setToolsOpen(false);
    setRole(step.role);
    if (step.phone) sessionStorage.setItem('hz-demo-view:driver:id', JSON.stringify(step.phone));
    navigate(step.page, step.id);
  };
  const tools = (
    <DemoTools
      open={toolsOpen}
      onClose={() => setToolsOpen(false)}
      roleId={role.id}
      onRoleChange={changeRole}
      onReset={reset}
      now={state.now}
      narration={narration}
      onNarration={setNarration}
    >
      <DemoMainline onGo={goStep} />
      <DemoScenarios onGo={goStep} />
    </DemoTools>
  );

  const body = renderPage({route, page, allowed, role, goHome, onTools: () => setToolsOpen(true)});

  if (page?.fullscreen && allowed && isBuilt(page.key)) {
    return (
      <>
        {body}
        {tools}
        {narration && <NarrationPanel page={page} onClose={() => setNarration(false)} />}
      </>
    );
  }

  const nav = <SideNav roleId={role.id} activePage={page?.key} onOpen={openPage} />;
  return (
    <Layout className="shell">
      <Layout.Sider width={tokens.layout.sidebar} className="desktop-nav" theme="dark">
        {nav}
      </Layout.Sider>
      <Drawer
        title="功能导航"
        placement="left"
        size={tokens.layout.sidebar}
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        rootClassName="navigation-drawer"
        classNames={{body: 'navigation-drawer-body'}}
      >
        {nav}
      </Drawer>
      {/* A dark page (the dispatch screen) gets a dark top bar too. */}
      <Layout className={page?.dark && allowed ? 'main-layout is-dark' : 'main-layout'}>
        <TopBar
          page={page}
          crumb={crumbLabel(state, page, route.id)}
          roleId={role.id}
          onRoleChange={changeRole}
          onSearch={() => setSearchOpen(true)}
          onTools={() => setToolsOpen(true)}
          onMenu={() => setMenuOpen(true)}
        />
        <Layout.Content className="workspace" data-page={page?.key || 'none'}>
          {body}
        </Layout.Content>
      </Layout>
      <FunctionSearch open={searchOpen} roleId={role.id} onClose={() => setSearchOpen(false)} onOpen={openPage} />
      {tools}
      {narration && allowed && <NarrationPanel page={page} onClose={() => setNarration(false)} />}
    </Layout>
  );
}

function renderPage({route, page, allowed, role, goHome, onTools}) {
  if (!route.page) return null;
  // Public edition: unknown addresses show the contact page too.
  if (!page) return <ContactGate code={null} name={null} />;
  if (!allowed) return <Forbidden roleName={role.name} onHome={goHome} />;
  const Page = componentFor(page.key);
  return (
    <ErrorBoundary key={page.key}>
      <Page page={page} route={route} onTools={onTools} />
    </ErrorBoundary>
  );
}

// Breadcrumb tail: a profile shows the object's name rather than its id.
function crumbLabel(state, page, id) {
  if (!id || page?.key !== 'profile') return id;
  const found =
    state.enterprises.find(e => e.id === id)?.short ||
    state.vehicles.find(v => v.id === id)?.plate ||
    state.people.find(p => p.id === id)?.name;
  return found || id;
}
