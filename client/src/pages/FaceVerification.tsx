import { useState, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeftIcon, CameraIcon, CheckCircleIcon, AlertCircleIcon, RefreshCwIcon } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";

type VerificationStep = {
  id: number;
  title: string;
  instruction: string;
  type: 'capture' | 'position' | 'action';
  detail?: string;
};

const verificationSteps: VerificationStep[] = [
  {
    id: 1,
    title: "Front Face Capture",
    instruction: "Look directly at the camera with a neutral expression",
    type: "capture",
    detail: "Keep your face centered and well-lit"
  },
  {
    id: 2,
    title: "Turn Left Profile",
    instruction: "Turn your head 90 degrees to the left",
    type: "position",
    detail: "Show your left side profile clearly"
  },
  {
    id: 3,
    title: "Turn Right Profile", 
    instruction: "Turn your head 90 degrees to the right",
    type: "position",
    detail: "Show your right side profile clearly"
  },
  {
    id: 4,
    title: "Slight Look Up",
    instruction: "Tilt your head slightly upward",
    type: "position",
    detail: "Maintain eye contact with the camera"
  },
  {
    id: 5,
    title: "Slight Look Down",
    instruction: "Tilt your head slightly downward",
    type: "position", 
    detail: "Keep your eyes visible to the camera"
  },
  {
    id: 6,
    title: "Smile Verification",
    instruction: "Show a natural smile",
    type: "action",
    detail: "Genuine expression helps with verification"
  },
  {
    id: 7,
    title: "Blink Detection",
    instruction: "Blink your eyes naturally",
    type: "action",
    detail: "This confirms you are a live person"
  },
  {
    id: 8,
    title: "ID Document Check",
    instruction: "Hold your driver's license or ID card next to your face",
    type: "capture",
    detail: "Ensure both your face and ID are clearly visible"
  },
  {
    id: 9,
    title: "Distance Verification",
    instruction: "Move closer to the camera",
    type: "position",
    detail: "Fill about 70% of the frame with your face"
  },
  {
    id: 10,
    title: "Final Confirmation",
    instruction: "Hold still for final verification",
    type: "capture",
    detail: "System will process your verification"
  }
];

