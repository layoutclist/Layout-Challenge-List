import List from './pages/List.js';
import Packs from './pages/packs.js';
import PendantList from './pages/PendantList.js';
import Leaderboard from './pages/Leaderboard.js';
import Roulette from './pages/Roulette.js';
    /** don't delete stuff brakes */
import Placeholder from '.pages/Placeholder.js';

export default [
    { path: '/', component: List },
    { path: '/packs', component: Packs },
    { path: '/pendant', component: PendantList },
    { path: '/leaderboard', component: Leaderboard },
    { path: '/roulette', component: Roulette },
        /** don't delete stuff brakes */
    { path: '/placeholder', component: Placeholder },
];
