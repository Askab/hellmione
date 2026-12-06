import { useLocation } from 'react-router';

// Stand-in for routes a test doesn't render; shows where the router went.
export default function RouteMarker() {
  const { pathname } = useLocation();
  return <p>route:{pathname}</p>;
}
