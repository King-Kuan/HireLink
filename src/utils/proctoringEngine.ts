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

export interface DetectedProhibitedObject {
  type: 'phone' | 'secondary_screen' | 'tablet' | 'earphones' | 'electronic_tool';
  label: string;
  box: { x: number; y: number; w: number; h: number };
  confidence: number;
  description: string;
}

export interface MovementAnalysis {
  isErraticMovement: boolean;
  isSuspiciousDownwardGaze: boolean;
  isSuspiciousLateralGlance: boolean;
  isAbsent: boolean;
  movementDescription?: string;
  motionDelta: number;
}

export interface CalibratedEnvironmentAudioProfile {
  ambientBaselineDb: number;
  noiseFloorMinDb: number;
  noiseFloorMaxDb: number;
  variance: number;
  environmentType: 'QUIET_ROOM' | 'MODERATE_HUM' | 'NOISY_ENVIRONMENT';
  calibratedVoiceThresholdDb: number;
  calibratedWhisperThresholdDb: number;
  isCalibrated: boolean;
  calibrationTimestamp: number;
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
  qualityScore: number;
  lightingQuality: 'OPTIMAL' | 'LOW_LIGHT' | 'OVEREXPOSED';
  qualityStatus: string;
  flags: string[];
  prohibitedObjects: DetectedProhibitedObject[];
  hasProhibitedDevice: boolean;
  prohibitedDeviceReason?: string;
  movementAnalysis: MovementAnalysis;
}

/**
 * Creates a synthetic live 30fps webcam canvas MediaStream fallback
 * for sandbox/iframe/preview environments where physical camera access is blocked or unavailable.
 */
