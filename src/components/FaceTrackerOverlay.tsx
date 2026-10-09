import React, { useEffect, useRef, useState } from 'react';
import { FaceDetector } from '@mediapipe/tasks-vision';
import { getMediaPipeFaceDetector, detectFacesFromVideo, MultiFaceResult, FaceDetectionBox } from '../utils/mediaPipeFaceTracker';
import { ShieldCheck, AlertTriangle, UserX, Users } from 'lucide-react';

interface FaceTrackerOverlayProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isExamActive?: boolean;
  onViolation?: (reason: string) => void;
  onVisionUpdate?: (result: {
    faceDetected: boolean;
    faceCount: number;
    qualityScore: number;
    statusMessage: string;
    isMultiFace: boolean;
  }) => void;
  prohibitedObjects?: Array<{
    type: string;
    label: string;
    box: { x: number; y: number; w: number; h: number };
    confidence: number;
    description: string;
  }>;
  showHUD?: boolean;
  className?: string;
}

export const FaceTrackerOverlay: React.FC<FaceTrackerOverlayProps> = ({
  videoRef,
  isExamActive = false,
  onViolation,
  onVisionUpdate,
  prohibitedObjects = [],
  showHUD = true,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const detectorRef = useRef<FaceDetector | null>(null);
  const animFrameRef = useRef<number>(0);

  // Lerp State for Smooth Mobile-Camera-Style Targeting Circle
  const lerpCircleRef = useRef<{
    x: number;
    y: number;
    radius: number;
    targetX: number;
    targetY: number;
    targetRadius: number;
    confidence: number;
    active: boolean;
  }>({
    x: 320,
    y: 240,
    radius: 90,
    targetX: 320,
    targetY: 240,
    targetRadius: 90,
    confidence: 0,
    active: false,
  });

  const [trackerStatus, setTrackerStatus] = useState<{
    faceCount: number;
    detectorType: string;
    message: string;
    statusColor: 'emerald' | 'amber' | 'rose';
  }>({
    faceCount: 0,
    detectorType: 'Initializing...',
    message: 'Initializing WebAssembly Proctor Vision...',
    statusColor: 'amber',
  });

  // Violation Timer Counters
  const zeroFaceFrameCountRef = useRef(0);
  const multiFaceFrameCountRef = useRef(0);
  const lastViolationTimeRef = useRef(0);

  // 1. Initialize MediaPipe Detector
  useEffect(() => {
    let isMounted = true;
    getMediaPipeFaceDetector().then((detector) => {
      if (isMounted) {
        detectorRef.current = detector;
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  // 2. Main Lerp & Render Animation Loop (30-60 FPS)
  useEffect(() => {
    let lastTime = performance.now();

    const renderLoop = (timestamp: number) => {
      animFrameRef.current = requestAnimationFrame(renderLoop);

      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2) return;

      const displayW = canvas.clientWidth || video.clientWidth || 640;
      const displayH = canvas.clientHeight || video.clientHeight || 480;

      if (canvas.width !== displayW || canvas.height !== displayH) {
        canvas.width = displayW;
        canvas.height = displayH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Clear previous overlay frame
      ctx.clearRect(0, 0, displayW, displayH);

      // Run multi-face detection (throttled to ~20-30 FPS)
      const now = performance.now();
      let multiResult: MultiFaceResult | null = null;
      if (now - lastTime >= 33) {
        lastTime = now;
        multiResult = detectFacesFromVideo(video, detectorRef.current, now);
      }

      const lerp = lerpCircleRef.current;
      const scaleX = displayW / (video.videoWidth || 640);
      const scaleY = displayH / (video.videoHeight || 480);

      // Handle detection results
      if (multiResult) {
        const { faceCount, faces, primaryFace, detectorType } = multiResult;

        if (primaryFace && faceCount >= 1) {
          lerp.targetX = primaryFace.centerX * scaleX;
          lerp.targetY = primaryFace.centerY * scaleY;
          lerp.targetRadius = Math.max(45, Math.min(140, Math.max(primaryFace.width * scaleX, primaryFace.height * scaleY) * 0.58));
          lerp.confidence = primaryFace.score;
          lerp.active = true;
        } else {
          lerp.active = false;
        }

        // Violation checks for live exam proctoring
        if (isExamActive && onViolation) {
          const elapsedSinceLastViolation = now - lastViolationTimeRef.current;

          if (faceCount === 0) {
            zeroFaceFrameCountRef.current += 1;
            if (zeroFaceFrameCountRef.current >= 45 && elapsedSinceLastViolation > 4000) {
              lastViolationTimeRef.current = now;
              zeroFaceFrameCountRef.current = 0;
              onViolation('Face missing or obscured from camera viewport');
            }
          } else {
            zeroFaceFrameCountRef.current = 0;
          }

          if (faceCount > 1) {
            multiFaceFrameCountRef.current += 1;
            if (multiFaceFrameCountRef.current >= 25 && elapsedSinceLastViolation > 4000) {
              lastViolationTimeRef.current = now;
              multiFaceFrameCountRef.current = 0;
              onViolation(`Multiple unauthorized faces detected in camera viewport (${faceCount} faces)`);
            }
          } else {
            multiFaceFrameCountRef.current = 0;
          }
        }

        // Compute Face Quality Score (0% to 100%)
        let score = 0;
        if (faceCount === 1 && primaryFace) {
          // Centering alignment score (0 - 50)
          const normCenterX = (primaryFace.centerX * scaleX) / displayW;
          const normCenterY = (primaryFace.centerY * scaleY) / displayH;
          const distFromCenter = Math.sqrt(Math.pow(normCenterX - 0.5, 2) + Math.pow(normCenterY - 0.5, 2));
          const centeringScore = Math.max(0, 50 - Math.round(distFromCenter * 100));

          // Size coverage score (0 - 30)
          const faceAreaRatio = (primaryFace.width * primaryFace.height) / ( (video.videoWidth || 640) * (video.videoHeight || 480) );
          const sizeScore = faceAreaRatio >= 0.04 && faceAreaRatio <= 0.45 ? 30 : 15;

          // Detector confidence score (0 - 20)
          const confScore = Math.round(primaryFace.score * 20);

          score = Math.min(100, centeringScore + sizeScore + confScore);
        }

        // Parent Callback for state updates
        if (onVisionUpdate) {
          let msg = '✓ Candidate Verified (100%) - Secure Environment';
          if (faceCount === 0) msg = '🚨 SECURITY ALERT: Face Missing / Obscured';
          if (faceCount > 1) msg = `🚨 SECURITY VIOLATION: ${faceCount} Persons in Camera Viewport`;

          onVisionUpdate({
            faceDetected: faceCount === 1 && primaryFace !== null,
            faceCount,
            qualityScore: faceCount === 1 ? score : 0,
            statusMessage: msg,
            isMultiFace: faceCount > 1,
          });
        }

        // Status HUD text state
        let color: 'emerald' | 'amber' | 'rose' = 'emerald';
        let msg = `1 PERSON VERIFIED (${score}%) - SECURE`;
        if (faceCount === 0) {
          color = 'rose';
          msg = 'NO FACE DETECTED (0%) - STRIKE RISK';
        } else if (faceCount > 1) {
          color = 'rose';
          msg = `CRITICAL VIOLATION: ${faceCount} FACES IN FRAME`;
        }

        setTrackerStatus({
          faceCount,
          detectorType: detectorType === 'mediapipe_wasm' ? 'MediaPipe WASM/WebGL' : 'AI CV',
          message: msg,
          statusColor: color,
        });

        // Draw secondary extra face bounding boxes (Red warning boxes)
        if (faces.length > 1) {
          for (let i = 1; i < faces.length; i++) {
            const f = faces[i];
            const fx = f.originX * scaleX;
            const fy = f.originY * scaleY;
            const fw = f.width * scaleX;
            const fh = f.height * scaleY;

            ctx.strokeStyle = '#f43f5e';
            ctx.lineWidth = 2.5;
            ctx.setLineDash([4, 4]);
            ctx.strokeRect(fx, fy, fw, fh);
            ctx.setLineDash([]);

            // Extra Person Label
            ctx.fillStyle = '#f43f5e';
            ctx.fillRect(fx, Math.max(0, fy - 22), 120, 22);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 10px sans-serif';
            ctx.fillText(`UNAUTHORIZED #${i + 1}`, fx + 6, Math.max(12, fy - 7));
          }
        }

        // Draw prohibited electronic objects (smartphones, 2nd computers, tablets)
        if (prohibitedObjects && prohibitedObjects.length > 0) {
          for (const obj of prohibitedObjects) {
            const ox = (obj.box.x / 320) * displayW;
            const oy = (obj.box.y / 240) * displayH;
            const ow = Math.max(40, (obj.box.w / 320) * displayW);
            const oh = Math.max(40, (obj.box.h / 240) * displayH);

            ctx.strokeStyle = '#e11d48';
            ctx.lineWidth = 3;
            ctx.setLineDash([6, 4]);
            ctx.strokeRect(ox, oy, ow, oh);
            ctx.setLineDash([]);

            const labelWidth = Math.max(160, ow);
            ctx.fillStyle = '#e11d48';
            ctx.fillRect(ox, Math.max(0, oy - 22), labelWidth, 22);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 10px sans-serif';
            ctx.fillText(`🚨 PROHIBITED: ${obj.label.toUpperCase()}`, ox + 5, Math.max(14, oy - 7));
          }
        }
      }

      // If NO face is detected, render clear NO-FACE scanning HUD frame instead of tracking reticle
      if (!lerp.active) {
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.7)';
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 10]);

        // Draw central searching box bounds
        const scanMarginW = displayW * 0.2;
        const scanMarginH = displayH * 0.15;
        ctx.strokeRect(scanMarginW, scanMarginH, displayW - scanMarginW * 2, displayH - scanMarginH * 2);
        ctx.setLineDash([]);

        // Scanning line sweep effect
        const sweepY = scanMarginH + ((now * 0.15) % (displayH - scanMarginH * 2));
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(scanMarginW, sweepY);
        ctx.lineTo(displayW - scanMarginW, sweepY);
        ctx.stroke();

        ctx.fillStyle = '#f43f5e';
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText('NO FACE TRACKED - POSITION FACE IN CENTER', displayW / 2 - 120, displayH / 2);
        return;
      }

      // 3. Linear Interpolation (Lerp) for Smooth Fluid Circle Movement on Real Face
      const lerpFactor = 0.25; // Smooth damping factor
      lerp.x += (lerp.targetX - lerp.x) * lerpFactor;
      lerp.y += (lerp.targetY - lerp.y) * lerpFactor;
      lerp.radius += (lerp.targetRadius - lerp.radius) * lerpFactor;

      // 4. Render Mobile-Camera-Style Targeting Circle over tracked face
      const strokeColor = trackerStatus.statusColor === 'emerald'
        ? '#10b981'
        : trackerStatus.statusColor === 'rose'
          ? '#f43f5e'
          : '#f59e0b';

      const pulse = Math.sin(now * 0.008) * 3;
      const currentR = Math.max(30, lerp.radius + pulse);

      // Outer Targeting Circle with Soft Ambient Glow
      ctx.shadowColor = strokeColor;
      ctx.shadowBlur = 14;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2.5;

      ctx.beginPath();
      ctx.arc(lerp.x, lerp.y, currentR, 0, Math.PI * 2);
      ctx.stroke();

      // Reset Shadow Blur for crisp corner reticles
      ctx.shadowBlur = 0;

      // Outer Pulsating Dashed Halo Ring
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(lerp.x, lerp.y, currentR + 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // 4 Camera Reticle Corner Brackets [ ]
      const cornerLen = 14;
      const offset = currentR * 0.72;

      // Top-Left
      ctx.beginPath();
      ctx.moveTo(lerp.x - offset, lerp.y - offset + cornerLen);
      ctx.lineTo(lerp.x - offset, lerp.y - offset);
      ctx.lineTo(lerp.x - offset + cornerLen, lerp.y - offset);
      ctx.stroke();

      // Top-Right
      ctx.beginPath();
      ctx.moveTo(lerp.x + offset - cornerLen, lerp.y - offset);
      ctx.lineTo(lerp.x + offset, lerp.y - offset);
      ctx.lineTo(lerp.x + offset, lerp.y - offset + cornerLen);
      ctx.stroke();

      // Bottom-Left
      ctx.beginPath();
      ctx.moveTo(lerp.x - offset, lerp.y + offset - cornerLen);
      ctx.lineTo(lerp.x - offset, lerp.y + offset);
      ctx.lineTo(lerp.x - offset + cornerLen, lerp.y + offset);
      ctx.stroke();

      // Bottom-Right
      ctx.beginPath();
      ctx.moveTo(lerp.x + offset - cornerLen, lerp.y + offset);
      ctx.lineTo(lerp.x + offset, lerp.y + offset);
      ctx.lineTo(lerp.x + offset, lerp.y + offset - cornerLen);
      ctx.stroke();

      // Central Crosshair Target Dot
      ctx.fillStyle = strokeColor;
      ctx.beginPath();
      ctx.arc(lerp.x, lerp.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    };

    animFrameRef.current = requestAnimationFrame(renderLoop);

    return () => {
      cancelAnimationFrame(animFrameRef.current);
    };
  }, [videoRef, isExamActive, onViolation, onVisionUpdate, trackerStatus.statusColor]);

  return (
    <div className={`absolute inset-0 pointer-events-none overflow-hidden ${className}`}>
      {/* HTML5 Overlay Canvas */}
      <canvas ref={canvasRef} className="w-full h-full object-cover" />

      {/* Top HUD Status Pill */}
      {showHUD && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/80 backdrop-blur-md border border-slate-700/60 shadow-lg z-20 transition-all">
          {trackerStatus.statusColor === 'emerald' && (
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400 animate-pulse" />
          )}
          {trackerStatus.statusColor === 'rose' && trackerStatus.faceCount > 1 && (
            <Users className="h-3.5 w-3.5 text-rose-400 animate-bounce" />
          )}
          {trackerStatus.statusColor === 'rose' && trackerStatus.faceCount === 0 && (
            <UserX className="h-3.5 w-3.5 text-rose-400 animate-pulse" />
          )}
          {trackerStatus.statusColor === 'amber' && (
            <AlertTriangle className="h-3.5 w-3.5 text-amber-400 animate-pulse" />
          )}

          <span
            className={`text-[10px] font-extrabold tracking-wider font-mono ${
              trackerStatus.statusColor === 'emerald'
                ? 'text-emerald-400'
                : trackerStatus.statusColor === 'rose'
                  ? 'text-rose-400'
                  : 'text-amber-400'
            }`}
          >
            {trackerStatus.message}
          </span>
          <span className="text-[8px] text-slate-400 font-mono border-l border-slate-700 pl-1.5 uppercase">
            {trackerStatus.detectorType.includes('MediaPipe') ? 'WASM GPU' : 'AI CV'}
          </span>
        </div>
      )}
    </div>
  );
};
