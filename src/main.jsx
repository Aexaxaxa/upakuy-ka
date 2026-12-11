import React from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, useLocation, useNavigate, matchRoutes } from 'react-router-dom';
import { App, routeTable } from './App.jsx';
import './styles.css';
const routes = routeTable.map(([path, page]) => ({ path, page }));
function RouterApp() { const location = useLocation(); const navigate = useNavigate(); const match = matchRoutes(routes, location)?.at(-1); return <App page={match?.route.page || 'notfound'} id={match?.params.id} path={location.pathname} navigate={navigate}/>; }
createRoot(document.getElementById('root')).render(<HashRouter>
        <RouterApp />
      </HashRouter>);
