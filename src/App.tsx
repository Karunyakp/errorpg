import { useEffect, useState } from 'react';
import { classifyPath } from './utils/routing';
import { NotFoundExperience } from './components/NotFoundExperience';
import { VillageHome } from './components/VillageHome';
import { ThreeVillageGame } from './components/ThreeVillageGame';

interface ServerRouteBootstrap {
  isNotFound: boolean;
  statusCode: number;
  requestedPath: string;
  routeKind: 'home' | 'village-3d' | 'not-found' | 'not-found-showcase';
}

declare global {
  interface Window {
    __MALLOW_INITIAL_ROUTE__?: ServerRouteBootstrap;
  }
}

function getInitialRoute(): {
  kind: 'home' | 'village-3d' | 'not-found' | 'not-found-showcase';
  path: string;
  isLiveHttp404: boolean;
} {
  if (typeof window === 'undefined') {
    return { kind: 'not-found-showcase', path: '/clover-lane', isLiveHttp404: false };
  }
  const boot = window.__MALLOW_INITIAL_ROUTE__;
  if (boot && boot.requestedPath === window.location.pathname) {
    return {
      kind: boot.routeKind,
      path: boot.routeKind === 'not-found-showcase' ? '/clover-lane' : boot.requestedPath,
      isLiveHttp404: boot.statusCode === 404,
    };
  }
  const classified = classifyPath(window.location.pathname);
  if (classified.kind === 'home' || classified.kind === 'village-3d') {
    return { kind: classified.kind, path: classified.normalizedPath, isLiveHttp404: false };
  }
  if (classified.kind === 'not-found-showcase') {
    return { kind: 'not-found-showcase', path: '/clover-lane', isLiveHttp404: false };
  }
  return { kind: 'not-found', path: window.location.pathname, isLiveHttp404: true };
}

export default function App() {
  const [route, setRoute] = useState(getInitialRoute);
  const [show3DModal, setShow3DModal] = useState(false);

  const autostart3D =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  useEffect(() => {
    const onPopState = () => {
      setRoute(getInitialRoute());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const open3DVillage = () => {
    setShow3DModal(true);
  };

  const close3DVillage = () => {
    if (route.kind === 'village-3d') {
      window.location.assign('/home');
      return;
    }
    setShow3DModal(false);
  };

  // Direct /village-3d route renders the interactive 3D village full-screen
  if (route.kind === 'village-3d' || show3DModal) {
    return (
      <ThreeVillageGame
        onExit={close3DVillage}
        autostart={autostart3D}
      />
    );
  }

  if (route.kind === 'home') {
    return <VillageHome onEnter3DVillage={open3DVillage} />;
  }

  return (
    <NotFoundExperience
      requestedPath={route.path}
      isLiveHttp404={route.isLiveHttp404}
      onEnter3DVillage={open3DVillage}
    />
  );
}