export const FaceVerification = (): JSX.Element => {
  const [, setLocation] = useLocation();
  const { isDarkMode } = useTheme();
  const [currentStep, setCurrentStep] = useState(1);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [verificationComplete, setVerificationComplete] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          width: 640, 
          height: 480,
          facingMode: 'user'
        } 
      });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (error) {
      console.error('Error accessing camera:', error);
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
  }, [cameraStream]);

  const handleCapture = async () => {
    setIsCapturing(true);
    
    // Simulate capture processing
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Add current step to completed steps
    setCompletedSteps(prev => [...prev, currentStep]);
    
    if (currentStep === 10) {
      setIsProcessing(true);
      // Simulate final processing
      await new Promise(resolve => setTimeout(resolve, 3000));
      setVerificationComplete(true);
      setIsProcessing(false);
      stopCamera();
    } else {
      setCurrentStep(prev => prev + 1);
    }
    
    setIsCapturing(false);
  };

  const handleRetry = () => {
    setCurrentStep(1);
    setCompletedSteps([]);
    setVerificationComplete(false);
    setIsProcessing(false);
    startCamera();
  };

  const handleComplete = () => {
    stopCamera();
    setLocation('/agent-home');
  };

  const currentStepData = verificationSteps.find(step => step.id === currentStep);
  const progress = (completedSteps.length / verificationSteps.length) * 100;

  return (
    <div className={`w-full min-h-screen ${isDarkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
      {/* Header */}
      <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} px-4 py-4 border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
        <div className="flex items-center space-x-4">
          <button 
            onClick={() => setLocation('/register-step2')}
            className={`p-2 rounded-lg ${isDarkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}
          >
            <ArrowLeftIcon className={`w-6 h-6 ${isDarkMode ? 'text-white' : 'text-gray-900'}`} />
          </button>
          <div className="flex-1">
            <h1 className={`text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
              Face Verification
            </h1>
            <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              Fuel Agent Identity Verification
            </p>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="px-4 py-4">
        <div className="flex items-center justify-between mb-2">
          <span className={`text-sm font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
            Step {currentStep} of {verificationSteps.length}
          </span>
          <span className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
            {Math.round(progress)}% Complete
          </span>
        </div>
        <div className={`w-full h-2 rounded-full ${isDarkMode ? 'bg-gray-700' : 'bg-gray-200'}`}>
          <div 
            className="h-full bg-green-600 rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          ></div>
        </div>
      </div>

      {verificationComplete ? (
        /* Verification Complete */
        <div className="px-4 py-8 text-center">
          <div className="mb-6">
            <CheckCircleIcon className="w-20 h-20 text-green-600 mx-auto mb-4" />
            <h2 className={`text-2xl font-bold mb-2 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
              Verification Successful!
            </h2>
            <p className={`${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              Your identity has been verified successfully. You can now access the fuel agent dashboard.
            </p>
          </div>
          <Button 
            onClick={handleComplete}
            className="w-full bg-green-600 hover:bg-green-700 text-white py-3"
          >
            Continue to Dashboard
          </Button>
        </div>
      ) : (
        <div className="px-4 space-y-6">
          {/* Current Step Info */}
          <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} rounded-lg p-4 border ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
            <div className="flex items-center justify-between mb-3">
              <h3 className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                {currentStepData?.title}
              </h3>
              <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                Step {currentStep}
              </Badge>
            </div>
            <p className={`text-sm mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
              {currentStepData?.instruction}
            </p>
            {currentStepData?.detail && (
              <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                {currentStepData.detail}
              </p>
            )}
          </div>

          {/* Camera View */}
          <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} rounded-lg overflow-hidden border ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
            <div className="aspect-video relative">
              {cameraStream ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className={`w-full h-full flex items-center justify-center ${isDarkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
                  <div className="text-center">
                    <CameraIcon className={`w-12 h-12 mx-auto mb-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`} />
                    <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                      Camera access required
                    </p>
                    <Button 
                      onClick={startCamera}
                      className="mt-2 bg-blue-600 hover:bg-blue-700"
                    >
                      Enable Camera
                    </Button>
                  </div>
                </div>
              )}

              {/* Processing Overlay */}
              {(isCapturing || isProcessing) && (
                <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                  <div className="text-center text-white">
                    <RefreshCwIcon className="w-8 h-8 mx-auto mb-2 animate-spin" />
                    <p className="text-sm">
                      {isProcessing ? 'Processing verification...' : 'Capturing image...'}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Camera Controls */}
            <div className="p-4">
              <div className="flex space-x-3">
                <Button 
                  onClick={handleCapture}
                  disabled={!cameraStream || isCapturing || isProcessing}
                  className="flex-1 bg-green-600 hover:bg-green-700"
                >
                  {isCapturing ? 'Capturing...' : 'Capture'}
                </Button>
                <Button 
                  onClick={handleRetry}
                  variant="outline"
                  disabled={isCapturing || isProcessing}
                >
                  Retry
                </Button>
              </div>
            </div>
          </div>

          {/* Step Progress */}
          <div className="grid grid-cols-5 gap-2">
            {verificationSteps.map((step) => (
              <div 
                key={step.id}
                className={`h-2 rounded-full ${
                  completedSteps.includes(step.id) 
                    ? 'bg-green-600' 
                    : step.id === currentStep 
                    ? 'bg-blue-600' 
                    : isDarkMode ? 'bg-gray-700' : 'bg-gray-200'
                }`}
              />
            ))}
          </div>

          {/* Instructions */}
          <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} rounded-lg p-4 border ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
            <div className="flex items-start space-x-3">
              <AlertCircleIcon className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
              <div>
                <h4 className={`font-medium mb-1 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                  Verification Tips
                </h4>
                <ul className={`text-sm space-y-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  <li>• Ensure good lighting on your face</li>
                  <li>• Remove glasses or hats if possible</li>
                  <li>• Keep your face centered in the frame</li>
                  <li>• Follow instructions carefully for each step</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};