function loadResults() {
    const resultsData = JSON.parse(sessionStorage.getItem('detectionResults'));
    
    if (!resultsData) {
        window.location.href = 'index.html';
        return;
    }

    displayImage(resultsData);
    displayMetadata(resultsData.metadata);
    displayObjects(resultsData.detections);
}

function displayImage(resultsData) {
    const canvas = document.getElementById('resultCanvas');
    const ctx = canvas.getContext('2d');
    
    const img = new Image();
    img.onload = function() {
        canvas.width = img.width;
        canvas.height = img.height;
        
        ctx.drawImage(img, 0, 0);
        
        const colors = [
            '#000000', '#333333', '#666666', '#999999', '#1a1a1a',
            '#4d4d4d', '#808080', '#262626', '#404040', '#595959'
        ];
        
        resultsData.detections.forEach((detection, index) => {
            const color = colors[index % colors.length];
            const bbox = detection.bbox;
            
            const x = (bbox[0] / 100) * canvas.width;
            const y = (bbox[1] / 100) * canvas.height;
            const width = ((bbox[2] - bbox[0]) / 100) * canvas.width;
            const height = ((bbox[3] - bbox[1]) / 100) * canvas.height;
            
            ctx.strokeStyle = color;
            ctx.lineWidth = 5;
            ctx.strokeRect(x, y, width, height);
            
            const label = `${detection.label}: ${detection.confidence}%`;
            ctx.font = 'bold 24px Arial';
            const textWidth = ctx.measureText(label).width;
            
            ctx.fillStyle = color;
            ctx.fillRect(x, y - 35, textWidth + 24, 35);
            
            ctx.fillStyle = '#ffffff';
            ctx.fillText(label, x + 12, y - 9);
        });
    };
    img.src = resultsData.imageData;
}

function displayMetadata(metadata) {
    const metadataList = document.getElementById('metadataList');
    
    const items = [
        { label: 'File Name', value: metadata.fileName },
        { label: 'File Size', value: formatFileSize(metadata.fileSize) },
        { label: 'Image Resolution', value: `${metadata.width} × ${metadata.height} px` },
        { label: 'File Format', value: metadata.format.toUpperCase() },
        { label: 'Aspect Ratio', value: calculateAspectRatio(metadata.width, metadata.height) },
        { label: 'Last Modified', value: new Date(metadata.lastModified).toLocaleString('en-US') }
    ];
    
    metadataList.innerHTML = items.map(item => `
        <div class="metadata-item">
            <span class="metadata-label">${item.label}</span>
            <span class="metadata-value">${item.value}</span>
        </div>
    `).join('');
}

function displayObjects(detections) {
    const objectsList = document.getElementById('objectsList');
    const objectCounts = {};
    
    detections.forEach(detection => {
        const label = detection.label.toLowerCase();
        objectCounts[label] = (objectCounts[label] || 0) + 1;
    });
    
    objectsList.innerHTML = Object.entries(objectCounts)
        .sort((a, b) => b[1] - a[1])
        .map(([label, count]) => `
            <div class="object-item">
                <span class="object-name">${label}</span>
                <span class="object-count">${count}</span>
            </div>
        `).join('');
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

function calculateAspectRatio(width, height) {
    const gcd = (a, b) => b === 0 ? a : gcd(b, a % b);
    const divisor = gcd(width, height);
    return `${width / divisor}:${height / divisor}`;
}

loadResults();
