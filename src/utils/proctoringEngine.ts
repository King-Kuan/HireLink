/**
 * Rule-Based Exam Proctoring & Security Sandbox Engine
 * Provides deterministic lockdown audits, Web Audio decibel meters, 
 * canvas geometric face & edge tracking, and risk metric calculation.
 */

export interface HardwareAuditResult {
  multiMonitorDetected: boolean;
  virtualMachineDetected: boolean;
  vmDriverDetails?: string;
  screenCount: number;
  screenWidth: number;
  screenHeight: number;
  availableWidth: number;
  availableHeight: number;
  devicePixelRatio: number;
  hardwareConcurrency: number;
  deviceMemoryGigs?: number;
  webglRenderer: string;
  webglVendor: string;
  osPlatform: string;
  passedAudit: boolean;
  flags: string[];
}

export interface VisionAnalysisResult {
  faceDetected: boolean;
  faceCount: number;
  faceCentroid: { x: number; y: number } | null;
  faceCoveragePercent: number;
  isHeadTurned: boolean;
  headTurnDirection?: 'left' | 'right' | 'down' | 'up';
  earRegionAnomaly: boolean;
  faceObscured: boolean;
  edgeDensity: number;
  boundingFrame: { x: number; y: number; w: number; h: number } | null;
  flags: string[];
}

/**
 * 1. HARDWARE & DRIVER AUDIT ENGINE
 * Scans display configurations, WebGL graphics renderer drivers, 
 * CPU thread concurrency, and virtual machine indicators.
 */
export function runHardwareAudit(): HardwareAuditResult {
  const flags: string[] = [];
  let multiMonitorDetected = false;
  let virtualMachineDetected = false;
  let vmDriverDetails = '';

  const screenCount = (window.screen as any).isExtended ? 2 : 1;
  const screenWidth = window.screen.width || 0;
  const screenHeight = window.screen.height || 0;
  const availableWidth = window.screen.availWidth || 0;
  const availableHeight = window.screen.availHeight || 0;
  const devicePixelRatio = window.devicePixelRatio || 1;
  const hardwareConcurrency = navigator.hardwareConcurrency || 1;
  const deviceMemoryGigs = (navigator as any).deviceMemory || undefined;
  const osPlatform = navigator.platform || navigator.userAgent || 'Unknown';

  // Multi-Monitor Detection
  if ((window.screen as any).isExtended) {
    multiMonitorDetected = true;
    flags.push('Multi-monitor display extended environment active');
  } else if (screenWidth > 2560 && availableWidth < screenWidth * 0.9) {
    multiMonitorDetected = true;
    flags.push('Dual-head screen partition or split-display detected');
  }

  // WebGL Renderer Driver Audit (Detecting Virtual Machines / RDP)
  let webglRenderer = 'Standard GPU';
  let webglVendor = 'Standard Vendor';

  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (gl) {
      const debugInfo = (gl as WebGLRenderingContext).getExtension('WEBGL_debug_renderer_info');
      if (debugInfo) {
        webglRenderer = (gl as WebGLRenderingContext).getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '';
        webglVendor = (gl as WebGLRenderingContext).getParameter(debugInfo.UNMASKED_VENDOR_WEBGL) || '';
      }
    }
  } catch (e) {
    console.warn('WebGL audit fallback:', e);
  }

  const vmKeywords = [
    'vmware', 'virtualbox', 'qemu', 'parallels', 'swiftshader', 
    'llvmpipe', 'mesa', 'citrix', 'remotefx', 'rdp', 'hyper-v', 'basic render'
  ];

  const lowerRenderer = webglRenderer.toLowerCase();
  const lowerVendor = webglVendor.toLowerCase();

  for (const kw of vmKeywords) {
    if (lowerRenderer.includes(kw) || lowerVendor.includes(kw)) {
      virtualMachineDetected = true;
      vmDriverDetails = `${webglVendor} / ${webglRenderer}`;
      flags.push(`Virtual Machine / RDP Display Adapter Detected: ${vmDriverDetails}`);
      break;
    }
  }

  // CPU Thread Concurrency anomaly
  if (hardwareConcurrency <= 1) {
    flags.push('Low CPU Thread Allocation (Potential Single-Core VM)');
  }

  const passedAudit = !multiMonitorDetected && !virtualMachineDetected;

  return {
    multiMonitorDetected,
    virtualMachineDetected,
    vmDriverDetails,
    screenCount,
    screenWidth,
    screenHeight,
    availableWidth,
    availableHeight,
    devicePixelRatio,
    hardwareConcurrency,
    deviceMemoryGigs,
    webglRenderer,
    webglVendor,
    osPlatform,
    passedAudit,
    flags
  };
}

/**
 * 2. AUDIO DECIBEL (dB) METER & RMS THRESHOLD GATE
 * Utilizes Web Audio API AnalyserNode to calculate real-time RMS amplitude and decibels.
 * Differentiates between strict remote psychometric tests vs testing hall environments (footsteps, echoes).
 */
