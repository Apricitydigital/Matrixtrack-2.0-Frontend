import './styles/intelligence.css';
import {initializeTheme} from './components/common/ThemeToggle';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './styles/commissioner-insight.css';
import './styles/commissioner-overview.css';
import './styles/inspection-targets.css';
import './styles/insight-history-map.css';

import './styles/themes.css';
import './styles/visual-charts.css';
import './styles/visual-reports.css';
import './styles/dashboard-insights.css';
import './styles/ward-employee-beats.css';
initializeTheme();
createRoot(document.getElementById('root')!).render(<App />);
import './styles/ulb-dashboard.css';
import './styles/plant-ui.css';
