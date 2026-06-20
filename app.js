/**
 * Saksham Canvas - Web Application Logic
 * Powered by MediaPipe Hands and HTML5 Canvas
 */

// DOM Elements
const videoElement = document.getElementById('webcam');
const paintCanvas = document.getElementById('paint-canvas');
const cursorCanvas = document.getElementById('cursor-canvas');
const paintCtx = paintCanvas.getContext('2d');
const cursorCtx = cursorCanvas.getContext('2d');

const statusBadge = document.getElementById('app-status');
const statusText = document.getElementById('status-text');
const fpsVal = document.getElementById('fps-val');
const gestureVal = document.getElementById('gesture-val');

const colorButtons = document.querySelectorAll('.color-btn');
const brushSizeSlider = document.getElementById('brush-size-slider');
const brushSizeLabel = document.getElementById('brush-size-label');
const clearBtn = document.getElementById('clear-btn');
const saveBtn = document.getElementById('save-btn');
const webcamToggle = document.getElementById('webcam-toggle');

const helpModal = document.getElementById('help-modal');
const helpBtn = document.getElementById('help-btn');
const modalCloseBtn = document.getElementById('modal-close-btn');

// App State Configurations
const COLORS = {
    "RED": "#e74c3c",
    "BLUE": "#3498db",
    "GREEN": "#2ecc71",
    "BLACK": "#11141a"
};

const PINCH_THRESHOLD = 0.038;  // Normalized distance
const MIN_SPREAD = 0.03;
const MAX_SPREAD = 0.16;
const MIN_BRUSH = 4;
const MAX_BRUSH = 46;
const SMOOTHING = 0.45;

let currentColorName = 'RED';
let currentColor = COLORS[currentColorName];
let isEraser = false;
let brushSize = 14;

let prevPoint = null;
let smoothPoint = null;

// FPS Counter variables
let lastFrameTime = performance.now();
let frameCount = 0;
let fps = 0;

// Hover activation variables
let hoveredElement = null;
let hoverTimer = null;
const HOVER_ACTIVATION_TIME = 800; // ms to trigger click on hover

// Initialize canvas sizes
function resizeCanvases() {
    // We set internal canvas dimensions to match the webcam video resolution
    const w = videoElement.videoWidth || 640;
    const h = videoElement.videoHeight || 480;

    if (paintCanvas.width !== w || paintCanvas.height !== h) {
        // Backup canvas content
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = paintCanvas.width;
        tempCanvas.height = paintCanvas.height;
        const tempCtx = tempCanvas.getContext('2d');
        tempCtx.drawImage(paintCanvas, 0, 0);

        // Resize
        paintCanvas.width = w;
        paintCanvas.height = h;
        cursorCanvas.width = w;
        cursorCanvas.height = h;

        // Restore content
        paintCtx.drawImage(tempCanvas, 0, 0, w, h);
        
        // Retain line caps for smooth rounded strokes
        paintCtx.lineCap = 'round';
        paintCtx.lineJoin = 'round';
    }
}

// Draw a line stroke
function drawStroke(p1, p2, color, size) {
    paintCtx.beginPath();
    paintCtx.strokeStyle = color;
    paintCtx.lineWidth = size;
    
    if (p1) {
        paintCtx.moveTo(p1.x, p1.y);
        paintCtx.lineTo(p2.x, p2.y);
        paintCtx.stroke();
    } else {
        // Draw a single dot if no previous point exists
        paintCtx.fillStyle = color;
        paintCtx.arc(p2.x, p2.y, size / 2, 0, Math.PI * 2);
        paintCtx.fill();
    }
}

// Distance helper
function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
}

