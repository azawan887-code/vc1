let mediaRecorder;
let recordedChunks = [];
let isRecording = false;
let floatingBtn;

// Initialize the extension on the page
function init() {
    if (document.getElementById('shb-clipper-btn')) return;

    floatingBtn = document.createElement('div');
    floatingBtn.id = 'shb-clipper-btn';
    floatingBtn.innerHTML = `
        <span id="shb-clipper-indicator"></span>
        <span id="shb-clipper-text">Start Clip</span>
    `;
    
    // Hide initially until a video is found
    floatingBtn.classList.add('shb-clipper-hidden');
    document.body.appendChild(floatingBtn);

    floatingBtn.addEventListener('click', toggleRecording);

    // Periodically check for videos
    setInterval(checkForVideos, 2000);
}

function checkForVideos() {
    const videos = document.querySelectorAll('video');
    let hasVisibleVideo = false;
    
    videos.forEach(v => {
        if (v.offsetWidth > 100 && v.offsetHeight > 100) {
            hasVisibleVideo = true;
        }
    });

    if (hasVisibleVideo) {
        floatingBtn.classList.remove('shb-clipper-hidden');
    } else if (!isRecording) {
        floatingBtn.classList.add('shb-clipper-hidden');
    }
}

async function toggleRecording() {
    if (!isRecording) {
        startRecording();
    } else {
        stopRecording();
    }
}

async function startRecording() {
    const video = findPrimaryVideo();
    if (!video) {
        alert("No active video found to clip!");
        return;
    }

    try {
        // Capture stream from the video element
        const stream = video.captureStream ? video.captureStream() : video.mozCaptureStream();
        
        // Handle audio if present
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const dest = audioCtx.createMediaStreamDestination();
        
        // This is a basic implementation. Some sites block captureStream due to CORS.
        // For production, we'd handle CORS or use Tab Capture via background script.
        
        mediaRecorder = new MediaRecorder(stream, {
            mimeType: 'video/webm;codecs=vp9'
        });

        recordedChunks = [];
        mediaRecorder.ondataavailable = (e) => {
            if (e.data.size > 0) recordedChunks.push(e.data);
        };

        mediaRecorder.onstop = saveFile;

        mediaRecorder.start();
        isRecording = true;
        
        floatingBtn.classList.add('recording');
        document.getElementById('shb-clipper-text').innerText = 'Stop & Save';
        
    } catch (err) {
        console.error("Clipper Error:", err);
        alert("Unable to capture this video due to website security (CORS). Try a direct video source if possible.");
    }
}

function stopRecording() {
    mediaRecorder.stop();
    isRecording = false;
    
    floatingBtn.classList.remove('recording');
    document.getElementById('shb-clipper-text').innerText = 'Start Clip';
}

function saveFile() {
    const blob = new Blob(recordedChunks, { type: 'video/webm' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    document.body.appendChild(a);
    a.style = 'display: none';
    a.href = url;
    a.download = `clip_${Date.now()}.webm`;
    a.click();
    window.URL.revokeObjectURL(url);
}

function findPrimaryVideo() {
    const videos = Array.from(document.querySelectorAll('video'));
    // Return the largest visible video
    return videos.sort((a, b) => (b.offsetWidth * b.offsetHeight) - (a.offsetWidth * a.offsetHeight))[0];
}

// Listen for messages from background script (toolbar icon clicks)
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "toggle_recording") {
        toggleRecording();
    }
});

init();