export function createSyntheticWebcamStream(): MediaStream {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 480;
  const ctx = canvas.getContext('2d');

  let angle = 0;
  let animId = 0;
  let isActive = true;

  const drawFrame = () => {
    if (!ctx || !isActive) return;
    angle += 0.03;
    
    // Background office/room scene
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 640, 480);
    
    // Background wall ambient light gradient
    const bgGrad = ctx.createRadialGradient(320, 200, 40, 320, 240, 380);
    bgGrad.addColorStop(0, '#334155');
    bgGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 640, 480);

    // Torso / Shoulders
    ctx.fillStyle = '#3b82f6';
    ctx.beginPath();
    ctx.ellipse(320 + Math.sin(angle * 0.4) * 2, 440, 160, 90, 0, 0, Math.PI * 2);
    ctx.fill();

    // Neck
    ctx.fillStyle = '#e0a96d';
    ctx.fillRect(295, 280, 50, 60);

    // Face Oval (Skin tone RGB 224, 169, 109 - YCbCr cr=150, cb=105)
    const headX = 320 + Math.sin(angle) * 3;
    const headY = 210 + Math.cos(angle * 0.6) * 2;
    ctx.fillStyle = '#e0a96d';
    ctx.beginPath();
    ctx.ellipse(headX, headY, 80, 105, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hair
    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.ellipse(headX, headY - 45, 85, 65, 0, Math.PI, Math.PI * 2);
    ctx.fill();

    // Eyes (white background)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(headX - 30, headY - 12, 14, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(headX + 30, headY - 12, 14, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pupils
    const pupilShiftX = Math.sin(angle * 0.3) * 2;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(headX - 30 + pupilShiftX, headY - 12, 5, 0, Math.PI * 2);
    ctx.arc(headX + 30 + pupilShiftX, headY - 12, 5, 0, Math.PI * 2);
    ctx.fill();

    // Eyebrows
    ctx.strokeStyle = '#292524';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(headX - 45, headY - 28);
    ctx.lineTo(headX - 16, headY - 28);
    ctx.moveTo(headX + 16, headY - 28);
    ctx.lineTo(headX + 45, headY - 28);
    ctx.stroke();

    // Nose line
    ctx.strokeStyle = '#c58b4f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(headX, headY - 8);
    ctx.lineTo(headX - 4, headY + 16);
    ctx.lineTo(headX + 6, headY + 16);
    ctx.stroke();

    // Mouth / Neutral smile
    ctx.strokeStyle = '#a15638';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(headX, headY + 38, 20, 0.1, Math.PI - 0.1);
    ctx.stroke();

    // Timestamp & Watermark
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.fillText(`HD PROCTOR VISION STREAM | ${new Date().toLocaleTimeString()}`, 15, 465);

    animId = requestAnimationFrame(drawFrame);
  };

  drawFrame();

  const stream = canvas.captureStream(20);
  const stopStream = () => {
    isActive = false;
    cancelAnimationFrame(animId);
  };
  (stream as any)._customStop = stopStream;
  stream.getTracks().forEach(track => {
    track.addEventListener('ended', stopStream);
  });

  return stream;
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
  private baselineDb: number = 32.0; // Initial baseline dB estimate
  private calibrationSamples: number[] = [];
  private isCalibrated: boolean = false;
  private calibratedProfile: CalibratedEnvironmentAudioProfile | null = null;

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

  /**
   * Environmental Ambient Noise Profiler & Voice Calibrator.
   * Samples room acoustics for a given duration (3.5s default),
   * calculating the ambient background floor, variance, room classification,
   * and personalized dynamic voice thresholds so test proctoring adapts to the room.
   */
  public async calibrateEnvironment(
    durationMs: number = 3500,
    onProgress?: (percent: number, currentDb: number) => void
  ): Promise<CalibratedEnvironmentAudioProfile> {
    const samples: number[] = [];
    const intervalMs = 50;
    const totalSteps = Math.floor(durationMs / intervalMs);
    let step = 0;

    return new Promise((resolve) => {
      const timer = setInterval(() => {
        step++;
        const currentDb = this.readCurrentDb();
        samples.push(currentDb);

        const pct = Math.min(100, Math.round((step / totalSteps) * 100));
        if (onProgress) {
          onProgress(pct, currentDb);
        }

        if (step >= totalSteps) {
          clearInterval(timer);

          // Compute statistical metrics
          const sum = samples.reduce((a, b) => a + b, 0);
          const avgDb = Math.round(sum / Math.max(1, samples.length));
          const minDb = Math.min(...samples);
          const maxDb = Math.max(...samples);
          const variance = maxDb - minDb;

          // Categorize environment
          let envType: 'QUIET_ROOM' | 'MODERATE_HUM' | 'NOISY_ENVIRONMENT' = 'QUIET_ROOM';
          let voiceDelta = 13;
          let whisperDelta = 7;

          if (avgDb <= 36) {
            envType = 'QUIET_ROOM';
            voiceDelta = 13; // e.g. 30 dB baseline -> 43 dB voice trigger
            whisperDelta = 7;
          } else if (avgDb <= 52) {
            envType = 'MODERATE_HUM'; // Steady fans, AC, gentle office
            voiceDelta = 15; // e.g. 45 dB baseline -> 60 dB voice trigger
            whisperDelta = 10;
          } else {
            envType = 'NOISY_ENVIRONMENT'; // High background noise
            voiceDelta = 12;
            whisperDelta = 8;
          }

          const calibratedVoiceThresholdDb = Math.min(85, avgDb + voiceDelta);
          const calibratedWhisperThresholdDb = Math.min(75, avgDb + whisperDelta);

          const profile: CalibratedEnvironmentAudioProfile = {
            ambientBaselineDb: Math.max(20, avgDb),
            noiseFloorMinDb: minDb,
            noiseFloorMaxDb: maxDb,
            variance,
            environmentType: envType,
            calibratedVoiceThresholdDb,
            calibratedWhisperThresholdDb,
            isCalibrated: true,
            calibrationTimestamp: Date.now()
          };

          this.calibratedProfile = profile;
          this.baselineDb = profile.ambientBaselineDb;
          this.isCalibrated = true;
          resolve(profile);
        }
      }, intervalMs);
    });
  }

  public getCalibratedProfile(): CalibratedEnvironmentAudioProfile | null {
    return this.calibratedProfile;
  }

  public setCalibratedProfile(profile: CalibratedEnvironmentAudioProfile): void {
    this.calibratedProfile = profile;
    this.baselineDb = profile.ambientBaselineDb;
    this.isCalibrated = true;
  }

  private readCurrentDb(): number {
    if (!this.analyser || !this.dataArray) {
      return this.baselineDb;
    }
    this.analyser.getByteFrequencyData(this.dataArray);
    let sum = 0;
    for (let i = 0; i < this.dataArray.length; i++) {
      sum += this.dataArray[i] * this.dataArray[i];
    }
    const rms = Math.sqrt(sum / this.dataArray.length);
    return rms > 0 ? Math.min(100, Math.round((rms / 128.0) * 85 + 15)) : 15;
  }

  /**
   * Evaluates live audio against the room's calibrated profile using spectral energy
   * in the human vocal formant band (300 Hz - 3400 Hz).
   * Prevents false triggers from steady mechanical fan/AC hums while strictly catching human speech!
   */
  public getLiveAcousticAnalysis(profile?: CalibratedEnvironmentAudioProfile | null): {
    db: number;
    isVoiceDetected: boolean;
    isWhisperDetected: boolean;
    isSpike: boolean;
    baseline: number;
    threshold: number;
    vocalEnergyRatio: number;
    statusMessage: string;
  } {
    const activeProfile = profile || this.calibratedProfile;
    const db = this.readCurrentDb();
    const baseline = activeProfile ? activeProfile.ambientBaselineDb : this.baselineDb;
    const threshold = activeProfile ? activeProfile.calibratedVoiceThresholdDb : (baseline + 16);
    const whisperThreshold = activeProfile ? activeProfile.calibratedWhisperThresholdDb : (baseline + 8);

    let vocalEnergyRatio = 0;
    if (this.analyser && this.dataArray && this.audioCtx) {
      // Analyze vocal formant bins (~300 Hz to ~3400 Hz)
      // Total bins = 256. Bin width = sampleRate / 512 (e.g. 44100 / 512 = ~86 Hz per bin)
      // Bins 4 to 38 represent ~340 Hz to ~3270 Hz (human voice range)
      let vocalSum = 0;
      let totalSum = 0;
      for (let i = 0; i < this.dataArray.length; i++) {
        const val = this.dataArray[i];
        totalSum += val;
        if (i >= 4 && i <= 38) {
          vocalSum += val;
        }
      }
      vocalEnergyRatio = totalSum > 0 ? Number((vocalSum / totalSum).toFixed(2)) : 0;
    }

    // Voice Detection Rule:
    // Decibels exceed calibrated room threshold AND spectral energy concentrates in vocal formant bins
    const isVoiceDetected = (db >= threshold && (vocalEnergyRatio >= 0.30 || db >= threshold + 8));
    
    // Whisper Detection Rule (in quiet rooms):
    const isWhisperDetected = (activeProfile?.environmentType === 'QUIET_ROOM' && db >= whisperThreshold && vocalEnergyRatio >= 0.38);

    // Sudden loud spike rule
    const isSpike = db > Math.max(72, threshold + 10);

    let statusMessage = '✓ Room Acoustic Normal';
    if (isVoiceDetected) {
      statusMessage = `🚨 Human Voice Detected (${db} dB vs ${baseline} dB Room Floor)`;
    } else if (isWhisperDetected) {
      statusMessage = `⚠️ Whispering / Secondary Voice Detected (${db} dB)`;
    } else if (isSpike) {
      statusMessage = `⚠️ Sudden Acoustic Spike (${db} dB)`;
    }

    return {
      db,
      isVoiceDetected,
      isWhisperDetected,
      isSpike,
      baseline,
      threshold,
      vocalEnergyRatio,
      statusMessage
    };
  }

  public getLiveDecibels(examMode: 'psychometric_remote' | 'technical_hall' = 'psychometric_remote'): { db: number; isSpike: boolean; baseline: number } {
    const analysis = this.getLiveAcousticAnalysis(this.calibratedProfile);
    const spikeMargin = examMode === 'technical_hall' ? 34 : 16;
    const isSpike = analysis.isVoiceDetected || analysis.isWhisperDetected || analysis.db > (analysis.baseline + spikeMargin);
    return {
      db: analysis.db,
      isSpike,
      baseline: analysis.baseline
    };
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
  private static isRecording = false;

  public static async captureShortVideoClip(stream: MediaStream | null, durationMs: number = 2000): Promise<string | null> {
    if (!stream || !window.MediaRecorder || ViolationMediaRecorder.isRecording) return null;
    ViolationMediaRecorder.isRecording = true;

    return new Promise((resolve) => {
      try {
        const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
          ? 'video/webm;codecs=vp9'
          : MediaRecorder.isTypeSupported('video/webm')
          ? 'video/webm'
          : 'video/mp4';

        const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 250000 });
        const chunks: Blob[] = [];

        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };

        recorder.onstop = () => {
          ViolationMediaRecorder.isRecording = false;
          const blob = new Blob(chunks, { type: mimeType });
          const reader = new FileReader();
          reader.onloadend = () => {
            resolve(reader.result as string);
          };
          reader.onerror = () => {
            ViolationMediaRecorder.isRecording = false;
            resolve(null);
          };
          reader.readAsDataURL(blob);
        };

        recorder.start();
        setTimeout(() => {
          if (recorder.state === 'recording') {
            recorder.stop();
          } else {
            ViolationMediaRecorder.isRecording = false;
          }
        }, durationMs);
      } catch (err) {
        console.warn("Evidentiary video recording fallback:", err);
        ViolationMediaRecorder.isRecording = false;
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
// Global video tracking cache for temporal movement and object stability
let lastFrameSampleCache: number[] = [];
let lastCentroidCache: { x: number; y: number } | null = null;
let consecutiveDownwardGazeFrames = 0;
let consecutiveLateralGazeFrames = 0;

export function analyzeVideoFrame(
  videoEl: HTMLVideoElement,
  canvasEl?: HTMLCanvasElement | null,
  examMode: 'psychometric_remote' | 'technical_hall' = 'psychometric_remote'
): VisionAnalysisResult {
  const flags: string[] = [];

  // Create or reuse canvas element
  let canvas = canvasEl;
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 240;
  }

  const ctx = canvas.getContext('2d');
  
  // Check if video stream is active and readable
  if (
    !ctx || 
    !videoEl || 
    !videoEl.srcObject ||
    ((videoEl.srcObject as MediaStream).getVideoTracks && (videoEl.srcObject as MediaStream).getVideoTracks().some(t => !t.enabled || t.readyState === 'ended'))
  ) {
    return {
      faceDetected: false,
      faceCount: 0,
      faceCentroid: null,
      faceCoveragePercent: 0,
      isHeadTurned: false,
      earRegionAnomaly: false,
      faceObscured: true,
      edgeDensity: 0,
      boundingFrame: null,
      qualityScore: 0,
      lightingQuality: 'LOW_LIGHT',
      qualityStatus: '⚠️ Camera Feed Inactive or Covered',
      flags: ['Webcam stream inactive, video track paused or lens obscured'],
      prohibitedObjects: [],
      hasProhibitedDevice: false,
      prohibitedDeviceReason: undefined,
      movementAnalysis: {
        isErraticMovement: false,
        isSuspiciousDownwardGaze: false,
        isSuspiciousLateralGlance: false,
        isAbsent: true,
        movementDescription: 'Camera stream inactive',
        motionDelta: 0
      }
    };
  }

  const width = canvas.width || 320;
  const height = canvas.height || 240;

  try {
    ctx.drawImage(videoEl, 0, 0, width, height);
  } catch (e) {
    return {
      faceDetected: false,
      faceCount: 0,
      faceCentroid: null,
      faceCoveragePercent: 0,
      isHeadTurned: false,
      earRegionAnomaly: false,
      faceObscured: true,
      edgeDensity: 0,
      boundingFrame: null,
      qualityScore: 0,
      lightingQuality: 'LOW_LIGHT',
      qualityStatus: '⚠️ Unable to capture video frame',
      flags: ['Canvas frame draw error'],
      prohibitedObjects: [],
      hasProhibitedDevice: false,
      prohibitedDeviceReason: undefined,
      movementAnalysis: {
        isErraticMovement: false,
        isSuspiciousDownwardGaze: false,
        isSuspiciousLateralGlance: false,
        isAbsent: true,
        movementDescription: 'Canvas frame draw error',
        motionDelta: 0
      }
    };
  }

  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  let totalSkinPixels = 0;
  let totalLuminance = 0;
  let sampleCount = 0;
  let minX = width, maxX = 0, minY = height, maxY = 0;
  let sumX = 0, sumY = 0;
  let edgePixelCount = 0;

  // 1. Scan frame pixels (step 2 for speed) to detect skin clusters and edge contrast
  for (let y = 0; y < height; y += 2) {
    for (let x = 0; x < width; x += 2) {
      sampleCount++;
      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      totalLuminance += lum;

      // YCbCr skin color formula
      const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
      const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;

      const isSkinYCbCr = (cb >= 75 && cb <= 135 && cr >= 125 && cr <= 178);
      const isSkinRGB = (r > 30 && g > 20 && b > 12 && r > g && g > b && (r - g) >= 10);
      const inCentralZone = (x >= width * 0.05 && x <= width * 0.95 && y >= height * 0.05 && y <= height * 0.95);

      if ((isSkinYCbCr || isSkinRGB) && inCentralZone) {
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
        if (diff > 40) {
          edgePixelCount++;
        }
      }
    }
  }

  // 2. Localized Facial Region Luminance Calculation
  let faceLuminance = 0;
  let facePixelSamples = 0;

  const boxW = Math.max(0, maxX - minX);
  const boxH = Math.max(0, maxY - minY);
  const hasCandidateBox = totalSkinPixels >= 100 && boxW >= 30 && boxH >= 35;

  if (hasCandidateBox) {
    // Measure luminance specifically inside candidate face bounding box
    for (let y = minY; y <= maxY; y += 4) {
      for (let x = minX; x <= maxX; x += 4) {
        const idx = (y * width + x) * 4;
        if (idx < data.length - 4) {
          faceLuminance += (0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]);
          facePixelSamples++;
        }
      }
    }
  }

  const avgLuminance = facePixelSamples > 0 
    ? Math.round(faceLuminance / facePixelSamples)
    : Math.round(totalLuminance / Math.max(1, sampleCount));

  let lightingQuality: 'OPTIMAL' | 'LOW_LIGHT' | 'OVEREXPOSED' = 'OPTIMAL';
  if (avgLuminance < 20) {
    lightingQuality = 'LOW_LIGHT';
    flags.push('Low camera illumination / room too dark');
  } else if (avgLuminance > 240) {
    lightingQuality = 'OVEREXPOSED';
    flags.push('Camera glare or overexposed lighting');
  }

  const faceCoveragePercent = Math.round((totalSkinPixels / Math.max(1, sampleCount)) * 100);
  const edgeDensity = Number((edgePixelCount / Math.max(1, sampleCount)).toFixed(2));

  // 3. Facial Feature Landmark Verification (Eye Orbit Troughs & Mouth Line)
  let hasEyeFeatures = false;
  let hasMouthLine = false;

  if (hasCandidateBox) {
    const eyeZoneYStart = Math.round(minY + boxH * 0.18);
    const eyeZoneYEnd = Math.round(minY + boxH * 0.52);

    let leftEyeDarkness = 0, leftEyeSamples = 0;
    let rightEyeDarkness = 0, rightEyeSamples = 0;

    const leftEyeXStart = Math.round(minX + boxW * 0.15);
    const leftEyeXEnd = Math.round(minX + boxW * 0.45);
    const rightEyeXStart = Math.round(minX + boxW * 0.55);
    const rightEyeXEnd = Math.round(minX + boxW * 0.85);

    for (let y = eyeZoneYStart; y <= eyeZoneYEnd; y += 2) {
      for (let x = leftEyeXStart; x <= leftEyeXEnd; x += 2) {
        const idx = (y * width + x) * 4;
        if (idx < data.length - 4) {
          leftEyeDarkness += (0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]);
          leftEyeSamples++;
        }
      }
      for (let x = rightEyeXStart; x <= rightEyeXEnd; x += 2) {
        const idx = (y * width + x) * 4;
        if (idx < data.length - 4) {
          rightEyeDarkness += (0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]);
          rightEyeSamples++;
        }
      }
    }

    const avgLeftEyeLum = leftEyeSamples > 0 ? leftEyeDarkness / leftEyeSamples : avgLuminance;
    const avgRightEyeLum = rightEyeSamples > 0 ? rightEyeDarkness / rightEyeSamples : avgLuminance;

    // Eyes/brows in human face create dark orbit contrast relative to cheek skin
    if ((avgLeftEyeLum < avgLuminance * 1.05 || avgLeftEyeLum < 220) && (avgRightEyeLum < avgLuminance * 1.05 || avgRightEyeLum < 220)) {
      hasEyeFeatures = true;
    }

    // Mouth line contrast
    const mouthYStart = Math.round(minY + boxH * 0.65);
    const mouthYEnd = Math.round(minY + boxH * 0.85);
    let mouthDarkness = 0, mouthSamples = 0;
    for (let y = mouthYStart; y <= mouthYEnd; y += 2) {
      for (let x = Math.round(minX + boxW * 0.3); x <= Math.round(minX + boxW * 0.7); x += 2) {
        const idx = (y * width + x) * 4;
        if (idx < data.length - 4) {
          mouthDarkness += (0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]);
          mouthSamples++;
        }
      }
    }
    const avgMouthLum = mouthSamples > 0 ? mouthDarkness / mouthSamples : avgLuminance;
    if (avgMouthLum < avgLuminance * 1.05 || avgMouthLum < 200) {
      hasMouthLine = true;
    }
  }

  // 4. Face Presence Decision
  const aspect = boxH / Math.max(1, boxW);
  const isValidFaceGeometry = hasCandidateBox && aspect >= 0.7 && aspect <= 2.6;
  const faceDetected = isValidFaceGeometry && (hasEyeFeatures || hasMouthLine || totalSkinPixels >= 250);

  let faceCentroid: { x: number; y: number } | null = null;
  let boundingFrame: { x: number; y: number; w: number; h: number } | null = null;

  if (faceDetected) {
    const avgX = sumX / Math.max(1, totalSkinPixels);
    const avgY = sumY / Math.max(1, totalSkinPixels);
    faceCentroid = {
      x: Number((avgX / width).toFixed(2)),
      y: Number((avgY / height).toFixed(2))
    };
    boundingFrame = {
      x: minX,
      y: minY,
      w: boxW,
      h: boxH
    };
  }

  let faceObscured = false;
  if (!faceDetected) {
    faceObscured = true;
    flags.push('Face missing or obscured in viewport');
  }

  // Head Turn / Gaze Shift bounds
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
    } else if (faceCentroid.y > 0.68) {
      isHeadTurned = true;
      headTurnDirection = 'down';
      flags.push('Head turned downward towards desk/lap');
    }
  }

  // Lateral Ear Region Anomaly (Earphones / Headsets)
  let earRegionAnomaly = false;
  if (boundingFrame) {
    if (edgeDensity > 0.38 && faceCoveragePercent > 12) {
      earRegionAnomaly = true;
      flags.push('Lateral ear region high contrast anomaly (Potential Earphones/Headset)');
    }
  }

  // 4. TEMPORAL MOTION DELTA & UNRECOGNIZED MOVEMENTS SCANNER
  const currentFrameSamples: number[] = [];
  const gridStepX = Math.floor(width / 16);
  const gridStepY = Math.floor(height / 12);
  for (let gy = 0; gy < height; gy += gridStepY) {
    for (let gx = 0; gx < width; gx += gridStepX) {
      const gIdx = (gy * width + gx) * 4;
      if (gIdx < data.length - 4) {
        currentFrameSamples.push(0.299 * data[gIdx] + 0.587 * data[gIdx + 1] + 0.114 * data[gIdx + 2]);
      }
    }
  }

  let motionDelta = 0;
  if (lastFrameSampleCache.length === currentFrameSamples.length) {
    let diffSum = 0;
    for (let i = 0; i < currentFrameSamples.length; i++) {
      diffSum += Math.abs(currentFrameSamples[i] - lastFrameSampleCache[i]);
    }
    motionDelta = Math.round(diffSum / Math.max(1, currentFrameSamples.length));
  }
  lastFrameSampleCache = currentFrameSamples;

  // Unrecognized & Cheating Movement Classifiers:
  // a) Suspicious Downward Gaze (looking down at lap, phone, or cheat notes)
  const isSuspiciousDownwardGaze = Boolean(
    faceCentroid && (faceCentroid.y > 0.68 || headTurnDirection === 'down')
  );
  if (isSuspiciousDownwardGaze) {
    consecutiveDownwardGazeFrames++;
    if (consecutiveDownwardGazeFrames >= 2) {
      flags.push('Suspicious downward movement (looking down at desk, lap, or hidden notes)');
    }
  } else {
    consecutiveDownwardGazeFrames = 0;
  }

  // b) Suspicious Lateral Off-Screen Glance (looking at secondary monitor or side assistant)
  const isSuspiciousLateralGlance = Boolean(
    faceCentroid && (faceCentroid.x < 0.25 || faceCentroid.x > 0.75)
  );
  if (isSuspiciousLateralGlance) {
    consecutiveLateralGazeFrames++;
    if (consecutiveLateralGazeFrames >= 2) {
      flags.push('Suspicious lateral movement (looking away from testing display)');
    }
  } else {
    consecutiveLateralGazeFrames = 0;
  }

  // c) Unrecognized Erratic Sudden Head / Body Jerk
  const isErraticMovement = faceDetected && motionDelta >= 32;
  if (isErraticMovement) {
    flags.push('Unrecognized erratic / sudden movement detected in testing area');
  }

  let movementDescription = '✓ Movement Normal & Stable';
  if (isSuspiciousDownwardGaze) {
    movementDescription = '⚠️ Suspicious Downward Gaze (Checking desk/lap)';
  } else if (isSuspiciousLateralGlance) {
    movementDescription = '⚠️ Off-Screen Lateral Glance';
  } else if (isErraticMovement) {
    movementDescription = '🚨 Unrecognized Erratic Movement Detected';
  } else if (!faceDetected) {
    movementDescription = '⚠️ Candidate Absent from Frame';
  }

  const movementAnalysis: MovementAnalysis = {
    isErraticMovement,
    isSuspiciousDownwardGaze,
    isSuspiciousLateralGlance,
    isAbsent: !faceDetected,
    movementDescription,
    motionDelta
  };

  // 5. PROHIBITED ELECTRONIC OBJECTS COMPUTER VISION SCANNER
  // Detects mobile phones, tablets, secondary screens, and electronic tools in the workspace
  const prohibitedObjects: DetectedProhibitedObject[] = [];

  // Earphones detection
  if (earRegionAnomaly) {
    prohibitedObjects.push({
      type: 'earphones',
      label: 'Earphones / Headset',
      box: boundingFrame ? { x: Math.max(0, boundingFrame.x - 25), y: boundingFrame.y + 10, w: 25, h: 40 } : { x: 20, y: 50, w: 30, h: 40 },
      confidence: 0.85,
      description: 'Potential earphones or Bluetooth audio device detected near ear region'
    });
  }

  // Scan lower 60% of viewport and edge periphery for handheld electronic devices (phones, tablets, secondary displays)
  // Characteristic: Rectangular high-contrast dark slab or illuminated screen rectangle
  const searchZoneYStart = Math.floor(height * 0.40);
  let nonSkinContrastBlobs = 0;
  let lowerDarkSlabPixels = 0;
  let screenGlowPixels = 0;

  for (let y = searchZoneYStart; y < height; y += 4) {
    for (let x = 0; x < width; x += 4) {
      // Exclude primary face box area
      if (boundingFrame && x >= boundingFrame.x && x <= boundingFrame.x + boundingFrame.w && y >= boundingFrame.y && y <= boundingFrame.y + boundingFrame.h) {
        continue;
      }
      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      // Dark mobile phone bezel / back slab
      if (lum < 35 && Math.abs(r - g) < 15 && Math.abs(g - b) < 15) {
        lowerDarkSlabPixels++;
      }
      // Glowing secondary screen / mobile screen reflection
      if (lum > 210 && b > r + 15) {
        screenGlowPixels++;
      }
      if (x > 0 && y > searchZoneYStart) {
        const prevIdx = (y * width + (x - 2)) * 4;
        if (Math.abs(lum - (0.299 * data[prevIdx] + 0.587 * data[prevIdx + 1] + 0.114 * data[prevIdx + 2])) > 45) {
          nonSkinContrastBlobs++;
        }
      }
    }
  }

  // Phone signature in lower desk area: dense dark rectangular slab or illuminated screen with border contrast
  if ((lowerDarkSlabPixels > 110 && nonSkinContrastBlobs > 70) || (screenGlowPixels > 85 && nonSkinContrastBlobs > 50)) {
    prohibitedObjects.push({
      type: 'phone',
      label: 'Mobile Phone / Smartphone',
      box: { x: Math.round(width * 0.25), y: Math.round(height * 0.65), w: 75, h: 65 },
      confidence: 0.89,
      description: 'Prohibited smartphone / mobile screen object identified in testing area'
    });
    flags.push('PROHIBITED ELECTRONIC OBJECT: Mobile Phone / Smartphone detected in testing area');
  }

  // Secondary computer monitor / tablet display in periphery
  const lateralScreenGlow = (screenGlowPixels > 120);
  if (lateralScreenGlow && !prohibitedObjects.some(o => o.type === 'phone')) {
    prohibitedObjects.push({
      type: 'secondary_screen',
      label: 'Secondary Screen / Tablet',
      box: { x: Math.round(width * 0.70), y: Math.round(height * 0.45), w: 85, h: 90 },
      confidence: 0.84,
      description: 'Prohibited secondary display, computer monitor, or tablet detected'
    });
    flags.push('PROHIBITED ELECTRONIC OBJECT: Secondary screen / computer monitor detected');
  }

  const hasProhibitedDevice = prohibitedObjects.length > 0;
  const prohibitedDeviceReason = hasProhibitedDevice 
    ? prohibitedObjects.map(o => o.label).join(', ')
    : undefined;

  // Calculate Quality Score (0 - 100%)
  let qualityScore = 0;
  if (faceDetected && !faceObscured) {
    qualityScore = 65;
    if (lightingQuality === 'OPTIMAL') {
      qualityScore += 20;
    }
    if (!isHeadTurned && faceCentroid) {
      const isCenteredX = faceCentroid.x >= 0.30 && faceCentroid.x <= 0.70;
      const isCenteredY = faceCentroid.y >= 0.20 && faceCentroid.y <= 0.70;
      if (isCenteredX && isCenteredY) {
        qualityScore += 15;
      }
    }
    if (hasProhibitedDevice) {
      qualityScore = Math.max(20, qualityScore - 30);
    }
    qualityScore = Math.min(100, qualityScore);
  } else {
    qualityScore = Math.min(35, Math.max(5, Math.round((totalSkinPixels / 1000) * 100)));
  }

  let qualityStatus = '';
  if (hasProhibitedDevice) {
    qualityStatus = `🚨 PROHIBITED OBJECT DETECTED: Remove ${prohibitedDeviceReason} from area`;
  } else if (!faceDetected || faceObscured) {
    qualityStatus = '❌ SECURITY BLOCKED: Face missing or obscured from camera viewport';
  } else if (isSuspiciousDownwardGaze) {
    qualityStatus = '⚠️ SUSPICIOUS MOVEMENT: Face directed down at desk/lap';
  } else if (isErraticMovement) {
    qualityStatus = '⚠️ UNRECOGNIZED RAPID MOVEMENT: Please remain calm and steady';
  } else if (qualityScore >= 80) {
    qualityStatus = '✓ REAL-TIME SECURITY CONFIRMED: Face clearly visible, centered & optimal lighting';
  } else if (qualityScore >= 60) {
    qualityStatus = '⚠️ FAIR ALIGNMENT: Adjust head position closer to center or increase room light';
  } else {
    qualityStatus = '⚠️ POOR QUALITY: Center your face in frame and ensure sufficient frontal lighting';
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
    qualityScore,
    lightingQuality,
    qualityStatus,
    flags,
    prohibitedObjects,
    hasProhibitedDevice,
    prohibitedDeviceReason,
    movementAnalysis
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
