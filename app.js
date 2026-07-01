document.addEventListener('DOMContentLoaded', () => {
    // State
    let images = [];
    let sortableInstance = null;
    let settings = {
        orientation: 'portrait',
        pageSize: 'fit',
        margin: 0
    };

    // DOM Elements
    const hero = document.getElementById('hero');
    const workspace = document.getElementById('workspace');
    const sidebar = document.getElementById('sidebar');
    const conversionScreen = document.getElementById('conversionScreen');
    const mainContent = document.querySelector('.main-content');
    
    const fileInput = document.getElementById('fileInput');
    const uploadArea = document.getElementById('uploadArea');
    const btnSelect = document.getElementById('btnSelect');
    
    const imageGrid = document.getElementById('imageGrid');
    const btnAddMore = document.getElementById('btnAddMore');
    
    const btnConvert = document.getElementById('btnConvert');
    const progressBar = document.getElementById('progressBar');
    const downloadArea = document.getElementById('downloadArea');
    const btnDownload = document.getElementById('btnDownload');
    const conversionTitle = document.getElementById('conversionTitle');

    // Setup Event Listeners
    setupUploadListeners();
    setupSettingsListeners();
    
    btnAddMore.addEventListener('click', () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.multiple = true;
        input.accept = 'image/jpeg, image/jpg, image/png';
        input.onchange = (e) => handleFiles(e.target.files);
        input.click();
    });

    btnConvert.addEventListener('click', convertToPDF);

    function setupUploadListeners() {
        // Prevent default drag behaviors
        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            uploadArea.addEventListener(eventName, preventDefaults, false);
            document.body.addEventListener(eventName, preventDefaults, false);
        });

        // Highlight drop area when item is dragged over it
        ['dragenter', 'dragover'].forEach(eventName => {
            uploadArea.addEventListener(eventName, highlight, false);
        });

        ['dragleave', 'drop'].forEach(eventName => {
            uploadArea.addEventListener(eventName, unhighlight, false);
        });

        // Handle dropped files
        uploadArea.addEventListener('drop', handleDrop, false);
        
        // Handle file input change
        fileInput.addEventListener('change', function() {
            handleFiles(this.files);
        });
    }

    function setupSettingsListeners() {
        // Orientation & Margin buttons
        document.querySelectorAll('.btn-option').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const type = btn.dataset.type;
                const value = btn.dataset.value;
                
                // Update active class
                document.querySelectorAll(`.btn-option[data-type="${type}"]`).forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                
                // Update settings
                if(type === 'margin') {
                    settings[type] = parseInt(value);
                } else {
                    settings[type] = value;
                }
            });
        });

        // Page Size select
        document.getElementById('pageSize').addEventListener('change', (e) => {
            settings.pageSize = e.target.value;
        });
    }

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    function highlight(e) {
        uploadArea.classList.add('dragover');
    }

    function unhighlight(e) {
        uploadArea.classList.remove('dragover');
    }

    function handleDrop(e) {
        const dt = e.dataTransfer;
        const files = dt.files;
        handleFiles(files);
    }

    function handleFiles(files) {
        if (!files || files.length === 0) return;
        
        let newImagesCount = 0;
        
        Array.from(files).forEach(file => {
            if (!file.type.match('image.*')) return;
            
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    images.push({
                        id: 'img_' + Math.random().toString(36).substr(2, 9),
                        file: file,
                        dataUrl: e.target.result,
                        width: img.width,
                        height: img.height,
                        rotation: 0,
                        name: file.name
                    });
                    
                    newImagesCount++;
                    if (newImagesCount === files.length) {
                        updateWorkspace();
                    }
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        });
    }

    function updateWorkspace() {
        if (images.length === 0) {
            hero.style.display = 'block';
            workspace.style.display = 'none';
            sidebar.style.display = 'none';
            mainContent.style.alignItems = 'center';
            return;
        }

        hero.style.display = 'none';
        workspace.style.display = 'flex';
        sidebar.style.display = 'flex';
        mainContent.style.alignItems = 'flex-start';

        renderImageGrid();
        initSortable();
    }

    function renderImageGrid() {
        imageGrid.innerHTML = '';
        
        images.forEach((image, index) => {
            const card = document.createElement('div');
            card.className = 'image-card';
            card.dataset.id = image.id;
            
            const wrapper = document.createElement('div');
            wrapper.className = 'image-wrapper';
            
            const imgElement = document.createElement('img');
            imgElement.src = image.dataUrl;
            imgElement.style.transform = `rotate(${image.rotation}deg)`;
            
            const actions = document.createElement('div');
            actions.className = 'image-actions';
            
            // Rotate Button
            const btnRotate = document.createElement('button');
            btnRotate.className = 'btn-action';
            btnRotate.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"></polyline><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg>';
            btnRotate.onclick = (e) => {
                e.stopPropagation();
                rotateImage(image.id);
            };
            
            // Delete Button
            const btnDelete = document.createElement('button');
            btnDelete.className = 'btn-action';
            btnDelete.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
            btnDelete.onclick = (e) => {
                e.stopPropagation();
                deleteImage(image.id);
            };
            
            actions.appendChild(btnRotate);
            actions.appendChild(btnDelete);
            
            wrapper.appendChild(imgElement);
            wrapper.appendChild(actions);
            
            const nameLabel = document.createElement('div');
            nameLabel.className = 'image-name';
            nameLabel.textContent = image.name;
            nameLabel.title = image.name;
            
            card.appendChild(wrapper);
            card.appendChild(nameLabel);
            
            imageGrid.appendChild(card);
        });
    }

    function initSortable() {
        if (sortableInstance) {
            sortableInstance.destroy();
        }
        
        sortableInstance = new Sortable(imageGrid, {
            animation: 150,
            ghostClass: 'sortable-ghost',
            onEnd: function (evt) {
                // Reorder images array based on DOM
                const itemEl = evt.item;
                const newIndex = evt.newIndex;
                const oldIndex = evt.oldIndex;
                
                const movedItem = images.splice(oldIndex, 1)[0];
                images.splice(newIndex, 0, movedItem);
            },
        });
    }

    function rotateImage(id) {
        const image = images.find(img => img.id === id);
        if (image) {
            image.rotation = (image.rotation + 90) % 360;
            renderImageGrid();
        }
    }

    function deleteImage(id) {
        images = images.filter(img => img.id !== id);
        updateWorkspace();
    }

    // PDF Generation
    async function convertToPDF() {
        if (images.length === 0) return;

        // Show conversion screen
        workspace.style.display = 'none';
        sidebar.style.display = 'none';
        conversionScreen.style.display = 'flex';
        progressBar.style.width = '10%';
        
        // Wait a bit to let UI update
        await new Promise(r => setTimeout(r, 100));

        try {
            const { jsPDF } = window.jspdf;
            
            // Determine default document size for non-fit options
            // A4: 210 x 297 mm
            // Letter: 215.9 x 279.4 mm
            let docFormat = settings.pageSize === 'a4' ? 'a4' : (settings.pageSize === 'letter' ? 'letter' : null);
            
            // First image determines orientation if fit, else use setting
            let docOrientation = settings.orientation === 'portrait' ? 'p' : 'l';
            
            // Initialize jsPDF. We might create a new one inside the loop if 'fit' requires dynamic sizing per page
            // Actually, jsPDF allows adding pages with specific sizes and orientations
            let pdf = new jsPDF({
                orientation: docOrientation,
                unit: 'mm',
                format: docFormat || 'a4' // temporary fallback
            });

            // Delete the auto-created first page as we will add pages dynamically
            pdf.deletePage(1);

            for (let i = 0; i < images.length; i++) {
                const imgObj = images[i];
                
                // Update progress
                const progress = 10 + ((i / images.length) * 80);
                progressBar.style.width = `${progress}%`;
                
                await new Promise(r => setTimeout(r, 10)); // Allow UI to render

                // Create a canvas to apply rotation and get clean image data
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                
                // Determine dimensions after rotation
                const isRotated = imgObj.rotation % 180 !== 0;
                const srcWidth = isRotated ? imgObj.height : imgObj.width;
                const srcHeight = isRotated ? imgObj.width : imgObj.height;
                
                canvas.width = srcWidth;
                canvas.height = srcHeight;
                
                ctx.translate(canvas.width / 2, canvas.height / 2);
                ctx.rotate(imgObj.rotation * Math.PI / 180);
                ctx.drawImage(await loadImage(imgObj.dataUrl), -imgObj.width / 2, -imgObj.height / 2);
                
                const imgData = canvas.toDataURL('image/jpeg', 0.95);
                
                // Calculate page and image dimensions in mm (approximate 96 dpi -> ~0.264583 mm per pixel)
                const pxToMm = 0.264583;
                let imgWidthMm = srcWidth * pxToMm;
                let imgHeightMm = srcHeight * pxToMm;
                
                let pageFormat;
                let pageOrientation;
                
                if (settings.pageSize === 'fit') {
                    // Page size fits the image exactly, plus margins
                    pageFormat = [imgWidthMm + (settings.margin * 2), imgHeightMm + (settings.margin * 2)];
                    pageOrientation = imgWidthMm > imgHeightMm ? 'l' : 'p';
                } else {
                    // Use standard A4 or Letter
                    pageFormat = docFormat;
                    pageOrientation = docOrientation;
                }
                
                pdf.addPage(pageFormat, pageOrientation);
                
                // Get actual page dimensions in mm
                const pageWidth = pdf.internal.pageSize.getWidth();
                const pageHeight = pdf.internal.pageSize.getHeight();
                
                // Calculate position and size to draw image
                let drawWidth, drawHeight, drawX, drawY;
                
                if (settings.pageSize === 'fit') {
                    drawX = settings.margin;
                    drawY = settings.margin;
                    drawWidth = imgWidthMm;
                    drawHeight = imgHeightMm;
                } else {
                    // Need to scale image to fit within the page minus margins, maintaining aspect ratio
                    const maxDrawWidth = pageWidth - (settings.margin * 2);
                    const maxDrawHeight = pageHeight - (settings.margin * 2);
                    
                    const widthRatio = maxDrawWidth / imgWidthMm;
                    const heightRatio = maxDrawHeight / imgHeightMm;
                    const scale = Math.min(widthRatio, heightRatio); // Fit within
                    
                    drawWidth = imgWidthMm * scale;
                    drawHeight = imgHeightMm * scale;
                    
                    // Center the image
                    drawX = (pageWidth - drawWidth) / 2;
                    drawY = (pageHeight - drawHeight) / 2;
                }
                
                pdf.addImage(imgData, 'JPEG', drawX, drawY, drawWidth, drawHeight);
            }

            progressBar.style.width = '100%';
            conversionTitle.textContent = 'Conversion Complete!';
            downloadArea.style.display = 'block';
            
            btnDownload.onclick = () => {
                pdf.save('ilovepdf_converted.pdf');
            };

        } catch (error) {
            console.error("Conversion failed:", error);
            conversionTitle.textContent = 'An error occurred during conversion.';
        }
    }

    function loadImage(src) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = src;
        });
    }
});
