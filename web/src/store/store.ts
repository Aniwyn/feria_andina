import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { authReducer } from './authSlice';
import { carritoReducer } from './carritoSlice';
import { catalogoReducer } from './catalogoSlice';

const rootReducer = combineReducers({
  auth: authReducer,
  catalogo: catalogoReducer,
  carrito: carritoReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

export function createAppStore(preloadedState?: Partial<RootState>) {
  return configureStore({
    reducer: rootReducer,
    preloadedState,
  });
}

export const store = createAppStore();

export type AppStore = ReturnType<typeof createAppStore>;
export type AppDispatch = AppStore['dispatch'];