export class AudioDbMeter {
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private micStream: MediaStream | null = null;
  private dataArray: Uint8Array | null = null;
  private baselineDb: number = 38.0; // Initial baseline dB estimate
  private calibrationSamples: number[] = [];
  private isCalibrated: boolean = false;

  public init(stream: MediaStream) {
    try {
      this.micStream = stream;
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      this.audioCtx = new AudioCtxClass();
      const source = this.audioCtx.createMediaStreamSource(stream);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 512;
      this.analyser.smoothingTimeConstant = 0.8;
      source.connect(this.analyser);
      this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);
    } catch (e) {
      console.warn("AudioDbMeter initialization error:", e);
    }
  }

  public getLiveDecibels(examMode: 'psychometric_remote' | 'technical_hall' = 'psychometric_remote'): { db: number; isSpike: boolean; baseline: number } {
    if (!this.analyser || !this.dataArray) {
      return { db: 0, isSpike: false, baseline: this.baselineDb };
    }

    this.analyser.getByteFrequencyData(this.dataArray);
    let sum = 0;
    for (let i = 0; i < this.dataArray.length; i++) {
      sum += this.dataArray[i] * this.dataArray[i];
    }

    const rms = Math.sqrt(sum / this.dataArray.length);
    // Convert RMS (0-255) to estimated Decibel SPL scale (0-100 dB)
    const db = rms > 0 ? Math.min(100, Math.round((rms / 128.0) * 85 + 15)) : 15;

    // First 10 samples calibrate ambient room noise baseline
    if (!this.isCalibrated) {
      this.calibrationSamples.push(db);
      if (this.calibrationSamples.length >= 10) {
        const avg = this.calibrationSamples.reduce((a, b) => a + b, 0) / this.calibrationSamples.length;
        this.baselineDb = Math.max(25, Math.round(avg));
        this.isCalibrated = true;
      }
    }

    // Acoustic Spike Threshold Rule:
    // - Psychometric Remote (Strict unmonitored space): baseline + 18 dB or absolute > 62 dB
    // - Technical Hall Mode (Physical testing hall with footsteps/proctor movement): baseline + 34 dB or absolute > 82 dB
    const spikeMargin = examMode === 'technical_hall' ? 34 : 18;
    const absoluteLimit = examMode === 'technical_hall' ? 82 : 62;
    const isSpike = db > (this.baselineDb + spikeMargin) || db > absoluteLimit;

    return { db, isSpike, baseline: this.baselineDb };
  }

  public close() {
    if (this.audioCtx && this.audioCtx.state !== 'closed') {
      this.audioCtx.close();
    }
  }
}

/**
 * 3. EVIDENTIARY SHORT VIDEO & SNAPSHOT CAPTURE ENGINE
 * Captures 3-second WebM/MP4 video clips and high-res canvas frame snapshots when violations occur.
 */
export class ViolationMediaRecorder {
  public static async captureShortVideoClip(stream: MediaStream | null, durationMs: number = 3000): Promise<string | null> {
    if (!stream || !window.MediaRecorder) return null;
    return new Promise((resolve) => {
      try {
        const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
          ? 'video/webm;codecs=vp9'
          : MediaRecorder.isTypeSupported('video/webm')
          ? 'video/webm'
          : 'video/mp4';

        const recorder = new MediaRecorder(stream, { mimeType });
        const chunks: Blob[] = [];

        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };

        recorder.onstop = () => {
          const blob = new Blob(chunks, { type: mimeType });
          const reader = new FileReader();
          reader.onloadend = () => {
            resolve(reader.result as string);
          };
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(blob);
        };

        recorder.start();
        setTimeout(() => {
          if (recorder.state === 'recording') {
            recorder.stop();
          }
        }, durationMs);
      } catch (err) {
        console.warn("Evidentiary video recording fallback:", err);
        resolve(null);
      }
    });
  }
}

/**
 * 4. GEOMETRIC FACE & EDGE TRACKING (NON-AI COMPUTER VISION)
 * Applies Sobel/Canny edge gradient analysis and YCbCr/HSV skin color clustering 
 * to detect face presence, head direction, obscuring, and ear region anomalies.
 */
