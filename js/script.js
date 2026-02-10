let currentImage = null;
let currentImageFile = null;
const API_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

const elements = {
    uploadArea: document.getElementById('uploadArea'),
    fileInput: document.getElementById('fileInput'),
    customPrompt: document.getElementById('customPrompt'),
    detectBtn: document.getElementById('detectBtn'),
    loading: document.getElementById('loading'),
    errorMessage: document.getElementById('errorMessage')
};

function setupEventListeners() {
    elements.uploadArea.addEventListener('click', () => elements.fileInput.click());
    elements.fileInput.addEventListener('change', handleFileSelect);
    elements.uploadArea.addEventListener('dragover', handleDragOver);
    elements.uploadArea.addEventListener('dragleave', handleDragLeave);
    elements.uploadArea.addEventListener('drop', handleDrop);
    elements.detectBtn.addEventListener('click', detectObjects);
}

function handleDragOver(e) {
    e.preventDefault();
    elements.uploadArea.classList.add('dragover');
}

function handleDragLeave(e) {
    e.preventDefault();
    elements.uploadArea.classList.remove('dragover');
}

function handleDrop(e) {
    e.preventDefault();
    elements.uploadArea.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
        processImage(file);
    } else {
        showError('Please select a valid image file (JPG, PNG, WEBP)');
    }
}

function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file) {
        processImage(file);
    }
}

function processImage(file) {
    currentImageFile = file;
    const reader = new FileReader();
    reader.onload = (e) => {
        currentImage = new Image();
        currentImage.onload = () => {
            elements.detectBtn.disabled = false;
            hideMessages();
        };
        currentImage.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

async function detectObjects() {
    const apiKey = CONFIG.GEMINI_API_KEY;
    
    if (!apiKey || apiKey === 'YOUR_API_KEY_HERE') {
        showError('Please configure your API key in config.js file');
        return;
    }

    if (!currentImage) {
        showError('Please upload an image first');
        return;
    }

    elements.loading.style.display = 'block';
    elements.detectBtn.disabled = true;
    hideMessages();

    try {
        const base64Image = currentImage.src.split(',')[1];
        const customPrompt = elements.customPrompt.value.trim();
        
        let promptText = `Analyze this image and detect all objects. For each object detected, provide:
1. Object name/label
2. Confidence score (0-100)
3. Bounding box coordinates in format: [x_min, y_min, x_max, y_max] as percentages of image dimensions (0-100)`;

        if (customPrompt) {
            promptText = `${promptText}\n\nUser request: ${customPrompt}\nPlease focus on the user's specific request while still providing the standard detection format.`;
        }

        promptText += `\n\nReturn ONLY a valid JSON array with this exact structure:
[
  {
    "label": "person",
    "confidence": 95,
    "bbox": [10, 20, 30, 80]
  }
]

Important: Return ONLY the JSON array, no additional text or markdown.`;
        
        const requestBody = {
            contents: [{
                parts: [
                    {
                        text: promptText
                    },
                    {
                        inline_data: {
                            mime_type: "image/jpeg",
                            data: base64Image
                        }
                    }
                ]
            }]
        };

        const response = await fetch(`${API_ENDPOINT}?key=${apiKey}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error?.message || 'API request failed');
        }

        const data = await response.json();
        const textResponse = data.candidates[0].content.parts[0].text;
        const cleanedResponse = textResponse.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        
        const detectionResults = JSON.parse(cleanedResponse);
        
        if (detectionResults.length === 0) {
            showError('No objects detected in the image');
            elements.loading.style.display = 'none';
            elements.detectBtn.disabled = false;
            return;
        }

        const metadata = {
            fileName: currentImageFile.name,
            fileSize: currentImageFile.size,
            width: currentImage.width,
            height: currentImage.height,
            format: currentImageFile.type.split('/')[1],
            lastModified: currentImageFile.lastModified
        };

        const resultsData = {
            detections: detectionResults,
            imageData: currentImage.src,
            metadata: metadata
        };

        sessionStorage.setItem('detectionResults', JSON.stringify(resultsData));
        window.location.href = 'results.html';

    } catch (error) {
        showError(`Detection failed: ${error.message}`);
        console.error('Detection error:', error);
    } finally {
        elements.loading.style.display = 'none';
        elements.detectBtn.disabled = false;
    }
}

function showError(message) {
    elements.errorMessage.textContent = message;
    elements.errorMessage.style.display = 'block';
}

function hideMessages() {
    elements.errorMessage.style.display = 'none';
}

setupEventListeners();
