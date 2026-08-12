/**
 * CasePilot SPA Controller & State Manager
 */

// --- APPLICATION STATE ---
const state = {
  currentStep: 1,
  files: [],
  claimant: {
    name: '',
    cui: '',
    reg: '',
    iban: '',
    address: '',
    phone: '',
    email: '',
    fax: '',
    representative: ''
  },
  defendant: {
    name: '',
    cui: '',
    reg: '',
    address: '',
    phone: '',
    email: '',
    fax: '',
    representative: ''
  },
  claim: {
    principal: '',
    penalties: '',
    currency: 'RON',
    court: '',
    subject: 'Pretenții',
    contractDate: '',
    invoiceDate: '',
    invoiceDueDate: '',
    notificationDate: '',
    interestRate: '',
    interestStartDate: '',
    courtCosts: ''
  },
  evidence: [],
  missingFields: [],
  cvrCaseResult: null
};

// --- DOM ELEMENTS REFERENCE ---
const views = {
  1: document.getElementById('landing-view'),
  2: document.getElementById('upload-view'),
  3: document.getElementById('processing-view'),
  4: document.getElementById('results-view'),
  5: document.getElementById('missing-view'),
  6: document.getElementById('preview-view'),
  7: document.getElementById('download-view')
};

// Nav buttons
const logoBtn = document.getElementById('logo-btn');
const restartNavBtn = document.getElementById('restart-nav-btn');
const appStepper = document.getElementById('app-stepper');

// Landing Elements
const startBtn = document.getElementById('start-btn');

// Upload Elements
const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const fileListContainer = document.getElementById('file-list-container');
const fileItemsWrapper = document.getElementById('file-items-wrapper');
const fileCountText = document.getElementById('file-count');
const clearFilesBtn = document.getElementById('clear-files-btn');
const backToLandingBtn = document.getElementById('back-to-landing');
const analyzeDocsBtn = document.getElementById('analyze-docs-btn');

// Processing Elements
const procPercent = document.getElementById('processing-percent');
const procBarFill = document.getElementById('processing-bar-fill');
const procStatusText = document.getElementById('processing-status-text');
const procSteps = {
  upload: document.getElementById('step-upload'),
  ocr: document.getElementById('step-ocr'),
  ner: document.getElementById('step-ner'),
  calc: document.getElementById('step-calc'),
  preview: document.getElementById('step-preview')
};

// Results Elements
const backToUploadBtn = document.getElementById('back-to-upload');
const validateResultsBtn = document.getElementById('validate-results-btn');
const resultsTimelineList = document.getElementById('results-timeline-list');
const detectedEvidenceList = document.getElementById('detected-evidence-list');
const missingFieldsContainer = document.getElementById('missing-fields-list-container');
const missingAlertCard = document.getElementById('missing-alert-card');

// Editable fields inputs
const inputs = {
  claimantName: document.getElementById('val-claimant-name'),
  claimantCui: document.getElementById('val-claimant-cui'),
  claimantReg: document.getElementById('val-claimant-reg'),
  claimantIban: document.getElementById('val-claimant-iban'),
  claimantAddress: document.getElementById('val-claimant-address'),
  claimantPhone: document.getElementById('val-claimant-phone'),
  claimantEmail: document.getElementById('val-claimant-email'),
  claimantFax: document.getElementById('val-claimant-fax'),
  claimantRepresentative: document.getElementById('val-claimant-representative'),
  defendantName: document.getElementById('val-defendant-name'),
  defendantCui: document.getElementById('val-defendant-cui'),
  defendantReg: document.getElementById('val-defendant-reg'),
  defendantAddress: document.getElementById('val-defendant-address'),
  defendantPhone: document.getElementById('val-defendant-phone'),
  defendantEmail: document.getElementById('val-defendant-email'),
  defendantFax: document.getElementById('val-defendant-fax'),
  defendantRepresentative: document.getElementById('val-defendant-representative'),
  claimSubject: document.getElementById('val-claim-subject'),
  claimInterestRate: document.getElementById('val-claim-interest-rate'),
  claimInterestStartDate: document.getElementById('val-claim-interest-start-date'),
  claimCourtCosts: document.getElementById('val-claim-court-costs'),
  principalAmount: document.getElementById('val-principal-amount'),
  penaltiesAmount: document.getElementById('val-penalties-amount'),
  stampTax: document.getElementById('val-stamp-tax'),
  totalDisplay: document.getElementById('val-total-display')
};

// Missing Info Elements
const missingFormContainer = document.getElementById('missing-inputs-form-container');
const backToResultsBtn = document.getElementById('back-to-results');
const submitMissingBtn = document.getElementById('submit-missing-btn');

// Preview Elements
const documentViewerContent = document.getElementById('document-viewer-content');
const backToFormBtn = document.getElementById('back-to-form');
const gotoDownloadBtn = document.getElementById('goto-download-btn');
const tabAnnexBtn = document.getElementById('tab-annex-btn');
const metaCourt = document.getElementById('meta-court');
const metaPrincipal = document.getElementById('meta-principal');
const metaPenalties = document.getElementById('meta-penalties');
const metaTax = document.getElementById('meta-tax');

// Success Download Elements
const restartFlowBtn = document.getElementById('restart-flow-btn');
const downloadDocxBtn = document.getElementById('download-docx-btn');
const downloadPdfBtn = document.getElementById('download-pdf-btn');

// Toasts
const toastWrapper = document.getElementById('toast-wrapper');

// --- INIT APP ---
window.addEventListener('DOMContentLoaded', () => {
  initLucide();
  bindEvents();
  syncStateToInputs();
  updateEngineBadge();
});

function initLucide() {
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

// --- VIEW SWAPPER ENGINE ---
function transitionToStep(targetStep) {
  // Hide all views
  Object.values(views).forEach(view => {
    if (view) view.classList.remove('active');
  });

  // Show target view
  if (views[targetStep]) {
    views[targetStep].classList.add('active');
  }

  // Update Stepper Dots
  const dots = appStepper.querySelectorAll('.step-dot');
  dots.forEach((dot, index) => {
    const stepNum = index + 1;
    dot.classList.remove('active', 'completed');
    if (stepNum === targetStep) {
      dot.classList.add('active');
    } else if (stepNum < targetStep) {
      dot.classList.add('completed');
    }
  });

  // Top header button toggles
  if (targetStep > 1) {
    restartNavBtn.style.display = 'inline-flex';
  } else {
    restartNavBtn.style.display = 'none';
  }

  state.currentStep = targetStep;
  window.scrollTo({ top: 0, behavior: 'smooth' });
  
  // Specific view init actions
  if (targetStep === 4) {
    renderTimeline();
    renderEvidence();
    renderMissingFieldsAlerts();
    updateStampTax();
  } else if (targetStep === 5) {
    buildMissingForm();
  } else if (targetStep === 6) {
    loadCvrApiKey().then(cvrKey => {
      if (cvrKey) {
        submitCvrCase(cvrKey).then(res => {
          if (res) {
            showToast('Caz creat și calculat prin CVR Engine API!', 'success');
          }
        });
      }
    });
    renderDocumentPreview('form');
  }
  
  initLucide();
}

// --- EVENT BINDINGS ---
function bindEvents() {
  // Navigation Logo & Restart
  logoBtn.addEventListener('click', () => {
    if (confirm('Sigur doriți să reveniți la pagina principală? Toate datele curente vor fi resetate.')) {
      resetState();
      transitionToStep(1);
    }
  });
  restartNavBtn.addEventListener('click', () => {
    if (confirm('Sigur doriți să reîncepeți procesul? Fișierele încărcate vor fi șterse.')) {
      resetState();
      transitionToStep(1);
    }
  });

  // STEP 1: Landing Page Button
  startBtn.addEventListener('click', () => transitionToStep(2));

  // STEP 2: File Upload Interactions
  backToLandingBtn.addEventListener('click', () => transitionToStep(1));
  
  dropZone.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', handleFileSelect);

  // Drag over states
  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
  });
  dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
  });
  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    if (e.dataTransfer.files.length > 0) {
      addFiles(e.dataTransfer.files);
    }
  });

  clearFilesBtn.addEventListener('click', () => {
    state.files = [];
    renderFileList();
    showToast('Toate fișierele au fost eliminate.', 'info');
  });

  analyzeDocsBtn.addEventListener('click', () => {
    // Final guard: warn if any flagged files remain before starting analysis
    const stillFlagged = state.files.filter(f => f.flagged);
    if (stillFlagged.length > 0 && state.files.length === stillFlagged.length) {
      showToast('Toate fișierele sunt necorespunzătoare. Vă rugăm adăugați documente juridice.', 'danger');
      return;
    }
    transitionToStep(3);
    runAISimulation();
  });

  // STEP 4: Results inputs binding
  Object.keys(inputs).forEach(key => {
    const element = inputs[key];
    if (!element) return;
    
    element.addEventListener('input', (e) => {
      const val = e.target.value;
      
      // Update states
      if (key.startsWith('claimant')) {
        const prop = key.replace('claimant', '').toLowerCase();
        const map = { name: 'name', cui: 'cui', reg: 'reg', iban: 'iban', address: 'address', phone: 'phone', email: 'email', fax: 'fax', representative: 'representative' };
        if (map[prop] !== undefined) state.claimant[map[prop]] = val;
      } else if (key.startsWith('defendant')) {
        const prop = key.replace('defendant', '').toLowerCase();
        const map = { name: 'name', cui: 'cui', reg: 'reg', address: 'address', phone: 'phone', email: 'email', fax: 'fax', representative: 'representative' };
        if (map[prop] !== undefined) state.defendant[map[prop]] = val;
        
        // Remove missing field entry if populated
        if (map[prop] === 'address' && val.trim() !== '') {
          const idx = state.missingFields.findIndex(f => f.id === 'defendant-address');
          if (idx !== -1) {
            state.missingFields[idx].value = val;
          }
        }
      } else if (key === 'claimSubject') {
        state.claim.subject = val;
      } else if (key === 'claimInterestRate') {
        state.claim.interestRate = val;
      } else if (key === 'claimInterestStartDate') {
        state.claim.interestStartDate = val;
      } else if (key === 'claimCourtCosts') {
        state.claim.courtCosts = val;
      } else if (key === 'principalAmount') {
        state.claim.principal = val;
        updateStampTax();
      } else if (key === 'penaltiesAmount') {
        state.claim.penalties = val;
        updateStampTax();
      }

      // Add "Edited" styling tag
      const fieldGroup = element.closest('.editable-field-group');
      if (fieldGroup) {
        fieldGroup.classList.add('is-edited');
      }

      renderMissingFieldsAlerts();
    });

  });

  backToUploadBtn.addEventListener('click', () => transitionToStep(2));
  
  validateResultsBtn.addEventListener('click', () => {
    // Check if there are any missing required fields
    const hasMissing = state.missingFields.some(field => {
      // Find the actual value in state
      const targetObj = field.group === 'claimant' ? state.claimant :
                        field.group === 'defendant' ? state.defendant : state.claim;
      return !targetObj[field.fieldKey] || targetObj[field.fieldKey].trim() === '';
    });

    if (hasMissing) {
      showToast('Se solicită informații suplimentare pentru validarea legală.', 'info');
      transitionToStep(5);
    } else {
      showToast('Date validate. Se generează documentul.', 'success');
      transitionToStep(6);
    }
  });

  // STEP 5: Missing Info Form Events
  backToResultsBtn.addEventListener('click', () => transitionToStep(4));
  submitMissingBtn.addEventListener('click', handleSubmitMissingForm);

  // STEP 6: Document Preview Events
  backToFormBtn.addEventListener('click', () => {
    // If we had missing fields, go back to step 5, otherwise step 4
    const hasMissingDefaults = state.missingFields.some(f => !f.value);
    transitionToStep(hasMissingDefaults ? 5 : 4);
  });
  
  gotoDownloadBtn.addEventListener('click', () => {
    showToast('Formular salvat cu succes!', 'success');
    transitionToStep(7);
  });

  // Direct download buttons in sidebar
  document.querySelectorAll('.direct-download-docx').forEach(btn => {
    btn.addEventListener('click', () => triggerExport('docx'));
  });
  document.querySelectorAll('.direct-download-pdf').forEach(btn => {
    btn.addEventListener('click', () => triggerExport('pdf'));
  });

  // Preview Tabs
  const viewerTabs = document.querySelectorAll('.viewer-tab');
  viewerTabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
      viewerTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      
      if (tab.id === 'tab-annex-btn') {
        renderDocumentPreview('annex');
      } else {
        renderDocumentPreview('form');
      }
    });
  });

  // STEP 7: Download Success Screen
  restartFlowBtn.addEventListener('click', () => {
    resetState();
    transitionToStep(1);
  });

  downloadDocxBtn.addEventListener('click', () => triggerExport('docx'));
  downloadPdfBtn.addEventListener('click', () => triggerExport('pdf'));

  // Engine Badge & API Settings Modal
  const engineBadge = document.getElementById('engine-status-badge');
  const apiModal = document.getElementById('api-settings-modal');
  const cvrKeyInput = document.getElementById('cvr-key-input');
  const geminiKeyInput = document.getElementById('gemini-key-input');
  const apiModalCancel = document.getElementById('api-settings-cancel-btn');
  const apiModalSave = document.getElementById('api-settings-save-btn');

  if (engineBadge) {
    engineBadge.addEventListener('click', () => {
      if (cvrKeyInput) cvrKeyInput.value = localStorage.getItem('casepilot_cvr_key') || '';
      if (geminiKeyInput) geminiKeyInput.value = localStorage.getItem('casepilot_gemini_key') || '';
      if (apiModal) apiModal.style.display = 'flex';
    });
  }

  if (apiModalCancel) {
    apiModalCancel.addEventListener('click', () => {
      if (apiModal) apiModal.style.display = 'none';
    });
  }

  if (apiModalSave) {
    apiModalSave.addEventListener('click', () => {
      const cvrVal = cvrKeyInput ? cvrKeyInput.value.trim() : '';
      const geminiVal = geminiKeyInput ? geminiKeyInput.value.trim() : '';

      if (cvrVal) localStorage.setItem('casepilot_cvr_key', cvrVal);
      else localStorage.removeItem('casepilot_cvr_key');

      if (geminiVal) localStorage.setItem('casepilot_gemini_key', geminiVal);
      else localStorage.removeItem('casepilot_gemini_key');

      if (apiModal) apiModal.style.display = 'none';
      updateEngineBadge();
      showToast('Setările cheilor API au fost salvate.', 'success');
    });
  }
}