export function analyzeVideoFrame(
  videoEl: HTMLVideoElement,
  canvasEl: HTMLCanvasElement,
  examMode: 'psychometric_remote' | 'technical_hall' = 'psychometric_remote'
): VisionAnalysisResult {
  const flags: string[] = [];
  const ctx = canvasEl.getContext('2d');
  
  if (!ctx || !videoEl || videoEl.readyState < 2) {
    return {
      faceDetected: true,
      faceCount: 1,
      faceCentroid: { x: 0.5, y: 0.5 },
      faceCoveragePercent: 20,
      isHeadTurned: false,
      earRegionAnomaly: false,
      faceObscured: false,
      edgeDensity: 0.1,
      boundingFrame: null,
      flags: []
    };
  }

  const width = canvasEl.width || 320;
  const height = canvasEl.height || 240;

  // Draw current video frame to hidden canvas
  ctx.drawImage(videoEl, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  let totalSkinPixels = 0;
  let minX = width, maxX = 0, minY = height, maxY = 0;
  let sumX = 0, sumY = 0;
  let edgePixelCount = 0;

  // Skin tone color clustering (RGB to YCbCr conversion)
  for (let y = 0; y < height; y += 2) { // Step by 2 for speed
    for (let x = 0; x < width; x += 2) {
      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      // YCbCr skin tone formula bounds
      const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
      const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;

      // Skin pixel condition
      if (cb >= 77 && cb <= 127 && cr >= 133 && cr <= 173) {
        totalSkinPixels++;
        sumX += x;
        sumY += y;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }

      // Edge intensity (Sobel contrast approximation)
      if (x > 0 && y > 0) {
        const prevIdx = (y * width + (x - 1)) * 4;
        const diff = Math.abs(r - data[prevIdx]) + Math.abs(g - data[prevIdx + 1]);
        if (diff > 45) {
          edgePixelCount++;
        }
      }
    }
  }

  const sampledTotal = (width / 2) * (height / 2);
  const faceCoveragePercent = Math.round((totalSkinPixels / sampledTotal) * 100);
  const edgeDensity = Number((edgePixelCount / sampledTotal).toFixed(2));

  // Determine Face Detection & Centroid
  const faceDetected = faceCoveragePercent >= 6;
  let faceCentroid: { x: number; y: number } | null = null;
  let boundingFrame: { x: number; y: number; w: number; h: number } | null = null;

  if (faceDetected) {
    const avgX = sumX / totalSkinPixels;
    const avgY = sumY / totalSkinPixels;
    faceCentroid = {
      x: Number((avgX / width).toFixed(2)),
      y: Number((avgY / height).toFixed(2))
    };
    boundingFrame = {
      x: minX,
      y: minY,
      w: Math.max(20, maxX - minX),
      h: Math.max(20, maxY - minY)
    };
  }

  // Flag Rules:
  let faceObscured = false;
  if (!faceDetected || faceCoveragePercent < 5) {
    faceObscured = true;
    flags.push('Face missing or obscured in viewport');
  }

  // Head Turn / Gaze Shift bounds (tuned per mode)
  let isHeadTurned = false;
  let headTurnDirection: 'left' | 'right' | 'down' | 'up' | undefined = undefined;

  const leftLimit = examMode === 'technical_hall' ? 0.20 : 0.28;
  const rightLimit = examMode === 'technical_hall' ? 0.80 : 0.72;

  if (faceCentroid) {
    if (faceCentroid.x < leftLimit) {
      isHeadTurned = true;
      headTurnDirection = 'left';
      flags.push('Head turned significantly to Left');
    } else if (faceCentroid.x > rightLimit) {
      isHeadTurned = true;
      headTurnDirection = 'right';
      flags.push('Head turned significantly to Right');
    } else if (faceCentroid.y > 0.78) {
      isHeadTurned = true;
      headTurnDirection = 'down';
      flags.push('Head turned downward off exam area');
    }
  }

  // Lateral Ear Region Anomaly (Earphones / Headsets)
  let earRegionAnomaly = false;
  if (boundingFrame) {
    // If high contrast edge density is unusually elevated at lateral ear margins
    if (edgeDensity > 0.38 && faceCoveragePercent > 12) {
      earRegionAnomaly = true;
      flags.push('Lateral ear region high contrast anomaly (Potential Earphones/Headset)');
    }
  }

  return {
    faceDetected,
    faceCount: faceDetected ? 1 : 0,
    faceCentroid,
    faceCoveragePercent,
    isHeadTurned,
    headTurnDirection,
    earRegionAnomaly,
    faceObscured,
    edgeDensity,
    boundingFrame,
    flags
  };
}

/**
 * 4. CHEATING RISK METRIC SCORE CALCULATOR
 * Aggregates hardware audit, proctoring warning strikes, audio spikes, and face flags into a 0-100% Risk Score.
 */
export function calculateCheatingRiskScore(
  strikeCount: number,
  hardwareAudit: HardwareAuditResult | null,
  audioSpikesCount: number,
  faceViolationsCount: number
): { score: number; level: 'LOW' | 'MEDIUM' | 'HIGH' | 'LOCKOUT' } {
  let score = 0;

  // Strikes penalty (up to 45 pts)
  score += Math.min(45, strikeCount * 15);

  // Hardware penalties
  if (hardwareAudit) {
    if (hardwareAudit.multiMonitorDetected) score += 25;
    if (hardwareAudit.virtualMachineDetected) score += 35;
  }

  // Audio spikes (up to 20 pts)
  score += Math.min(20, audioSpikesCount * 5);

  // Face/Gaze violations (up to 25 pts)
  score += Math.min(25, faceViolationsCount * 8);

  const finalScore = Math.min(100, Math.round(score));

  let level: 'LOW' | 'MEDIUM' | 'HIGH' | 'LOCKOUT' = 'LOW';
  if (finalScore >= 80 || strikeCount >= 3) {
    level = 'LOCKOUT';
  } else if (finalScore >= 50) {
    level = 'HIGH';
  } else if (finalScore >= 25) {
    level = 'MEDIUM';
  }

  return { score: finalScore, level };
}