// Toast notification helper
function showToast(message) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    container.appendChild(toast);
    
    // Automatically remove after animation completes (3 seconds)
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// Handle MediaPipe hands tracking results
function onResults(results) {
    // Ensure canvas dimensions match camera stream
    resizeCanvases();
    
    // Calculate FPS
    const now = performance.now();
    frameCount++;
    if (now - lastFrameTime >= 1000) {
        fps = Math.round((frameCount * 1000) / (now - lastFrameTime));
        fpsVal.textContent = fps;
        frameCount = 0;
        lastFrameTime = now;
    }

    // Clear cursor canvas
    cursorCtx.clearRect(0, 0, cursorCanvas.width, cursorCanvas.height);

    let currentGesture = 'None';
    let indexPt = null;
    let isPinching = false;

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        const lm = results.multiHandLandmarks[0];

        // 1. Convert MediaPipe normalized coordinates (0-1) to Canvas pixels
        const getPt = (idx) => ({
            x: lm[idx].x * paintCanvas.width,
            y: lm[idx].y * paintCanvas.height
        });

        const thumbTip = getPt(4);
        const indexTip = getPt(8);
        const middleTip = getPt(12);

        indexPt = indexTip;

        // 2. Gesture Calculations
        const pinchD = distance(thumbTip, indexTip) / paintCanvas.width;
        const spreadD = distance(indexTip, middleTip) / paintCanvas.width;

        isPinching = pinchD < PINCH_THRESHOLD;

        // 3. Hover Activation on screen elements
        // Translate the index tip to screen space.
        // Because the canvas wrapper has `transform: scaleX(-1)`, the horizontal direction is flipped.
        const rect = paintCanvas.getBoundingClientRect();
        const screenX = rect.left + (1 - lm[8].x) * rect.width;
        const screenY = rect.top + lm[8].y * rect.height;

        handleHoverActivation(screenX, screenY);

        if (hoveredElement) {
            currentGesture = 'Hovering';
            prevPoint = smoothPoint = null;
        } else if (isPinching) {
            currentGesture = 'Drawing';
            
            // Apply smoothing
            if (!smoothPoint) {
                smoothPoint = indexTip;
            } else {
                const sx = smoothPoint.x + (indexTip.x - smoothPoint.x) * (1 - SMOOTHING);
                const sy = smoothPoint.y + (indexTip.y - smoothPoint.y) * (1 - SMOOTHING);
                smoothPoint = { x: sx, y: sy };
            }

            const drawColor = isEraser ? '#000000' : currentColor;
            const drawSize = isEraser ? brushSize * 3.5 : brushSize;

            // Set composite operation for eraser (destination-out cuts a transparent hole in canvas)
            if (isEraser) {
                paintCtx.globalCompositeOperation = 'destination-out';
                drawStroke(prevPoint, smoothPoint, 'rgba(0,0,0,1)', drawSize);
            } else {
                paintCtx.globalCompositeOperation = 'source-over';
                drawStroke(prevPoint, smoothPoint, drawColor, drawSize);
            }

            prevPoint = Object.assign({}, smoothPoint);
        } else {
            currentGesture = 'Pointer';
            prevPoint = smoothPoint = null;

            // Adjust brush size when index and middle are spread and not drawing
            const normSpread = Math.max(MIN_SPREAD, Math.min(MAX_SPREAD, spreadD));
            const ratio = (normSpread - MIN_SPREAD) / (MAX_SPREAD - MIN_SPREAD);
            const calculatedSize = Math.round(MIN_BRUSH + ratio * (MAX_BRUSH - MIN_BRUSH));
            
            if (calculatedSize !== brushSize) {
                brushSize = calculatedSize;
                brushSizeSlider.value = brushSize;
                brushSizeLabel.textContent = `${brushSize}px`;
                currentGesture = 'Resizing';
            }
        }

        // Draw cursor indicator on cursorCanvas
        if (indexPt) {
            const ringColor = isPinching ? (isEraser ? '#ffafbd' : currentColor) : '#ffffff';
            const radius = (isEraser ? brushSize * 3.5 : brushSize) / 2 + 6;

            cursorCtx.beginPath();
            cursorCtx.arc(indexPt.x, indexPt.y, radius, 0, Math.PI * 2);
            cursorCtx.strokeStyle = ringColor;
            cursorCtx.lineWidth = 2.5;
            cursorCtx.stroke();

            // Center core dot
            cursorCtx.beginPath();
            cursorCtx.arc(indexPt.x, indexPt.y, 3, 0, Math.PI * 2);
            cursorCtx.fillStyle = isPinching ? '#ffffff' : ringColor;
            cursorCtx.fill();
        }

    } else {
        // Reset state when no hands are seen
        prevPoint = smoothPoint = null;
        clearHoverState();
    }

    gestureVal.textContent = currentGesture;
}

