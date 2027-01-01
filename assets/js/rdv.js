/* ============================================================
   AUTOMAGIC 33 — Formulaire Rendez-vous
   ============================================================ */

(function () {
  'use strict';

  const form = document.getElementById('rdv-form');
  if (!form) return;

  const successDiv = document.getElementById('form-success');
  const submitBtn = document.getElementById('submit-btn');
  const globalErr = document.getElementById('form-global-error');
  const netZone = document.getElementById('nettoyage-formule-zone');
  const formuleSelect = document.getElementById('nettoyage_formule');
  const optionsSection = document.getElementById('options-section');
  const infoDeflocage = document.getElementById('info-deflocage');
  const infoPerso = document.getElementById('info-personnalisation');
  const devisZone = document.getElementById('devis-zone');
  const devisTa = document.getElementById('details_devis');
  const imprevuCb = document.getElementById('cb-imprevu');
  const imprevuZone = document.getElementById('imprevu-zone');
  const imprevuTa = document.getElementById('details_imprevu');
  const accesSection = document.getElementById('acces-section');
  const accesMobile = document.getElementById('acces-mobile');
  const accesAtelier = document.getElementById('acces-atelier');
  const elecLabel = document.getElementById('lbl-elec');
  const elecCb = elecLabel ? elecLabel.querySelector('input') : null;
  const eauLabel = document.getElementById('lbl-eau');
  const eauCb = eauLabel ? eauLabel.querySelector('input') : null;
  const dateInput = document.getElementById('date');

  const EXTERIOR_FORMULES = new Set([
    'Extérieure (50€)',
    'Déperlante (60€)',
    'Complète (100€)',
    'Intermédiaire (110€)',
    'Concession (120€)',
    'Forfait Entretien régulier (sur devis)',
    'Detailing sur-mesure (devis)'
  ]);

  // Date minimum = aujourd'hui
  if (dateInput) {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    dateInput.min = `${y}-${m}-${d}`;
  }

  function getCategories() {
    return {
      nettoyage: document.getElementById('cat-nettoyage').checked,
      renovation: document.getElementById('cat-renovation').checked,
      vitres: document.getElementById('cat-vitres').checked,
      deflocage: document.getElementById('cat-deflocage').checked,
      cieldetoit: document.getElementById('cat-cieldetoit').checked,
      personnalisation: document.getElementById('cat-personnalisation').checked
    };
  }

  function syncCheckboxStyle(cb) {
    const lbl = cb.closest('.option-check');
    if (lbl) lbl.classList.toggle('checked', cb.checked);
  }

  function isExteriorFormule() {
    return EXTERIOR_FORMULES.has(formuleSelect.value);
  }

  function updateConditionalSections() {
    const cats = getCategories();

    // Formule nettoyage & options
    netZone.classList.toggle('is-hidden', !cats.nettoyage);
    formuleSelect.required = cats.nettoyage;
    if (!cats.nettoyage) {
      formuleSelect.value = '';
      clearError('nettoyage_formule');
    }
    optionsSection.classList.toggle('is-hidden', !cats.nettoyage);

    // Info notices
    infoDeflocage.classList.toggle('is-hidden', !cats.deflocage);
    infoPerso.classList.toggle('is-hidden', !cats.personnalisation);

    // Zone devis
    const isDevisFormule = cats.nettoyage && (
      formuleSelect.value === 'Detailing sur-mesure (devis)' ||
      formuleSelect.value === 'Forfait Entretien régulier (sur devis)'
    );
    const showDevis = cats.vitres || cats.deflocage || cats.cieldetoit || cats.personnalisation || isDevisFormule;
    devisZone.classList.toggle('visible', showDevis);
    devisTa.required = showDevis;
    if (devisTa) {
      devisTa.placeholder = formuleSelect.value === 'Forfait Entretien régulier (sur devis)'
        ? 'Indiquez la fréquence souhaitée (mensuelle, trimestrielle, semestrielle), le type d\'entretien (intérieur, extérieur, complet) et l\'état actuel du véhicule.'
        : 'Décrivez votre véhicule et ce que vous souhaitez faire. Je vous recontacte rapidement avec un devis gratuit.';
    }
    if (!showDevis) clearError('details_devis');

    // Zone imprévu
    const showImprevu = Boolean(cats.nettoyage && imprevuCb && imprevuCb.checked);
    if (imprevuZone) imprevuZone.classList.toggle('visible', showImprevu);
    if (imprevuTa) {
      imprevuTa.required = showImprevu;
      if (!showImprevu) clearError('details_imprevu');
    }

    // Accès : rénovation de phares se fait AUSSI à domicile !
    const isMobile = cats.nettoyage || cats.renovation || cats.deflocage;
    const isAtelier = cats.vitres || cats.cieldetoit || cats.personnalisation;
    const anySelected = isMobile || isAtelier;

    accesSection.classList.toggle('is-hidden', !anySelected);
    accesMobile.classList.toggle('is-hidden', !isMobile);
    accesAtelier.classList.toggle('is-hidden', !isAtelier);

    if (elecCb && elecLabel) {
      elecCb.required = isMobile;
      if (!isMobile) {
        elecCb.checked = false;
        elecLabel.classList.remove('checked');
        clearCheckError('lbl-elec');
      }
    }

    const showEau = cats.nettoyage && isExteriorFormule();
    if (eauLabel && eauCb) {
      eauLabel.classList.toggle('is-hidden', !showEau);
      if (!showEau) {
        eauCb.checked = false;
        eauLabel.classList.remove('checked');
      }
    }

    const errCats = document.getElementById('err-categories');
    if (anySelected && errCats) errCats.classList.remove('visible');
  }

  // Error helpers
  function showError(fieldId, msg) {
    const field = document.getElementById(fieldId);
    if (!field) return;
    field.classList.add('input-error');
    field.setAttribute('aria-invalid', 'true');
    let errDiv = document.getElementById('err-' + fieldId);
    if (!errDiv) {
      errDiv = document.createElement('div');
      errDiv.id = 'err-' + fieldId;
      errDiv.className = 'field-error';
      field.parentNode.appendChild(errDiv);
    }
    field.setAttribute('aria-describedby', errDiv.id);
    errDiv.textContent = msg;
    errDiv.classList.add('visible');
  }

  function clearError(fieldId) {
    const field = document.getElementById(fieldId);
    if (!field) return;
    field.classList.remove('input-error');
    field.removeAttribute('aria-invalid');
    const errDiv = document.getElementById('err-' + fieldId);
    if (errDiv) errDiv.classList.remove('visible');
  }

  function showCheckError(lblId, msg) {
    const lbl = document.getElementById(lblId);
    if (!lbl) return;
    lbl.classList.add('check-error');
    let errDiv = document.getElementById('err-' + lblId);
    if (!errDiv) {
      errDiv = document.createElement('div');
      errDiv.id = 'err-' + lblId;
      errDiv.className = 'field-error';
      lbl.parentNode.insertBefore(errDiv, lbl.nextSibling);
    }
    errDiv.textContent = msg;
    errDiv.classList.add('visible');
  }

  function clearCheckError(lblId) {
    const lbl = document.getElementById(lblId);
    if (!lbl) return;
    lbl.classList.remove('check-error');
    const errDiv = document.getElementById('err-' + lblId);
    if (errDiv) errDiv.classList.remove('visible');
  }

  function validateForm() {
    const errors = [];
    const required = [
      { id: 'prenom', label: 'Prénom', msg: 'Veuillez saisir votre prénom.' },
      { id: 'nom', label: 'Nom', msg: 'Veuillez saisir votre nom.' },
      { id: 'telephone', label: 'Téléphone', msg: 'Veuillez saisir un numéro de téléphone valide.' },
      { id: 'email', label: 'Email', msg: 'Veuillez saisir une adresse email valide.' },
      { id: 'adresse', label: 'Adresse', msg: "Veuillez saisir l'adresse de la prestation (ou votre commune)." },
      { id: 'vehicule', label: 'Véhicule', msg: "Veuillez indiquer le modèle ou l'immatriculation." }
    ];

    required.forEach(({ id, label, msg }) => {
      const el = document.getElementById(id);
      if (!el) return;
      const val = el.value.trim();
      let invalid = !val;
      if (!invalid && el.type === 'email') {
        invalid = !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val);
      }
      if (!invalid && el.type === 'tel') {
        const digits = val.replace(/\D/g, '');
        invalid = digits.length < 9;
      }
      if (invalid) {
        showError(id, msg);
        errors.push({ target: '#' + id, text: `${label} : ${msg}` });
      } else {
        clearError(id);
      }
    });

    const cats = getCategories();
    const anyCat = Object.values(cats).some(Boolean);
    const errCats = document.getElementById('err-categories');
    if (!anyCat) {
      if (errCats) errCats.classList.add('visible');
      errors.push({ target: '#cat-nettoyage', text: 'Veuillez choisir au moins une catégorie de prestation.' });
    } else if (errCats) {
      errCats.classList.remove('visible');
    }

    if (cats.nettoyage && !formuleSelect.value) {
      showError('nettoyage_formule', 'Veuillez choisir une formule de nettoyage.');
      errors.push({ target: '#nettoyage_formule', text: 'Formule : veuillez choisir une formule de nettoyage.' });
    } else {
      clearError('nettoyage_formule');
    }

    if (devisTa.required && !devisTa.value.trim()) {
      showError('details_devis', 'Merci de décrire brièvement votre véhicule et votre besoin.');
      errors.push({ target: '#details_devis', text: 'Description : merci de préciser votre besoin pour le devis.' });
    } else {
      clearError('details_devis');
    }

    if (imprevuTa && imprevuTa.required && !imprevuTa.value.trim()) {
      showError('details_imprevu', 'Merci de décrire la situation pour préparer le matériel adapté.');
      errors.push({ target: '#details_imprevu', text: 'Situation imprévue : merci de décrire la situation.' });
    } else if (imprevuTa) {
      clearError('details_imprevu');
    }

    const isMobile = cats.nettoyage || cats.renovation || cats.deflocage;
    if (isMobile && elecCb && !elecCb.checked) {
      showCheckError('lbl-elec', "L'accès à l'électricité est obligatoire pour une intervention à domicile.");
      errors.push({ target: '#acces-elec-input', text: "Accès électricité : obligatoire pour l'intervention à domicile." });
    } else {
      clearCheckError('lbl-elec');
    }

    return errors;
  }

  function renderErrorSummary(errors, customHtml) {
    globalErr.innerHTML = '';
    if (customHtml) {
      globalErr.innerHTML = customHtml;
    } else {
      const title = document.createElement('strong');
      title.textContent = errors.length > 1
        ? `Veuillez corriger les ${errors.length} champs suivants :`
        : 'Veuillez corriger le champ suivant :';
      globalErr.appendChild(title);

      const ul = document.createElement('ul');
      errors.forEach((err) => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = err.target;
        a.textContent = err.text;
        li.appendChild(a);
        ul.appendChild(li);
      });
      globalErr.appendChild(ul);
    }
    globalErr.classList.add('visible');
    globalErr.focus({ preventScroll: false });
    globalErr.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // Wire checkboxes & inputs
  form.querySelectorAll('.option-check input[type="checkbox"]').forEach((cb) => {
    cb.addEventListener('change', () => {
      syncCheckboxStyle(cb);
      if (cb.id === 'acces-elec-input') clearCheckError('lbl-elec');
      updateConditionalSections();
    });
  });

  formuleSelect.addEventListener('change', () => {
    clearError('nettoyage_formule');
    updateConditionalSections();
  });

  ['prenom', 'nom', 'telephone', 'email', 'adresse', 'vehicule', 'details_devis', 'details_imprevu'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', () => clearError(id));
    }
  });

  // Pre-fill from URL (?cat=nettoyage&formule=Prestige)
  const params = new URLSearchParams(window.location.search);
  const catParam = (params.get('cat') || '').toLowerCase();
  const formuleParam = (params.get('formule') || '').toLowerCase();
  const catMap = {
    nettoyage: 'cat-nettoyage',
    detailing: 'cat-nettoyage',
    renovation: 'cat-renovation',
    phares: 'cat-renovation',
    vitres: 'cat-vitres',
    deflocage: 'cat-deflocage',
    cieldetoit: 'cat-cieldetoit',
    personnalisation: 'cat-personnalisation'
  };
  if (catMap[catParam]) {
    const cb = document.getElementById(catMap[catParam]);
    if (cb) {
      cb.checked = true;
      syncCheckboxStyle(cb);
    }
  }
  if (formuleParam) {
    const matchOpt = Array.from(formuleSelect.options).find((o) =>
      o.value.toLowerCase().includes(formuleParam)
    );
    if (matchOpt) {
      const cb = document.getElementById('cat-nettoyage');
      if (cb) {
        cb.checked = true;
        syncCheckboxStyle(cb);
      }
      formuleSelect.value = matchOpt.value;
    }
  }

  updateConditionalSections();

  // === PHOTOS FACULTATIVES (compression client + upload /api/photos) ===
  const MAX_PHOTOS = 3;
  const MAX_RAW_BYTES = 15 * 1024 * 1024;
  const TARGET_MAX_BYTES = 350 * 1024;
  const photosInput = document.getElementById('photos-input');
  const photoDropzone = document.getElementById('photo-dropzone');
  const photosPreview = document.getElementById('photos-preview');
  const photosStatus = document.getElementById('photos-status');
  const successPhotosNote = document.getElementById('form-success-photos-note');
  const selectedPhotos = [];

  function setPhotosStatus(msg, isError) {
    if (!photosStatus) return;
    photosStatus.textContent = msg || '';
    photosStatus.classList.toggle('is-error', Boolean(isError));
  }

  function renderPhotoPreviews() {
    if (!photosPreview) return;
    photosPreview.innerHTML = '';
    selectedPhotos.forEach((item, idx) => {
      const card = document.createElement('div');
      card.className = 'photo-thumb';

      const img = document.createElement('img');
      img.src = item.dataUrl;
      img.alt = `Photo ${idx + 1} sélectionnée`;
      card.appendChild(img);

      const meta = document.createElement('span');
      meta.className = 'photo-thumb-meta';
      const kb = Math.max(1, Math.round(item.bytes / 1024));
      meta.textContent = `${kb} Ko`;
      card.appendChild(meta);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'photo-remove';
      btn.setAttribute('aria-label', `Retirer la photo ${idx + 1}`);
      btn.textContent = '×';
      btn.addEventListener('click', () => {
        selectedPhotos.splice(idx, 1);
        renderPhotoPreviews();
        setPhotosStatus(
          selectedPhotos.length
            ? `${selectedPhotos.length} / ${MAX_PHOTOS} photo(s) prête(s).`
            : '',
          false
        );
      });
      card.appendChild(btn);

      photosPreview.appendChild(card);
    });
  }

  function loadImageFromFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Lecture impossible'));
      reader.onload = () => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Image invalide'));
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }

  function canvasToJpegData(img, maxDim, quality) {
    let w = img.naturalWidth || img.width;
    let h = img.naturalHeight || img.height;
    if (w > maxDim || h > maxDim) {
      const ratio = Math.min(maxDim / w, maxDim / h);
      w = Math.max(1, Math.round(w * ratio));
      h = Math.max(1, Math.round(h * ratio));
    }
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#080808';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    const commaIdx = dataUrl.indexOf(',');
    const dataBase64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : '';
    const bytes = Math.floor((dataBase64.length * 3) / 4);
    return { mimeType: 'image/jpeg', dataUrl, dataBase64, bytes };
  }

  async function compressPhoto(file) {
    const img = await loadImageFromFile(file);
    let out = canvasToJpegData(img, 1200, 0.8);
    if (out.bytes > TARGET_MAX_BYTES) {
      out = canvasToJpegData(img, 960, 0.68);
    }
    if (out.bytes > 430 * 1024) {
      out = canvasToJpegData(img, 800, 0.58);
    }
    return { ...out, name: file.name || 'photo.jpg' };
  }

  async function handleFiles(fileList) {
    if (!fileList || !fileList.length) return;
    const files = Array.from(fileList);
    let rejectedMsg = '';
    setPhotosStatus('Optimisation des photos…', false);

    for (const file of files) {
      if (selectedPhotos.length >= MAX_PHOTOS) {
        rejectedMsg = `Maximum ${MAX_PHOTOS} photos par demande.`;
        break;
      }
      if (!file.type || !file.type.startsWith('image/')) {
        rejectedMsg = 'Seules les images (JPG, PNG, WebP, HEIC) sont acceptées.';
        continue;
      }
      if (file.size > MAX_RAW_BYTES) {
        rejectedMsg = 'Une photo dépasse la taille maximale de 15 Mo.';
        continue;
      }
      try {
        const compressed = await compressPhoto(file);
        if (compressed.bytes > 445 * 1024) {
          rejectedMsg = 'Une photo reste trop lourde après compression.';
          continue;
        }
        selectedPhotos.push(compressed);
      } catch {
        rejectedMsg = "Impossible de lire l'une des images (format non supporté par le navigateur).";
      }
    }

    if (photosInput) photosInput.value = '';
    renderPhotoPreviews();
    if (rejectedMsg) {
      setPhotosStatus(rejectedMsg, true);
    } else if (selectedPhotos.length) {
      setPhotosStatus(`${selectedPhotos.length} / ${MAX_PHOTOS} photo(s) prête(s).`, false);
    } else {
      setPhotosStatus('', false);
    }
  }

  if (photosInput) {
    photosInput.addEventListener('change', () => handleFiles(photosInput.files));
  }
  if (photoDropzone) {
    ['dragenter', 'dragover'].forEach((evt) => {
      photoDropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        photoDropzone.classList.add('is-dragover');
      });
    });
    ['dragleave', 'drop'].forEach((evt) => {
      photoDropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        photoDropzone.classList.remove('is-dragover');
      });
    });
    photoDropzone.addEventListener('drop', (e) => {
      if (e.dataTransfer && e.dataTransfer.files) {
        handleFiles(e.dataTransfer.files);
      }
    });
  }

  const PHOTO_API_URL = (
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1' ||
    window.location.hostname === 'automagic33.cloud.run' ||
    window.location.hostname.endsWith('.run.app')
  )
    ? '/api/photos'
    : 'https://automagic33.cloud.run/api/photos';

  async function uploadSelectedPhotos() {
    const urls = [];
    let hadFailure = false;
    for (let i = 0; i < selectedPhotos.length; i += 1) {
      submitBtn.textContent = `Envoi des photos (${i + 1}/${selectedPhotos.length})…`;
      try {
        const res = await fetch(PHOTO_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            mimeType: selectedPhotos[i].mimeType,
            dataBase64: selectedPhotos[i].dataBase64
          })
        });
        if (!res.ok) {
          hadFailure = true;
          continue;
        }
        const payload = await res.json();
        if (payload && payload.url) {
          urls.push(payload.url);
        } else {
          hadFailure = true;
        }
      } catch {
        hadFailure = true;
      }
    }
    return { urls, hadFailure };
  }

  const RDV_API_URL = (
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1' ||
    window.location.hostname === 'automagic33.cloud.run' ||
    window.location.hostname.endsWith('.run.app')
  )
    ? '/api/rdv'
    : 'https://automagic33.cloud.run/api/rdv';

  function collectLeadPayload(photoUrls) {
    const val = (id) => {
      const el = document.getElementById(id);
      return el ? String(el.value || '').trim() : '';
    };
    const cats = getCategories();
    const selectedCats = Object.keys(cats).filter((k) => cats[k]);
    const options = [];
    if (optionsSection) {
      optionsSection.querySelectorAll('input[type="checkbox"]:checked').forEach((cb) => {
        if (cb.value) options.push(String(cb.value));
      });
    }
    const eauCbEl = form.querySelector('input[name="acces_eau"]');
    const botCb = form.querySelector('input[name="botcheck"]');
    return {
      prenom: val('prenom'),
      nom: val('nom'),
      telephone: val('telephone'),
      email: val('email'),
      adresse: val('adresse'),
      vehicule: val('vehicule'),
      dateSouhaitee: val('date'),
      categories: selectedCats,
      formule: cats.nettoyage ? val('nettoyage_formule') : '',
      options: cats.nettoyage ? options : [],
      detailsDevis: val('details_devis'),
      detailsImprevu: val('details_imprevu'),
      accesElectricite: Boolean(elecCb && elecCb.checked),
      accesEau: Boolean(eauCbEl && eauCbEl.checked),
      message: val('message'),
      decouverte: val('decouverte'),
      photoUrls: Array.isArray(photoUrls) ? photoUrls : [],
      botcheck: Boolean(botCb && botCb.checked)
    };
  }

  async function mirrorLeadToCloud(payload) {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? window.setTimeout(() => controller.abort(), 4500) : null;
    try {
      await fetch(RDV_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify(payload),
        keepalive: true,
        credentials: 'omit',
        signal: controller ? controller.signal : undefined
      });
    } catch {
      // Ne bloque jamais la confirmation client : l'email Web3Forms reste prioritaire
    } finally {
      if (timer) window.clearTimeout(timer);
    }
  }

  // Submit handler (no blocking alert())
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errors = validateForm();
    if (errors.length > 0) {
      renderErrorSummary(errors);
      return;
    }

    globalErr.classList.remove('visible');
    submitBtn.disabled = true;
    const originalText = submitBtn.textContent;
    let photoUploadFailed = false;
    let uploadedUrls = [];

    try {
      const data = new FormData(form);
      data.set('panel_gestion', 'https://automagic33.cloud.run/admin#rdv');

      if (selectedPhotos.length > 0) {
        const { urls, hadFailure } = await uploadSelectedPhotos();
        uploadedUrls = urls;
        photoUploadFailed = hadFailure;
        if (urls.length > 0) {
          const summary = urls.map((u, i) => `Photo ${i + 1} : ${u}`).join('\n');
          data.set(
            'photos_vehicule',
            hadFailure
              ? `${summary}\n(Certaines photos n'ont pas pu être transférées.)`
              : summary
          );
        } else if (hadFailure) {
          data.set(
            'photos_vehicule',
            'Échec du transfert des photos — le client peut les envoyer par SMS au 07 64 43 67 28.'
          );
        }
      }

      submitBtn.textContent = 'Envoi en cours…';
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        body: data,
        headers: { Accept: 'application/json' }
      });
      const json = await res.json();
      if (res.ok && json.success) {
        await mirrorLeadToCloud(collectLeadPayload(uploadedUrls));
        if (window.AM33Stats && typeof window.AM33Stats.trackEvent === 'function') {
          const cats = getCategories();
          const selectedCats = Object.keys(cats).filter((k) => cats[k]);
          window.AM33Stats.trackEvent('rdv_submit', { categories: selectedCats, hasPhotos: selectedPhotos.length > 0 });
        }
        form.classList.add('is-hidden');
        if (successPhotosNote) {
          successPhotosNote.classList.toggle('is-hidden', !photoUploadFailed);
        }
        successDiv.classList.add('visible');
        successDiv.focus({ preventScroll: false });
        successDiv.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        renderErrorSummary(
          [],
          "<strong>L'envoi n'a pas pu aboutir.</strong> Merci de réessayer dans un instant ou de nous appeler directement au <a href=\"tel:0764436728\">07 64 43 67 28</a>."
        );
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    } catch {
      renderErrorSummary(
        [],
        "<strong>Connexion interrompue.</strong> Votre saisie est conservée. Vous pouvez réessayer ou nous joindre directement au <a href=\"tel:0764436728\">07 64 43 67 28</a>."
      );
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  });
})();
