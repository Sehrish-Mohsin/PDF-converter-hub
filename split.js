document.addEventListener('DOMContentLoaded', () => {
    let currentPdf = null;

    const hero = document.getElementById('hero');
    const workspace = document.getElementById('workspace');
    const sidebar = document.getElementById('sidebar');
    const conversionScreen = document.getElementById('conversionScreen');
    const mainContent = document.querySelector('.main-content');
    
    const fileInput = document.getElementById('fileInput');
    const uploadArea = document.getElementById('uploadArea');
    
    const pdfName = document.getElementById('pdfName');
    const pdfPages = document.getElementById('pdfPages');
    const btnConvert = document.getElementById('btnConvert');
    const progressBar = document.getElementById('progressBar');
    const downloadArea = document.getElementById('downloadArea');
    const btnDownload = document.getElementById('btnDownload');
    const conversionTitle = document.getElementById('conversionTitle');

    setupUploadListeners();
    
    btnConvert.addEventListener('click', splitPDF);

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
        
        const file = files[0]; // Only take the first file for splitting
        if (file.type !== 'application/pdf') {
            alert('Please select a valid PDF file.');
            return;
        }
            
        const arrayBuffer = await file.arrayBuffer();
        
        try {
            const { PDFDocument } = window.PDFLib;
            const pdfDoc = await PDFDocument.load(arrayBuffer);
            const pageCount = pdfDoc.getPageCount();

            currentPdf = {
                name: file.name,
                data: arrayBuffer,
                pageCount: pageCount,
                doc: pdfDoc
            };

            updateWorkspace();
        } catch(e) {
            alert('Error reading PDF file.');
            console.error(e);
        }
    }

    function updateWorkspace() {
        if (!currentPdf) return;

        hero.style.display = 'none';
        workspace.style.display = 'flex';
        sidebar.style.display = 'flex';
        mainContent.style.alignItems = 'flex-start';

        pdfName.textContent = currentPdf.name;
        pdfPages.textContent = currentPdf.pageCount + (currentPdf.pageCount === 1 ? ' page' : ' pages');
    }

    async function splitPDF() {
        if (!currentPdf) return;

        workspace.style.display = 'none';
        sidebar.style.display = 'none';
        conversionScreen.style.display = 'flex';
        progressBar.style.width = '10%';
        
        try {
            const { PDFDocument } = window.PDFLib;
            const zip = new JSZip();
            
            const originalName = currentPdf.name.replace('.pdf', '');

            for (let i = 0; i < currentPdf.pageCount; i++) {
                progressBar.style.width = `${10 + (i / currentPdf.pageCount) * 80}%`;
                
                const newPdf = await PDFDocument.create();
                const [copiedPage] = await newPdf.copyPages(currentPdf.doc, [i]);
                newPdf.addPage(copiedPage);
                
                const pdfBytes = await newPdf.save();
                zip.file(`${originalName}_page_${i + 1}.pdf`, pdfBytes);
                
                // Yield to main thread to allow UI to update
                await new Promise(r => setTimeout(r, 10));
            }

            progressBar.style.width = '95%';
            conversionTitle.textContent = 'Zipping files...';

            const zipContent = await zip.generateAsync({ type: 'blob' });
            const url = URL.createObjectURL(zipContent);

            progressBar.style.width = '100%';
            conversionTitle.textContent = 'Split Complete!';
            downloadArea.style.display = 'block';
            
            btnDownload.onclick = () => {
                const a = document.createElement('a');
                a.href = url;
                a.download = `${originalName}_split.zip`;
                a.click();
            };

        } catch (error) {
            console.error("Split failed:", error);
            conversionTitle.textContent = 'An error occurred during splitting.';
        }
    }
});
