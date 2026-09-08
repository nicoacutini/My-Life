import { Layout } from './components/Layout';
import { useRoute } from './lib/router';
import { AreaDetail } from './pages/AreaDetail';
import { Areas } from './pages/Areas';
import { Onboarding } from './pages/Onboarding';
import { Review } from './pages/Review';
import { Settings } from './pages/Settings';
import { Today } from './pages/Today';
import { Wheel } from './pages/Wheel';
import { useStore } from './store';

export default function App() {
  const { state } = useStore();
  const route = useRoute();

  if (!state.settings.onboarded) return <Onboarding />;

  return (
    <Layout route={route}>
      {route.page === 'today' && <Today />}
      {route.page === 'areas' && <Areas />}
      {route.page === 'area' && <AreaDetail key={route.id} id={route.id} />}
      {route.page === 'wheel' && <Wheel />}
      {route.page === 'review' && <Review />}
      {route.page === 'settings' && <Settings />}
    </Layout>
  );
}
