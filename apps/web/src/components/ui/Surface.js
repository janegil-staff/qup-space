// apps/web/src/components/ui/Surface.js
'use client';

import { createContext, useContext } from 'react';

/*
 * Which background the shared controls sit on. The app itself is light; the public and
 * auth pages are a deep "night" indigo. Wrap a subtree in <NightSurface> and Button,
 * Input, Field, FormError and friends switch to their dark styles without extra props.
 */
const SurfaceContext = createContext('light');

export function NightSurface({ children }) {
  return <SurfaceContext.Provider value="night">{children}</SurfaceContext.Provider>;
}

export function useNight() {
  return useContext(SurfaceContext) === 'night';
}
