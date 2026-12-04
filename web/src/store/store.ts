import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { catalogoReducer } from './catalogoSlice';

const rootReducer = combineReducers({
  catalogo: catalogoReducer,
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
