document.addEventListener('DOMContentLoaded', () => {
    let pdfs = [];
    let sortableInstance = null;

    const hero = document.getElementById('hero');
    const workspace = document.getElementById('workspace');
    const sidebar = document.getElementById('sidebar');
    const conversionScreen = document.getElementById('conversionScreen');
    const mainContent = document.querySelector('.main-content');
    
    const fileInput = document.getElementById('fileInput');
    const uploadArea = document.getElementById('uploadArea');
    const btnAddMore = document.getElementById('btnAddMore');
    
    const pdfGrid = document.getElementById('pdfGrid');
    const btnConvert = document.getElementById('btnConvert');
    const progressBar = document.getElementById('progressBar');
    const downloadArea = document.getElementById('downloadArea');
    const btnDownload = document.getElementById('btnDownload');
    const conversionTitle = document.getElementById('conversionTitle');

    setupUploadListeners();
    
    btnAddMore.addEventListener('click', () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.multiple = true;
        input.accept = 'application/pdf';
        input.onchange = (e) => handleFiles(e.target.files);
        input.click();
    });

    btnConvert.addEventListener('click', mergePDFs);

    function setupUploadListeners() {
        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            uploadArea.addEventListener(eventName, preventDefaults, false);
            document.body.addEventListener(eventName, preventDefaults, false);
        });

        ['dragenter', 'dragover'].forEach(eventName => {
            uploadArea.addEventListener(eventName, () => uploadArea.classList.add('dragover'), false);
        });

        ['dragleave', 'drop'].forEach(eventName => {
            uploadArea.addEventListener(eventName, () => uploadArea.classList.remove('dragover'), false);
        });

        uploadArea.addEventListener('drop', (e) => handleFiles(e.dataTransfer.files), false);
        
        fileInput.addEventListener('change', function() {
            handleFiles(this.files);
        });
    }

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    async function handleFiles(files) {
        if (!files || files.length === 0) return;
        
        for (let file of Array.from(files)) {
            if (file.type !== 'application/pdf') continue;
            
            const arrayBuffer = await file.arrayBuffer();
            
            pdfs.push({
                id: 'pdf_' + Math.random().toString(36).substr(2, 9),
                name: file.name,
                data: arrayBuffer
            });
        }
        
        updateWorkspace();
    }

    function updateWorkspace() {
        if (pdfs.length === 0) {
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

        renderGrid();
        initSortable();
    }

    function renderGrid() {
        pdfGrid.innerHTML = '';
        
        pdfs.forEach((pdf) => {
            const card = document.createElement('div');
            card.className = 'image-card';
            card.dataset.id = pdf.id;
            card.style.aspectRatio = '1 / 1';
            
            const wrapper = document.createElement('div');
            wrapper.className = 'image-wrapper';
            wrapper.style.background = '#f0f0f0';
            
            // Simple PDF Icon
            wrapper.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="#EE6C4D" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                    <polyline points="14 2 14 8 20 8"></polyline>
                    <path d="M9 15v-4"></path>
                    <path d="M12 15v-4"></path>
                    <path d="M15 15v-4"></path>
                </svg>
            `;
            
            const actions = document.createElement('div');
            actions.className = 'image-actions';
            
            const btnDelete = document.createElement('button');
            btnDelete.className = 'btn-action';
            btnDelete.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
            btnDelete.onclick = (e) => {
                e.stopPropagation();
                deletePdf(pdf.id);
            };
            
            actions.appendChild(btnDelete);
            wrapper.appendChild(actions);
            
            const nameLabel = document.createElement('div');
            nameLabel.className = 'image-name';
            nameLabel.textContent = pdf.name;
            nameLabel.title = pdf.name;
            
            card.appendChild(wrapper);
            card.appendChild(nameLabel);
            
            pdfGrid.appendChild(card);
        });
    }

    function initSortable() {
        if (sortableInstance) {
            sortableInstance.destroy();
        }
        
        sortableInstance = new Sortable(pdfGrid, {
            animation: 150,
            ghostClass: 'sortable-ghost',
            onEnd: function (evt) {
                const movedItem = pdfs.splice(evt.oldIndex, 1)[0];
                pdfs.splice(evt.newIndex, 0, movedItem);
            },
        });
    }

    function deletePdf(id) {
        pdfs = pdfs.filter(p => p.id !== id);
        updateWorkspace();
    }

    async function mergePDFs() {
        if (pdfs.length < 2) {
            alert("Please select at least 2 PDF files to merge.");
            return;
        }

        workspace.style.display = 'none';
        sidebar.style.display = 'none';
        conversionScreen.style.display = 'flex';
        progressBar.style.width = '10%';
        
        try {
            const { PDFDocument } = window.PDFLib;
            const mergedPdf = await PDFDocument.create();

            for (let i = 0; i < pdfs.length; i++) {
                progressBar.style.width = `${10 + (i / pdfs.length) * 80}%`;
                
                const pdfBytes = pdfs[i].data;
                const pdfDoc = await PDFDocument.load(pdfBytes);
                const copiedPages = await mergedPdf.copyPages(pdfDoc, pdfDoc.getPageIndices());
                copiedPages.forEach((page) => mergedPdf.addPage(page));
            }

            progressBar.style.width = '100%';
            
            const mergedPdfFile = await mergedPdf.save();
            const blob = new Blob([mergedPdfFile], { type: 'application/pdf' });
            const url = URL.createObjectURL(blob);

            conversionTitle.textContent = 'Merge Complete!';
            downloadArea.style.display = 'block';
            
            btnDownload.onclick = () => {
                const a = document.createElement('a');
                a.href = url;
                a.download = 'ilovepdf_merged.pdf';
                a.click();
            };

        } catch (error) {
            console.error("Merge failed:", error);
            conversionTitle.textContent = 'An error occurred during merge.';
        }
    }
});
