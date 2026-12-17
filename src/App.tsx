import { lazy, Suspense } from 'react';
import { Layout } from './components/Layout';
import { Tour } from './components/Tour';
import { APP_VERSION, WhatsNew } from './components/WhatsNew';
import { useRoute } from './lib/router';
import { Areas } from './pages/Areas';
import { More } from './pages/More';
import { Onboarding } from './pages/Onboarding';
import { Today } from './pages/Today';
import { useReminders } from './lib/reminders';
import { useStore } from './store';

// Pantallas que se cargan cuando se abren: la primera carga queda más liviana en el celular.
const Agenda = lazy(() => import('./pages/Agenda').then((m) => ({ default: m.Agenda })));
const AreaDetail = lazy(() => import('./pages/AreaDetail').then((m) => ({ default: m.AreaDetail })));
const Finance = lazy(() => import('./pages/Finance').then((m) => ({ default: m.Finance })));
const Focus = lazy(() => import('./pages/Focus').then((m) => ({ default: m.Focus })));
const Gym = lazy(() => import('./pages/Gym').then((m) => ({ default: m.Gym })));
const Hero = lazy(() => import('./pages/Hero').then((m) => ({ default: m.Hero })));
const Settings = lazy(() => import('./pages/Settings').then((m) => ({ default: m.Settings })));
const Progress = lazy(() => import('./pages/Progress').then((m) => ({ default: m.Progress })));

export default function App() {
  const { state, dispatch } = useStore();
  const route = useRoute();
  useReminders(state);

  if (!state.settings.onboarded) return <Onboarding />;

  return (
    <Layout route={route}>
      <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      {route.page === 'today' && <Today />}
      {route.page === 'today' && !state.settings.tourDone && <Tour onDone={() => dispatch({ type: 'SETTINGS', patch: { tourDone: true, seenVersion: APP_VERSION } })} />}
      {/* Quien ya usaba la app ve las novedades una vez; quien recién empieza ya tiene el recorrido. */}
      {route.page === 'today' && state.settings.tourDone && state.settings.seenVersion !== APP_VERSION && (
        <WhatsNew onClose={() => dispatch({ type: 'SETTINGS', patch: { seenVersion: APP_VERSION } })} />
      )}
      {route.page === 'agenda' && <Agenda initialDate={route.date} />}
      {route.page === 'areas' && <Areas />}
      {route.page === 'area' && <AreaDetail key={route.id} id={route.id} />}
      {route.page === 'progress' && <Progress tab={route.tab ?? 'wheel'} />}
      {route.page === 'more' && <More />}
      {route.page === 'finance' && <Finance />}
      {route.page === 'focus' && <Focus taskId={route.taskId} />}
      {route.page === 'settings' && <Settings />}
      {route.page === 'hero' && <Hero />}
      {route.page === 'gym' && <Gym tab={route.tab ?? 'hoy'} id={route.id} />}
      </Suspense>
    </Layout>
  );
}
