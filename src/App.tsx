import { Layout } from './components/Layout';
import { Tour } from './components/Tour';
import { useRoute } from './lib/router';
import { Agenda } from './pages/Agenda';
import { AreaDetail } from './pages/AreaDetail';
import { Areas } from './pages/Areas';
import { Finance } from './pages/Finance';
import { Focus } from './pages/Focus';
import { Gym } from './pages/Gym';
import { Hero } from './pages/Hero';
import { More } from './pages/More';
import { Onboarding } from './pages/Onboarding';
import { Progress } from './pages/Progress';
import { Settings } from './pages/Settings';
import { Today } from './pages/Today';
import { useReminders } from './lib/reminders';
import { useStore } from './store';

export default function App() {
  const { state, dispatch } = useStore();
  const route = useRoute();
  useReminders(state);

  if (!state.settings.onboarded) return <Onboarding />;

  return (
    <Layout route={route}>
      {route.page === 'today' && <Today />}
      {route.page === 'today' && !state.settings.tourDone && <Tour onDone={() => dispatch({ type: 'SETTINGS', patch: { tourDone: true } })} />}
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
    </Layout>
  );
}
