import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import RouteMarker from './RouteMarker';

// Renders `element` at `path` inside a router. Other routes render a marker,
// so tests can assert navigation: screen.getByText('route:/login').
export function renderWithRouter(element, { path = '/', url = path } = {}) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path={path} element={element} />
        <Route path="*" element={<RouteMarker />} />
      </Routes>
    </MemoryRouter>,
  );
}
