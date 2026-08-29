import { KioskProvider } from './context/KioskContext';
import { KioskLayout } from './components/layout/KioskLayout';

export function App() {
  return (
    <KioskProvider>
      <KioskLayout />
    </KioskProvider>
  );
}

export default App;