// Hover action selection algorithm
function handleHoverActivation(x, y) {
    const el = document.elementFromPoint(x, y);
    
    // Check if hovered element is a clickable color button or action button
    const target = el ? el.closest('.color-btn, .btn, .help-trigger, .switch') : null;

    if (target) {
        if (hoveredElement !== target) {
            clearHoverState();
            hoveredElement = target;
            hoveredElement.classList.add('hover-glow');

            // Set timer to click element after a delay
            hoverTimer = setTimeout(() => {
                hoveredElement.click();
                showToast(`Activated: ${hoveredElement.title || hoveredElement.textContent || 'Option'}`);
                clearHoverState();
            }, HOVER_ACTIVATION_TIME);
        }
    } else {
        clearHoverState();
    }
}

function clearHoverState() {
    if (hoveredElement) {
        hoveredElement.classList.remove('hover-glow');
        hoveredElement = null;
    }
    if (hoverTimer) {
        clearTimeout(hoverTimer);
        hoverTimer = null;
    }
}

// App Settings & Button Actions
colorButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        colorButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        const selection = btn.dataset.color;
        if (selection === 'ERASER') {
            isEraser = true;
        } else {
            isEraser = false;
            currentColorName = selection;
            currentColor = COLORS[currentColorName];
        }
    });
});

brushSizeSlider.addEventListener('input', (e) => {
    brushSize = parseInt(e.target.value);
    brushSizeLabel.textContent = `${brushSize}px`;
});

clearBtn.addEventListener('click', () => {
    paintCtx.clearRect(0, 0, paintCanvas.width, paintCanvas.height);
    prevPoint = smoothPoint = null;
    showToast("Canvas Cleared");
});

saveBtn.addEventListener('click', () => {
    // Generate image by putting drawings onto a solid background (or transparent if requested)
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = paintCanvas.width;
    exportCanvas.height = paintCanvas.height;
    const exportCtx = exportCanvas.getContext('2d');

    // Fill background
    if (webcamToggle.checked) {
        // Draw video frame as background
        // First mirror the canvas context for drawing the video correctly
        exportCtx.translate(exportCanvas.width, 0);
        exportCtx.scale(-1, 1);
        exportCtx.drawImage(videoElement, 0, 0, exportCanvas.width, exportCanvas.height);
        exportCtx.setTransform(1, 0, 0, 1, 0, 0); // Restore
    } else {
        // White background
        exportCtx.fillStyle = '#ffffff';
        exportCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    }

    // Draw paint layers
    exportCtx.drawImage(paintCanvas, 0, 0);

    // Trigger download
    const link = document.createElement('a');
    link.download = `paint_${Math.floor(Date.now() / 1000)}.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
    showToast("Painting saved successfully!");
});

webcamToggle.addEventListener('change', (e) => {
    if (e.target.checked) {
        videoElement.style.opacity = '1';
        document.querySelector('.canvas-wrapper').style.background = '#000000';
    } else {
        videoElement.style.opacity = '0';
        document.querySelector('.canvas-wrapper').style.background = '#ffffff'; // Draw on solid white background
    }
});

// Modal Actions
helpBtn.addEventListener('click', () => helpModal.classList.add('active'));
modalCloseBtn.addEventListener('click', () => helpModal.classList.remove('active'));

// Keyboard Shortcuts
window.addEventListener('keydown', (e) => {
    if (e.key === 'c' || e.key === 'C') {
        clearBtn.click();
    } else if (e.key === 's' || e.key === 'S') {
        saveBtn.click();
    }
});

// Initialize MediaPipe Hands
const hands = new Hands({
    locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
});

hands.setOptions({
    maxNumHands: 1,
    modelComplexity: 1,
    minDetectionConfidence: 0.75,
    minTrackingConfidence: 0.75
});

hands.onResults(onResults);

// Setup Camera Capture
const camera = new Camera(videoElement, {
    onFrame: async () => {
        await hands.send({ image: videoElement });
    },
    width: 640,
    height: 480
});

// Show initial status and start
statusBadge.classList.remove('connected');
statusText.textContent = "Requesting Webcam...";

camera.start()
    .then(() => {
        statusBadge.classList.add('connected');
        statusText.textContent = "Ready to Draw";
        
        // Show help modal on startup
        setTimeout(() => {
            helpModal.classList.add('active');
        }, 800);
    })
    .catch((err) => {
        statusBadge.classList.add('error');
        statusText.textContent = "Camera Error";
        console.error("Webcam failed:", err);
        showToast("Error: Could not access webcam");
    });
