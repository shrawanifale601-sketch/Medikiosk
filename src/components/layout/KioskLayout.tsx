import React, { useState } from 'react';
import { useKiosk } from '../../context/KioskContext';
import { KioskSidebar } from './KioskSidebar';
import { KioskHeader } from './KioskHeader';
import { AccessibilityOverlay } from '../accessibility/AccessibilityOverlay';
import { AbhaScanScreen } from '../screens/AbhaScanScreen';
import { ClinicalInterviewScreen } from '../screens/ClinicalInterviewScreen';
import { ScanDocumentsScreen } from '../screens/ScanDocumentsScreen';
import { HealthSummaryScreen } from '../screens/HealthSummaryScreen';

export const KioskLayout: React.FC = () => {
  const { step, accessibility } = useKiosk();
  const [isAccessibilityOpen, setIsAccessibilityOpen] = useState(false);

  // Dynamic Text Scaling Class
  const textScaleClass =
    accessibility.textSize === 'large'
      ? 'text-scale-125'
      : accessibility.textSize === 'xlarge'
      ? 'text-scale-150'
      : '';

  return (
    <div
      className={`w-screen h-screen overflow-hidden flex flex-row bg-gradient-to-br from-[#E8F7FA] via-[#D5EEF5] to-[#F8F4EA] ${textScaleClass}`}
    >
      {/* Left Journey Sidebar (15-17% Width) */}
      <KioskSidebar />

      {/* Main Kiosk Viewport */}
      <div className="flex-1 h-full flex flex-col overflow-hidden relative">
        {/* Top Header */}
        <KioskHeader onOpenAccessibility={() => setIsAccessibilityOpen(true)} />

        {/* Dynamic Step Screen Content (Viewport constrained) */}
        <main className="flex-1 w-full h-[calc(100vh-3.5rem)] overflow-hidden relative">
          {step === 1 && <AbhaScanScreen />}
          {step === 2 && <ClinicalInterviewScreen />}
          {step === 3 && <ScanDocumentsScreen />}
          {step === 4 && <HealthSummaryScreen />}
        </main>
      </div>

      {/* Accessibility Overlay Drawer */}
      <AccessibilityOverlay
        isOpen={isAccessibilityOpen}
        onClose={() => setIsAccessibilityOpen(false)}
      />
    </div>
  );
};