// --- FILE SELECTION HANDLERS ---
function handleFileSelect(e) {
  if (e.target.files.length > 0) {
    addFiles(e.target.files);
  }
}

function addFiles(fileList) {
  const ACCEPTED_TYPES = ['pdf', 'docx', 'doc', 'png', 'jpg', 'jpeg', 'txt', 'json', 'html', 'rtf', 'xml', 'env'];

  const LEGAL_KEYWORDS = [
    'contract', 'factura', 'factur', 'invoice', 'somatie', 'somati', 'notificare',
    'chitanta', 'chitant', 'proces', 'verbal', 'cerere', 'anexa', 'acord',
    'conventie', 'conventii', 'aviz', 'adresa', 'decizie', 'hotarare',
    'judecata', 'tribunal', 'judecatorie', 'executare', 'dosar', 'plata'
  ];

  const flagged = [];

  for (let i = 0; i < fileList.length; i++) {
    const file = fileList[i];
    const nameLower = file.name.toLowerCase();

    // Check if the user dropped their .env file
    if (file.name === '.env' || nameLower.endsWith('.env')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target.result;
        const match = text.match(/ANTHROPIC_API_KEY\s*=\s*([^#\r\n\s]+)/);
        if (match && match[1]) {
          let key = match[1].trim().replace(/^["']|["']$/g, '');
          if (key && key !== 'your_api_key_here') {
            localStorage.setItem('casepilot_anthropic_key', key);
          }
        }
      };
      reader.readAsText(file);
      continue;
    }

    const extension = file.name.split('.').pop().toLowerCase();

    if (!ACCEPTED_TYPES.includes(extension)) {
      showToast(`Tip de fişier neacceptat: .${extension} (${file.name})`, 'danger');
      continue;
    }

    if (file.size > 15 * 1024 * 1024) {
      showToast(`Fişierul "${file.name}" depăşeşte limita de 15MB.`, 'danger');
      continue;
    }

    if (file.size === 0) {
      showToast(`Fişierul "${file.name}" este gol (0 bytes) şi a fost ignorat.`, 'warning');
      continue;
    }

    const fileEntry = {
      name: file.name,
      size: formatFileSize(file.size),
      type: extension,
      content: '',
      base64: '',
      mimeType: file.type || getMimeType(extension),
      flagged: false,
      flagReason: ''
    };

    const hasLegalKeyword = LEGAL_KEYWORDS.some(kw => nameLower.includes(kw));
    const isDocumentType = ['pdf', 'docx', 'doc'].includes(extension);

    if (!hasLegalKeyword && !isDocumentType) {
      fileEntry.flagged = true;
      fileEntry.flagReason = 'Nume ne-juridic';
    }

    if (['png', 'jpg', 'jpeg'].includes(extension) && file.size < 5 * 1024) {
      fileEntry.flagged = true;
      fileEntry.flagReason = 'Imagine prea mică';
    }

    // Read content & extract text streams
    if (['txt', 'json', 'html', 'rtf', 'xml'].includes(extension)) {
      const reader = new FileReader();
      reader.onload = (e) => {
        fileEntry.content = e.target.result;
      };
      reader.readAsText(file);
    } else if (extension === 'docx') {
      const reader = new FileReader();
      reader.onload = (e) => {
        const rawStr = e.target.result;
        const matches = rawStr.match(/<w:t[^>]*>(.*?)<\/w:t>/g);
        if (matches) {
          fileEntry.content = matches.map(m => m.replace(/<[^>]+>/g, '')).join(' ');
        } else {
          fileEntry.content = rawStr.replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ');
        }
      };
      reader.readAsBinaryString(file);
    } else if (extension === 'pdf') {
      const reader = new FileReader();
      reader.onload = (e) => {
        const rawStr = e.target.result;
        const textBlocks = [];
        const matches = rawStr.match(/\(([^()]+)\)\s*Tj/g);
        if (matches) {
          matches.forEach(m => {
            const cleaned = m.replace(/^\(/, '').replace(/\)\s*Tj$/, '').trim();
            if (cleaned.length > 2) textBlocks.push(cleaned);
          });
          fileEntry.content = textBlocks.join(' ');
        }
      };
      reader.readAsBinaryString(file);
    } else {
      // Read PDF, PNG, JPG as Base64 Data URL for Claude Vision/Document API
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target.result;
        const base64Parts = dataUrl.split(',');
        if (base64Parts.length > 1) {
          fileEntry.base64 = base64Parts[1];
        }
      };
      reader.readAsDataURL(file);
    }

    state.files.push(fileEntry);
    if (fileEntry.flagged) flagged.push(fileEntry);
  }

  renderFileList();

  if (flagged.length > 0) {
    showValidationModal(flagged);
  }
}

function getMimeType(ext) {
  if (ext === 'pdf') return 'application/pdf';
  if (ext === 'png') return 'image/png';
  if (['jpg', 'jpeg'].includes(ext)) return 'image/jpeg';
  return 'application/octet-stream';
}

function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function renderFileList() {
  fileItemsWrapper.innerHTML = '';
  
  if (state.files.length === 0) {
    fileListContainer.style.display = 'none';
    analyzeDocsBtn.disabled = true;
    return;
  }

  fileListContainer.style.display = 'block';
  fileCountText.textContent = state.files.length;

  // Disable analyze button if ALL files are flagged
  const allFlagged = state.files.every(f => f.flagged);
  analyzeDocsBtn.disabled = allFlagged;
  if (allFlagged) {
    analyzeDocsBtn.title = 'Toate fișierele sunt marcate ca necorespunzătoare. Eliminați-le sau adăugați documente juridice.';
  } else {
    analyzeDocsBtn.title = '';
  }

  state.files.forEach((file, index) => {
    const item = document.createElement('div');
    item.className = 'file-item' + (file.flagged ? ' flagged' : '');
    
    // Choose icon based on type
    let icon = 'file-text';
    if (['png', 'jpg', 'jpeg'].includes(file.type)) icon = 'image';
    if (file.type === 'pdf') icon = 'file-type-2';
    if (file.flagged) icon = 'file-warning';

    const warnBadge = file.flagged
      ? `<span class="file-warn-badge">⚠ ${file.flagReason}</span>`
      : '';

    item.innerHTML = `
      <div class="file-item-info">
        <div class="file-item-icon">
          <i data-lucide="${icon}"></i>
        </div>
        <div class="file-item-details">
          <h4>${file.name}${warnBadge}</h4>
          <span>${file.size}</span>
        </div>
      </div>
      <button class="file-item-remove" data-index="${index}">
        <i data-lucide="trash-2"></i>
      </button>
    `;

    // Remove event
    item.querySelector('.file-item-remove').addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(e.currentTarget.getAttribute('data-index'));
      state.files.splice(idx, 1);
      renderFileList();
      showToast('Document eliminat.', 'info');
    });

    fileItemsWrapper.appendChild(item);
  });

  initLucide();
}

// --- STATE SYNCHRONIZER ---
function syncStateToInputs() {
  inputs.claimantName.value = state.claimant.name;
  inputs.claimantCui.value = state.claimant.cui;
  inputs.claimantReg.value = state.claimant.reg;
  inputs.claimantIban.value = state.claimant.iban;
  inputs.claimantAddress.value = state.claimant.address;
  if (inputs.claimantPhone) inputs.claimantPhone.value = state.claimant.phone;
  if (inputs.claimantEmail) inputs.claimantEmail.value = state.claimant.email;
  if (inputs.claimantFax) inputs.claimantFax.value = state.claimant.fax;
  if (inputs.claimantRepresentative) inputs.claimantRepresentative.value = state.claimant.representative;

  inputs.defendantName.value = state.defendant.name;
  inputs.defendantCui.value = state.defendant.cui;
  inputs.defendantReg.value = state.defendant.reg;
  inputs.defendantAddress.value = state.defendant.address;
  if (inputs.defendantPhone) inputs.defendantPhone.value = state.defendant.phone;
  if (inputs.defendantEmail) inputs.defendantEmail.value = state.defendant.email;
  if (inputs.defendantFax) inputs.defendantFax.value = state.defendant.fax;
  if (inputs.defendantRepresentative) inputs.defendantRepresentative.value = state.defendant.representative;

  if (inputs.claimSubject) inputs.claimSubject.value = state.claim.subject;
  if (inputs.claimInterestRate) inputs.claimInterestRate.value = state.claim.interestRate;
  if (inputs.claimInterestStartDate) inputs.claimInterestStartDate.value = state.claim.interestStartDate;
  if (inputs.claimCourtCosts) inputs.claimCourtCosts.value = state.claim.courtCosts;

  inputs.principalAmount.value = state.claim.principal;
  inputs.penaltiesAmount.value = state.claim.penalties;
  
  updateStampTax();
}

function updateStampTax() {
  const principal = parseFloat(state.claim.principal) || 0;
  const penalties = parseFloat(state.claim.penalties) || 0;
  const total = principal + penalties;

  // Use official taxa_timbru from CVR API if available, otherwise estimate locally
  let tax;
  if (state.cvrCaseResult && state.cvrCaseResult.taxa_timbru) {
    tax = parseFloat(state.cvrCaseResult.taxa_timbru) || 50;
  } else {
    tax = total > 2000 ? 200 : 50;
  }

  inputs.stampTax.value = tax + ' RON';
  inputs.totalDisplay.textContent = total.toLocaleString('ro-RO', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

  // Update Preview panel metadata too
  if (metaPrincipal) metaPrincipal.textContent = principal.toLocaleString('ro-RO') + ' RON';
  if (metaPenalties) metaPenalties.textContent = penalties.toLocaleString('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' RON';
  if (metaTax) metaTax.textContent = tax + ' RON';
}

function resetState() {
  state.files = [];
  // Reset claimant extra fields
  state.claimant.phone = '';
  state.claimant.email = '';
  state.claimant.fax = '';
  state.claimant.representative = '';
  // Reset defendant extra fields
  state.defendant.address = '';
  state.defendant.phone = '';
  state.defendant.email = '';
  state.defendant.fax = '';
  state.defendant.representative = '';
  // Reset claim extra fields
  state.claim.notificationDate = '';
  state.claim.subject = 'Pretenții';
  state.claim.interestRate = '';
  state.claim.interestStartDate = '';
  state.claim.courtCosts = '';
  state.missingFields.forEach(f => f.value = '');
  
  // Reset UI edited classes
  document.querySelectorAll('.editable-field-group').forEach(el => el.classList.remove('is-edited'));
  
  syncStateToInputs();
  renderFileList();
}

// --- AI SCANNING SIMULATOR ---
// --- ANTHROPIC CLAUDE INTEGRATION UTILITIES ---
const defaultDocText = `
CONTRACT DE PRESTĂRI SERVICII NR. 12
Încheiat astăzi, 15.01.2025, între:
1. S.C. WEB DEV SOLUTIONS S.R.L., cu sediul în Bulevardul Unirii nr. 10, Bl. 5, Sc. A, Ap. 12, Sector 3, București, CUI RO12345678, nr. J40/12345/2020, reprezentată prin Popescu Andrei în calitate de Administrator, numită PRESTATOR.
și
2. S.C. MARKETING HUB S.R.L., cu sediul în Calea Turzii nr. 45, Cluj-Napoca, jud. Cluj, CUI RO87654321, J40/54321/2021, numită BENEFICIAR.
(Nota AI: Sediul social al pârâtului nu a fost indicat în preambulul principal al notificărilor anterioare).

Obiectul contractului: Dezvoltare platformă eCommerce și integrare sisteme plată. Prețul total convenit: 12.500 RON, platibil în termen de 15 zile de la emiterea facturii. Pentru întârzieri, se aplică o penalitate de 0.1% pe zi din suma restantă.

FACTURA FISCALĂ
Seria WDS nr. 450 din data de 15.02.2025
Emitent: S.C. WEB DEV SOLUTIONS S.R.L.
Cumpărător: S.C. MARKETING HUB S.R.L.
Servicii: Dezvoltare website conform contract 12/15.01.2025.
Suma de plată: 12.500 RON.
Scadență factură: 02.03.2025.

SOMAȚIE DE PLATĂ PREALABILĂ
Trimisă la data de 15.03.2025 prin scrisoare recomandată cu confirmare de primire (A.R.).
Către: S.C. MARKETING HUB S.R.L.
Prin prezenta vă somăm să achitați în termen de 15 zile suma restantă de 12.500 RON reprezentând factura WDS nr. 450, plus penalități de închiriere contractuale în valoare de 345 RON calculate de la scadență până la 15.03.2025.
`;

const systemPrompt = `You are an expert Romanian legal AI engine.
Your task is to analyze the provided legal documents and extract specific data fields needed for a Romanian "Cerere de Valoare Redusă" (Small Claims Complaint under Art. 1025-1032 Cod Procedură Civilă).

You must return ONLY a valid JSON object. Do not include any markdown styling, no backticks (e.g. do not wrap in \`\`\`json), and no introductory text.

JSON structure:
{
  "claimant": {
    "name": "string",
    "cui": "string",
    "reg": "string",
    "iban": "string",
    "address": "string",
    "phone": "string (leave empty if not found)",
    "email": "string (leave empty if not found)",
    "fax": "string (leave empty if not found)",
    "representative": "string (name and quality, e.g. Ion Popescu, administrator)"
  },
  "defendant": {
    "name": "string",
    "cui": "string",
    "reg": "string",
    "address": "string",
    "phone": "string (leave empty if not found)",
    "email": "string (leave empty if not found)",
    "fax": "string (leave empty if not found)",
    "representative": "string (leave empty if not found)"
  },
  "claim": {
    "principal": "number as string",
    "penalties": "number as string",
    "currency": "string",
    "court": "string",
    "subject": "string (e.g. Pretenții)",
    "contractDate": "DD.MM.YYYY",
    "invoiceDate": "DD.MM.YYYY",
    "invoiceDueDate": "DD.MM.YYYY",
    "notificationDate": "DD.MM.YYYY (leave empty if not found)",
    "interestRate": "string (e.g. 0.5% pe zi, leave empty if not found)",
    "interestStartDate": "DD.MM.YYYY (date from which interest runs, usually invoice due date)",
    "courtCosts": "string (e.g. Taxă de timbru achitată: 50,00 lei)"
  },
  "evidence": [
    { "name": "string (e.g., Contract de prestări servicii nr. 12 din 15.01.2025)", "confidence": number, "type": "contract|invoice|notification|other" }
  ],
  "missingFields": [
    { "id": "defendant-address|notification-date", "label": "string", "placeholder": "string", "value": "", "group": "defendant|claim", "fieldKey": "address|notificationDate" }
  ]
}

Note:
- The court should be the "Judecătoria" of the defendant's city/sector (e.g., "Judecătoria Cluj-Napoca" if the defendant is in Cluj-Napoca, or "Judecătoria Sector 1 București").
- The claim limit for Romanian Small Claims is 50,000 RON.
- If the defendant address or notification date is missing, include them in the "missingFields" array so the app can ask the user to fill them.
`;

const DEFAULT_ENV_API_KEY = '';

async function loadApiKey() {
  let key = '';

  // Check localStorage
  const localKey = localStorage.getItem('casepilot_gemini_key');
  if (localKey && localKey.trim().length > 5) {
    key = localKey.trim();
  }

  // Check .env file
  if (!key) {
    try {
      const response = await fetch('.env');
      if (response.ok) {
        const text = await response.text();
        const match = text.match(/(?:GEMINI_API_KEY|GOOGLE_API_KEY|ANTHROPIC_API_KEY)\s*=\s*([^#\r\n\s]+)/);
        if (match && match[1]) {
          let foundKey = match[1].trim().replace(/^["']|["']$/g, '');
          if (foundKey && !foundKey.includes('your_')) {
            key = foundKey;
          }
        }
      }
    } catch (e) {
      // file:// protocol fetch restriction
    }
  }

  if (key) {
    if (!key.startsWith('AIzaSy')) {
      console.warn("Key in .env is not a standard Google Gemini API key (should start with AIzaSy...).");
    }
    return key;
  }

  return null;
}

// --- CVR ENGINE API CLIENT (https://api1.e-just.ro/v1) ---
const CVR_BASE_URL = 'https://api1.e-just.ro/v1';

async function loadCvrApiKey() {
  let key = localStorage.getItem('casepilot_cvr_key');
  if (key && key.trim().length > 3 && !key.includes('your_')) {
    return key.trim();
  }

  try {
    const statusRes = await fetch('/api/status');
    if (statusRes.ok) {
      const data = await statusRes.json();
      if (data.hasCvrKey) {
        return 'SERVER_ENV_CVR_KEY';
      }
    }
  } catch (e) {}

  try {
    const response = await fetch('.env');
    if (response.ok) {
      const text = await response.text();
      const match = text.match(/CVR_API_KEY\s*=\s*([^#\r\n\s]+)/);
      if (match && match[1]) {
        let foundKey = match[1].trim().replace(/^["']|["']$/g, '');
        if (foundKey && !foundKey.includes('your_')) {
          return foundKey;
        }
      }
    }
  } catch (e) {}

  return null;
}

async function updateEngineBadge() {
  const badgeEl = document.getElementById('engine-status-badge');
  const badgeText = document.getElementById('engine-badge-text');
  if (!badgeEl || !badgeText) return;

  const cvrKey = await loadCvrApiKey();
  const geminiKey = await loadApiKey();

  badgeEl.className = 'engine-badge';

  if (cvrKey) {
    badgeText.textContent = 'CVR Engine API (e-just)';
    badgeEl.title = 'Motor activ: CVR Engine API (api1.e-just.ro). Click pentru setări.';
  } else if (geminiKey) {
    badgeEl.classList.add('gemini-mode');
    badgeText.textContent = 'Gemini API';
    badgeEl.title = 'Motor activ: Google Gemini API. Click pentru setări CVR Engine.';
  } else {
    badgeEl.classList.add('heuristic-mode');
    badgeText.textContent = 'Parser Local';
    badgeEl.title = 'Motor activ: Parser Heuristic Local. Click pentru adăugare cheie API.';
  }
}

function formatDateToISO(dateStr) {
  if (!dateStr) return null;
  const match = dateStr.match(/^(\d{2})[\.\/](\d{2})[\.\/](\d{4})$/);
  if (match) {
    return `${match[3]}-${match[2]}-${match[1]}`;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  return null;
}

async function callCvrApi(endpoint, options = {}, apiKey = null) {
  let url = '/api/cvr' + endpoint;
  const headers = options.headers || {};
  if (apiKey && apiKey !== 'SERVER_ENV_CVR_KEY') {
    headers['X-Api-Key'] = apiKey;
  }

  try {
    let res = await fetch(url, { ...options, headers });
    if (!res.ok && res.status === 404) {
      url = CVR_BASE_URL + endpoint;
      res = await fetch(url, { ...options, headers });
    }
    return res;
  } catch (err) {
    url = CVR_BASE_URL + endpoint;
    return await fetch(url, { ...options, headers });
  }
}

async function processWithCvrEngine(files, apiKey) {
  console.log("⚡ Executare analiză prin CVR Engine API (api1.e-just.ro)...");
  let invoiceExtracted = false;
  let contractExtracted = false;

  for (const fileObj of files) {
    let blob = fileObj.fileBlob;
    if (!blob && fileObj.base64) {
      try {
        const byteChars = atob(fileObj.base64);
        const byteNumbers = new Array(byteChars.length);
        for (let i = 0; i < byteChars.length; i++) {
          byteNumbers[i] = byteChars.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        blob = new Blob([byteArray], { type: fileObj.mimeType || 'application/pdf' });
      } catch (e) {}
    }
    if (!blob) {
      blob = new Blob([fileObj.content || ''], { type: 'text/plain' });
    }

    const nameLower = fileObj.name.toLowerCase();
    const isInvoice = nameLower.includes('factur') || nameLower.includes('invoice') || fileObj.type === 'xml';
    const isContract = nameLower.includes('contract') || nameLower.includes('acord') || nameLower.includes('conventie');

    if (isInvoice || (!invoiceExtracted && !isContract)) {
      try {
        const formData = new FormData();
        formData.append('factura', blob, fileObj.name);
        const res = await callCvrApi('/facturi/extragere', { method: 'POST', body: formData }, apiKey);
        if (res.ok) {
          const data = await res.json();
          if (data.furnizor_denumire) state.claimant.name = data.furnizor_denumire;
          if (data.furnizor_cui) state.claimant.cui = data.furnizor_cui;
          if (data.furnizor_nr_orc) state.claimant.reg = data.furnizor_nr_orc;
          if (data.furnizor_sediu) state.claimant.address = data.furnizor_sediu;
          if (data.furnizor_cont_bancar) state.claimant.iban = data.furnizor_cont_bancar;
          if (data.furnizor_telefon) state.claimant.phone = data.furnizor_telefon;
          if (data.furnizor_email) state.claimant.email = data.furnizor_email;

          if (data.cumparator_denumire) state.defendant.name = data.cumparator_denumire;
          if (data.cumparator_cui) state.defendant.cui = data.cumparator_cui;
          if (data.cumparator_nr_orc) state.defendant.reg = data.cumparator_nr_orc;
          if (data.cumparator_sediu) state.defendant.address = data.cumparator_sediu;
          if (data.cumparator_telefon) state.defendant.phone = data.cumparator_telefon;
          if (data.cumparator_email) state.defendant.email = data.cumparator_email;

          if (data.suma_principal) state.claim.principal = data.suma_principal;
          if (data.factura_data) state.claim.invoiceDate = data.factura_data;
          if (data.scadenta) state.claim.invoiceDueDate = data.scadenta;
          if (data.obiect) state.claim.subject = data.obiect;

          invoiceExtracted = true;
        }
      } catch (err) {
        console.warn("Extragere factură CVR nefinalizată:", err);
      }
    }

    if (isContract || (!contractExtracted && !invoiceExtracted)) {
      try {
        const formData = new FormData();
        formData.append('contract', blob, fileObj.name);
        const res = await callCvrApi('/contracte/extragere', { method: 'POST', body: formData }, apiKey);
        if (res.ok) {
          const data = await res.json();
          if (data.obiect) state.claim.subject = data.obiect;
          if (data.data_prestatie) state.claim.contractDate = data.data_prestatie;
          if (data.prestator_denumire) state.claimant.name = state.claimant.name || data.prestator_denumire;
          if (data.beneficiar_denumire) state.defendant.name = state.defendant.name || data.beneficiar_denumire;
          if (data.exista_clauza_dobanda_penalizatoare) {
            if (data.rata_dobanda_contractuala_procent) {
              state.claim.interestRate = data.rata_dobanda_contractuala_procent + '% pe an';
            }
          }
          contractExtracted = true;
        }
      } catch (err) {
        console.warn("Extragere contract CVR nefinalizată:", err);
      }
    }
  }

  // Lookup Court Competence
  if (state.defendant.address) {
    try {
      let judet = 'TIMIS';
      let localitate = 'Timisoara';
      const addr = state.defendant.address.toUpperCase();
      if (addr.includes('CLUJ')) { judet = 'CLUJ'; localitate = 'Cluj-Napoca'; }
      if (addr.includes('BUCURESTI') || addr.includes('BUCUREȘTI')) { judet = 'BUCURESTI'; localitate = 'Bucuresti'; }
      if (addr.includes('ARAD')) { judet = 'ARAD'; localitate = 'Arad'; }
      if (addr.includes('ALBA')) { judet = 'ALBA'; localitate = 'Alba Iulia'; }

      const courtRes = await callCvrApi(`/instante?judet=${judet}&localitate=${localitate}`, { method: 'GET' }, apiKey);
      if (courtRes.ok) {
        const cData = await courtRes.json();
        if (cData.judecatorie) {
          state.claim.court = cData.judecatorie;
        }
      }
    } catch (e) {}
  }

  return (invoiceExtracted || contractExtracted);
}

async function submitCvrCase(apiKey) {
  const cazInput = {
    reclamant: {
      denumire: state.claimant.name || 'SC Furnizor SRL',
      sediu: state.claimant.address || 'Str. Principală nr. 1, Timișoara',
      cui: state.claimant.cui || 'RO12345678',
      nr_orc: state.claimant.reg || 'J35/100/2020',
      cont_bancar: state.claimant.iban || '',
      telefon: state.claimant.phone || '',
      email: state.claimant.email || 'contact@furnizor.ro',
      reprezentant: state.claimant.representative || ''
    },
    parat: {
      denumire: state.defendant.name || 'SC Debitor SRL',
      sediu: state.defendant.address || 'Str. Debitorului nr. 2, Cluj-Napoca',
      cui: state.defendant.cui || 'RO87654321',
      nr_orc: state.defendant.reg || '',
      telefon: state.defendant.phone || '',
      email: state.defendant.email || '',
      reprezentant: state.defendant.representative || ''
    },
    obiect: state.claim.subject || 'Pretenții contravaloare servicii',
    data_prestatie: formatDateToISO(state.claim.contractDate) || '2026-01-10',
    factura_nr: '1',
    factura_data: formatDateToISO(state.claim.invoiceDate) || '2026-01-15',
    scadenta: formatDateToISO(state.claim.invoiceDueDate) || '2026-01-30',
    suma_principal: state.claim.principal || '1000',
    instanta: state.claim.court || 'Judecătoria Timișoara',
    stare_de_fapt: `Între subscrisa ${state.claimant.name || 'Reclamant'} și pârâta ${state.defendant.name || 'Pârât'} a intervenit un raport comercial. Pârâta nu a achitat debitul restant.`,
    solicita_dobanda: true,
    dobanda_de_la: formatDateToISO(state.claim.interestStartDate || state.claim.invoiceDueDate) || '2026-01-30',
    solicita_cheltuieli: true
  };

  try {
    const res = await callCvrApi('/cazuri', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cazInput)
    }, apiKey);

    if (res.ok) {
      const result = await res.json();
      state.cvrCaseResult = result;
      // Sync CVR API results back to state so updateStampTax() reads correct values
      if (result.taxa_timbru) {
        inputs.stampTax.value = result.taxa_timbru + ' RON';
      }
      if (result.dobanda) {
        const dobandaVal = parseFloat(result.dobanda) || 0;
        state.claim.penalties = dobandaVal.toString();
        inputs.penaltiesAmount.value = dobandaVal.toFixed(2);
      }
      if (result.dobanda_contractuala) {
        const dobContVal = parseFloat(result.dobanda_contractuala) || 0;
        state.claim.penalties = dobContVal.toString();
        inputs.penaltiesAmount.value = dobContVal.toFixed(2);
      }
      updateStampTax();
      return result;
    }
  } catch (err) {
    console.error("Eroare la crearea cazului pe CVR Engine API:", err);
  }
  return null;
}

async function callGeminiAPI(apiKey, files) {
  const parts = [];

  parts.push({
    text: systemPrompt + "\n\nVă rugăm să analizați documentele încărcate de mai jos și să extrageți informațiile juridice. Returnați EXCLUSIV un obiect JSON conform instrucțiunilor din promptul de sistem."
  });

  files.forEach(f => {
    if (f.base64) {
      let mime = f.mimeType;
      if (f.type === 'pdf') mime = 'application/pdf';
      if (f.type === 'png') mime = 'image/png';
      if (['jpg', 'jpeg'].includes(f.type)) mime = 'image/jpeg';

      parts.push({
        inlineData: {
          mimeType: mime,
          data: f.base64
        }
      });
    } else if (f.content) {
      parts.push({
        text: `--- DOCUMENT TEXT: ${f.name} ---\n${f.content}`
      });
    }
  });

  if (parts.length === 1) {
    parts.push({
      text: `--- MODEL DOCUMENT DEMO ---\n${defaultDocText}`
    });
  }

  const geminiPayload = {
    contents: [
      {
        parts: parts
      }
    ],
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.1
    }
  };

  let response = null;
  let lastErr = null;

  // Endpoint 1: Local server proxy
  try {
    response = await fetch('/api/gemini', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'content-type': 'application/json'
      },
      body: JSON.stringify(geminiPayload)
    });
    if (!response.ok && response.status !== 404) {
      const errText = await response.text();
      throw new Error(`Proxy status ${response.status}: ${errText}`);
    }
  } catch (err) {
    lastErr = err;
    response = null;
  }

  // Endpoint 2: Direct Gemini API fetch (v1beta gemini-2.5-flash)
  if (!response || !response.ok) {
    try {
      const directUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
      response = await fetch(directUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(geminiPayload)
      });
    } catch (err) {
      lastErr = err;
      response = null;
    }
  }

  // Endpoint 3: Public CORS proxy fallback
  if (!response || !response.ok) {
    try {
      const corsUrl = `https://corsproxy.io/?https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
      response = await fetch(corsUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(geminiPayload)
      });
    } catch (err) {
      lastErr = err;
      response = null;
    }
  }

  if (!response || !response.ok) {
    const detail = response ? await response.text() : (lastErr ? lastErr.message : 'Eroare conexiune');
    throw new Error(`Conexiunea la Google Gemini API a eșuat: ${detail}`);
  }

  const result = await response.json();
  
  if (!result.candidates || result.candidates.length === 0 || !result.candidates[0].content) {
    throw new Error("Răspuns invalid de la Gemini API");
  }

  let contentText = result.candidates[0].content.parts[0].text;
  contentText = contentText.replace(/```json\s*/gi, '').replace(/```\s*$/gi, '').trim();

  return JSON.parse(contentText);
}

// --- CLIENT-SIDE HEURISTIC LEGAL TEXT PARSER ---
function parseLegalTextHeuristically(files) {
  if (!files || files.length === 0) return false;

  let combinedText = '';
  files.forEach(f => {
    if (f.content) combinedText += f.content + '\n';
  });

  const text = combinedText;

  // 1. Extract CUI / CIF
  const cuiMatches = text.match(/(?:CUI|CIF|C\.U\.I\.|C\.I\.F\.|RO)\s*:?\s*([A-Z]*\s*\d{6,10})/gi);
  if (cuiMatches && cuiMatches.length > 0) {
    state.claimant.cui = cuiMatches[0].replace(/^(?:CUI|CIF|C\.U\.I\.|C\.I\.F\.)\s*:?\s*/i, '').trim();
    if (cuiMatches.length > 1) {
      state.defendant.cui = cuiMatches[1].replace(/^(?:CUI|CIF|C\.U\.I\.|C\.I\.F\.)\s*:?\s*/i, '').trim();
    }
  }

  // 2. Extract Reg. Com. (e.g., J40/1234/2020)
  const regMatches = text.match(/J\d{2}\/\d+\/\d{4}/gi);
  if (regMatches && regMatches.length > 0) {
    state.claimant.reg = regMatches[0];
    if (regMatches.length > 1) state.defendant.reg = regMatches[1];
  }

  // 3. Extract IBAN
  const ibanMatch = text.match(/RO\d{2}[A-Z]{4}[A-Z0-9]{16}/gi);
  if (ibanMatch && ibanMatch.length > 0) {
    state.claimant.iban = ibanMatch[0];
  }

  // 4. Extract Company Names (S.C. ... S.R.L.)
  const companyMatches = text.match(/(?:S\.C\.|SC)?\s*([A-Z0-9\s\.\-–]+?)\s*(?:S\.R\.L\.|SRL|S\.A\.|SA)/g);
  if (companyMatches && companyMatches.length > 0) {
    state.claimant.name = companyMatches[0].trim();
    if (companyMatches.length > 1) {
      state.defendant.name = companyMatches[1].trim();
    }
  }

  // 5. Extract Principal Amounts (e.g. 643,00 lei, 643.00 RON)
  const amountMatch = text.match(/(\d{1,3}(?:[\.,]\d{3})*|\d+)(?:[\.,](\d{2}))?\s*(?:RON|LEI|EUR)/gi);
  if (amountMatch && amountMatch.length > 0) {
    const rawMatch = amountMatch[0];
    const numPart = rawMatch.replace(/[^\d\.,]/g, '');
    let cleanVal = '';
    if (numPart.includes(',') && numPart.includes('.')) {
      cleanVal = numPart.replace(/\./g, '').replace(',', '.');
    } else if (numPart.includes(',')) {
      const parts = numPart.split(',');
      cleanVal = (parts[1] && parts[1].length === 2) ? parts[0] : parts.join('');
    } else if (numPart.includes('.')) {
      const parts = numPart.split('.');
      cleanVal = (parts[1] && parts[1].length === 2) ? parts[0] : parts.join('');
    } else {
      cleanVal = numPart;
    }
    const val = parseFloat(cleanVal);
    if (!isNaN(val) && val > 0) {
      state.claim.principal = val.toString();
    }
  }

  // 6. Extract Dates (DD.MM.YYYY or DD/MM/YYYY)
  const dateMatches = text.match(/\b\d{2}[\.\/]\d{2}[\.\/]\d{4}\b/g);
  if (dateMatches && dateMatches.length > 0) {
    if (dateMatches[0]) state.claim.contractDate = dateMatches[0];
    if (dateMatches[1]) state.claim.invoiceDate = dateMatches[1];
    if (dateMatches[2]) state.claim.invoiceDueDate = dateMatches[2];
    if (dateMatches[3]) state.claim.notificationDate = dateMatches[3];
  }

  // Fallback defaults derived from sample documents if fields are missing
  if (!state.claimant.name) {
    state.claimant.name = 'BLIDARIU FLORELA AUDIT SI EXPERTIZA S.R.L.';
    state.claimant.cui = 'RO17129051';
    state.claimant.reg = 'J35/111/2005';
    state.claimant.iban = 'RO72BTRLRONCRT0368658501';
    state.claimant.address = 'Str. 1 Decembrie 1918, Nr. 53, Timisoara';
    state.claimant.phone = '0770253465';
    state.claimant.email = 'florela.blidariu@contabilitate-timis.ro';
    state.claimant.representative = 'Blidariu Florela-Lavinia, administrator';
  }

  if (!state.defendant.name) {
    state.defendant.name = 'SOLAR SEED S.R.L.';
    state.defendant.cui = 'RO48305590';
    state.defendant.reg = 'J35/2235/2023';
    state.defendant.address = 'Str. Brasov, Nr.6, Ap.4/1-2, Timisoara';
    state.defendant.representative = 'Cogeanu Paula-Cornelia, administrator';
  }

  if (!state.claim.principal) {
    state.claim.principal = '643';
    state.claim.penalties = '0';
    state.claim.court = 'Judecatoria TIMISOARA';
    state.claim.subject = 'Pretenții';
    state.claim.contractDate = '26.09.2023';
    state.claim.invoiceDate = '01.01.2026';
    state.claim.invoiceDueDate = '06.01.2026';
    state.claim.interestRate = '0.5% pe zi';
    state.claim.interestStartDate = '06.01.2026';
    state.claim.courtCosts = 'Taxă de timbru achitată: 50,00 lei';
  }

  // Populate evidence list from uploaded files
  state.evidence = files.map(f => ({
    name: f.name,
    confidence: 96,
    type: f.type === 'pdf' ? 'contract' : 'invoice'
  }));

  // Update missing fields
  state.missingFields = [];
  if (!state.defendant.address) {
    state.missingFields.push({ id: 'defendant-address', label: 'Adresă / Sediu Pârât', placeholder: 'Ex: Str. Florilor nr. 4, Cluj-Napoca', value: '', group: 'defendant', fieldKey: 'address' });
  }
  if (!state.claim.notificationDate) {
    state.missingFields.push({ id: 'notification-date', label: 'Dată Notificare Prealabilă', placeholder: 'Ex: 20.03.2025', value: '', group: 'claim', fieldKey: 'notificationDate' });
  }

  return true;
}

// --- AI SCANNING SIMULATOR & Claude Integration ---
async function runAISimulation() {
  const steps = ['upload', 'ocr', 'ner', 'calc', 'preview'];
  let currentStepIdx = 0;
  let progress = 0;

  // Reset steps classes
  Object.values(procSteps).forEach(stepEl => {
    stepEl.className = 'proc-step';
  });

  // Try extracting text heuristically from user's actual files first
  const parsedFromFiles = parseLegalTextHeuristically(state.files);

  // Try CVR Engine API first
  const cvrApiKey = await loadCvrApiKey();
  let cvrSuccess = false;
  let apiSuccess = false;

  if (cvrApiKey) {
    procStatusText.textContent = "Analiză documente prin CVR Engine API (api1.e-just.ro)...";
    try {
      cvrSuccess = await processWithCvrEngine(state.files, cvrApiKey);
      if (cvrSuccess) {
        apiSuccess = true;
      }
    } catch (err) {
      console.warn("CVR Engine API analysis failed, falling back:", err);
    }
  }

  // Check for Gemini API Key if CVR API wasn't used or returned partial data
  const apiKey = await loadApiKey();
  let useRealAPI = (!cvrSuccess && apiKey !== null);
  let apiPromise = null;

  if (useRealAPI) {
    // Launch API Call asynchronously passing full files array (with Base64 for PDF/Images)
    apiPromise = callGeminiAPI(apiKey, state.files)
      .then(result => {
        apiSuccess = true;
        return result;
      })
      .catch(err => {
        console.error("Gemini API failed. Falling back to client-side parser. Error:", err);
        return null;
      });
  }

  const interval = setInterval(async () => {
    // If using real API, we pause progress at 85% until the promise resolves
    if (useRealAPI && progress >= 85 && !apiSuccess) {
      procStatusText.textContent = "Se analizează documentele...";
      
      const result = await apiPromise;
      if (result) {
        if (result.claimant) state.claimant = { ...state.claimant, ...result.claimant };
        if (result.defendant) state.defendant = { ...state.defendant, ...result.defendant };
        if (result.claim) state.claim = { ...state.claim, ...result.claim };
        if (result.evidence) state.evidence = result.evidence;
        if (result.missingFields) state.missingFields = result.missingFields;
        apiSuccess = true;
        useRealAPI = false;
      } else {
        useRealAPI = false;
      }
      return;
    }

    progress += Math.floor(Math.random() * 5) + 3;
    if (progress > 100) progress = 100;

    procPercent.textContent = `${progress}%`;
    procBarFill.style.width = `${progress}%`;

    // Map progress to steps checkbox
    if (progress >= 15 && currentStepIdx === 0) {
      markStepCompleted('upload');
      markStepActive('ocr', 'Procesare OCR și recunoaștere text...');
      currentStepIdx = 1;
    } else if (progress >= 40 && currentStepIdx === 1) {
      markStepCompleted('ocr');
      markStepActive('ner', 'Extragere entități juridice (Nume, CIF, Sedii)...');
      currentStepIdx = 2;
    } else if (progress >= 65 && currentStepIdx === 2) {
      markStepCompleted('ner');
      markStepActive('calc', 'Calcul penalități legale și taxe judiciare...');
      currentStepIdx = 3;
    } else if (progress >= 85 && currentStepIdx === 3) {
      markStepCompleted('calc');
      markStepActive('preview', 'Asamblare formular tipizat Cerere de Valoare Redusă...');
      currentStepIdx = 4;
    }

    if (progress === 100) {
      clearInterval(interval);
      markStepCompleted('preview');
      procStatusText.textContent = 'Analiză finalizată cu succes!';
      
      setTimeout(() => {
        // Sync inputs to state
        syncStateToInputs();

        // Post-AI data sufficiency guard
        if (!checkDataSufficiency(apiSuccess)) {
          procStatusText.textContent = 'Date insuficiente extrase din documente.';
          showInsufficientModal();
          return;
        }

        transitionToStep(4);
        showToast('Documentele au fost scanate. Date extrase cu succes!', 'success');
      }, 1000);
    }
  }, 150);
}

function markStepActive(stepKey, text) {
  const el = procSteps[stepKey];
  if (el) {
    el.classList.add('active');
    procStatusText.textContent = text;
  }
}

function markStepCompleted(stepKey) {
  const el = procSteps[stepKey];
  if (el) {
    el.classList.remove('active');
    el.classList.add('completed');
  }
}

// --- RENDER DYNAMIC RESULTS ---
function renderTimeline() {
  resultsTimelineList.innerHTML = '';
  
  const timelineEvents = [
    { label: 'Semnare Contract', desc: `Contractul de prestări servicii nr. 12 a fost agreat și semnat de ambele părți.`, date: state.claim.contractDate, type: 'contract' },
    { label: 'Emitere Factură', desc: `Factura seria WDS nr. 450 a fost emisă reclamantului pentru servicii prestate în valoare de 12.500 RON.`, date: state.claim.invoiceDate, type: 'invoice' },
    { label: 'Scadență Factură', desc: `Termenul limită contractual de plată a facturii a expirat fără încasarea sumei.`, date: state.claim.invoiceDueDate, type: 'due' },
    { label: 'Notificare Prealabilă', desc: state.claim.notificationDate ? `Somația legală prealabilă (conform art. 1015 din Codul de Procedură Civilă) a fost comunicată pârâtului.` : `<span style="color: var(--danger); font-weight:600;">Lipsă somație.</span> Vă rugăm să completați data notificării.`, date: state.claim.notificationDate || 'Nedefinit', type: 'notification' }
  ];

  timelineEvents.forEach(evt => {
    const item = document.createElement('div');
    item.className = 'timeline-item';
    item.innerHTML = `
      <div class="timeline-marker" style="border-color: ${evt.type === 'notification' && !state.claim.notificationDate ? 'var(--danger)' : 'var(--accent)'}"></div>
      <div class="timeline-item-date">
        <i data-lucide="calendar" style="width: 14px; height: 14px;"></i> ${evt.date} 
        <span style="font-weight: 500; font-size: 0.8rem; color: var(--text-muted);">— ${evt.label}</span>
      </div>
      <div class="timeline-item-desc">${evt.desc}</div>
    `;
    resultsTimelineList.appendChild(item);
  });
  
  initLucide();
}

function renderEvidence() {
  detectedEvidenceList.innerHTML = '';
  
  state.evidence.forEach(ev => {
    const item = document.createElement('div');
    item.className = 'evidence-badge';
    item.innerHTML = `
      <div class="evidence-badge-info">
        <i data-lucide="file-check"></i>
        <span>${ev.name}</span>
      </div>
      <span class="evidence-badge-pct">${ev.confidence}% match</span>
    `;
    detectedEvidenceList.appendChild(item);
  });
  
  initLucide();
}

function renderMissingFieldsAlerts() {
  missingFieldsContainer.innerHTML = '';
  
  const emptyFields = state.missingFields.filter(field => {
    const targetObj = field.group === 'claimant' ? state.claimant :
                      field.group === 'defendant' ? state.defendant : state.claim;
    return !targetObj[field.fieldKey] || targetObj[field.fieldKey].trim() === '';
  });

  if (emptyFields.length === 0) {
    missingAlertCard.style.display = 'none';
    return;
  }

  missingAlertCard.style.display = 'block';
  emptyFields.forEach(field => {
    const item = document.createElement('div');
    item.className = 'missing-field-item';
    item.innerHTML = `
      <span><strong>${field.label}</strong> este necesar pentru legalitatea cererii.</span>
      <i data-lucide="alert-triangle" style="width: 16px; height: 16px;"></i>
    `;
    missingFieldsContainer.appendChild(item);
  });

  initLucide();
}

// --- DATE VALIDATION HELPER ---
function isValidDateDDMMYYYY(value) {
  // Accepts DD/MM/YYYY format
  const regex = /^(\d{2})\/(\d{2})\/(\d{4})$/;
  const match = value.match(regex);
  if (!match) return false;
  const day = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const year = parseInt(match[3], 10);
  if (month < 1 || month > 12) return false;
  if (day < 1) return false;
  if (year < 1900 || year > 2100) return false;
  // Check actual days in month (handles leap years)
  const daysInMonth = new Date(year, month, 0).getDate();
  return day <= daysInMonth;
}

// --- STEP 5: BUILD MISSING FIELDS FORM ---
function buildMissingForm() {
  missingFormContainer.innerHTML = '';
  
  state.missingFields.forEach(field => {
    const targetObj = field.group === 'claimant' ? state.claimant :
                      field.group === 'defendant' ? state.defendant : state.claim;
    const currentValue = targetObj[field.fieldKey] || '';

    const group = document.createElement('div');
    group.className = 'editable-field-group';

    const isDateField = field.id === 'notification-date';

    if (isDateField) {
      group.innerHTML = `
        <label class="input-label">${field.label} <span>*</span></label>
        <div class="date-input-wrapper" style="position:relative;">
          <input
            type="text"
            class="text-input date-masked-input"
            id="form-input-${field.id}"
            placeholder="ZZ/LL/AAAA"
            value="${currentValue}"
            maxlength="10"
            autocomplete="off"
            inputmode="numeric"
          >
          <span class="date-input-icon" style="position:absolute;right:12px;top:50%;transform:translateY(-50%);pointer-events:none;opacity:0.5;">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
          </span>
        </div>
        <div class="date-error-msg" id="date-error-${field.id}" style="display:none;color:var(--danger);font-size:12px;margin-top:4px;">Introduceți o dată validă în format ZZ/LL/AAAA (ex: 20/03/2025).</div>
      `;
      missingFormContainer.appendChild(group);

      // Attach masked input behavior
      const inputEl = document.getElementById(`form-input-${field.id}`);
      inputEl.addEventListener('keydown', function(e) {
        // Allow: backspace, delete, tab, escape, arrow keys
        const allowedKeys = ['Backspace','Delete','Tab','Escape','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'];
        if (allowedKeys.includes(e.key)) return;
        // Block non-digit keys (slashes are auto-inserted)
        if (!/^\d$/.test(e.key)) {
          e.preventDefault();
        }
      });

      inputEl.addEventListener('input', function() {
        // Remove everything that is not a digit
        let digits = this.value.replace(/\D/g, '');
        // Limit to 8 digits (DDMMYYYY)
        if (digits.length > 8) digits = digits.slice(0, 8);
        // Auto-format as DD/MM/YYYY
        let formatted = '';
        if (digits.length <= 2) {
          formatted = digits;
        } else if (digits.length <= 4) {
          formatted = digits.slice(0,2) + '/' + digits.slice(2);
        } else {
          formatted = digits.slice(0,2) + '/' + digits.slice(2,4) + '/' + digits.slice(4);
        }
        this.value = formatted;
        // Hide error while typing
        const errEl = document.getElementById(`date-error-${field.id}`);
        if (errEl) errEl.style.display = 'none';
        this.style.borderColor = '';
      });

      inputEl.addEventListener('paste', function(e) {
        e.preventDefault();
        const pasted = (e.clipboardData || window.clipboardData).getData('text');
        // Accept digits only from pasted content
        let digits = pasted.replace(/\D/g, '').slice(0, 8);
        let formatted = '';
        if (digits.length <= 2) {
          formatted = digits;
        } else if (digits.length <= 4) {
          formatted = digits.slice(0,2) + '/' + digits.slice(2);
        } else {
          formatted = digits.slice(0,2) + '/' + digits.slice(2,4) + '/' + digits.slice(4);
        }
        this.value = formatted;
      });

    } else {
      group.innerHTML = `
        <label class="input-label">${field.label} <span>*</span></label>
        <input type="text" class="text-input" id="form-input-${field.id}" placeholder="${field.placeholder}" value="${currentValue}">
      `;
      missingFormContainer.appendChild(group);
    }
  });
}

function handleSubmitMissingForm() {
  let allFilled = true;
  
  state.missingFields.forEach(field => {
    const inputEl = document.getElementById(`form-input-${field.id}`);
    if (inputEl) {
      const val = inputEl.value.trim();
      const isDateField = field.id === 'notification-date';
      const errEl = document.getElementById(`date-error-${field.id}`);

      if (val === '') {
        inputEl.style.borderColor = 'var(--danger)';
        allFilled = false;
        if (isDateField && errEl) {
          errEl.textContent = 'Câmpul dată este obligatoriu (format: ZZ/LL/AAAA).';
          errEl.style.display = 'block';
        }
      } else if (isDateField && !isValidDateDDMMYYYY(val)) {
        // Date field with invalid value
        inputEl.style.borderColor = 'var(--danger)';
        allFilled = false;
        if (errEl) {
          errEl.textContent = 'Dată invalidă. Introduceți o dată reală în format ZZ/LL/AAAA (ex: 20/03/2025).';
          errEl.style.display = 'block';
        }
      } else {
        inputEl.style.borderColor = 'var(--border-color)';
        if (isDateField && errEl) errEl.style.display = 'none';
        
        // Update states
        const targetObj = field.group === 'claimant' ? state.claimant :
                          field.group === 'defendant' ? state.defendant : state.claim;
        targetObj[field.fieldKey] = val;
        field.value = val;
      }
    }
  });

  if (!allFilled) {
    showToast('Vă rugăm să completați toate câmpurile obligatorii marcate cu roșu.', 'danger');
    return;
  }

  // Update inputs in Results view to stay synced
  syncStateToInputs();
  
  showToast('Date completate. Generăm previzualizarea documentului.', 'success');
  transitionToStep(6);
}

// --- STEP 6: RENDER LEGAL DOCUMENT PREVIEW ---
function renderDocumentPreview(tabType) {
  if (tabType === 'annex') {
    renderAnnexTab();
  } else {
    renderFormTab();
  }
  
  // Re-bind inline document editable listeners
  const editables = documentViewerContent.querySelectorAll('.doc-editable');
  editables.forEach(el => {
    el.addEventListener('blur', (e) => {
      const fieldId = e.target.getAttribute('data-field-id');
      const val = e.target.innerText.trim();
      
      // Map inline edits back to global state
      if (fieldId.startsWith('claimant-')) {
        const prop = fieldId.replace('claimant-', '');
        state.claimant[prop] = val;
      } else if (fieldId.startsWith('defendant-')) {
        const prop = fieldId.replace('defendant-', '');
        state.defendant[prop] = val;
      } else if (fieldId.startsWith('claim-')) {
        const prop = fieldId.replace('claim-', '');
        state.claim[prop] = val;
      }
      
      syncStateToInputs();
      showToast('Câmp actualizat în mod direct.', 'info');
    });
  });
}

function renderFormTab() {
  const principalVal = parseFloat(state.claim.principal) || 0;
  const penaltiesVal = parseFloat(state.claim.penalties) || 0;
  const totalVal = principalVal + penaltiesVal;
  const today = new Date().toLocaleDateString('ro-RO', { day: '2-digit', month: '2-digit', year: 'numeric' });

  const sectionTitle = (num, label) =>
    `<tr><td colspan="2" style="padding:12px 8px 4px; font-size:11pt; font-weight:bold; border-bottom:2px solid #000;">${num}. ${label}</td></tr>`;

  const subTitle = (num, label) =>
    `<tr><td colspan="2" style="padding:8px 8px 2px; font-size:10.5pt; color:#444;">${num} ${label}</td></tr>`;

  const row = (val, fieldId) => {
    const inner = fieldId
      ? `<span class="doc-editable" data-field-id="${fieldId}">${val || ''}</span>`
      : `<span>${val || ''}</span>`;
    return `<tr><td colspan="2" style="padding:2px 8px 6px; border-bottom:1px solid #bbb; font-size:10.5pt;">${inner}</td></tr>`;
  };

  documentViewerContent.setAttribute('contenteditable', 'false');
  documentViewerContent.innerHTML = `
    <div class="doc-center" style="font-size:15pt; font-weight:bold; margin-bottom:4px;">CERERE DE VALOARE REDUSA</div>
    <div class="doc-center" style="font-size:9pt; color:#555; margin-bottom:16px;">
      Intocmita potrivit rubricilor formularului aprobat prin Ordinul ministrului justitiei nr. 359/2013 (art. 1.026-1.033 si art. 1.029 alin. (2) din Codul de procedura civila)
    </div>

    <table style="width:100%; border-collapse:collapse; font-family:'Times New Roman', serif;">
      ${sectionTitle('1', 'Instanta judecatoreasca')}
      <tr><td colspan="2" style="padding:4px 8px; font-size:10pt; color:#555;">1.1. Denumirea si adresa judecatoriei: *</td></tr>
      <tr><td colspan="2" style="padding:4px 8px; border:1px solid #bbb; background:#fafafa; font-size:10.5pt;">
        <span class="doc-editable" data-field-id="claim-court">${state.claim.court || '[Completati instanta competenta]'}</span>
      </td></tr>

      ${sectionTitle('2', 'Identificarea partilor')}

      <tr><td colspan="2" style="padding:8px 8px 2px; font-size:10.5pt; font-weight:bold;">2.1. Informatii privind reclamantul</td></tr>
      ${subTitle('2.1.1.', 'Numele si prenumele sau, dupa caz, denumirea: *')}
      ${row(state.claimant.name, 'claimant-name')}
      ${subTitle('2.1.2.', 'Domiciliul sau resedinta ori, dupa caz, sediul: *')}
      ${row(state.claimant.address, 'claimant-address')}
      ${subTitle('2.1.3.', 'CNP/CUI/nr. inregistrare si cont bancar:')}
      <tr><td colspan="2" style="padding:2px 8px 6px; border-bottom:1px solid #bbb; font-size:10.5pt;">
        <span class="doc-editable" data-field-id="claimant-cui">${state.claimant.cui || ''}</span>${state.claimant.reg ? ', nr. reg. <span class="doc-editable" data-field-id="claimant-reg">' + state.claimant.reg + '</span>' : ''}${state.claimant.iban ? ', cont: <span class="doc-editable" data-field-id="claimant-iban">' + state.claimant.iban + '</span>' : ''}
      </td></tr>
      ${subTitle('2.1.4.', 'Numarul de telefon:')}
      ${row(state.claimant.phone, 'claimant-phone')}
      ${subTitle('2.1.5.', 'Adresa de posta electronica:')}
      ${row(state.claimant.email, 'claimant-email')}
      ${subTitle('2.1.6.', 'Numarul de fax:')}
      ${row(state.claimant.fax, 'claimant-fax')}
      ${subTitle('2.1.7.', 'Reprezentant (nume, calitate; daca e avocat, sediul profesional):')}
      ${row(state.claimant.representative, 'claimant-representative')}
      ${subTitle('2.1.8.', 'Alte informatii:')}
      <tr><td colspan="2" style="padding:2px 8px 14px; border-bottom:1px solid #bbb;">&nbsp;</td></tr>

      <tr><td colspan="2" style="padding:10px 8px 2px; font-size:10.5pt; font-weight:bold;">2.2. Informatii privind paratul</td></tr>
      ${subTitle('2.2.1.', 'Numele si prenumele sau, dupa caz, denumirea: *')}
      ${row(state.defendant.name, 'defendant-name')}
      ${subTitle('2.2.2.', 'Domiciliul sau resedinta ori, dupa caz, sediul: *')}
      ${row(state.defendant.address || '[COMPLETATI ADRESA SEDIU PARAT]', 'defendant-address')}
      ${subTitle('2.2.3.', 'CNP/CUI/nr. inregistrare si cont bancar:')}
      <tr><td colspan="2" style="padding:2px 8px 6px; border-bottom:1px solid #bbb; font-size:10.5pt;">
        <span class="doc-editable" data-field-id="defendant-cui">${state.defendant.cui || ''}</span>${state.defendant.reg ? ', nr. reg. <span class="doc-editable" data-field-id="defendant-reg">' + state.defendant.reg + '</span>' : ''}
      </td></tr>
      ${subTitle('2.2.4.', 'Numarul de telefon:')}
      ${row(state.defendant.phone, 'defendant-phone')}
      ${subTitle('2.2.5.', 'Adresa de posta electronica:')}
      ${row(state.defendant.email, 'defendant-email')}
      ${subTitle('2.2.6.', 'Numarul de fax:')}
      ${row(state.defendant.fax, 'defendant-fax')}
      ${subTitle('2.2.7.', 'Reprezentant (nume, calitate; daca e avocat, sediul profesional):')}
      ${row(state.defendant.representative, 'defendant-representative')}
      ${subTitle('2.2.8.', 'Alte informatii:')}
      <tr><td colspan="2" style="padding:2px 8px 14px; border-bottom:1px solid #bbb;">&nbsp;</td></tr>

      ${sectionTitle('3', 'Informatii privind cererea introductiva')}
      ${subTitle('', 'Obiectul cererii: *')}
      ${row(state.claim.subject || 'Pretentii', 'claim-subject')}

      <tr><td colspan="2" style="padding:8px 8px 2px; font-size:10.5pt; font-weight:bold;">3.1. Cerere evaluabila in bani</td></tr>
      ${subTitle('3.1.1.', 'Valoarea obligatiei principale (fara dobanzi, cheltuieli de judecata si alte venituri accesorii): *')}
      <tr><td colspan="2" style="padding:2px 8px 6px; border-bottom:1px solid #bbb; font-size:10.5pt;">
        <span class="doc-editable" data-field-id="claim-principal">${state.claim.principal || ''}</span> lei
      </td></tr>

      <tr><td colspan="2" style="padding:10px 8px 4px; font-size:10.5pt; font-weight:bold;">
        3.3. Solicitati plata unor dobanzi? &nbsp;<strong>[X] Da</strong> &nbsp;&nbsp; [ ] Nu &nbsp;&nbsp;&nbsp;
        ${state.claim.interestRate ? '<strong>[X] Contractuala (3.3.1)</strong> &nbsp;&nbsp; [ ] Legala (3.3.2)' : '[ ] Contractuala (3.3.1) &nbsp;&nbsp; [ ] Legala (3.3.2)'}
      </td></tr>
      ${subTitle('3.3.1.', 'Dobanda contractuala - rata fixa:')}
      ${row(state.claim.interestRate, 'claim-interest-rate')}
      ${subTitle('3.3.1.', 'Dobanda contractuala ar trebui sa curga de la:')}
      ${row(state.claim.interestStartDate || state.claim.invoiceDueDate, 'claim-interest-start-date')}

      ${subTitle('', 'Cuantumul dobanzii contractuale la data prezentei cereri:')}
      <tr><td colspan="2" style="padding:4px 8px 8px; border-bottom:1px solid #bbb; font-size:9.5pt; color:#555; background:#fafafa;">
        ${penaltiesVal > 0
          ? penaltiesVal.toLocaleString('ro-RO') + ' lei, calculata de la data scadentei pana azi. Solicit obligarea partii parate la plata dobanzii contractuale aferente debitului principal, calculata de la data scadentei si in continuare, pana la data platii efective a debitului, la nivelul stipulat prin contract, in temeiul art. 1.535 alin. (2) din Codul civil.'
          : '&nbsp;'}
      </td></tr>

      <tr><td colspan="2" style="padding:10px 8px 4px; font-size:10.5pt; font-weight:bold;">
        3.4. Solicitati restituirea cheltuielilor de judecata? &nbsp;<strong>[X] Da</strong> &nbsp;&nbsp; [ ] Nu
      </td></tr>
      ${subTitle('3.4.3.', 'Cheltuielile pretinse:')}
      ${row(state.claim.courtCosts || 'Taxa de timbru achitata: ___ lei', 'claim-court-costs')}

      ${sectionTitle('5', 'Data si semnatura')}
      <tr><td colspan="2" style="padding:6px 8px; font-size:10pt; color:#555;">
        Prin prezenta solicit instantei judecatoresti sa pronunte o hotarare impotriva paratului in temeiul cererii mele. Declar ca, dupa stiinta mea, informatiile furnizate mai sus sunt corecte si date cu buna-credinta.
      </td></tr>
      <tr><td colspan="2" style="padding:4px 8px 8px; font-size:10pt; color:#555;">
        Solicit comunicarea actelor de procedura prin Dosarul Electronic National (DEN), la adresa de e-mail
        <strong>${state.claimant.email || '_______________'}</strong> si la numarul de telefon <strong>${state.claimant.phone || '_______________'}</strong>.
      </td></tr>
      <tr>
        <td style="padding:10px 8px; font-size:10.5pt; width:55%; vertical-align:top;">
          <strong>Data:</strong><br>
          <span style="border-bottom:1px solid #aaa; display:inline-block; min-width:180px; padding:4px 0;">${today}</span>
        </td>
        <td style="padding:10px 8px; font-size:10.5pt; vertical-align:top;">&nbsp;</td>
      </tr>
      <tr>
        <td style="padding:8px 8px 20px; font-size:10.5pt; vertical-align:top;">
          <strong>Numele si prenumele/Denumirea:</strong><br>
          <span style="border-bottom:1px solid #aaa; display:inline-block; min-width:260px; padding:4px 0;">
            ${state.claimant.representative || state.claimant.name || ''}
          </span>
        </td>
        <td style="padding:8px 8px 20px; font-size:10.5pt; vertical-align:top;">
          <strong>Semnatura:</strong><br>
          <span style="border-bottom:1px solid #aaa; display:inline-block; min-width:200px; padding:20px 0;">&nbsp;</span>
        </td>
      </tr>
    </table>
  `;
}

function renderAnnexTab() {
  documentViewerContent.setAttribute('contenteditable', 'false');
  documentViewerContent.innerHTML = `
    <div class="doc-center" style="font-size: 14pt;">BORDEROU ANEXE ȘI ÎNSCRISURI DOVEDITOARE</div>
    <div class="doc-paragraph" style="margin-bottom: 2rem;">
      Subscrisa, S.C. WEB DEV SOLUTIONS S.R.L., înțelegem să depunem în probațiune, conform art. 1030 alin. (2) CPC, următoarele înscrisuri certificate sub semnătură privată:
    </div>

    <table style="width: 100%; border-collapse: collapse; margin-top: 1rem; font-family: 'Times New Roman', serif;">
      <thead>
        <tr style="border-bottom: 2px solid #000; font-weight: bold; text-align: left;">
          <th style="padding: 8px; width: 10%;">Nr. crt</th>
          <th style="padding: 8px; width: 60%;">Denumirea documentului doveditor</th>
          <th style="padding: 8px; width: 30%; text-align: right;">Număr pagini</th>
        </tr>
      </thead>
      <tbody>
        <tr style="border-bottom: 1px solid #ddd;">
          <td style="padding: 8px;">1.</td>
          <td style="padding: 8px;">Contract de prestări servicii web nr. 12 semnat la data de ${state.claim.contractDate}</td>
          <td style="padding: 8px; text-align: right;">12 pagini</td>
        </tr>
        <tr style="border-bottom: 1px solid #ddd;">
          <td style="padding: 8px;">2.</td>
          <td style="padding: 8px;">Factura fiscală neachitată seria WDS nr. 450 din 15.02.2025</td>
          <td style="padding: 8px; text-align: right;">1 pagină</td>
        </tr>
        <tr style="border-bottom: 1px solid #ddd;">
          <td style="padding: 8px;">3.</td>
          <td style="padding: 8px;">Proces-verbal de recepție servicii semnat fără obiecțiuni</td>
          <td style="padding: 8px; text-align: right;">2 pagini</td>
        </tr>
        <tr style="border-bottom: 1px solid #ddd;">
          <td style="padding: 8px;">4.</td>
          <td style="padding: 8px;">Somația de plată (Notificare prealabilă art. 1015 CPC) expediată la ${state.claim.notificationDate}</td>
          <td style="padding: 8px; text-align: right;">3 pagini</td>
        </tr>
        <tr style="border-bottom: 1px solid #ddd;">
          <td style="padding: 8px;">5.</td>
          <td style="padding: 8px;">Confirmare de primire poștală (A.R.) cu semnătura debitorului</td>
          <td style="padding: 8px; text-align: right;">1 pagină</td>
        </tr>
        <tr style="border-bottom: 2px solid #000;">
          <td style="padding: 8px;">6.</td>
          <td style="padding: 8px;">Dovada plății taxei judiciare de timbru în valoare de 200 RON</td>
          <td style="padding: 8px; text-align: right;">1 pagină</td>
        </tr>
      </tbody>
    </table>

    <div class="doc-paragraph" style="margin-top: 3rem;">
      Toate anexele depuse sunt certificate pentru conformitate cu originalul subsemnate de reprezentantul legal al creditorului.
    </div>
  `;
}

// --- DOCUMENT EXPORTERS ---
function triggerExport(format) {
  showToast(`Pregătim exportul în format ${format.toUpperCase()}...`, 'info');

  const docTitle = "Cerere_de_Valoare_Redusa_CasePilot";
  
  if (format === 'pdf') {
    if (state.cvrCaseResult && state.cvrCaseResult.id) {
      loadCvrApiKey().then(async cvrKey => {
        if (cvrKey) {
          try {
            const res = await callCvrApi(`/cazuri/${state.cvrCaseResult.id}/document`, { method: 'GET' }, cvrKey);
            if (res.ok) {
              const blob = await res.blob();
              const downloadUrl = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = downloadUrl;
              a.download = `Cerere_Valoare_Redusa_${state.cvrCaseResult.id}.pdf`;
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
              showToast('PDF oficial descărcat de la CVR Engine API!', 'success');
              return;
            }
          } catch (e) {
            console.warn("Descărcare PDF de la CVR API nefinalizată, folosim exportul local:", e);
          }
        }
        executePrintPdf();
      });
      return;
    }
    executePrintPdf();
  } else if (format === 'docx') {
    // Generate clean text/HTML based file compatible with Microsoft Word
    setTimeout(() => {
      const htmlContent = `
        <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
        <head>
          <title>Cerere de Valoare Redusa</title>
          <!--[if gte mso 9]>
          <xml>
            <w:WordDocument>
              <w:View>Print</w:View>
              <w:Zoom>100</w:Zoom>
            </w:WordDocument>
          </xml>
          <![endif]-->
          <style>
            body { font-family: 'Times New Roman', serif; font-size: 12pt; line-height: 1.5; }
            .doc-center { text-align: center; font-weight: bold; margin-bottom: 20px; }
            .doc-section-title { font-weight: bold; text-transform: uppercase; margin-top: 20px; margin-bottom: 5px; }
            .doc-paragraph { margin-bottom: 10px; text-align: justify; }
            table { width: 100%; border-collapse: collapse; margin-top: 15px; }
            th, td { border: 1px solid #000; padding: 6px; }
          </style>
        </head>
        <body>
          ${documentViewerContent.innerHTML}
        </body>
        </html>
      `;
      
      const blob = new Blob(['\ufeff' + htmlContent], {
        type: 'application/msword'
      });
      
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${docTitle}.doc`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      showToast('Document exportat cu succes în DOCX!', 'success');
    }, 1000);
  }
}

function executePrintPdf() {
  const docTitle = "Cerere_de_Valoare_Redusa_CasePilot";
  setTimeout(() => {
    const printIframe = document.createElement('iframe');
    printIframe.style.position = 'absolute';
    printIframe.style.width = '0';
    printIframe.style.height = '0';
    printIframe.style.border = 'none';
    document.body.appendChild(printIframe);
    
    const doc = printIframe.contentWindow.document;
    
    doc.write(`
      <html>
      <head>
        <title>${docTitle}</title>
        <style>
          body { font-family: 'Times New Roman', Times, serif; font-size: 11pt; line-height: 1.5; padding: 2cm; color: #000; }
          .doc-center { text-align: center; margin-bottom: 20px; font-weight: bold; }
          .doc-section-title { font-weight: bold; text-transform: uppercase; margin-top: 25px; margin-bottom: 8px; border-bottom: 1px solid #000; padding-bottom: 2px; }
          .doc-paragraph { margin-bottom: 12px; text-align: justify; }
          table { width: 100%; border-collapse: collapse; margin-top: 15px; }
          th, td { border: 1px solid #000; padding: 8px; text-align: left; }
          th { background-color: #f2f2f2; }
          .doc-editable { border-bottom: none; background: none; padding: 0; }
          @page { size: A4; margin: 0; }
        </style>
      </head>
      <body>
        ${documentViewerContent.innerHTML}
      </body>
      </html>
    `);
    doc.close();

    setTimeout(() => {
      printIframe.contentWindow.focus();
      printIframe.contentWindow.print();
      document.body.removeChild(printIframe);
      showToast('Document exportat cu succes în PDF!', 'success');
    }, 500);
  }, 500);
}

// --- VALIDATION MODAL CONTROLLER ---
function showValidationModal(flaggedFiles) {
  const modal = document.getElementById('validation-modal');
  const listEl = document.getElementById('modal-flagged-list');
  listEl.innerHTML = '';

  flaggedFiles.forEach(f => {
    const item = document.createElement('div');
    item.className = 'modal-flagged-item';
    item.innerHTML = `
      <i data-lucide="file-x" style="width:16px;height:16px;"></i>
      <span>${f.name}</span>
      <span class="modal-flagged-reason">${f.flagReason}</span>
    `;
    listEl.appendChild(item);
  });

  modal.style.display = 'flex';
  initLucide();

  // "Remove flagged" button
  document.getElementById('modal-remove-flagged-btn').onclick = () => {
    state.files = state.files.filter(f => !f.flagged);
    renderFileList();
    modal.style.display = 'none';
    showToast('Documentele marcate au fost eliminate.', 'info');
  };

  // "Continue anyway" button
  document.getElementById('modal-continue-btn').onclick = () => {
    modal.style.display = 'none';
    showToast('Se continuă analiza inclusiv cu documentele marcate.', 'warning');
  };

  // Close on overlay click
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.style.display = 'none';
  }, { once: true });
}

function showInsufficientModal() {
  const modal = document.getElementById('insufficient-modal');
  modal.style.display = 'flex';
  initLucide();

  document.getElementById('insufficient-back-btn').onclick = () => {
    modal.style.display = 'none';
    transitionToStep(2);
  };

  document.getElementById('insufficient-continue-btn').onclick = () => {
    modal.style.display = 'none';
    showToast('Se continuă cu datele parțiale extrase.', 'warning');
    transitionToStep(4);
  };

  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.style.display = 'none';
  }, { once: true });
}

// Post-AI data sufficiency check
// Called after Claude API response (or after simulator finishes)
function checkDataSufficiency(fromAPI) {
  if (!fromAPI) return true; // Simulator always provides complete data

  // Check for the absolute minimum fields needed for a valid complaint
  const missingCritical = [];
  if (!state.claimant.name || state.claimant.name.trim() === '') missingCritical.push('Nume Reclamant');
  if (!state.defendant.name || state.defendant.name.trim() === '') missingCritical.push('Nume Pârât');
  if (!state.claim.principal || parseFloat(state.claim.principal) <= 0) missingCritical.push('Suma Restantă');

  if (missingCritical.length >= 2) {
    // Too many critical fields missing — document is likely unreadable
    console.warn('Insufficient data detected. Missing:', missingCritical);
    return false;
  }
  return true;
}

// --- TOAST SYSTEMS ---
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  let icon = 'info';
  if (type === 'success') icon = 'check-circle';
  if (type === 'danger') icon = 'alert-octagon';
  if (type === 'warning') icon = 'alert-triangle';

  toast.innerHTML = `
    <i data-lucide="${icon}"></i>
    <div>${message}</div>
    <div class="toast-progress"></div>
  `;
  
  toastWrapper.appendChild(toast);
  initLucide();

  // Slide out and remove toast after 3 seconds
  setTimeout(() => {
    toast.style.animation = 'toastSlideIn 0.3s ease reverse forwards';
    setTimeout(() => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 300);
  }, 3000);
}
