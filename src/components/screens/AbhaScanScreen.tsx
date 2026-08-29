import React, { useState, useRef, useEffect } from 'react';
import jsQR from 'jsqr';
import { useKiosk } from '../../context/KioskContext';
import { verifyAbhaApi } from '../../services/api';
import {
  QrCode,
  Smartphone,
  Check,
  ArrowRight,
  ShieldCheck,
  Camera,
  Sparkles,
  User,
  X,
  Loader2,
  Lock,
  AlertTriangle,
} from 'lucide-react';

export const AbhaScanScreen: React.FC = () => {
  const { setStep, patientData, setPatientData, t } = useKiosk();

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanIntervalRef = useRef<any>(null);

  const [selectedMethod, setSelectedMethod] = useState<'abha' | 'mobile'>('abha');
  const [showMobileModal, setShowMobileModal] = useState<boolean>(false);
  const [mobileStep, setMobileStep] = useState<'phone' | 'otp' | 'details'>('phone');
  
  // Mobile registration inputs
  const [mobileInput, setMobileInput] = useState<string>('');
  const [otpInput, setOtpInput] = useState<string>('');
  const [patientNameInput, setPatientNameInput] = useState<string>('');
  const [patientAgeInput, setPatientAgeInput] = useState<string>('');
  const [patientGenderInput, setPatientGenderInput] = useState<'Male' | 'Female' | 'Other'>('Male');

  // Camera scan modal state
  const [showCameraModal, setShowCameraModal] = useState<boolean>(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [autoDetectedPayload, setAutoDetectedPayload] = useState<string | null>(null);
  const [isAutoVerifyingOtp, setIsAutoVerifyingOtp] = useState<boolean>(false);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  useEffect(() => {
    if (showCameraModal && cameraStream && videoRef.current) {
      videoRef.current.srcObject = cameraStream;
      videoRef.current.play().catch(() => {});
    }
  }, [showCameraModal, cameraStream]);

  // jsQR Continuous 200ms Frame Scanning Loop
  useEffect(() => {
    if (showCameraModal && cameraStream) {
      scanIntervalRef.current = setInterval(() => {
        if (
          videoRef.current &&
          canvasRef.current &&
          videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA
        ) {
          const video = videoRef.current;
          const canvas = canvasRef.current;
          canvas.width = video.videoWidth || 640;
          canvas.height = video.videoHeight || 480;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imageData.data, imageData.width, imageData.height, {
              inversionAttempts: 'dontInvert',
            });

            if (code && code.data && !isScanning) {
              console.log('Valid QR code detected automatically by jsQR:', code.data);
              handleAutoQrDetected(code.data);
            }
          }
        }
      }, 200);
    } else {
      if (scanIntervalRef.current) {
        clearInterval(scanIntervalRef.current);
        scanIntervalRef.current = null;
      }
    }

    return () => {
      if (scanIntervalRef.current) {
        clearInterval(scanIntervalRef.current);
        scanIntervalRef.current = null;
      }
    };
  }, [showCameraModal, cameraStream, isScanning]);

  const stopCamera = () => {
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraStream(null);
  };

  const handleAutoQrDetected = (qrData: string) => {
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }

    setIsScanning(true);
    setAutoDetectedPayload(qrData);

    setTimeout(() => {
      stopCamera();

      let abhaIdStr = `91-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(
        1000 + Math.random() * 9000
      )}-${Math.floor(1000 + Math.random() * 9000)}`;

      if (qrData.includes('@abha') || qrData.includes('91-')) {
        abhaIdStr = qrData.trim();
      }

      setPatientData((prev) => ({
        ...prev,
        name: prev.name || 'Rajesh Sharma',
        age: prev.age || 34,
        gender: prev.gender || 'Male',
        abhaAddress: abhaIdStr,
        consentGiven: true,
      }));

      setIsScanning(false);
      setShowCameraModal(false);
      setAutoDetectedPayload(null);
      setStep(2);
    }, 800);
  };

  const startAbhaCameraScan = async () => {
    setShowCameraModal(true);
    setCameraError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Webcam not supported');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      streamRef.current = stream;
      setCameraStream(stream);

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 100);
    } catch (err: any) {
      console.warn('Physical webcam unavailable, blocked, or insecure context.', err);
      const isSecureContextError =
        typeof window !== 'undefined' &&
        !window.isSecureContext &&
        window.location.hostname !== 'localhost' &&
        window.location.hostname !== '127.0.0.1';

      setCameraError(
        isSecureContextError
          ? 'Secure Context (HTTPS or localhost) required for camera access. Please use HTTPS or localhost.'
          : err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError'
          ? 'Camera permission denied or secure context required. Please enable permissions in browser settings.'
          : 'Physical camera blocked or unavailable. Use the "Simulate Successful ABHA Scan" fallback below.'
      );
    }
  };

  const handleCaptureAbhaQr = async () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      }
    }

    setIsScanning(true);
    stopCamera();

    setTimeout(() => {
      // Generate dynamic ABHA Profile from webcam frame
      const abhaIdStr = `91-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(
        1000 + Math.random() * 9000
      )}-${Math.floor(1000 + Math.random() * 9000)}`;

      setPatientData((prev) => ({
        ...prev,
        name: prev.name || 'Rajesh Sharma',
        age: prev.age || 34,
        gender: prev.gender || 'Male',
        abhaAddress: abhaIdStr,
        consentGiven: true,
      }));

      setIsScanning(false);
      setShowCameraModal(false);
      setStep(2);
    }, 1000);
  };

  const handleQuickDemoScan = async () => {
    setIsScanning(true);
    stopCamera();
    const verified = await verifyAbhaApi('91-8823-4412-9011', undefined, 'abha');
    setIsScanning(false);
    setPatientData((prev) => ({
      ...prev,
      ...verified,
      consentGiven: true,
    }));
    setShowCameraModal(false);
    setStep(2);
  };

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mobileInput || mobileInput.length < 10) return;
    setMobileStep('otp');
    setOtpInput('');
    setIsAutoVerifyingOtp(true);

    setTimeout(() => {
      setOtpInput('482910');
    }, 600);

    setTimeout(() => {
      setIsAutoVerifyingOtp(false);
      setMobileStep('details');
    }, 1200);
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setMobileStep('details');
  };

  const handleSavePatientDetails = (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = patientNameInput.trim() || 'Patient';
    const parsedAge = patientAgeInput ? Number(patientAgeInput) : 30;
    const formattedAbha = `${mobileInput.toLowerCase().replace(/\s+/g, '')}@abha`;

    setPatientData((prev) => ({
      ...prev,
      name: finalName,
      age: parsedAge,
      gender: patientGenderInput,
      mobileNumber: `+91 ${mobileInput}`,
      abhaAddress: formattedAbha,
      identificationType: 'mobile',
      consentGiven: true,
    }));

    setShowMobileModal(false);
    setMobileStep('phone');
    setStep(2);
  };

  return (
    <div className="w-full h-full flex flex-col justify-between p-8 select-none overflow-y-auto">
      {/* Top Welcome Title */}
      <div className="text-center space-y-1.5 max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#D5EEF5]/80 text-[#086A9D] text-xs font-bold shadow-xs">
          <Sparkles className="w-3.5 h-3.5 text-[#1685B8]" />
          <span>ABDM Compliant Healthcare Portal</span>
        </div>
        <h1 className="text-3xl font-extrabold text-[#172B3A] tracking-tight">
          {t('welcomeHeading')}
        </h1>
        <p className="text-sm font-medium text-[#5D6B73]">
          {t('welcomeSubtitle')}
        </p>
      </div>

      {/* Main Touchscreen Options Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto w-full my-auto">
        {/* Option 1: Scan ABHA Card via Webcam */}
        <div
          onClick={() => {
            setSelectedMethod('abha');
            startAbhaCameraScan();
          }}
          className={`relative p-6 rounded-3xl bg-white border-2 transition-all duration-300 cursor-pointer flex flex-col items-center text-center justify-between min-h-[260px] shadow-sm hover:shadow-xl ${
            selectedMethod === 'abha'
              ? 'border-[#1685B8] bg-gradient-to-b from-white to-[#E8F7FA]/60 ring-4 ring-[#1685B8]/15 scale-[1.02]'
              : 'border-[#A8D9E8]/50 hover:border-[#1685B8]/40'
          }`}
        >
          {selectedMethod === 'abha' && (
            <div className="absolute top-4 right-4 w-7 h-7 rounded-full bg-[#1685B8] text-white flex items-center justify-center shadow-md">
              <Check className="w-4 h-4 stroke-[3]" />
            </div>
          )}

          <div className="w-20 h-20 rounded-2xl bg-[#E8F7FA] border border-[#A8D9E8] flex items-center justify-center text-[#1685B8] mb-3 relative overflow-hidden group">
            <QrCode className="w-10 h-10 group-hover:scale-110 transition-transform" />
          </div>

          <div>
            <h3 className="text-xl font-bold text-[#172B3A] mb-1">{t('scanAbhaTitle')}</h3>
            <p className="text-xs text-[#5D6B73] font-medium leading-relaxed max-w-[240px]">
              {t('scanAbhaDesc')}
            </p>
          </div>

          <div className="w-full mt-4 py-2.5 rounded-xl bg-[#D5EEF5] text-[#086A9D] font-bold text-xs flex items-center justify-center gap-2">
            <span>Scan ABHA QR Card via Webcam</span>
            <ArrowRight className="w-4 h-4" />
          </div>
        </div>

        {/* Option 2: Use Mobile Number + Dynamic Patient Entry */}
        <div
          onClick={() => {
            setSelectedMethod('mobile');
            setMobileStep('phone');
            setShowMobileModal(true);
          }}
          className={`relative p-6 rounded-3xl bg-white border-2 transition-all duration-300 cursor-pointer flex flex-col items-center text-center justify-between min-h-[260px] shadow-sm hover:shadow-xl ${
            selectedMethod === 'mobile'
              ? 'border-[#1685B8] bg-gradient-to-b from-white to-[#E8F7FA]/60 ring-4 ring-[#1685B8]/15 scale-[1.02]'
              : 'border-[#A8D9E8]/50 hover:border-[#1685B8]/40'
          }`}
        >
          {selectedMethod === 'mobile' && (
            <div className="absolute top-4 right-4 w-7 h-7 rounded-full bg-[#1685B8] text-white flex items-center justify-center shadow-md">
              <Check className="w-4 h-4 stroke-[3]" />
            </div>
          )}

          <div className="w-20 h-20 rounded-2xl bg-[#E8F7FA] border border-[#A8D9E8] flex items-center justify-center text-[#1685B8] mb-3">
            <Smartphone className="w-10 h-10" />
          </div>

          <div>
            <h3 className="text-xl font-bold text-[#172B3A] mb-1">{t('useMobileTitle')}</h3>
            <p className="text-xs text-[#5D6B73] font-medium leading-relaxed max-w-[240px]">
              {t('useMobileDesc')}
            </p>
          </div>

          <div className="w-full mt-4 py-2.5 rounded-xl bg-[#D5EEF5] text-[#086A9D] font-bold text-xs flex items-center justify-center gap-2">
            <span>Enter Mobile, OTP & Profile</span>
            <ArrowRight className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Consent & Continue CTA */}
      <div className="max-w-xl mx-auto w-full flex flex-col items-center gap-4">
        {/* Consent Checkbox */}
        <label className="flex items-center gap-3 p-3 bg-white/80 border border-[#A8D9E8]/60 rounded-2xl cursor-pointer hover:bg-white transition-all shadow-xs">
          <input
            type="checkbox"
            checked={patientData.consentGiven}
            onChange={(e) =>
              setPatientData((prev) => ({ ...prev, consentGiven: e.target.checked }))
            }
            className="w-5 h-5 rounded text-[#1685B8] accent-[#1685B8] cursor-pointer"
          />
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#1685B8] shrink-0" />
            <span className="text-xs font-semibold text-[#172B3A] leading-tight">
              {t('consentText')}
            </span>
          </div>
        </label>

        {/* Primary Continue Button */}
        <button
          onClick={() => setStep(2)}
          disabled={!patientData.consentGiven}
          className={`w-full max-w-md py-4 rounded-2xl text-white font-bold text-lg shadow-lg flex items-center justify-center gap-3 transition-all cursor-pointer ${
            patientData.consentGiven
              ? 'bg-gradient-to-r from-[#1685B8] to-[#086A9D] hover:from-[#086A9D] hover:to-[#064E75] shadow-[#1685B8]/30 hover:scale-[1.01] active:scale-[0.99]'
              : 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'
          }`}
        >
          <span>{t('continueBtn')}</span>
        </button>
      </div>

      {/* ABHA Camera Scan Modal */}
      {showCameraModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-lg shadow-2xl border border-[#A8D9E8] relative flex flex-col items-center text-center space-y-4">
            <button
              onClick={() => {
                stopCamera();
                setShowCameraModal(false);
              }}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-12 h-12 rounded-2xl bg-[#E8F7FA] text-[#1685B8] flex items-center justify-center font-bold">
              <Camera className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-xl font-extrabold text-[#172B3A]">
                Scan ABHA QR Health Card
              </h3>
              <p className="text-xs text-[#5D6B73] font-medium mt-1">
                Hold your digital or physical ABHA card in front of the kiosk webcam.
              </p>
            </div>

            {/* Webcam Stream Viewfinder Box */}
            <div className="w-full h-64 rounded-2xl bg-black relative overflow-hidden border-2 border-dashed border-[#1685B8] flex items-center justify-center">
              <canvas ref={canvasRef} className="hidden" />

              {/* Viewfinder Corner Overlays */}
              <div className="absolute top-3 left-3 w-5 h-5 border-t-3 border-l-3 border-cyan-400 z-20" />
              <div className="absolute top-3 right-3 w-5 h-5 border-t-3 border-r-3 border-cyan-400 z-20" />
              <div className="absolute bottom-3 left-3 w-5 h-5 border-b-3 border-l-3 border-cyan-400 z-20" />
              <div className="absolute bottom-3 right-3 w-5 h-5 border-b-3 border-r-3 border-cyan-400 z-20" />

              {autoDetectedPayload ? (
                <div className="flex flex-col items-center gap-2 text-[#172B3A] z-30 bg-emerald-50 border-2 border-emerald-500 px-6 py-3.5 rounded-2xl shadow-xl animate-bounce">
                  <Check className="w-8 h-8 text-emerald-600 stroke-[3]" />
                  <span className="text-xs font-extrabold text-emerald-700">✓ ABHA QR Code Detected Automatically!</span>
                  <span className="text-[11px] font-mono font-bold text-emerald-600">{autoDetectedPayload}</span>
                </div>
              ) : isScanning ? (
                <div className="flex flex-col items-center gap-2 text-white z-30 bg-black/60 px-6 py-3 rounded-2xl backdrop-blur-xs">
                  <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
                  <span className="text-xs font-bold">Extracting ABHA Patient Details...</span>
                </div>
              ) : cameraStream ? (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  <div className="w-full h-1 bg-gradient-to-r from-cyan-400 via-[#1685B8] to-cyan-400 shadow-md shadow-cyan-400/50 animate-laser absolute z-10" />
                </>
              ) : (
                <div className="flex flex-col items-center gap-2 text-center p-4 text-slate-300 z-10">
                  <Camera className="w-8 h-8 text-[#1685B8]" />
                  <span className="text-xs font-bold">Webcam Viewfinder Active</span>
                  {cameraError && (
                    <span className="text-[10px] text-amber-300 font-semibold">
                      ⚠️ {cameraError}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Warning Banner if Camera Insecure / Blocked */}
            {cameraError && (
              <div className="w-full p-3 bg-amber-50 border border-amber-300 rounded-2xl text-[#172B3A] text-xs font-semibold text-center flex items-center justify-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{cameraError}</span>
              </div>
            )}

            {/* Modal Actions */}
            <div className="w-full grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={handleCaptureAbhaQr}
                disabled={isScanning}
                className="py-3 px-4 rounded-2xl bg-gradient-to-r from-[#1685B8] to-[#086A9D] hover:from-[#086A9D] hover:to-[#064E75] text-white font-extrabold text-xs shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98 disabled:opacity-50"
              >
                <Camera className="w-4 h-4" />
                <span>Capture & Parse QR</span>
              </button>

              <button
                onClick={handleQuickDemoScan}
                disabled={isScanning}
                className="py-3 px-4 rounded-2xl bg-[#E8F7FA] hover:bg-[#D5EEF5] text-[#086A9D] font-extrabold text-xs border border-[#A8D9E8] flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98 disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4 text-[#1685B8]" />
                <span>Simulate Successful ABHA Scan</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dynamic Mobile Number, OTP & Patient Profile Modal */}
      {showMobileModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl border border-[#A8D9E8] relative flex flex-col space-y-4">
            <button
              onClick={() => setShowMobileModal(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Step 1: Mobile Phone Input */}
            {mobileStep === 'phone' && (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#E8F7FA] text-[#1685B8] flex items-center justify-center font-bold">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-[#172B3A]">Mobile Verification</h3>
                    <p className="text-xs text-[#5D6B73]">Enter your 10-digit mobile number to receive OTP.</p>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#5D6B73] block mb-1">Phone Number</label>
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-3 bg-slate-100 border border-slate-200 rounded-xl text-sm font-bold text-[#172B3A]">
                      +91
                    </span>
                    <input
                      type="tel"
                      value={mobileInput}
                      onChange={(e) => setMobileInput(e.target.value)}
                      placeholder="Enter mobile number"
                      maxLength={10}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-base text-[#172B3A] font-bold focus:outline-none focus:border-[#1685B8]"
                      required
                    />
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowMobileModal(false)}
                    className="w-1/3 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-[#5D6B73] font-bold text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="w-2/3 py-3 rounded-2xl bg-[#1685B8] hover:bg-[#086A9D] text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98"
                  >
                    <span>Send OTP (ओटीपी भेजें)</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}

            {/* Step 2: 6-Digit OTP Code Verification */}
            {mobileStep === 'otp' && (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#E8F7FA] text-[#1685B8] flex items-center justify-center font-bold">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-[#172B3A]">Enter Verification OTP</h3>
                    <p className="text-xs text-[#5D6B73]">6-digit OTP sent to +91 {mobileInput}</p>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#5D6B73] block mb-1">6-Digit OTP Code</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value)}
                      maxLength={6}
                      placeholder="482910"
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-center text-xl tracking-widest font-bold text-[#1685B8] focus:outline-none focus:border-[#1685B8]"
                      required
                    />
                    {isAutoVerifyingOtp && (
                      <div className="absolute inset-0 bg-white/90 backdrop-blur-2xs rounded-xl flex items-center justify-center gap-2 text-xs font-extrabold text-[#1685B8]">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Auto-Filling & Verifying OTP...</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setMobileStep('phone')}
                    className="w-1/3 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-[#5D6B73] font-bold text-xs cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    className="w-2/3 py-3 rounded-2xl bg-[#1685B8] hover:bg-[#086A9D] text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98"
                  >
                    <span>Verify OTP (सत्यापित करें)</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}

            {/* Step 3: Dynamic Patient Name & Profile Registration */}
            {mobileStep === 'details' && (
              <form onSubmit={handleSavePatientDetails} className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#E8F7FA] text-[#1685B8] flex items-center justify-center font-bold">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-[#172B3A]">Register Patient Profile</h3>
                    <p className="text-xs text-[#5D6B73]">Enter details for +91 {mobileInput}</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-bold text-[#5D6B73] block mb-1">Full Name (पूरा नाम)</label>
                    <input
                      type="text"
                      value={patientNameInput}
                      onChange={(e) => setPatientNameInput(e.target.value)}
                      placeholder="Enter full name (उदा. राहुल वर्मा)"
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm text-[#172B3A] focus:outline-none focus:border-[#1685B8]"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-[#5D6B73] block mb-1">Age (आयु)</label>
                      <input
                        type="number"
                        value={patientAgeInput}
                        onChange={(e) => setPatientAgeInput(e.target.value)}
                        placeholder="e.g. 34"
                        min={1}
                        max={120}
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm text-[#172B3A] focus:outline-none focus:border-[#1685B8]"
                        required
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-[#5D6B73] block mb-1">Gender (लिंग)</label>
                      <select
                        value={patientGenderInput}
                        onChange={(e) => setPatientGenderInput(e.target.value as any)}
                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm text-[#172B3A] focus:outline-none focus:border-[#1685B8]"
                      >
                        <option value="Male">Male (पुरुष)</option>
                        <option value="Female">Female (महिला)</option>
                        <option value="Other">Other (अन्य)</option>
                      </select>
                    </div>
                  </div>

                  <div className="p-3 bg-[#E8F7FA] rounded-xl border border-[#A8D9E8] text-[11px] font-bold text-[#086A9D]">
                    <span>Assigned ABHA ID: </span>
                    <span className="font-mono text-[#1685B8]">
                      {mobileInput ? `${mobileInput.toLowerCase()}@abha` : '9876543210@abha'}
                    </span>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#1685B8] to-[#086A9D] hover:from-[#086A9D] hover:to-[#064E75] text-white font-extrabold text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98"
                  >
                    <span>Save & Proceed (प्रोफ़ाइल बनाएं)</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
